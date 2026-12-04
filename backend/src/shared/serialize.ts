import type { Card, Operation } from './types'

export type CardRecord = Card & { _id?: unknown; __v?: number }
export type OperationRecord = Operation & { _id?: unknown; __v?: number }

export const toCard = (record: CardRecord): Card => ({
  id: record.id,
  number: record.number,
  balance: record.balance,
  currency: record.currency,
  isBlocked: record.isBlocked,
  expiry: record.expiry,
  cvv: record.cvv,
  type: record.type,
})

export const toOperation = (record: OperationRecord): Operation => ({
  id: record.id,
  cardId: record.cardId,
  title: record.title,
  amount: record.amount,
  date: record.date,
  ...(record.createdAt ? { createdAt: record.createdAt } : {}),
  ...(record.transferId !== undefined ? { transferId: record.transferId } : {}),
  ...(record.currency ? { currency: record.currency } : {}),
})
