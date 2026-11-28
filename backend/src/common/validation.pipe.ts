import { BadRequestException, ValidationPipe } from '@nestjs/common'
import { ValidationError } from 'class-validator'

interface ValidationDetail {
  field: string
  message: string
}

export const validationExceptionFactory = (errors: ValidationError[]): BadRequestException => {
  const details: ValidationDetail[] = errors.map(({ property, constraints }) => {
    const entries = Object.entries(constraints ?? {})
    const preferred = entries.find(([key]) => key !== 'min' && key !== 'max') ?? entries[0]
    const message =
      preferred?.[0] === 'whitelistValidation'
        ? `Уберите неизвестное поле «${property}»`
        : (preferred?.[1] ?? 'Проверьте значение')

    return {
      field: property,
      message,
    }
  })

  return new BadRequestException({ error: 'Некорректные данные запроса', details })
}

export const createValidationPipe = (): ValidationPipe =>
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    exceptionFactory: validationExceptionFactory,
  })
