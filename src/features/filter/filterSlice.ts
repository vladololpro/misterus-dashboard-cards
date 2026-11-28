import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { ChartCurrency, FilterValue } from '../../shared/types'

export const FILTERS: ReadonlyArray<{ value: FilterValue; label: string }> = [
  { value: 'all', label: 'Все' },
  { value: 'income', label: 'Доходы' },
  { value: 'expense', label: 'Расходы' },
]

export const CHART_CURRENCIES: ReadonlyArray<{ value: ChartCurrency; label: string }> = [
  { value: '₽', label: 'Рубли ₽' },
  { value: '$', label: 'Доллары $' },
]

export const isFilterValue = (value: unknown): value is FilterValue =>
  typeof value === 'string' && FILTERS.some((filter) => filter.value === value)

export const isChartCurrency = (value: unknown): value is ChartCurrency =>
  typeof value === 'string' && CHART_CURRENCIES.some((currency) => currency.value === value)

interface FilterState {
  value: FilterValue
  chartCurrency: ChartCurrency
}

const getInitialFilter = (): FilterValue => {
  try {
    const saved = localStorage.getItem('app_filter')
    return isFilterValue(saved) ? saved : 'all'
  } catch {
    return 'all'
  }
}

const getInitialChartCurrency = (): ChartCurrency => {
  try {
    const saved = localStorage.getItem('app_chart_currency')
    return isChartCurrency(saved) ? saved : '₽'
  } catch {
    return '₽'
  }
}

const initialState: FilterState = {
  value: getInitialFilter(),
  chartCurrency: getInitialChartCurrency(),
}

const filterSlice = createSlice({
  name: 'filter',
  initialState,
  reducers: {
    setFilter: (state, action: PayloadAction<FilterValue>) => {
      state.value = action.payload
      try {
        localStorage.setItem('app_filter', action.payload)
      } catch (e) {
        console.error(e)
      }
    },
    setChartCurrency: (state, action: PayloadAction<ChartCurrency>) => {
      state.chartCurrency = action.payload
      try {
        localStorage.setItem('app_chart_currency', action.payload)
      } catch (e) {
        console.error(e)
      }
    },
  },
})

export const { setFilter, setChartCurrency } = filterSlice.actions
export default filterSlice.reducer
