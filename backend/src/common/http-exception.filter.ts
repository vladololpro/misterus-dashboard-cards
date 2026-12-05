import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common'
import { InternalOperationError } from './internal-operation.error'

interface HttpResponse {
  status: (code: number) => { json: (body: unknown) => void }
}

interface ValidationDetail {
  field?: unknown
  message?: unknown
}

const getErrorMessage = (payload: string | object): string => {
  if (typeof payload === 'string') return payload
  if (typeof payload !== 'object' || payload === null) return 'Ошибка запроса'

  const record = payload as Record<string, unknown>

  if (Array.isArray(record.details)) {
    const details = record.details
      .map((item) => {
        if (typeof item !== 'object' || item === null) return null
        const { field, message } = item as ValidationDetail
        if (typeof message !== 'string') return null
        return typeof field === 'string' && field.length ? `Поле «${field}»: ${message}` : message
      })
      .filter((item): item is string => item !== null)

    if (details.length) return `Исправьте: ${details.join('; ')}`
  }

  if (typeof record.message === 'string') return record.message

  if (Array.isArray(record.message)) {
    const messages = record.message.filter((item): item is string => typeof item === 'string')
    if (messages.length) return messages.join('. ')
  }

  return typeof record.error === 'string' ? record.error : 'Ошибка запроса'
}

@Catch()
export class ApiExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<HttpResponse>()

    if (exception instanceof HttpException) {
      response.status(exception.getStatus()).json({ error: getErrorMessage(exception.getResponse()) })
      return
    }

    const operation = exception instanceof InternalOperationError ? exception.operation : 'обработка запроса'
    const message = exception instanceof Error ? exception.message : String(exception)
    const cause = exception instanceof InternalOperationError && exception.cause instanceof Error
      ? exception.cause.stack ?? exception.cause.message
      : exception instanceof InternalOperationError
        ? String(exception.cause)
        : undefined
    console.error(`Internal error during ${operation}:`, message, cause ?? '')
    response.status(500).json({ error: `Внутренняя ошибка при выполнении операции «${operation}». Попробуйте позже.` })
  }
}
