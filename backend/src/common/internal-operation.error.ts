import { HttpException } from '@nestjs/common'

export class InternalOperationError extends Error {
  constructor(
    readonly operation: string,
    readonly cause?: unknown,
  ) {
    super(`Internal failure during ${operation}`)
    this.name = 'InternalOperationError'
  }
}

export const runOperation = async <T>(operation: string, action: () => Promise<T>): Promise<T> => {
  try {
    return await action()
  } catch (error) {
    if (error instanceof HttpException || error instanceof InternalOperationError) throw error
    throw new InternalOperationError(operation, error)
  }
}
