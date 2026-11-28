import {
  CHART_CURRENCIES,
  FILTERS,
  isChartCurrency,
  isFilterValue,
  setChartCurrency,
  setFilter,
} from '../filterSlice'
import filterReducer from '../filterSlice'

describe('isFilterValue', () => {
  test.each(['all', 'income', 'expense'])('accepts %s', (value) => {
    expect(isFilterValue(value)).toBe(true)
  })

  test.each(['', 'ALL', 'unknown', null, undefined, 1, {}])('rejects %p', (value) => {
    expect(isFilterValue(value)).toBe(false)
  })
})

describe('isChartCurrency', () => {
  test.each(['₽', '$'])('accepts %s', (value) => {
    expect(isChartCurrency(value)).toBe(true)
  })

  test.each(['', 'rub', 'usd', null, undefined, 1, {}])('rejects %p', (value) => {
    expect(isChartCurrency(value)).toBe(false)
  })
})

describe('FILTERS', () => {
  test('contains all filter values with labels', () => {
    expect(FILTERS).toEqual([
      { value: 'all', label: 'Все' },
      { value: 'income', label: 'Доходы' },
      { value: 'expense', label: 'Расходы' },
    ])
  })
})

describe('CHART_CURRENCIES', () => {
  test('contains chart currencies with labels', () => {
    expect(CHART_CURRENCIES).toEqual([
      { value: '₽', label: 'Рубли ₽' },
      { value: '$', label: 'Доллары $' },
    ])
  })
})

describe('filterReducer', () => {
  test('updates the filter value', () => {
    expect(filterReducer({ value: 'all', chartCurrency: '₽' }, setFilter('income'))).toEqual({
      value: 'income',
      chartCurrency: '₽',
    })
  })

  test('updates the chart currency', () => {
    expect(filterReducer({ value: 'all', chartCurrency: '₽' }, setChartCurrency('$'))).toEqual({
      value: 'all',
      chartCurrency: '$',
    })
  })

  test('keeps state on an unknown action', () => {
    expect(filterReducer({ value: 'expense', chartCurrency: '$' }, { type: 'unknown' })).toEqual({
      value: 'expense',
      chartCurrency: '$',
    })
  })
})
