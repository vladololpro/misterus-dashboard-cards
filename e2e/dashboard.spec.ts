import { expect, test, type Locator } from '@playwright/test'

const API_URL = 'http://127.0.0.1:3001/api'

const ensureUnblocked = async (card: Locator) => {
  if (await card.getByText('Заблокирована').count()) {
    await card.getByRole('button', { name: 'Разблокировать' }).click()
    await expect(card.getByText('Заблокирована')).toHaveCount(0)
  }
}

test('загружает карты и операции на главную страницу', async ({ page }) => {
  await page.goto('/')

  const firstCard = page.locator('.card-item').filter({ hasText: '**** 1234' })
  await expect(firstCard).toBeVisible()
  await expect(page.locator('.dashboard-operations').getByText('Пятёрочка')).toBeVisible()
  await expect(page.getByText('Быстрый перевод')).toBeVisible()
})

test('блокирует и разблокирует карту', async ({ page, request }) => {
  await page.goto('/')

  const firstCard = page.locator('.card-item').filter({ hasText: '**** 1234' })
  await ensureUnblocked(firstCard)

  await firstCard.getByRole('button', { name: 'Заблокировать' }).click()
  await expect(firstCard.getByText('Заблокирована')).toBeVisible()
  await expect(firstCard.getByRole('button', { name: 'Разблокировать' })).toBeVisible()

  const blockedResponse = await request.get(`${API_URL}/cards/1`)
  expect(blockedResponse.ok()).toBeTruthy()
  expect((await blockedResponse.json()).isBlocked).toBe(true)

  await firstCard.getByRole('button', { name: 'Разблокировать' }).click()
  await expect(firstCard.getByText('Заблокирована')).toHaveCount(0)
  await expect(firstCard.getByRole('button', { name: 'Заблокировать' })).toBeVisible()

  const unblockedResponse = await request.get(`${API_URL}/cards/1`)
  expect(unblockedResponse.ok()).toBeTruthy()
  expect((await unblockedResponse.json()).isBlocked).toBe(false)
})

test('выполняет перевод и показывает результат на странице', async ({ page, request }) => {
  const [sourceBefore, targetBefore] = await Promise.all([
    request.get(`${API_URL}/cards/1`).then((r) => r.json()),
    request.get(`${API_URL}/cards/2`).then((r) => r.json()),
  ])

  await page.goto('/')

  const sourceCard = page.locator('.card-item').filter({ hasText: '**** 1234' })
  const targetCard = page.locator('.card-item').filter({ hasText: '**** 5678' })
  await ensureUnblocked(sourceCard)
  await ensureUnblocked(targetCard)

  await sourceCard.click()
  await expect(page.locator('.quick-transfer__source-number')).toHaveText('**** 1234')

  await page.locator('.quick-transfer__select').selectOption('2')
  await page.locator('.quick-transfer__input').fill('100')
  await page.getByRole('button', { name: 'Рассчитать перевод' }).click()
  await page.getByRole('dialog', { name: 'Подтверждение перевода' }).getByRole('button', { name: 'Подтвердить перевод' }).click()

  const notice = page.locator('.notice-banner--success')
  await expect(notice).toContainText('выполнен')
  await expect(notice).toContainText(/100/)

  const newOperation = page
    .locator('.dashboard-operations li')
    .filter({ hasText: 'Перевод на карту **** 5678' })
    .first()
  await expect(newOperation).toBeVisible()
  await expect(newOperation).toContainText(/-100/)

  const sourceResponse = await request.get(`${API_URL}/cards/1`)
  const targetResponse = await request.get(`${API_URL}/cards/2`)
  const operationsResponse = await request.get(`${API_URL}/operations`)

  expect((await sourceResponse.json()).balance).toBe(Number((sourceBefore.balance - 100).toFixed(2)))
  expect((await targetResponse.json()).balance).toBe(Number((targetBefore.balance + 100).toFixed(2)))
  expect(await operationsResponse.json()).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ title: 'Перевод на карту **** 5678', amount: -100 }),
    ]),
  )
})

test('фильтрует историю по доходам и расходам', async ({ page }) => {
  await page.goto('/operations')

  const filters = page.locator('.filter-bar--compact')
  const amounts = page.locator('.history-item__amount')

  await filters.getByRole('button', { name: 'Доходы' }).click()
  const incomeAmounts = await amounts.allTextContents()
  expect(incomeAmounts.length).toBeGreaterThan(0)
  for (const amount of incomeAmounts) {
    expect(amount.trim().startsWith('+')).toBe(true)
  }

  await filters.getByRole('button', { name: 'Расходы' }).click()
  const expenseAmounts = await amounts.allTextContents()
  expect(expenseAmounts.length).toBeGreaterThan(0)
  for (const amount of expenseAmounts) {
    expect(amount.trim().startsWith('-')).toBe(true)
  }
})

test('открывает и закрывает детали операций и карты', async ({ page }) => {
  await page.goto('/operations')

  const dialog = page.getByRole('dialog', { name: 'Детали операции' })
  const firstOperation = page.locator('.history-item').first()

  await firstOperation.click()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Закрыть окно' }).click()
  await expect(dialog).toHaveCount(0)

  await firstOperation.click()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)

  await firstOperation.click()
  await expect(dialog).toBeVisible()
  await page.locator('.modal-overlay').click({ position: { x: 5, y: 5 } })
  await expect(dialog).toHaveCount(0)

  await page.goto('/')

  const cardDialog = page.getByRole('dialog', { name: 'Информация о карте' })
  await page
    .locator('.card-item')
    .first()
    .getByRole('button', { name: 'Подробнее' })
    .click()

  await expect(cardDialog).toBeVisible()
  await cardDialog.getByRole('button', { name: 'Закрыть окно' }).click()
  await expect(cardDialog).toHaveCount(0)
})

test('добавляет только заготовленную карту с автоформатированием номера, срока и CVV', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'Добавить карту' }).click()

  const numberInput = page.locator('.add-card__input--number')
  const expiryInput = page.locator('.add-card__input--expiry')
  const cvvInput = page.locator('.add-card__input--cvv')

  await numberInput.fill('4207')
  await expect(numberInput).toHaveValue('4207 ')

  await numberInput.press('Backspace')
  await expect(numberInput).toHaveValue('420')

  await expiryInput.fill('11')
  await expect(expiryInput).toHaveValue('11/')

  await expiryInput.press('Backspace')
  await expect(expiryInput).toHaveValue('1')

  await expiryInput.fill('1129')
  await expect(expiryInput).toHaveValue('11/29')

  await numberInput.fill('1111222233334444')
  await cvvInput.fill('321')
  await page.locator('.add-card__submit').click()
  await expect(page.locator('.add-card__notice')).toContainText('Такой карты не существует')
  await expect(page.locator('.card-item')).toHaveCount(3)

  await numberInput.fill('4207987654323456')
  await expect(numberInput).toHaveValue('4207 9876 5432 3456')
  await expiryInput.fill('01/30')
  await cvvInput.fill('321')
  await page.locator('.add-card__submit').click()
  await expect(page.locator('.add-card__notice')).toContainText('Такой карты не существует')

  await expiryInput.fill('11/29')
  await cvvInput.fill('000')
  await page.locator('.add-card__submit').click()
  await expect(page.locator('.add-card__notice')).toContainText('Такой карты не существует')

  await cvvInput.fill('321')
  await expect(page.locator('.add-card__hint')).toContainText('Visa')
  await page.locator('.add-card__submit').click()

  await expect(page.locator('.notice-banner--success')).toContainText('**** 3456 добавлена')
  await expect(page.locator('.card-item')).toHaveCount(4)
  await expect(page.locator('.card-item').filter({ hasText: '**** 3456' })).toBeVisible()
})

test('переключает валюту диаграмм', async ({ page }) => {
  await page.goto('/operations')

  await page.getByRole('button', { name: 'Доллары $' }).click()
  await expect(page.getByText('Нет данных о зачислениях.')).toBeVisible()
  await expect(page.locator('.chart-legend')).toHaveCount(1)
  await expect(page.locator('.chart-legend')).toContainText('Развлечения — 12 $')

  await page.getByRole('button', { name: 'Рубли ₽' }).click()
  await expect(page.locator('.chart-legend')).toHaveCount(2)
  await expect(page.locator('.chart-legend').first()).toContainText('₽')
  await expect(page.locator('.chart-legend').first()).not.toContainText('Развлечения')
  await expect(page.locator('.chart-legend').nth(1)).not.toContainText('Развлечения')
})

test('показывает страницу 404 для неизвестного маршрута', async ({ page }) => {
  await page.goto('/unknown-page')

  await expect(page.getByRole('heading', { name: '404' })).toBeVisible()
  await expect(page.getByText('Страница не найдена')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Вернуться на главную' })).toBeVisible()
})
