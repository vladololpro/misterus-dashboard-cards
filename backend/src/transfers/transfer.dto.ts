import { IsInt, IsNumber, Min } from 'class-validator'

export class TransferDto {
  @IsInt({ message: 'Укажите id карты-источника целым числом' })
  fromCardId!: number

  @IsInt({ message: 'Укажите id карты-получателя целым числом' })
  toCardId!: number

  @IsNumber({ allowNaN: false, allowInfinity: false }, { message: 'Сумма перевода должна быть числом' })
  @Min(0.01, { message: 'Укажите сумму перевода больше нуля' })
  amount!: number
}
