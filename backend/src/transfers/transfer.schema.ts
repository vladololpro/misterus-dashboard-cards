import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument } from 'mongoose'

export type TransferDocument = HydratedDocument<Transfer>

@Schema({
  collection: 'transfers',
  versionKey: false,
  toJSON: {
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      delete ret._id
      delete ret.__v
      return ret
    },
  },
})
export class Transfer {
  @Prop({ required: true, unique: true })
  id!: number

  @Prop({ required: true })
  fromCardId!: number

  @Prop({ required: true })
  toCardId!: number

  @Prop({ required: true })
  amountFrom!: number

  @Prop({ required: true })
  currencyFrom!: string

  @Prop({ required: true })
  amountTo!: number

  @Prop({ required: true })
  currencyTo!: string

  @Prop({ required: true })
  rate!: number

  @Prop({ required: true })
  rateSource!: string

  @Prop({ required: true, enum: ['processing', 'completed', 'failed'] })
  status!: 'processing' | 'completed' | 'failed'

  @Prop({ required: false })
  failureReason?: string

  @Prop({ required: true })
  createdAt!: string

  @Prop({ required: true })
  updatedAt!: string

  @Prop({ required: false })
  completedAt?: string

  @Prop({ type: [Number], required: true, default: [] })
  operationIds!: number[]
}

export const TransferSchema = SchemaFactory.createForClass(Transfer)
