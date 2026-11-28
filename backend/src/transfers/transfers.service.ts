import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { CardsService } from '../cards/cards.service'
import { OperationsService } from '../operations/operations.service'
import { TransferDto } from './transfer.dto'
import { runOperation } from '../common/internal-operation.error'
import type { TransferResult } from '../shared/types'

const roundMoney = (value: number): number => Math.round(value * 100) / 100
const formatCardNumber = (number: string): string => `**** ${number.slice(-4)}`

@Injectable()
export class TransfersService {
  constructor(
    private readonly cardsService: CardsService,
    private readonly operationsService: OperationsService,
  ) {}

  async transfer(dto: TransferDto): Promise<TransferResult> {
    return runOperation('перевод средств', async () => {
      const amount = roundMoney(dto.amount)
      const fromCard = await this.cardsService.findOne(dto.fromCardId)
      const toCard = await this.cardsService.findOne(dto.toCardId)

      if (!fromCard || !toCard) throw new NotFoundException('Карта не найдена')
      if (fromCard.id === toCard.id) throw new BadRequestException('Нельзя перевести на ту же карту')
      if (fromCard.currency !== toCard.currency) {
        throw new BadRequestException('Перевод возможен только между картами в одной валюте')
      }
      if (fromCard.isBlocked) throw new BadRequestException('Карта-источник заблокирована')
      if (toCard.isBlocked) throw new BadRequestException('Карта-получатель заблокирована')
      if (amount > fromCard.balance) throw new BadRequestException('Недостаточно средств')

      const updatedFrom = await this.cardsService.update(fromCard.id, {
        balance: roundMoney(fromCard.balance - amount),
      })
      const updatedTo = await this.cardsService.update(toCard.id, {
        balance: roundMoney(toCard.balance + amount),
      })

      if (!updatedFrom || !updatedTo) throw new NotFoundException('Карта не найдена')

      const now = new Date()
      const date = now.toISOString().slice(0, 10)
      const createdAt = now.toISOString()

      const outgoing = await this.operationsService.create({
        cardId: updatedFrom.id,
        title: `Перевод на карту ${formatCardNumber(updatedTo.number)}`,
        amount: -amount,
        date,
        createdAt,
      })
      const incoming = await this.operationsService.create({
        cardId: updatedTo.id,
        title: `Перевод с карты ${formatCardNumber(updatedFrom.number)}`,
        amount,
        date,
        createdAt,
      })

      return {
        fromCard: updatedFrom,
        toCard: updatedTo,
        operations: [outgoing, incoming],
      }
    })
  }
}
