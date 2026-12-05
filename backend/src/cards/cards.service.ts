import { Injectable } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { ClientSession, Model } from 'mongoose'
import { Card, CardDocument } from './card.schema'
import { CreateCardDto, PatchCardDto, ReplaceCardDto } from './dto/card.dto'
import { CardRecord, toCard } from '../shared/serialize'
import { runOperation } from '../common/internal-operation.error'
import { SequenceService } from '../shared/sequence.service'
import type { Card as CardResponse } from '../shared/types'

@Injectable()
export class CardsService {
  constructor(
    @InjectModel(Card.name) private readonly cardModel: Model<CardDocument>,
    private readonly sequenceService: SequenceService,
  ) {}

  async findAll(): Promise<CardResponse[]> {
    return runOperation('получение списка карт', async () => {
      const docs = await this.cardModel.find().sort({ id: 1 }).lean().exec()
      return docs.map((doc) => toCard(doc as CardRecord))
    })
  }

  async findOne(id: number, session?: ClientSession): Promise<CardResponse | null> {
    return runOperation('получение карты', async () => {
      const query = this.cardModel.findOne({ id })
      if (session) query.session(session)
      const doc = await query.lean().exec()
      return doc ? toCard(doc as CardRecord) : null
    })
  }

  async create(dto: CreateCardDto): Promise<CardResponse> {
    return runOperation('создание карты', async () => {
      const id = await this.sequenceService.next('cards')
      const doc = await this.cardModel.create({ id, ...dto })
      return toCard(doc.toObject() as CardRecord)
    })
  }

  async replace(id: number, dto: ReplaceCardDto): Promise<CardResponse | null> {
    return runOperation('замена карты', () => this.applyUpdate(id, dto))
  }

  async update(id: number, dto: PatchCardDto, session?: ClientSession): Promise<CardResponse | null> {
    return runOperation('изменение карты', () => this.applyUpdate(id, dto, session))
  }

  async toggleBlock(id: number): Promise<CardResponse | null> {
    return runOperation('изменение статуса карты', async () => {
      const card = await this.findOne(id)
      if (!card) return null
      return this.applyUpdate(id, { isBlocked: !card.isBlocked })
    })
  }

  private async applyUpdate(
    id: number,
    update: ReplaceCardDto | PatchCardDto,
    session?: ClientSession,
  ): Promise<CardResponse | null> {
    const query = this.cardModel.findOneAndUpdate(
      { id },
      { $set: { ...update } },
      { new: true, runValidators: true },
    )
    if (session) query.session(session)
    const doc = await query.lean().exec()
    return doc ? toCard(doc as CardRecord) : null
  }
}
