import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument } from 'mongoose'

export type CardDocument = HydratedDocument<Card>

@Schema({
  collection: 'cards',
  versionKey: false,
  toJSON: {
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      delete ret._id
      delete ret.__v
      return ret
    },
  },
})
export class Card {
  @Prop({ required: true, unique: true })
  id!: number

  @Prop({ required: true })
  number!: string

  @Prop({ required: true })
  balance!: number

  @Prop({ required: true })
  currency!: string

  @Prop({ required: true })
  isBlocked!: boolean

  @Prop({ required: true })
  expiry!: string

  @Prop({ required: true })
  cvv!: string

  @Prop({ required: true, enum: ['Mir', 'Visa', 'MasterCard'] })
  type!: 'Mir' | 'Visa' | 'MasterCard'
}

export const CardSchema = SchemaFactory.createForClass(Card)
