import { expect, test } from '@playwright/test'

const API_URL = 'http://127.0.0.1:3001/api'

test('400 explains what to fix', async ({ request }) => {
  const response = await request.post(`${API_URL}/cards`, {
    data: {
      number: '',
      balance: 'много',
      currency: '',
      isBlocked: 'да',
      expiry: '',
      type: 'Unknown',
    },
  })

  expect(response.status()).toBe(400)

  const body = await response.json()
  expect(body.error).toContain('Исправьте:')
  expect(body.error).toContain('Номер карты должен содержать 16 цифр')
  expect(body.error).toContain('Баланс должен быть числом')
})

test('500 reports the failed operation without technical details', async ({ request }) => {
  const response = await request.get(`${API_URL}/demo/internal-error`)

  expect(response.status()).toBe(500)

  const body = await response.json()
  expect(body.error).toContain('демонстрационный запрос')
  expect(body.error).not.toContain('InternalOperationError')
  expect(body.error).not.toContain('at ')
})
