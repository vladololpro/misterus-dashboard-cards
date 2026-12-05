import request from 'supertest'
import { createTestApp, TestContext } from './create-test-app'

const cardPayload = {
  number: '1111 2222 3333 4444',
  balance: 500,
  currency: '₽',
  isBlocked: false,
  expiry: '01/30',
  cvv: '999',
  type: 'Mir',
}

const operationPayload = {
  cardId: 1,
  title: 'Тестовая операция',
  amount: -42,
  date: '2026-11-28',
  createdAt: '2026-11-28T10:00:00Z',
}

describe('ЛР9 API', () => {
  let context: TestContext

  beforeAll(async () => {
    context = await createTestApp()
  })

  afterAll(async () => {
    await context.close()
  })

  it('returns the seeded cards list', async () => {
    const response = await request(context.app.getHttpServer()).get('/api/cards').expect(200)

    expect(response.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 1,
          number: '2202 1234 5678 1234',
          balance: 12500,
          currency: '₽',
          isBlocked: false,
          expiry: '12/28',
          cvv: '123',
          type: 'Mir',
        }),
      ]),
    )
    expect(response.body[0]).not.toHaveProperty('_id')
    expect(response.body[0]).not.toHaveProperty('__v')
  })

  it('returns one card by id', async () => {
    const response = await request(context.app.getHttpServer()).get('/api/cards/2').expect(200)

    expect(response.body).toEqual(
      expect.objectContaining({ id: 2, number: '5469 8765 4321 5678', type: 'MasterCard' }),
    )
  })

  it('returns 404 for an unknown card', async () => {
    const response = await request(context.app.getHttpServer()).get('/api/cards/999').expect(404)

    expect(response.body).toEqual(expect.objectContaining({ error: 'Карта не найдена' }))
  })

  it('returns the seeded operations list and one operation by id', async () => {
    const list = await request(context.app.getHttpServer()).get('/api/operations').expect(200)
    const item = await request(context.app.getHttpServer()).get('/api/operations/1').expect(200)

    expect(list.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 1, title: 'Пятёрочка', amount: -640 })]),
    )
    expect(item.body).toEqual(
      expect.objectContaining({ id: 1, cardId: 1, title: 'Пятёрочка', amount: -640 }),
    )
  })

  it('returns 404 for an unknown operation', async () => {
    const response = await request(context.app.getHttpServer()).get('/api/operations/999').expect(404)

    expect(response.body).toEqual(expect.objectContaining({ error: 'Операция не найдена' }))
  })

  it('creates a card with POST and verifies it with GET', async () => {
    const created = await request(context.app.getHttpServer()).post('/api/cards').send(cardPayload).expect(201)
    const fetched = await request(context.app.getHttpServer()).get(`/api/cards/${created.body.id}`).expect(200)

    expect(fetched.body).toEqual(expect.objectContaining({ id: created.body.id, ...cardPayload }))
  })

  it('replaces all card fields with PUT and verifies it with GET', async () => {
    const created = await request(context.app.getHttpServer()).post('/api/cards').send(cardPayload).expect(201)
    const replacement = {
      number: '5555 6666 7777 8888',
      balance: 9000,
      currency: '$',
      isBlocked: true,
      expiry: '02/31',
      cvv: '555',
      type: 'Visa',
    }

    await request(context.app.getHttpServer()).put(`/api/cards/${created.body.id}`).send(replacement).expect(200)
    const fetched = await request(context.app.getHttpServer()).get(`/api/cards/${created.body.id}`).expect(200)

    expect(fetched.body).toEqual({ id: created.body.id, ...replacement })
  })

  it('changes only passed card fields with PATCH and verifies it with GET', async () => {
    const created = await request(context.app.getHttpServer()).post('/api/cards').send(cardPayload).expect(201)

    await request(context.app.getHttpServer())
      .patch(`/api/cards/${created.body.id}`)
      .send({ balance: 777, isBlocked: true })
      .expect(200)
    const fetched = await request(context.app.getHttpServer()).get(`/api/cards/${created.body.id}`).expect(200)

    expect(fetched.body).toEqual({
      id: created.body.id,
      ...cardPayload,
      balance: 777,
      isBlocked: true,
    })
  })

  it('creates an operation with POST and verifies it with GET', async () => {
    const created = await request(context.app.getHttpServer()).post('/api/operations').send(operationPayload).expect(201)
    const fetched = await request(context.app.getHttpServer()).get(`/api/operations/${created.body.id}`).expect(200)

    expect(fetched.body).toEqual(expect.objectContaining({ id: created.body.id, ...operationPayload }))
  })

  it('replaces all operation fields with PUT and verifies it with GET', async () => {
    const created = await request(context.app.getHttpServer()).post('/api/operations').send(operationPayload).expect(201)
    const replacement = {
      cardId: 2,
      title: 'Новая операция',
      amount: 120,
      date: '2026-11-29',
      createdAt: '2026-11-29T08:30:00Z',
    }

    await request(context.app.getHttpServer())
      .put(`/api/operations/${created.body.id}`)
      .send(replacement)
      .expect(200)
    const fetched = await request(context.app.getHttpServer()).get(`/api/operations/${created.body.id}`).expect(200)

    expect(fetched.body).toEqual({ id: created.body.id, ...replacement })
  })

  it('changes only passed operation fields with PATCH and verifies it with GET', async () => {
    const created = await request(context.app.getHttpServer()).post('/api/operations').send(operationPayload).expect(201)

    await request(context.app.getHttpServer())
      .patch(`/api/operations/${created.body.id}`)
      .send({ title: 'Изменённая операция', amount: -100 })
      .expect(200)
    const fetched = await request(context.app.getHttpServer()).get(`/api/operations/${created.body.id}`).expect(200)

    expect(fetched.body).toEqual({
      id: created.body.id,
      ...operationPayload,
      title: 'Изменённая операция',
      amount: -100,
    })
  })

  it('returns an actionable 400 for invalid card data', async () => {
    const response = await request(context.app.getHttpServer())
      .post('/api/cards')
      .send({ number: '', balance: 'много', currency: '', isBlocked: 'да', expiry: '', type: 'Unknown' })
      .expect(400)

    expect(response.body).toEqual({ error: expect.stringContaining('Исправьте:') })
    expect(response.body.error).toContain('Поле «number»')
    expect(response.body.error).toContain('Номер карты должен содержать 16 цифр')
    expect(response.body.error).toContain('Баланс должен быть числом')
  })

  it('returns an actionable 400 for non-numeric ids', async () => {
    const card = await request(context.app.getHttpServer()).get('/api/cards/abc').expect(400)
    const operation = await request(context.app.getHttpServer()).get('/api/operations/abc').expect(400)

    expect(card.body.error).toContain('Исправьте: укажите целочисленный идентификатор карты')
    expect(operation.body.error).toContain('Исправьте: укажите целочисленный идентификатор операции')
  })

  it('rejects unknown and null patch fields with 400', async () => {
    const created = await request(context.app.getHttpServer()).post('/api/cards').send(cardPayload).expect(201)

    const unknown = await request(context.app.getHttpServer())
      .patch(`/api/cards/${created.body.id}`)
      .send({ balancee: 1 })
      .expect(400)
    const nullValue = await request(context.app.getHttpServer())
      .patch(`/api/cards/${created.body.id}`)
      .send({ balance: null })
      .expect(400)

    expect(unknown.body.error).toContain('Уберите неизвестное поле «balancee»')
    expect(nullValue.body.error).toContain('Поле «balance»')
    expect(nullValue.body.error).toContain('Баланс должен быть числом')
  })

  it('returns a safe 400 from the demo endpoint', async () => {
    const response = await request(context.app.getHttpServer()).get('/api/demo/bad-request').expect(400)

    expect(response.body).toEqual({
      error: 'Исправьте: передайте корректное тело запроса',
    })
  })

  it('returns an operation-aware 500 without technical details', async () => {
    const response = await request(context.app.getHttpServer()).get('/api/demo/internal-error').expect(500)

    expect(response.body).toEqual({ error: expect.stringContaining('демонстрационный запрос') })
    expect(response.body.error).not.toContain('InternalOperationError')
    expect(response.body.error).not.toContain('at ')
  })
})
