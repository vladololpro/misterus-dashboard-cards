import { digitsOnly, groupDigits, removeDigitBeforeSeparator } from '../maskedInput'

describe('maskedInput', () => {
  test('digitsOnly keeps only digits', () => {
    expect(digitsOnly('4a2/0 7-x')).toBe('4207')
  })

  test('groupDigits splits digits by group size', () => {
    expect(groupDigits('4207987654323456', 4)).toBe('4207 9876 5432 3456')
    expect(groupDigits('1129', 2)).toBe('11 29')
  })

  test('removeDigitBeforeSeparator removes digit before separator', () => {
    const result = removeDigitBeforeSeparator('4207 ', 5, ' ', (digits) =>
      groupDigits(digits, 4)
    )

    expect(result).toEqual({ value: '420', caret: 3 })
  })
})
