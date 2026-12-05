import { expect, test, type Locator } from '@playwright/test'

const API_URL = 'http://127.0.0.1:3001/api'

const ensureUnblocked = async (card: Locator) => {
  if (await card.getByText('Заблокирована').count()) {
    await card.getByRole('button', { name: 'Разблокировать' }).click()
    await expect(card.getByText('Заблокирована')).toHaveCount(0)
  }
}

test('выполняет перевод с подтверждением и конвертацией', async ({ page, request }) => {
  const [sourceBefore, targetBefore] = await Promise.all([
    request.get(`${API_URL}/cards/1`).then((r) => r.json()),
    request.get(`${API_URL}/cards/3`).then((r) => r.json()),
  ])

  await page.goto('/')
  const sourceCard = page.locator('.card-item').filter({ hasText: '**** 1234' })
  const targetCard = page.locator('.card-item').filter({ hasText: '**** 9012' })
  await ensureUnblocked(sourceCard)
  await ensureUnblocked(targetCard)

  await sourceCard.click()
  await page.locator('.quick-transfer__select').selectOption('3')
  await page.locator('.quick-transfer__input').fill('100')
  await page.getByRole('button', { name: 'Рассчитать перевод' }).click()

  const confirmDialog = page.getByRole('dialog', { name: 'Подтверждение перевода' })
  await expect(confirmDialog).toBeVisible()
  await expect(confirmDialog).toContainText('Спишется')
  await expect(confirmDialog).toContainText('Зачислится')
  await expect(confirmDialog).toContainText('1 $ = 100,00 ₽')

  await confirmDialog.getByRole('button', { name: 'Подтвердить перевод' }).click()
  await expect(page.locator('.notice-banner--success')).toContainText('выполнен')

  const sourceResponse = await request.get(`${API_URL}/cards/1`)
  const targetResponse = await request.get(`${API_URL}/cards/3`)
  expect((await sourceResponse.json()).balance).toBe(Number((sourceBefore.balance - 100).toFixed(2)))
  expect((await targetResponse.json()).balance).toBe(Number((targetBefore.balance + 1).toFixed(2)))
})
