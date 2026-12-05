import { Card, Operation, Transfer, TransferQuote, TransferResult } from '../types'

const isRecord = (data: unknown): data is Record<string, unknown> =>
  typeof data === 'object' && data !== null

export const isCard = (data: unknown): data is Card =>
  isRecord(data) && isCardArray([data])

export const isOperation = (data: unknown): data is Operation =>
  isRecord(data) && isOperationArray([data])

export const isTransfer = (data: unknown): data is Transfer => {
  if (!isRecord(data)) return false
  const status = data.status
  return (
    typeof data.id === 'number' &&
    typeof data.fromCardId === 'number' &&
    typeof data.toCardId === 'number' &&
    typeof data.amountFrom === 'number' &&
    typeof data.currencyFrom === 'string' &&
    typeof data.amountTo === 'number' &&
    typeof data.currencyTo === 'string' &&
    typeof data.rate === 'number' &&
    typeof data.rateSource === 'string' &&
    (status === 'processing' || status === 'completed' || status === 'failed') &&
    (data.failureReason === undefined || typeof data.failureReason === 'string') &&
    typeof data.createdAt === 'string' &&
    typeof data.updatedAt === 'string' &&
    (data.completedAt === undefined || typeof data.completedAt === 'string') &&
    Array.isArray(data.operationIds) &&
    data.operationIds.every((id) => typeof id === 'number')
  )
}

export const isTransferQuote = (data: unknown): data is TransferQuote => {
  if (!isRecord(data)) return false
  return (
    typeof data.quoteId === 'string' &&
    typeof data.fromCardId === 'number' &&
    typeof data.toCardId === 'number' &&
    typeof data.amountFrom === 'number' &&
    typeof data.currencyFrom === 'string' &&
    typeof data.amountTo === 'number' &&
    typeof data.currencyTo === 'string' &&
    typeof data.rate === 'number' &&
    typeof data.rateSource === 'string' &&
    typeof data.expiresAt === 'string' &&
    Number.isFinite(Date.parse(data.expiresAt))
  )
}

export const isTransferResult = (data: unknown): data is TransferResult =>
  isRecord(data) &&
  isTransfer(data.transfer) &&
  isCard(data.fromCard) &&
  isCard(data.toCard) &&
  isOperationArray(data.operations)

export const isCardArray = (data: unknown): data is Card[] => {
  if (!Array.isArray(data)) return false
  return data.every(item => 
    isRecord(item) &&
    'id' in item && typeof item.id === 'number' &&
    'balance' in item && typeof item.balance === 'number' &&
    'number' in item && typeof item.number === 'string' &&
    'currency' in item && typeof item.currency === 'string' &&
    'isBlocked' in item && typeof item.isBlocked === 'boolean' &&
    'expiry' in item && typeof item.expiry === 'string' &&
    'cvv' in item && typeof item.cvv === 'string' &&
    'type' in item && typeof item.type === 'string' && ['Mir', 'Visa', 'MasterCard'].includes(item.type)
  )
}

export const isOperationArray = (data: unknown): data is Operation[] => {
  if (!Array.isArray(data)) return false
  return data.every(item => 
    isRecord(item) &&
    'id' in item && typeof item.id === 'number' &&
    'amount' in item && typeof item.amount === 'number' &&
    'title' in item && typeof item.title === 'string' &&
    'cardId' in item && typeof item.cardId === 'number' &&
    'date' in item && typeof item.date === 'string' &&
    (!('createdAt' in item) || typeof item.createdAt === 'string') &&
    (!('transferId' in item) || typeof item.transferId === 'number') &&
    (!('currency' in item) || typeof item.currency === 'string')
  )
}
