import { useState } from 'react'
import { formatMoney } from '@shared/lib/formatMoney'
import { Card } from '../shared/types'
import Modal from './Modal'

interface CardDetailsProps {
  card: Card | null
  onClose: () => void
}

function CardDetails({ card, onClose }: CardDetailsProps) {
  const [flipped, setFlipped] = useState(false)
  if (!card) return null

  let colorClass = ''
  if (card.type === 'Mir') colorClass = 'card-visual--mir'
  else if (card.type === 'Visa') colorClass = 'card-visual--visa'
  else if (card.type === 'MasterCard') colorClass = 'card-visual--mastercard'

  return (
    <Modal title="Информация о карте" onClose={onClose}>
      <div className="card-flip" onClick={() => setFlipped((v) => !v)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFlipped((v) => !v) } }} aria-label={flipped ? 'Показать лицевую сторону карты' : 'Показать оборотную сторону карты'}>
        <div className={`card-flip__inner ${flipped ? 'card-flip__inner--flipped' : ''}`}>
          <div className={`card-visual card-flip__face ${colorClass}`}>
            <div className="card-visual__top">
              <span className="card-visual__type">{card.type}</span>
              {card.isBlocked && <span className="card-visual__blocked">Заблокирована</span>}
            </div>
            <div className="card-visual__number">{card.number}</div>
            <div className="card-visual__bottom">
              <div>
                <span className="card-visual__label">Срок действия</span>
                <span className="card-visual__value">{card.expiry}</span>
              </div>
              <div>
                <span className="card-visual__label">Баланс</span>
                <span className="card-visual__value">{formatMoney(card.balance, card.currency)}</span>
              </div>
            </div>
          </div>

          <div className={`card-visual card-flip__face card-flip__face--back ${colorClass}`}>
            <div className="card-visual__stripe" />
            <div className="card-visual__cvv-row">
              <span className="card-visual__label">CVV</span>
              <span className="card-visual__cvv">{card.cvv}</span>
            </div>
          </div>
        </div>
      </div>
      <p className="card-flip__hint">Нажмите на карту, чтобы {flipped ? 'вернуться к лицевой стороне' : 'увидеть CVV'}</p>
    </Modal>
  )
}

export default CardDetails
