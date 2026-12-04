import { BadGatewayException, Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import axios from 'axios'

export interface FxRate {
  rate: number
  source: string
  fetchedAt: string
}

interface CachedRate extends FxRate {
  expiresAt: number
}

const CURRENCY_CODE_MAP: Record<string, string> = {
  '₽': 'RUB',
  RUB: 'RUB',
  'РУБ': 'RUB',
  '$': 'USD',
  USD: 'USD',
  '€': 'EUR',
  EUR: 'EUR',
}

const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000

const normalizeCurrencyCode = (currency: string): string => {
  const normalized = currency.trim().toUpperCase()
  return CURRENCY_CODE_MAP[currency.trim()] ?? CURRENCY_CODE_MAP[normalized] ?? normalized
}

@Injectable()
export class FxService {
  private readonly cache = new Map<string, CachedRate>()

  constructor(private readonly configService: ConfigService) {}

  async getRate(from: string, to: string): Promise<FxRate> {
    const base = normalizeCurrencyCode(from)
    const target = normalizeCurrencyCode(to)
    if (base === target) {
      return { rate: 1, source: 'identity', fetchedAt: new Date().toISOString() }
    }

    const key = `${base}->${target}`
    const now = Date.now()
    const cached = this.cache.get(key)
    if (cached && cached.expiresAt > now) {
      return { rate: cached.rate, source: cached.source, fetchedAt: cached.fetchedAt }
    }

    const apiUrl = this.configService.get<string>('FX_API_URL') ?? 'https://open.er-api.com/v6/latest'
    const apiKey = this.configService.get<string>('FX_API_KEY')
    const separator = apiUrl.includes('?') ? '&' : '?'
    const url = `${apiUrl.replace(/\/$/, '')}/${encodeURIComponent(base)}${apiKey ? `${separator}apikey=${encodeURIComponent(apiKey)}` : ''}`

    try {
      const response = await axios.get(url, { timeout: 7000 })
      const data = response.data as Record<string, unknown>
      const rates = (data.rates ?? data.conversion_rates ?? data.data) as Record<string, unknown> | undefined
      const rawRate = rates?.[target]
      const rate = typeof rawRate === 'number' ? rawRate : Number(rawRate)

      if (!Number.isFinite(rate) || rate <= 0) {
        throw new BadGatewayException('FX API вернул некорректный курс валют')
      }

      const result: FxRate = {
        rate,
        source: new URL(url).hostname,
        fetchedAt: new Date().toISOString(),
      }
      const ttlRaw = Number(this.configService.get<string>('FX_CACHE_TTL_MS') ?? DEFAULT_CACHE_TTL_MS)
      const ttlMs = Number.isFinite(ttlRaw) && ttlRaw > 0 ? ttlRaw : DEFAULT_CACHE_TTL_MS
      this.cache.set(key, { ...result, expiresAt: Date.now() + ttlMs })
      return result
    } catch (error) {
      if (error instanceof BadGatewayException) throw error
      throw new BadGatewayException('Не удалось получить курс валют. Попробуйте позже')
    }
  }
}
