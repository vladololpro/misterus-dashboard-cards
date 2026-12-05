import { BadRequestException } from '@nestjs/common'
import { TransfersService } from './transfers.service'

describe('TransfersService', () => {
  const cardsService = {
    findOne: jest.fn(),
    update: jest.fn(),
  }
  const operationsService = {
    create: jest.fn(),
  }
  const fxService = {
    getRate: jest.fn(),
  }
  const sequenceService = {
    next: jest.fn(),
  }
  const transferModel = {
    create: jest.fn(),
    updateOne: jest.fn(),
    findOne: jest.fn(),
  }
  const session = {
    withTransaction: jest.fn(async (fn: () => Promise<void>) => fn()),
    endSession: jest.fn(),
  }
  const connection = {
    startSession: jest.fn(async () => session),
  }

  let service: TransfersService

  beforeEach(() => {
    jest.clearAllMocks()
    service = new TransfersService(
      cardsService as never,
      operationsService as never,
      fxService as never,
      sequenceService as never,
      transferModel as never,
      connection as never,
    )
    transferModel.findOne.mockReturnValue({ sort: () => ({ session: () => ({ lean: () => ({ exec: async () => ({ id: 10 }) }) }) }) })
    transferModel.create.mockResolvedValue([{ id: 11 }])
    transferModel.updateOne.mockResolvedValue({ ok: 1 })
  })

  it('quotes same-currency transfer with rate 1', async () => {
    cardsService.findOne.mockImplementation(async (id: number) => {
      if (id === 1) return { id: 1, number: '1111', balance: 1000, currency: '₽', isBlocked: false, expiry: '12/29', type: 'Mir' }
      return { id: 2, number: '2222', balance: 100, currency: '₽', isBlocked: false, expiry: '12/29', type: 'Visa' }
    })

    const quote = await service.quote({ fromCardId: 1, toCardId: 2, amount: 100 })

    expect(quote.rate).toBe(1)
    expect(quote.amountTo).toBe(100)
    expect(quote.currencyFrom).toBe('₽')
    expect(fxService.getRate).not.toHaveBeenCalled()
  })

  it('rejects transfer when source card has insufficient funds', async () => {
    cardsService.findOne.mockImplementation(async (id: number) => {
      if (id === 1) return { id: 1, number: '1111', balance: 50, currency: '₽', isBlocked: false, expiry: '12/29', type: 'Mir' }
      return { id: 2, number: '2222', balance: 100, currency: '₽', isBlocked: false, expiry: '12/29', type: 'Visa' }
    })

    await expect(service.quote({ fromCardId: 1, toCardId: 2, amount: 100 })).rejects.toBeInstanceOf(BadRequestException)
  })

  it('quotes cross-currency transfer using fx service', async () => {
    cardsService.findOne.mockImplementation(async (id: number) => {
      if (id === 1) return { id: 1, number: '1111', balance: 1000, currency: '₽', isBlocked: false, expiry: '12/29', type: 'Mir' }
      return { id: 2, number: '2222', balance: 100, currency: '$', isBlocked: false, expiry: '12/29', type: 'Visa' }
    })
    fxService.getRate.mockResolvedValue({ rate: 0.01, source: 'open.er-api.com', fetchedAt: new Date().toISOString() })

    const quote = await service.quote({ fromCardId: 1, toCardId: 2, amount: 1000 })

    expect(fxService.getRate).toHaveBeenCalledWith('₽', '$')
    expect(quote.amountTo).toBe(10)
    expect(quote.rateSource).toBe('open.er-api.com')
  })
})
