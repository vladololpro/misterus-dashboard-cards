import { formatExpiryInput, removeExpiryDigit } from '../formatExpiry'

describe('formatExpiryInput', () => {
  test('adds a slash after two digits', () => {
    expect(formatExpiryInput('11')).toBe('11/')
    expect(formatExpiryInput('112')).toBe('11/2')
    expect(formatExpiryInput('1129')).toBe('11/29')
  })

  test('removes non-digits and limits the expiry to four digits', () => {
    expect(formatExpiryInput('1a1/2 9/88')).toBe('11/29')
  })

  test('can omit the trailing slash after deleting a digit', () => {
    expect(formatExpiryInput('11', false)).toBe('11')
  })
})

describe('removeExpiryDigit', () => {
  test('removes the slash and the digit before it', () => {
    expect(removeExpiryDigit('11/', 3)).toEqual({ value: '1', caret: 1 })
    expect(removeExpiryDigit('11/29', 3)).toEqual({ value: '12/9', caret: 1 })
  })

  test('removes year digits without leaving a trailing slash', () => {
    expect(removeExpiryDigit('11/29', 5)).toEqual({ value: '11/2', caret: 4 })
    expect(removeExpiryDigit('11/2', 4)).toEqual({ value: '11', caret: 2 })
  })

  test('keeps the value when the caret is at the start', () => {
    expect(removeExpiryDigit('11/29', 0)).toEqual({ value: '11/29', caret: 0 })
  })
})
