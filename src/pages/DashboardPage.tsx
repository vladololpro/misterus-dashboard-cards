import { useState } from 'react'
import { useSelector } from 'react-redux'
import CardList from '@components/CardList'
import BalanceWidget from '@components/BalanceWidget'
import OperationsList from '@components/OperationsList'
import FilterBar from '@components/FilterBar'
import NoticeBanner from '@components/NoticeBanner'
import CardDetails from '@components/CardDetails'
import AddCardForm from '@components/AddCardForm'
import QuickTransfer from '@components/QuickTransfer'
import { useActiveCard } from '../hooks/useActiveCard'
import { useBankData } from '../hooks/useBankData'
import { useGetCardByIdQuery, useToggleCardBlockMutation } from '@shared/api/bankApiSlice'
import { RootState } from '../app/store'
import { LoadingState } from '../shared/types'

function DashboardPage() {
  const [blockError, setBlockError] = useState<string | null>(null)
  const [addCardNotice, setAddCardNotice] = useState<string | null>(null)
  const [isAddCardOpen, setIsAddCardOpen] = useState(false)
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null)
  const filter = useSelector((state: RootState) => state.filter.value)

  const { cards, operations, isLoading, isError, refresh } = useBankData()
  const [toggleCardBlock] = useToggleCardBlockMutation()
  const { currentData: selectedCard } = useGetCardByIdQuery(selectedCardId ?? 0, {
    skip: selectedCardId === null,
  })

  const { activeCardId, setActiveCardId, activeCard, activeOperations } =
    useActiveCard(cards, operations, filter)

  async function handleToggleBlock(cardId: number) {
    setBlockError(null)
    try {
      await toggleCardBlock(cardId).unwrap()
    } catch (err) {
      console.error('Ошибка блокировки:', err)
      setBlockError('Не удалось изменить статус карты')
    }
  }

  const hasData = cards.length > 0

  const loadingState: LoadingState = isLoading
    ? { status: 'loading' }
    : isError
      ? { status: 'error', message: 'Не удалось загрузить данные. Проверьте соединение.' }
      : hasData
        ? { status: 'success' }
        : { status: 'idle' }

  if (loadingState.status === 'loading' && !hasData) {
    return (
      <div className="load-indicator" style={{ marginTop: '40px' }}>
        <span className="load-spinner"></span>
        <span>Идёт загрузка...</span>
      </div>
    )
  }

  if (loadingState.status === 'idle') {
    return <p className="load-empty">Карт пока нет. Нажмите «Обновить данные».</p>
  }

  return (
    <>
      {loadingState.status === 'error' && (
        <NoticeBanner
          className="notice-banner--page"
          message={loadingState.message}
          actionLabel="Повторить"
          onAction={refresh}
        />
      )}

      {blockError && (
        <NoticeBanner
          className="notice-banner--page"
          variant="warning"
          message={blockError}
          actionLabel="Понятно"
          onAction={() => setBlockError(null)}
        />
      )}

      {addCardNotice && (
        <NoticeBanner
          className="notice-banner--page"
          variant="success"
          message={addCardNotice}
          onClose={() => setAddCardNotice(null)}
        />
      )}

      {hasData && (
        <div>
          <div className="page-header">
            <h2>Мои карты</h2>
            <button
              type="button"
              className="add-card__toggle"
              onClick={() => setIsAddCardOpen((open) => !open)}
              aria-expanded={isAddCardOpen}
            >
              {isAddCardOpen ? 'Скрыть форму' : 'Добавить карту'}
            </button>
          </div>

          {isAddCardOpen && (
            <AddCardForm
              cards={cards}
              onClose={() => setIsAddCardOpen(false)}
              onCreated={(card) => {
                setIsAddCardOpen(false)
                setAddCardNotice(`Карта **** ${card.number.slice(-4)} добавлена`)
              }}
            />
          )}

          <CardList
            cards={cards}
            activeCardId={activeCardId}
            onSelectCard={setActiveCardId}
            onToggleBlock={handleToggleBlock}
            onShowDetails={(card) => setSelectedCardId(card.id)}
          />
          
          <BalanceWidget card={activeCard} />
          
          <FilterBar />
          
          <QuickTransfer cards={cards} activeCardId={activeCardId} />

          <OperationsList
            operations={activeOperations}
            currency={activeCard?.currency}
            cardNumber={activeCard?.number}
            filter={filter}
          />
        </div>
      )}

      {selectedCardId !== null && selectedCard && (
        <CardDetails
          card={selectedCard}
          onClose={() => setSelectedCardId(null)}
        />
      )}
    </>
  )
}

export default DashboardPage