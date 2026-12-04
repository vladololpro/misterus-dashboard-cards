export interface Card {
  id: number
  number: string
  balance: number
  currency: string
  isBlocked: boolean
  expiry: string
  cvv: string
  type: 'Mir' | 'Visa' | 'MasterCard'
}

export type TransferStatus = 'processing' | 'completed' | 'failed'

export interface Operation {
  id: number
  cardId: number
  title: string
  amount: number
  date: string
  createdAt?: string
  transferId?: number
  currency?: string
}

export interface Transfer {
  id: number
  fromCardId: number
  toCardId: number
  amountFrom: number
  currencyFrom: string
  amountTo: number
  currencyTo: string
  rate: number
  rateSource: string
  status: TransferStatus
  failureReason?: string
  createdAt: string
  updatedAt: string
  completedAt?: string
  operationIds: number[]
}

export interface TransferQuote {
  quoteId: string
  fromCardId: number
  toCardId: number
  amountFrom: number
  currencyFrom: string
  amountTo: number
  currencyTo: string
  rate: number
  rateSource: string
  expiresAt: string
}

export interface TransferResult {
  transfer: Transfer
  fromCard: Card
  toCard: Card
  operations: Operation[]
}
