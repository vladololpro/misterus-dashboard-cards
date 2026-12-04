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

export type FilterValue = 'all' | 'income' | 'expense'
export type ChartCurrency = '₽' | '$'

export type CardBalanceInfo = Pick<Card, 'balance' | 'currency' | 'isBlocked'>

export type LoadingState = 
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success' }
  | { status: 'error'; message: string }

export type CardWithStats = Card & { opsCount: number; total: number }

export type CardPayload = Omit<Card, 'id'>

export type NewOperation = Omit<Operation, 'id'>

export interface TransferQuotePayload {
  fromCardId: number
  toCardId: number
  amount: number
}

export interface TransferConfirmPayload extends TransferQuotePayload {
  quoteId: string
}

export interface TransferResult {
  transfer: Transfer
  fromCard: Card
  toCard: Card
  operations: Operation[]
}