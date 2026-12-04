import { IsInt, IsNotEmpty, IsNumber, IsString, Min } from 'class-validator'

export class QuoteTransferDto {
  @IsInt({ message: 'Укажите id карты-источника целым числом' })
  fromCardId!: number

  @IsInt({ message: 'Укажите id карты-получателя целым числом' })
  toCardId!: number

  @IsNumber({ allowNaN: false, allowInfinity: false }, { message: 'Сумма перевода должна быть числом' })
  @Min(0.01, { message: 'Укажите сумму перевода больше нуля' })
  amount!: number
}

export class ConfirmTransferDto extends QuoteTransferDto {
  @IsString({ message: 'Укажите quoteId строкой' })
  @IsNotEmpty({ message: 'Укажите quoteId' })
  quoteId!: string
}

// Backward-compatible alias for older clients/tests
export class TransferDto extends QuoteTransferDto {}
