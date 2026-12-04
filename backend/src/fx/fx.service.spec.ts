import { BadGatewayException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import axios from 'axios'
import { FxService } from './fx.service'

jest.mock('axios')
const mockedAxios = axios as jest.Mocked<typeof axios>

describe('FxService', () => {
  const config = {
    get: jest.fn(),
  } as unknown as ConfigService

  beforeEach(() => {
    jest.clearAllMocks()
    ;(config.get as jest.Mock).mockImplementation((key: string) => {
      if (key === 'FX_API_URL') return 'https://fx.test/latest'
      return undefined
    })
  })

  it('returns identity rate for same currency', async () => {
    const service = new FxService(config)
    const result = await service.getRate('RUB', 'RUB')
    expect(result.rate).toBe(1)
    expect(result.source).toBe('identity')
  })

  it('parses external fx response', async () => {
    mockedAxios.get.mockResolvedValue({ data: { rates: { USD: 0.011 } } } as never)
    const service = new FxService(config)
    const result = await service.getRate('RUB', 'USD')
    expect(result.rate).toBe(0.011)
    expect(result.source).toBe('fx.test')
  })

  it('normalizes symbol currencies before requesting FX API', async () => {
    mockedAxios.get.mockResolvedValue({ data: { rates: { USD: 0.012077 } } } as never)
    const service = new FxService(config)

    const result = await service.getRate('₽', '$')

    expect(mockedAxios.get).toHaveBeenCalledWith('https://fx.test/latest/RUB', { timeout: 7000 })
    expect(result.rate).toBe(0.012077)
  })

  it('throws BadGatewayException on invalid response', async () => {
    mockedAxios.get.mockResolvedValue({ data: { rates: {} } } as never)
    const service = new FxService(config)
    await expect(service.getRate('RUB', 'USD')).rejects.toBeInstanceOf(BadGatewayException)
  })

  it('caches fx rate for TTL', async () => {
    mockedAxios.get.mockResolvedValue({ data: { rates: { USD: 0.011 } } } as never)
    ;(config.get as jest.Mock).mockImplementation((key: string) => {
      if (key === 'FX_API_URL') return 'https://fx.test/latest'
      if (key === 'FX_CACHE_TTL_MS') return '600000'
      return undefined
    })
    const service = new FxService(config)

    const first = await service.getRate('RUB', 'USD')
    const second = await service.getRate('RUB', 'USD')

    expect(first.rate).toBe(0.011)
    expect(second.rate).toBe(0.011)
    expect(mockedAxios.get).toHaveBeenCalledTimes(1)
  })
})
