import { createApi } from '@reduxjs/toolkit/query/react'
import { BaseQueryFn } from '@reduxjs/toolkit/query'
import { isAxiosError } from 'axios'
import { apiClient } from './client'
import {
  Card,
  CardPayload,
  Operation,
  TransferConfirmPayload,
  TransferQuote,
  TransferQuotePayload,
  TransferResult,
} from '../types'
import { isCard, isCardArray, isOperation, isOperationArray, isTransferQuote, isTransferResult } from './guards'

interface AxiosQueryArgs {
  url: string
  method: string
  data?: unknown
}

interface AxiosErrorData {
  status?: number
  data?: unknown
}

const request = async <T,>({ url, method, data }: AxiosQueryArgs): Promise<T> => {
  const result = await apiClient.request<T>({ url, method, data })
  return result.data
}

const axiosBaseQuery = (): BaseQueryFn<AxiosQueryArgs, unknown, AxiosErrorData> => 
  async (args) => {
    try {
      const data = await request<unknown>(args)
      return { data }
    } catch (axiosError) {
      if (isAxiosError(axiosError)) {
        return {
          error: {
            status: axiosError.response?.status,
            data: axiosError.response?.data ?? axiosError.message,
          },
        }
      }

      return {
        error: {
          data: axiosError instanceof Error ? axiosError.message : 'Unknown error',
        },
      }
    }
  }

export const bankApiSlice = createApi({
  reducerPath: 'bankApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Card', 'Operation'],
  endpoints: (builder) => ({
    getCards: builder.query<Card[], void>({
      query: () => ({ url: '/api/cards', method: 'GET' }),
      transformResponse: (response: unknown) => {
        if (!isCardArray(response)) {
          throw new Error('Invalid response format for cards')
        }
        return response
      },
      providesTags: (result) => 
        result 
          ? [...result.map(({ id }) => ({ type: 'Card' as const, id })), { type: 'Card' as const, id: 'LIST' }]
          : [{ type: 'Card' as const, id: 'LIST' }],
    }),

    getCardById: builder.query<Card, number>({
      query: (cardId) => ({ url: `/api/cards/${cardId}`, method: 'GET' }),
      transformResponse: (response: unknown) => {
        if (!isCard(response)) {
          throw new Error('Invalid response format for card')
        }
        return response
      },
      providesTags: (_result, _error, cardId) => [{ type: 'Card' as const, id: cardId }],
    }),

    getOperations: builder.query<Operation[], void>({
      query: () => ({ url: '/api/operations', method: 'GET' }),
      transformResponse: (response: unknown) => {
        if (!isOperationArray(response)) {
          throw new Error('Invalid response format for operations')
        }
        return response
      },
      providesTags: (result) =>
        result
          ? [...result.map(({ id }) => ({ type: 'Operation' as const, id })), { type: 'Operation' as const, id: 'LIST' }]
          : [{ type: 'Operation' as const, id: 'LIST' }],
    }),

    getOperationById: builder.query<Operation, number>({
      query: (operationId) => ({ url: `/api/operations/${operationId}`, method: 'GET' }),
      transformResponse: (response: unknown) => {
        if (!isOperation(response)) {
          throw new Error('Invalid response format for operation')
        }
        return response
      },
      providesTags: (_result, _error, operationId) => [
        { type: 'Operation' as const, id: operationId },
      ],
    }),

    createCard: builder.mutation<Card, CardPayload>({
      query: (payload) => ({
        url: '/api/cards',
        method: 'POST',
        data: payload,
      }),
      transformResponse: (response: unknown) => {
        if (!isCard(response)) {
          throw new Error('Invalid response format for created card')
        }
        return response
      },
      invalidatesTags: [{ type: 'Card', id: 'LIST' }],
    }),

    toggleCardBlock: builder.mutation<Card, number>({
      query: (cardId) => ({
        url: `/api/cards/${cardId}/toggle-block`,
        method: 'POST',
      }),
      transformResponse: (response: unknown) => {
        if (!isCard(response)) {
          throw new Error('Invalid response format for updated card')
        }
        return response
      },
      invalidatesTags: (_result, _error, cardId) => [
        { type: 'Card', id: 'LIST' },
        { type: 'Card', id: cardId },
      ],
    }),

    quoteTransfer: builder.mutation<TransferQuote, TransferQuotePayload>({
      query: (payload) => ({
        url: '/api/transfers/quote',
        method: 'POST',
        data: payload,
      }),
      transformResponse: (response: unknown) => {
        if (!isTransferQuote(response)) {
          throw new Error('Invalid response format for transfer quote')
        }
        return response
      },
    }),

    confirmTransfer: builder.mutation<TransferResult, TransferConfirmPayload>({
      query: (payload) => ({
        url: '/api/transfers/confirm',
        method: 'POST',
        data: payload,
      }),
      transformResponse: (response: unknown) => {
        if (!isTransferResult(response)) {
          throw new Error('Invalid response format for transfer result')
        }
        return response
      },
      invalidatesTags: (_result, _error, payload) => [
        { type: 'Card', id: 'LIST' },
        { type: 'Card', id: payload.fromCardId },
        { type: 'Card', id: payload.toCardId },
        { type: 'Operation', id: 'LIST' },
      ],
    }),
  }),
})

export const {
  useGetCardsQuery,
  useGetCardByIdQuery,
  useGetOperationsQuery,
  useGetOperationByIdQuery,
  useCreateCardMutation,
  useToggleCardBlockMutation,
  useQuoteTransferMutation,
  useConfirmTransferMutation,
} = bankApiSlice