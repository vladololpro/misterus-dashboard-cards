import type { Card, Operation, TransferQuote, TransferResult } from '@shared/types'
import {
  isCard,
  isCardArray,
  isOperation,
  isOperationArray,
  isTransfer,
  isTransferQuote,
  isTransferResult,
} from '../guards'

const validCard: Card = {
  id: 1,
  number: '2200000000000001',
  balance: 1000,
  currency: '₽',
  isBlocked: false,
  expiry: '12/29',
  cvv: '123',
  type: 'Mir',
}

const validOperation: Operation = {
  id: 1,
  cardId: 1,
  title: 'Покупка в магазине',
  amount: -100,
  date: '2026-10-01',
}

const validQuote: TransferQuote = {
  quoteId: 'quote-1',
  fromCardId: 1,
  toCardId: 2,
  amountFrom: 500,
  currencyFrom: '₽',
  amountTo: 5.5,
  currencyTo: '$',
  rate: 0.011,
  rateSource: 'open.er-api.com',
  expiresAt: '2026-12-02T12:00:00.000Z',
}

const validTransferResult: TransferResult = {
  transfer: {
    id: 1,
    fromCardId: 1,
    toCardId: 2,
    amountFrom: 500,
    currencyFrom: '₽',
    amountTo: 5.5,
    currencyTo: '$',
    rate: 0.011,
    rateSource: 'open.er-api.com',
    status: 'completed',
    createdAt: '2026-12-02T11:59:00.000Z',
    updatedAt: '2026-12-02T11:59:00.000Z',
    completedAt: '2026-12-02T11:59:00.000Z',
    operationIds: [11, 12],
  },
  fromCard: validCard,
  toCard: { ...validCard, id: 2, currency: '$' },
  operations: [validOperation, { ...validOperation, id: 2, cardId: 2, transferId: 1, currency: '$' }],
}

describe('isCardArray', () => {
  test('accepts an empty array', () => {
    expect(isCardArray([])).toBe(true)
  })

  test('accepts valid cards', () => {
    expect(isCardArray([validCard, { ...validCard, id: 2, type: 'Visa' }])).toBe(true)
  })

  test('rejects non-arrays', () => {
    expect(isCardArray(null)).toBe(false)
    expect(isCardArray({})).toBe(false)
    expect(isCardArray(validCard)).toBe(false)
  })

  test.each([
    ['missing id', { ...validCard, id: undefined }],
    ['string balance', { ...validCard, balance: '100' }],
    ['string isBlocked', { ...validCard, isBlocked: 'false' }],
    ['unknown type', { ...validCard, type: 'PayPal' }],
    ['null item', null],
  ])('rejects %s', (_label, value) => {
    expect(isCardArray([value])).toBe(false)
  })
})

describe('isOperationArray', () => {
  test('accepts an empty array', () => {
    expect(isOperationArray([])).toBe(true)
  })

  test('accepts valid operations with and without createdAt', () => {
    expect(
      isOperationArray([validOperation, { ...validOperation, id: 2, createdAt: '2026-10-01T10:00:00Z' }])
    ).toBe(true)
  })

  test('rejects non-arrays', () => {
    expect(isOperationArray(null)).toBe(false)
    expect(isOperationArray({})).toBe(false)
    expect(isOperationArray(validOperation)).toBe(false)
  })

  test.each([
    ['string amount', { ...validOperation, amount: '-100' }],
    ['numeric createdAt', { ...validOperation, createdAt: 123 }],
    ['missing date', { ...validOperation, date: undefined }],
    ['missing cardId', { ...validOperation, cardId: undefined }],
    ['null item', null],
  ])('rejects %s', (_label, value) => {
    expect(isOperationArray([value])).toBe(false)
  })
})

describe('single-item guards', () => {
  test('isCard accepts a valid card and rejects invalid data', () => {
    expect(isCard(validCard)).toBe(true)
    expect(isCard(null)).toBe(false)
    expect(isCard({ ...validCard, type: 'PayPal' })).toBe(false)
  })

  test('isOperation accepts a valid operation and rejects invalid data', () => {
    expect(isOperation(validOperation)).toBe(true)
    expect(isOperation(null)).toBe(false)
    expect(isOperation({ ...validOperation, amount: '-100' })).toBe(false)
  })
})

describe('transfer guards', () => {
  test('accepts a valid quote and transfer result', () => {
    expect(isTransferQuote(validQuote)).toBe(true)
    expect(isTransfer(validTransferResult.transfer)).toBe(true)
    expect(isTransferResult(validTransferResult)).toBe(true)
  })

  test('rejects malformed transfer payloads', () => {
    expect(isTransferQuote({ ...validQuote, quoteId: undefined })).toBe(false)
    expect(isTransferQuote({ ...validQuote, expiresAt: 'not-a-date' })).toBe(false)
    expect(isTransfer({ ...validTransferResult.transfer, status: 'unknown' })).toBe(false)
    expect(isTransferResult({ ...validTransferResult, operations: {} })).toBe(false)
    expect(isTransferResult({ ...validTransferResult, fromCard: null })).toBe(false)
  })
})
