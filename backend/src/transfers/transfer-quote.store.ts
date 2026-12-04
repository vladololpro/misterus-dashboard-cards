import { randomUUID } from 'node:crypto'

export interface StoredQuote {
  quoteId: string
  fromCardId: number
  toCardId: number
  amountFrom: number
  currencyFrom: string
  amountTo: number
  currencyTo: string
  rate: number
  rateSource: string
  expiresAt: string
}

const QUOTE_TTL_MS = 2 * 60 * 1000

export class TransferQuoteStore {
  private readonly quotes = new Map<string, StoredQuote>()

  create(input: Omit<StoredQuote, 'quoteId' | 'expiresAt'>): StoredQuote {
    this.cleanup()
    const quote: StoredQuote = {
      ...input,
      quoteId: randomUUID(),
      expiresAt: new Date(Date.now() + QUOTE_TTL_MS).toISOString(),
    }
    this.quotes.set(quote.quoteId, quote)
    return quote
  }

  get(quoteId: string): StoredQuote | null {
    this.cleanup()
    return this.quotes.get(quoteId) ?? null
  }

  consume(quoteId: string): StoredQuote | null {
    const quote = this.get(quoteId)
    if (quote) this.quotes.delete(quoteId)
    return quote
  }

  private cleanup(): void {
    const now = Date.now()
    for (const [id, quote] of this.quotes.entries()) {
      if (new Date(quote.expiresAt).getTime() <= now) this.quotes.delete(id)
    }
  }
}
