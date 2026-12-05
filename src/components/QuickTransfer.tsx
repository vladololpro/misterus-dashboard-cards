import { useEffect, useMemo, useState, ChangeEvent, FormEvent } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useConfirmTransferMutation, useQuoteTransferMutation } from '../shared/api/bankApiSlice'
import { getApiErrorMessage } from '../shared/api/errors'
import { formatCardNumber } from '../shared/lib/formatCard'
import { formatMoney } from '../shared/lib/formatMoney'
import { Card, TransferQuote } from '../shared/types'
import NoticeBanner from './NoticeBanner'

interface QuickTransferProps {
  cards: Card[]
  activeCardId: number | null
}

type TransferState =
  | { status: 'idle' }
  | { status: 'quoting' }
  | { status: 'confirming' }
  | { status: 'success'; message: string }
  | { status: 'error'; message: string }

function isQuoteExpired(quote: TransferQuote): boolean {
  const expiresAt = Date.parse(quote.expiresAt)
  return !Number.isFinite(expiresAt) || expiresAt <= Date.now()
}

const formatRate = (quote: TransferQuote): string => {
  const from = quote.currencyFrom
  const to = quote.currencyTo
  const isRubToUsd = (from === '₽' || from === 'RUB') && (to === '$' || to === 'USD')
  const isUsdToRub = (from === '$' || from === 'USD') && (to === '₽' || to === 'RUB')

  let left = `1 ${from}`
  let rightValue = quote.rate
  let rightCurrency = to

  if (isRubToUsd) {
    left = '1 $'
    rightValue = quote.rate > 0 ? 1 / quote.rate : 0
    rightCurrency = '₽'
  } else if (isUsdToRub) {
    left = '1 $'
    rightValue = quote.rate
    rightCurrency = '₽'
  }

  const rate = rightValue.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return `${left} = ${rate} ${rightCurrency}`
}

function QuickTransfer({ cards, activeCardId }: QuickTransferProps) {
  const [amount, setAmount] = useLocalStorage<string>('last_transfer_amount', '')
  const [targetCardId, setTargetCardId] = useLocalStorage<number | null>('last_transfer_target', null)
  const [quote, setQuote] = useState<TransferQuote | null>(null)
  const [transferState, setTransferState] = useState<TransferState>({ status: 'idle' })
  const [quoteTransfer] = useQuoteTransferMutation()
  const [confirmTransfer] = useConfirmTransferMutation()

  const activeCard = cards.find((card) => card.id === activeCardId)

  const availableTargets = useMemo(
    () =>
      cards.filter(
        (card) =>
          card.id !== activeCardId &&
          !card.isBlocked
      ),
    [cards, activeCardId]
  )

  const targetCard = availableTargets.find((card) => card.id === targetCardId)

  useEffect(() => {
    if (!activeCard) return

    if (availableTargets.length === 0) {
      if (targetCardId !== null) setTargetCardId(null)
      return
    }

    if (!availableTargets.some((card) => card.id === targetCardId)) {
      const firstAvailableTarget = availableTargets[0]
      setTargetCardId(firstAvailableTarget?.id ?? null)
    }
  }, [activeCard, availableTargets, targetCardId, setTargetCardId])

  useEffect(() => {
    if (transferState.status !== 'success') return

    const timer = window.setTimeout(() => {
      setTransferState({ status: 'idle' })
    }, 5000)

    return () => window.clearTimeout(timer)
  }, [transferState])

  useEffect(() => {
    if (!quote) return

    const expiresAt = Date.parse(quote.expiresAt)
    const delay = Number.isFinite(expiresAt) ? Math.max(0, expiresAt - Date.now()) : 0

    const timer = window.setTimeout(() => {
      setQuote((current) => current?.quoteId === quote.quoteId ? null : current)
      setTransferState((current) =>
        current.status === 'confirming' || current.status === 'success'
          ? current
          : { status: 'error', message: 'Срок действия курса истёк. Рассчитайте перевод заново' }
      )
    }, delay)

    return () => window.clearTimeout(timer)
  }, [quote])

  const resetStatus = () => {
    if (transferState.status !== 'quoting' && transferState.status !== 'confirming') {
      setTransferState({ status: 'idle' })
    }
  }

  const handleAmountChange = (e: ChangeEvent<HTMLInputElement>) => {
    setAmount(e.target.value)
    setQuote(null)
    resetStatus()
  }

  const handleTargetChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value
    setTargetCardId(value ? Number(value) : null)
    setQuote(null)
    resetStatus()
  }

  const parseAmount = (): number | null => {
    const normalizedAmount = amount.replace(',', '.').trim()
    const numericAmount = Number(normalizedAmount)
    if (!normalizedAmount || !Number.isFinite(numericAmount) || numericAmount <= 0) return null
    const rounded = Math.round(numericAmount * 100) / 100
    return rounded > 0 ? rounded : null
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!activeCard) {
      setTransferState({ status: 'error', message: 'Сначала выберите карту-источник' })
      return
    }

    if (activeCard.isBlocked) {
      setTransferState({ status: 'error', message: 'Карта-источник заблокирована' })
      return
    }

    if (!targetCard) {
      setTransferState({ status: 'error', message: 'Выберите карту для перевода' })
      return
    }

    const transferAmount = parseAmount()
    if (transferAmount === null) {
      setTransferState({ status: 'error', message: 'Введите корректную сумму больше нуля' })
      return
    }

    if (transferAmount > activeCard.balance) {
      setTransferState({ status: 'error', message: 'Недостаточно средств на карте' })
      return
    }

    if (
      quote &&
      quote.fromCardId === activeCard.id &&
      quote.toCardId === targetCard.id &&
      quote.amountFrom === transferAmount &&
      !isQuoteExpired(quote)
    ) {
      return
    }

    if (quote) setQuote(null)
    setTransferState({ status: 'quoting' })
    try {
      const nextQuote = await quoteTransfer({
        fromCardId: activeCard.id,
        toCardId: targetCard.id,
        amount: transferAmount,
      }).unwrap()
      setQuote(nextQuote)
      setTransferState({ status: 'idle' })
    } catch (error: unknown) {
      setQuote(null)
      setTransferState({
        status: 'error',
        message: getApiErrorMessage(error, 'Не удалось рассчитать перевод'),
      })
    }
  }

  const handleConfirm = async () => {
    if (!activeCard || !targetCard || !quote || transferState.status === 'confirming') return

    const transferAmount = parseAmount()
    const isSameQuote =
      transferAmount !== null &&
      quote.fromCardId === activeCard.id &&
      quote.toCardId === targetCard.id &&
      quote.amountFrom === transferAmount

    if (!isSameQuote) {
      setQuote(null)
      setTransferState({ status: 'error', message: 'Данные перевода изменились. Рассчитайте перевод заново' })
      return
    }

    if (isQuoteExpired(quote)) {
      setQuote(null)
      setTransferState({ status: 'error', message: 'Срок действия курса истёк. Рассчитайте перевод заново' })
      return
    }

    setTransferState({ status: 'confirming' })
    try {
      const result = await confirmTransfer({
        fromCardId: quote.fromCardId,
        toCardId: quote.toCardId,
        amount: quote.amountFrom,
        quoteId: quote.quoteId,
      }).unwrap()
      setAmount('')
      setQuote(null)
      setTransferState({
        status: 'success',
        message: `Перевод ${formatMoney(result.transfer.amountFrom, result.transfer.currencyFrom)} → ${formatMoney(result.transfer.amountTo, result.transfer.currencyTo)} выполнен`,
      })
    } catch (error: unknown) {
      setQuote(null)
      setTransferState({
        status: 'error',
        message: getApiErrorMessage(error, 'Не удалось подтвердить перевод. Рассчитайте перевод заново'),
      })
    }
  }

  if (!activeCard) return null

  const isBusy = transferState.status === 'quoting' || transferState.status === 'confirming'
  const canTransfer = availableTargets.length > 0 && !activeCard.isBlocked
  const parsedAmount = parseAmount()
  const hasActiveQuote = Boolean(
    quote &&
    targetCard &&
    parsedAmount !== null &&
    quote.fromCardId === activeCard.id &&
    quote.toCardId === targetCard.id &&
    quote.amountFrom === parsedAmount,
  )

  return (
    <form className="quick-transfer" onSubmit={handleSubmit}>
      <div className="quick-transfer__header">
        <div>
          <h3 className="quick-transfer__title">Быстрый перевод</h3>
          <p className="quick-transfer__subtitle">Между своими картами, с подтверждением и конвертацией валют</p>
        </div>
        <div className="quick-transfer__balance">
          <span className="quick-transfer__balance-label">Доступно</span>
          <strong className="quick-transfer__balance-value">
            {formatMoney(activeCard.balance, activeCard.currency)}
          </strong>
        </div>
      </div>

      <div className="quick-transfer__source">
        <span className="quick-transfer__source-label">С карты</span>
        <span className="quick-transfer__source-number">{formatCardNumber(activeCard.number)}</span>
      </div>

      <div className="quick-transfer__grid">
        <label className="quick-transfer__field">
          <span className="quick-transfer__label">Карта получателя</span>
          {availableTargets.length === 0 ? (
            <span className="quick-transfer__empty">Нет доступных карт для перевода</span>
          ) : (
            <>
              <div className="quick-transfer__select-wrap">
                <select
                  className="quick-transfer__select"
                  value={targetCardId ?? ''}
                  onChange={handleTargetChange}
                  disabled={isBusy}
                >
                  <option value="" disabled>Выберите карту</option>
                  {availableTargets.map((card) => (
                    <option key={card.id} value={card.id}>
                      {formatCardNumber(card.number)} — {formatMoney(card.balance, card.currency)}
                    </option>
                  ))}
                </select>
              </div>
              {targetCard && (
                <span className="quick-transfer__hint">
                  Баланс получателя: {formatMoney(targetCard.balance, targetCard.currency)}
                </span>
              )}
            </>
          )}
        </label>

        <label className="quick-transfer__field">
          <span className="quick-transfer__label">Сумма перевода</span>
          <input
            className="quick-transfer__input"
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={handleAmountChange}
            placeholder={`Например, 1500 ${activeCard.currency}`}
            disabled={isBusy || !canTransfer}
          />
          <span className="quick-transfer__hint">Можно указать копейки: 1500,50</span>
        </label>
      </div>

      {activeCard.isBlocked && (
        <NoticeBanner message="Карта-источник заблокирована. Разблокируйте её, чтобы выполнить перевод." />
      )}

      {transferState.status === 'error' && (
        <NoticeBanner
          message={transferState.message}
          onClose={() => setTransferState({ status: 'idle' })}
        />
      )}

      {transferState.status === 'success' && (
        <NoticeBanner
          variant="success"
          message={transferState.message}
          onClose={() => setTransferState({ status: 'idle' })}
        />
      )}

      {hasActiveQuote && quote && transferState.status !== 'success' && (
        <div className="quick-transfer__confirm" role="dialog" aria-modal="true" aria-label="Подтверждение перевода">
          <div className="quick-transfer__confirm-title">Подтвердите перевод</div>
          <div className="quick-transfer__confirm-row"><span>Спишется</span><strong>{formatMoney(quote.amountFrom, quote.currencyFrom)}</strong></div>
          <div className="quick-transfer__confirm-row"><span>Зачислится</span><strong>{formatMoney(quote.amountTo, quote.currencyTo)}</strong></div>
          <div className="quick-transfer__confirm-row"><span>Курс</span><strong>{formatRate(quote)}</strong></div>
          <div className="quick-transfer__actions">
            <button type="button" className="quick-transfer__cancel" onClick={() => setQuote(null)} disabled={isBusy}>Отмена</button>
            <button type="button" className="quick-transfer__submit" onClick={handleConfirm} disabled={isBusy}>
              {transferState.status === 'confirming' ? 'Подтверждаем...' : 'Подтвердить перевод'}
            </button>
          </div>
        </div>
      )}

      {!hasActiveQuote && (
        <div className="quick-transfer__actions">
          <button
            type="submit"
            className="quick-transfer__submit"
            disabled={isBusy || !canTransfer}
          >
            {transferState.status === 'quoting' ? 'Рассчитываем...' : 'Рассчитать перевод'}
          </button>
        </div>
      )}
    </form>
  )
}

export default QuickTransfer
