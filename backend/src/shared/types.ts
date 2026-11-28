export interface Card {
  id: number
  number: string
  balance: number
  currency: string
  isBlocked: boolean
  expiry: string
  type: 'Mir' | 'Visa' | 'MasterCard'
}

export interface Operation {
  id: number
  cardId: number
  title: string
  amount: number
  date: string
  createdAt?: string
}

export interface TransferResult {
  fromCard: Card
  toCard: Card
  operations: Operation[]
}
