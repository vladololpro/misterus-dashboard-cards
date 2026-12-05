import { ChangeEvent, FormEvent, KeyboardEvent, useState } from 'react'
import { useCreateCardMutation } from '../shared/api/bankApiSlice'
import { getApiErrorMessage } from '../shared/api/errors'
import { DEMO_CARD } from '../shared/config/demoCard'
import {
  formatCardInput,
  normalizeCardNumber,
  removeDigitBeforeSpace,
} from '../shared/lib/formatCard'
import {
  formatExpiryInput,
  normalizeExpiry,
  removeExpiryDigit,
} from '../shared/lib/formatExpiry'
import type { MaskedInputEdit } from '../shared/lib/maskedInput'
import { Card } from '../shared/types'
import NoticeBanner from './NoticeBanner'

interface AddCardFormProps {
  cards: Card[]
  onClose: () => void
  onCreated: (card: Card) => void
}

type AddCardState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'error'; message: string }

function AddCardForm({ cards, onClose, onCreated }: AddCardFormProps) {
  const [number, setNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvv, setCvv] = useState('')
  const [state, setState] = useState<AddCardState>({ status: 'idle' })
  const [createCard] = useCreateCardMutation()

  const normalizedNumber = normalizeCardNumber(number)
  const normalizedCvv = cvv.replace(/\D/g, '').slice(0, 3)
  const isKnownCard =
    normalizedNumber === normalizeCardNumber(DEMO_CARD.number) &&
    normalizeExpiry(expiry) === normalizeExpiry(DEMO_CARD.expiry) &&
    normalizedCvv === DEMO_CARD.cvv

  const resetError = () => {
    if (state.status !== 'submitting') setState({ status: 'idle' })
  }

  const handleMaskedChange = (
    event: ChangeEvent<HTMLInputElement>,
    format: (value: string) => string,
    setValue: (value: string) => void
  ) => {
    setValue(format(event.target.value))
    resetError()
  }

  const handleMaskedKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    removeDigit: (value: string, caret: number) => MaskedInputEdit,
    setValue: (value: string) => void
  ) => {
    if (event.key !== 'Backspace') return

    const input = event.currentTarget
    const start = input.selectionStart
    const end = input.selectionEnd

    if (start === null || end === null || start !== end) return

    const result = removeDigit(input.value, start)
    if (result.value === input.value) return

    event.preventDefault()
    setValue(result.value)
    requestAnimationFrame(() => input.setSelectionRange(result.caret, result.caret))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!isKnownCard) {
      setState({
        status: 'error',
        message: 'Такой карты не существует. Проверьте номер, срок действия и cvv.',
      })
      return
    }

    if (cards.some((card) => normalizeCardNumber(card.number) === normalizedNumber)) {
      setState({ status: 'error', message: 'Эта карта уже добавлена.' })
      return
    }

    setState({ status: 'submitting' })

    try {
      const card = await createCard(DEMO_CARD).unwrap()
      setState({ status: 'idle' })
      onCreated(card)
    } catch (error: unknown) {
      setState({
        status: 'error',
        message: getApiErrorMessage(error, 'Не удалось добавить карту'),
      })
    }
  }

  const isSubmitting = state.status === 'submitting'

  return (
    <form className="add-card" onSubmit={handleSubmit}>
      <div className="add-card__header">
        <div>
          <h3 className="add-card__title">Новая карта</h3>
          <p className="add-card__subtitle">
            Укажите номер и срок действия — баланс, валюта и тип подтянутся автоматически
          </p>
        </div>
      </div>

      <div className="add-card__grid">
        <label className="add-card__field">
          <span className="add-card__label">Номер карты</span>
          <input
            className="add-card__input add-card__input--number"
            value={number}
            onChange={(event) => handleMaskedChange(event, formatCardInput, setNumber)}
            onKeyDown={(event) => handleMaskedKeyDown(event, removeDigitBeforeSpace, setNumber)}
            placeholder="4207 9876 5432 3456"
            inputMode="numeric"
            autoComplete="off"
            disabled={isSubmitting}
          />
        </label>

        <label className="add-card__field">
          <span className="add-card__label">Срок действия</span>
          <input
            className="add-card__input add-card__input--expiry"
            value={expiry}
            onChange={(event) => handleMaskedChange(event, formatExpiryInput, setExpiry)}
            onKeyDown={(event) => handleMaskedKeyDown(event, removeExpiryDigit, setExpiry)}
            placeholder="11/29"
            inputMode="numeric"
            autoComplete="off"
            disabled={isSubmitting}
          />
        </label>

        <label className="add-card__field">
          <span className="add-card__label">CVV</span>
          <input
            className="add-card__input add-card__input--cvv"
            value={cvv}
            onChange={(event) => { setCvv(event.target.value.replace(/\D/g, '').slice(0, 3)); resetError() }}
            placeholder="321"
            inputMode="numeric"
            autoComplete="off"
            maxLength={3}
            disabled={isSubmitting}
          />
        </label>
      </div>

      {isKnownCard && (
        <p className="add-card__hint">
          Карта найдена: {DEMO_CARD.type} · {DEMO_CARD.balance} {DEMO_CARD.currency} · до{' '}
          {DEMO_CARD.expiry}
        </p>
      )}

      {state.status === 'error' && (
        <NoticeBanner
          className="add-card__notice"
          message={state.message}
          onClose={() => setState({ status: 'idle' })}
        />
      )}

      <div className="add-card__actions">
        <button
          type="button"
          className="add-card__cancel"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Отмена
        </button>
        <button type="submit" className="add-card__submit" disabled={isSubmitting}>
          {isSubmitting ? 'Добавляем...' : 'Добавить карту'}
        </button>
      </div>
    </form>
  )
}

export default AddCardForm
