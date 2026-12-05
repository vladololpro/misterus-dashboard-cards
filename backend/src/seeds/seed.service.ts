import { Injectable, OnModuleInit } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { Card, CardDocument } from '../cards/card.schema'
import { Operation, OperationDocument } from '../operations/operation.schema'
import { Transfer, TransferDocument } from '../transfers/transfer.schema'
import { SequenceService } from '../shared/sequence.service'

const seedCards: Card[] = [
  { id: 1, number: '2202 1234 5678 1234', balance: 12500, currency: '₽', isBlocked: false, expiry: '12/28', cvv: '123', type: 'Mir' },
  { id: 2, number: '5469 8765 4321 5678', balance: 3200, currency: '₽', isBlocked: false, expiry: '05/27', cvv: '456', type: 'MasterCard' },
  { id: 3, number: '4276 9876 5432 9012', balance: 870, currency: '$', isBlocked: true, expiry: '09/26', cvv: '789', type: 'Visa' },
]

const seedOperations: Operation[] = [
  { id: 1, cardId: 1, title: 'Пятёрочка', amount: -640, date: '2026-10-12', createdAt: '2026-10-12T14:30:00Z' },
  { id: 2, cardId: 1, title: 'Зарплата', amount: 45000, date: '2026-10-10', createdAt: '2026-10-10T09:00:00Z' },
  { id: 3, cardId: 2, title: 'Кофейня', amount: -230, date: '2026-10-13', createdAt: '2026-10-13T12:15:00Z' },
  { id: 4, cardId: 3, title: 'Steam', amount: -12, date: '2026-10-11', createdAt: '2026-10-11T18:45:00Z' },
  { id: 5, cardId: 1, title: 'Перевод от Руслана', amount: 1500, date: '2026-10-14', createdAt: '2026-10-14T10:20:00Z' },
]

const legacyCvvById: Record<number, string> = {
  1: '123',
  2: '456',
  3: '789',
  4: '321',
}

const cvvForCard = (id: number): string => legacyCvvById[id] ?? String(((id * 37) % 900) + 100)

@Injectable()
export class SeedService implements OnModuleInit {
  constructor(
    @InjectModel(Card.name) private readonly cardModel: Model<CardDocument>,
    @InjectModel(Operation.name) private readonly operationModel: Model<OperationDocument>,
    @InjectModel(Transfer.name) private readonly transferModel: Model<TransferDocument>,
    private readonly sequenceService: SequenceService,
  ) {}

  async onModuleInit(): Promise<void> {
    const [cardsCount, operationsCount] = await Promise.all([
      this.cardModel.countDocuments().exec(),
      this.operationModel.countDocuments().exec(),
    ])

    if (cardsCount === 0) await this.cardModel.insertMany(seedCards)
    else await this.migrateMissingCvv()
    if (operationsCount === 0) await this.operationModel.insertMany(seedOperations)
    await this.syncSequences()
  }

  private async syncSequences(): Promise<void> {
    const [maxCard, maxOp, maxTransfer] = await Promise.all([
      this.cardModel.findOne().sort({ id: -1 }).select('id').lean().exec(),
      this.operationModel.findOne().sort({ id: -1 }).select('id').lean().exec(),
      this.transferModel.findOne().sort({ id: -1 }).select('id').lean().exec(),
    ])
    if (maxCard?.id) await this.sequenceService.ensureAtLeast('cards', Number(maxCard.id))
    if (maxOp?.id) await this.sequenceService.ensureAtLeast('operations', Number(maxOp.id))
    if (maxTransfer?.id) await this.sequenceService.ensureAtLeast('transfers', Number(maxTransfer.id))
  }

  private async migrateMissingCvv(): Promise<void> {
    const legacyCards = await this.cardModel
      .find({ $or: [{ cvv: { $exists: false } }, { cvv: null }, { cvv: '' }] })
      .select('id')
      .lean()
      .exec()

    for (const card of legacyCards) {
      await this.cardModel
        .updateOne({ id: card.id }, { $set: { cvv: cvvForCard(Number(card.id)) } })
        .exec()
    }
  }
}
