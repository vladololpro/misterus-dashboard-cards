import { Injectable } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { Operation, OperationDocument } from './operation.schema'
import { CreateOperationDto, PatchOperationDto, ReplaceOperationDto } from './dto/operation.dto'
import { OperationRecord, toOperation } from '../shared/serialize'
import { runOperation } from '../common/internal-operation.error'
import type { Operation as OperationResponse } from '../shared/types'

@Injectable()
export class OperationsService {
  constructor(
    @InjectModel(Operation.name) private readonly operationModel: Model<OperationDocument>,
  ) {}

  async findAll(): Promise<OperationResponse[]> {
    return runOperation('получение списка операций', async () => {
      const docs = await this.operationModel.find().sort({ id: 1 }).lean().exec()
      return docs.map((doc) => toOperation(doc as OperationRecord))
    })
  }

  async findOne(id: number): Promise<OperationResponse | null> {
    return runOperation('получение операции', async () => {
      const doc = await this.operationModel.findOne({ id }).lean().exec()
      return doc ? toOperation(doc as OperationRecord) : null
    })
  }

  async create(dto: CreateOperationDto): Promise<OperationResponse> {
    return runOperation('создание операции', async () => {
      const last = await this.operationModel.findOne().sort({ id: -1 }).lean().exec()
      const doc = await this.operationModel.create({ id: last ? last.id + 1 : 1, ...dto })
      return toOperation(doc.toObject() as OperationRecord)
    })
  }

  async replace(id: number, dto: ReplaceOperationDto): Promise<OperationResponse | null> {
    return runOperation('замена операции', () => this.applyUpdate(id, dto))
  }

  async update(id: number, dto: PatchOperationDto): Promise<OperationResponse | null> {
    return runOperation('изменение операции', () => this.applyUpdate(id, dto))
  }

  private async applyUpdate(
    id: number,
    update: ReplaceOperationDto | PatchOperationDto,
  ): Promise<OperationResponse | null> {
    const doc = await this.operationModel
      .findOneAndUpdate({ id }, { $set: { ...update } }, { new: true, runValidators: true })
      .lean()
      .exec()
    return doc ? toOperation(doc as OperationRecord) : null
  }
}
