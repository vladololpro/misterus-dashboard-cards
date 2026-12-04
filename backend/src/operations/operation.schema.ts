import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument } from 'mongoose'

export type OperationDocument = HydratedDocument<Operation>

@Schema({
  collection: 'operations',
  versionKey: false,
  toJSON: {
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      delete ret._id
      delete ret.__v
      return ret
    },
  },
})
export class Operation {
  @Prop({ required: true, unique: true })
  id!: number

  @Prop({ required: true })
  cardId!: number

  @Prop({ required: true })
  title!: string

  @Prop({ required: true })
  amount!: number

  @Prop({ required: true })
  date!: string

  @Prop({ required: false })
  createdAt?: string

  @Prop({ required: false })
  transferId?: number

  @Prop({ required: false })
  currency?: string
}

export const OperationSchema = SchemaFactory.createForClass(Operation)
