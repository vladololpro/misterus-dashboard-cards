import { digitsOnly, groupDigits, removeDigitBeforeSeparator } from './maskedInput'

const CARD_NUMBER_DIGITS = 16

export function normalizeCardNumber(value: string): string {
  return digitsOnly(value)
}

export function formatCardNumber(number: string): string {
  return `**** ${number.slice(-4)}`
}

export function formatCardInput(value: string): string {
  const digits = normalizeCardNumber(value).slice(0, CARD_NUMBER_DIGITS)
  const formatted = groupDigits(digits, 4)

  if (digits.length > 0 && digits.length < CARD_NUMBER_DIGITS && digits.length % 4 === 0) {
    return `${formatted} `
  }

  return formatted
}

export function removeDigitBeforeSpace(
  value: string,
  caret: number
): { value: string; caret: number } {
  return removeDigitBeforeSeparator(value, caret, ' ', formatCardInput)
}
