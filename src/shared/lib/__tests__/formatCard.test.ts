import { formatCardInput, formatCardNumber, removeDigitBeforeSpace } from '../formatCard'

describe('formatCardNumber', () => {
  test('masks all digits except the last four', () => {
    expect(formatCardNumber('2200240012345678')).toBe('**** 5678')
  })

  test('handles a short value', () => {
    expect(formatCardNumber('123')).toBe('**** 123')
  })

  test('handles an empty value', () => {
    expect(formatCardNumber('')).toBe('**** ')
  })
})

describe('formatCardInput', () => {
  test('adds a space after every four digits', () => {
    expect(formatCardInput('4207')).toBe('4207 ')
    expect(formatCardInput('42079')).toBe('4207 9')
    expect(formatCardInput('42079876')).toBe('4207 9876 ')
    expect(formatCardInput('4207987654323456')).toBe('4207 9876 5432 3456')
  })

  test('removes non-digits and limits the number to 16 digits', () => {
    expect(formatCardInput('42a07-9876 5432 3456 99')).toBe('4207 9876 5432 3456')
  })
})

describe('removeDigitBeforeSpace', () => {
  test('removes the digit together with the preceding space', () => {
    expect(removeDigitBeforeSpace('4207 ', 5)).toEqual({ value: '420', caret: 3 })
    expect(removeDigitBeforeSpace('4207 9876 ', 10)).toEqual({ value: '4207 987', caret: 8 })
  })

  test('keeps the value when the caret is not after a space', () => {
    expect(removeDigitBeforeSpace('4207 9', 6)).toEqual({ value: '4207 9', caret: 6 })
    expect(removeDigitBeforeSpace('4207 ', 0)).toEqual({ value: '4207 ', caret: 0 })
  })
})
