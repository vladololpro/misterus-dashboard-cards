export interface MaskedInputEdit {
  value: string
  caret: number
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

export function groupDigits(digits: string, groupSize: number): string {
  return digits.match(new RegExp(`.{1,${groupSize}}`, 'g'))?.join(' ') ?? digits
}

export function removeDigitBeforeSeparator(
  value: string,
  caret: number,
  separator: string,
  format: (digits: string) => string
): MaskedInputEdit {
  if (caret === 0 || value.slice(caret - separator.length, caret) !== separator) {
    return { value, caret }
  }

  const digitsBeforeCaret = digitsOnly(value.slice(0, caret)).length
  if (digitsBeforeCaret === 0) {
    return { value, caret }
  }

  const digits = digitsOnly(value)
  const remainingBeforeCaret = digits.slice(0, digitsBeforeCaret - 1)
  const nextDigits = remainingBeforeCaret + digits.slice(digitsBeforeCaret)

  return {
    value: format(nextDigits),
    caret: format(remainingBeforeCaret).length,
  }
}
