const CARD_NUMBER_DIGITS = 16

export function normalizeCardNumber(value: string): string {
  return value.replace(/\D/g, '')
}

export function formatCardNumber(number: string): string {
  return `**** ${number.slice(-4)}`
}

export function formatCardInput(value: string): string {
  const digits = normalizeCardNumber(value).slice(0, CARD_NUMBER_DIGITS)
  const groups = digits.match(/.{1,4}/g) ?? []
  const formatted = groups.join(' ')

  if (digits.length > 0 && digits.length < CARD_NUMBER_DIGITS && digits.length % 4 === 0) {
    return `${formatted} `
  }

  return formatted
}

export function removeDigitBeforeSpace(
  value: string,
  caret: number
): { value: string; caret: number } {
  if (caret === 0 || value[caret - 1] !== ' ') {
    return { value, caret }
  }

  const digitsBeforeCaret = normalizeCardNumber(value.slice(0, caret)).length
  if (digitsBeforeCaret === 0) {
    return { value, caret }
  }

  const digits = normalizeCardNumber(value)
  const remainingBeforeCaret = digits.slice(0, digitsBeforeCaret - 1)
  const nextDigits = remainingBeforeCaret + digits.slice(digitsBeforeCaret)

  return {
    value: formatCardInput(nextDigits),
    caret: formatCardInput(remainingBeforeCaret).length,
  }
}
