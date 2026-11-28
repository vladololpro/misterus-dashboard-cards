import { digitsOnly } from './maskedInput'

const EXPIRY_DIGITS = 4

export function normalizeExpiry(value: string): string {
  return digitsOnly(value)
}

export function formatExpiryInput(value: string, addTrailingSlash = true): string {
  const digits = normalizeExpiry(value).slice(0, EXPIRY_DIGITS)

  if (digits.length > 2) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`
  }

  if (digits.length === 2 && addTrailingSlash) {
    return `${digits}/`
  }

  return digits
}

export function removeExpiryDigit(
  value: string,
  caret: number
): { value: string; caret: number } {
  if (caret === 0) {
    return { value, caret }
  }

  const digitsBeforeCaret = normalizeExpiry(value.slice(0, caret)).length
  if (digitsBeforeCaret === 0) {
    return { value, caret }
  }

  const digits = normalizeExpiry(value)
  const removeIndex = digitsBeforeCaret - 1
  const remainingBeforeCaret = digits.slice(0, removeIndex)
  const nextDigits = remainingBeforeCaret + digits.slice(removeIndex + 1)
  const atEnd = caret === value.length
  const keepTrailingSlash = !(atEnd && normalizeExpiry(nextDigits).length === 2)
  const nextValue = formatExpiryInput(nextDigits, keepTrailingSlash)

  return {
    value: nextValue,
    caret: atEnd ? nextValue.length : formatExpiryInput(remainingBeforeCaret, false).length,
  }
}
