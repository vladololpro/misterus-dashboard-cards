import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectConnection, InjectModel } from '@nestjs/mongoose'
import { ClientSession, Connection, Model } from 'mongoose'
import { CardsService } from '../cards/cards.service'
import { OperationsService } from '../operations/operations.service'
import { FxService } from '../fx/fx.service'
import { ConfirmTransferDto, QuoteTransferDto, TransferDto } from './transfer.dto'
import { Transfer, TransferDocument } from './transfer.schema'
import { TransferQuoteStore } from './transfer-quote.store'
import { runOperation } from '../common/internal-operation.error'
import { SequenceService } from '../shared/sequence.service'
import type { Card as CardResponse, TransferQuote, TransferResult } from '../shared/types'

const roundMoney = (value: number): number => Math.round(value * 100) / 100
const formatCardNumber = (number: string): string => `**** ${number.slice(-4)}`

interface PreparedTransfer {
  fromCard: CardResponse
  toCard: CardResponse
  amountFrom: number
  amountTo: number
  rate: number
  rateSource: string
}

@Injectable()
export class TransfersService {
  private readonly quoteStore = new TransferQuoteStore()
  private transactionsSupported?: boolean

  constructor(
    private readonly cardsService: CardsService,
    private readonly operationsService: OperationsService,
    private readonly fxService: FxService,
    private readonly sequenceService: SequenceService,
    @InjectModel(Transfer.name) private readonly transferModel: Model<TransferDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async quote(dto: QuoteTransferDto): Promise<TransferQuote> {
    return runOperation('расчёт перевода', async () => {
      const prepared = await this.prepare(dto)
      return this.quoteStore.create({
        fromCardId: prepared.fromCard.id,
        toCardId: prepared.toCard.id,
        amountFrom: prepared.amountFrom,
        currencyFrom: prepared.fromCard.currency,
        amountTo: prepared.amountTo,
        currencyTo: prepared.toCard.currency,
        rate: prepared.rate,
        rateSource: prepared.rateSource,
      })
    })
  }

  async confirm(dto: ConfirmTransferDto): Promise<TransferResult> {
    return runOperation('подтверждение перевода', async () => {
      const quote = this.quoteStore.claim(dto.quoteId)
      if (!quote) throw new NotFoundException('Quote перевода не найден или истёк')
      if (
        quote.fromCardId !== dto.fromCardId ||
        quote.toCardId !== dto.toCardId ||
        roundMoney(quote.amountFrom) !== roundMoney(dto.amount)
      ) {
        throw new BadRequestException('Quote перевода не соответствует данным подтверждения')
      }
      if (new Date(quote.expiresAt).getTime() <= Date.now()) {
        throw new BadRequestException('Quote перевода истёк. Рассчитайте перевод заново')
      }

      const prepared = await this.prepare(dto)
      if (
        prepared.fromCard.currency !== quote.currencyFrom ||
        prepared.toCard.currency !== quote.currencyTo
      ) {
        throw new BadRequestException('Условия перевода изменились. Рассчитайте перевод заново')
      }

      return this.applyTransfer({
        ...prepared,
        amountTo: roundMoney(quote.amountTo),
        rate: quote.rate,
        rateSource: quote.rateSource,
      })
    })
  }

  async transfer(dto: TransferDto): Promise<TransferResult> {
    const quote = await this.quote(dto)
    return this.confirm({ ...dto, quoteId: quote.quoteId })
  }

  private async prepare(dto: QuoteTransferDto): Promise<PreparedTransfer> {
    const amountFrom = roundMoney(dto.amount)
    if (dto.fromCardId === dto.toCardId) {
      throw new BadRequestException('Нельзя перевести на ту же карту')
    }

    const [fromCard, toCard] = await Promise.all([
      this.cardsService.findOne(dto.fromCardId),
      this.cardsService.findOne(dto.toCardId),
    ])

    if (!fromCard || !toCard) throw new NotFoundException('Карта не найдена')
    if (fromCard.isBlocked) throw new BadRequestException('Карта-источник заблокирована')
    if (toCard.isBlocked) throw new BadRequestException('Карта-получатель заблокирована')
    if (amountFrom > fromCard.balance) throw new BadRequestException('Недостаточно средств')

    const sameCurrency = fromCard.currency === toCard.currency
    const fx = sameCurrency
      ? { rate: 1, source: 'same-currency' }
      : await this.fxService.getRate(fromCard.currency, toCard.currency)
    const amountTo = roundMoney(amountFrom * fx.rate)
    if (amountTo <= 0) throw new BadRequestException('Некорректная сумма перевода после конвертации')

    return {
      fromCard,
      toCard,
      amountFrom,
      amountTo,
      rate: fx.rate,
      rateSource: fx.source,
    }
  }

  private async applyTransfer(prepared: PreparedTransfer): Promise<TransferResult> {
    if (this.transactionsSupported === false) return this.applyTransferInSession(prepared)

    const session = await this.connection.startSession()
    try {
      let result: TransferResult | undefined
      await session.withTransaction(async () => {
        result = await this.applyTransferInSession(prepared, session)
      })
      this.transactionsSupported = true
      if (!result) throw new Error('Транзакция перевода не вернула результат')
      return result
    } catch (error) {
      if (this.isTransactionUnsupportedError(error)) {
        this.transactionsSupported = false
        return this.applyTransferInSession(prepared)
      }
      throw error
    } finally {
      await session.endSession()
    }
  }

  private isTransactionUnsupportedError(error: unknown): boolean {
    const messages: string[] = []
    let cur: unknown = error
    for (let i = 0; i < 5 && cur; i += 1) {
      if (cur instanceof Error) {
        messages.push(cur.message, cur.stack ?? '')
        cur = (cur as Error & { cause?: unknown }).cause
      } else {
        messages.push(String(cur))
        break
      }
    }
    const msg = messages.join('\n')
    return msg.includes('Transaction numbers are only allowed on a replica set member or mongos')
      || msg.includes('does not support transactions')
      || msg.includes('Transaction support is not available')
  }

  private async applyTransferInSession(prepared: PreparedTransfer, session?: ClientSession): Promise<TransferResult> {
    const now = new Date()
    const date = now.toISOString().slice(0, 10)
    const createdAt = now.toISOString()
    const transferId = await this.nextTransferId(session)
    const transferBase = {
      id: transferId,
      fromCardId: prepared.fromCard.id,
      toCardId: prepared.toCard.id,
      amountFrom: prepared.amountFrom,
      currencyFrom: prepared.fromCard.currency,
      amountTo: prepared.amountTo,
      currencyTo: prepared.toCard.currency,
      rate: prepared.rate,
      rateSource: prepared.rateSource,
      status: 'processing' as const,
      createdAt,
      updatedAt: createdAt,
      operationIds: [] as number[],
    }
    await this.transferModel.create([transferBase], session ? { session } : {})

    try {
      const [fromCard, toCard] = await Promise.all([
        this.cardsService.findOne(prepared.fromCard.id, session),
        this.cardsService.findOne(prepared.toCard.id, session),
      ])

      if (!fromCard || !toCard) throw new NotFoundException('Карта не найдена')
      if (fromCard.isBlocked || toCard.isBlocked) throw new BadRequestException('Карта заблокирована')
      if (prepared.amountFrom > fromCard.balance) throw new BadRequestException('Недостаточно средств')

      const updatedFrom = await this.cardsService.update(
        fromCard.id,
        { balance: roundMoney(fromCard.balance - prepared.amountFrom) },
        session,
      )
      const updatedTo = await this.cardsService.update(
        toCard.id,
        { balance: roundMoney(toCard.balance + prepared.amountTo) },
        session,
      )
      if (!updatedFrom || !updatedTo) throw new NotFoundException('Карта не найдена')

      const outgoing = await this.operationsService.create(
        {
          cardId: updatedFrom.id,
          title: `Перевод на карту ${formatCardNumber(updatedTo.number)}`,
          amount: -prepared.amountFrom,
          date,
          createdAt,
          transferId,
          currency: fromCard.currency,
        },
        session,
      )
      const incoming = await this.operationsService.create(
        {
          cardId: updatedTo.id,
          title: `Перевод с карты ${formatCardNumber(updatedFrom.number)}`,
          amount: prepared.amountTo,
          date,
          createdAt,
          transferId,
          currency: toCard.currency,
        },
        session,
      )

      const completedAt = new Date().toISOString()
      const completed = {
        ...transferBase,
        status: 'completed' as const,
        updatedAt: completedAt,
        completedAt,
        operationIds: [outgoing.id, incoming.id],
      }
      const updateQuery = this.transferModel.updateOne(
        { id: transferId },
        {
          $set: {
            status: 'completed',
            updatedAt: completedAt,
            completedAt,
            operationIds: [outgoing.id, incoming.id],
          },
        },
      )
      if (session) updateQuery.session(session)
      await updateQuery.exec()

      return {
        transfer: completed,
        fromCard: updatedFrom,
        toCard: updatedTo,
        operations: [outgoing, incoming],
      }
    } catch (error) {
      await this.markTransferFailed(transferId, error, session)
      throw error
    }
  }

  private async markTransferFailed(transferId: number, error: unknown, session?: ClientSession): Promise<void> {
    if (session) return
    try {
      const failureReason = error instanceof Error ? error.message.slice(0, 500) : String(error).slice(0, 500)
      const updatedAt = new Date().toISOString()
      await this.transferModel.updateOne(
        { id: transferId },
        { $set: { status: 'failed', failureReason, updatedAt } },
      ).exec()
    } catch {
      // best-effort: do not mask original error
    }
  }

  private async nextTransferId(session?: ClientSession): Promise<number> {
    return this.sequenceService.next('transfers', session)
  }
}
