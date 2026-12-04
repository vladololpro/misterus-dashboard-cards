import request from 'supertest'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import { AppModule } from '../app.module'
import { createValidationPipe } from '../common/validation.pipe'
import { FxService } from '../fx/fx.service'

describe('Transfers API', () => {
  let app: INestApplication
  let mongo: MongoMemoryReplSet
  const fxService = { getRate: jest.fn() }

  beforeAll(async () => {
    process.env.MONGOMS_START_TIMEOUT ??= '120000'
    mongo = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } })
    process.env.MONGODB_URI = mongo.getUri('test')

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(FxService)
      .useValue(fxService)
      .compile()
    app = moduleRef.createNestApplication()
    app.useGlobalPipes(createValidationPipe())
    await app.init()
  })

  afterAll(async () => {
    await app.close()
    await mongo.stop({ doCleanup: true, force: false })
  })

  beforeEach(() => {
    fxService.getRate.mockReset()
  })

  it('quotes and confirms cross-currency transfer', async () => {
    fxService.getRate.mockResolvedValue({ rate: 0.01, source: 'mock-fx', fetchedAt: new Date().toISOString() })
    await request(app.getHttpServer()).post('/api/cards/3/toggle-block').expect(201)
    const card3 = await request(app.getHttpServer()).get('/api/cards/3').expect(200)
    expect(card3.body.isBlocked).toBe(false)

    const quote = await request(app.getHttpServer())
      .post('/api/transfers/quote')
      .send({ fromCardId: 1, toCardId: 3, amount: 100 })
      .expect(201)

    expect(quote.body).toEqual(expect.objectContaining({
      fromCardId: 1,
      toCardId: 3,
      amountFrom: 100,
      currencyFrom: '₽',
      amountTo: 1,
      currencyTo: '$',
      rate: 0.01,
    }))

    const confirmed = await request(app.getHttpServer())
      .post('/api/transfers/confirm')
      .send({ fromCardId: 1, toCardId: 3, amount: 100, quoteId: quote.body.quoteId })
      .expect(201)

    expect(confirmed.body.transfer).toEqual(expect.objectContaining({ status: 'completed', amountTo: 1 }))
    expect(confirmed.body.fromCard.balance).toBe(12400)
    expect(confirmed.body.toCard.balance).toBe(871)
    expect(confirmed.body.operations).toHaveLength(2)
  })

  it('returns 400 for insufficient funds', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/transfers/quote')
      .send({ fromCardId: 2, toCardId: 1, amount: 50000 })
      .expect(400)

    expect(response.body.error).toContain('Недостаточно средств')
  })
})
