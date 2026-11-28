import { BadRequestException, ParseIntPipe } from '@nestjs/common'

const createParseIdPipe = (entity: string): ParseIntPipe =>
  new ParseIntPipe({
    exceptionFactory: () =>
      new BadRequestException(`Исправьте: укажите целочисленный идентификатор ${entity}`),
  })

export const parseCardIdPipe = createParseIdPipe('карты')
export const parseOperationIdPipe = createParseIdPipe('операции')
