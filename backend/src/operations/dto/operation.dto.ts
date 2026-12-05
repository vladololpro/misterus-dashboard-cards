import { IsDateString, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, ValidateIf } from 'class-validator'

export class CreateOperationDto {
  @IsInt({ message: 'Укажите id карты целым числом' })
  cardId!: number

  @IsString({ message: 'Укажите название операции строкой' })
  @IsNotEmpty({ message: 'Укажите название операции' })
  title!: string

  @IsNumber({ allowNaN: false, allowInfinity: false }, { message: 'Сумма операции должна быть числом' })
  amount!: number

  @IsString({ message: 'Укажите дату операции строкой' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Дата операции должна быть в формате ГГГГ-ММ-ДД' })
  date!: string

  @IsDateString({}, { message: 'Время создания должно быть корректной датой ISO' })
  createdAt!: string

  @IsOptional()
  @IsInt({ message: 'Укажите id перевода целым числом' })
  transferId?: number

  @IsOptional()
  @IsString({ message: 'Укажите валюту операции строкой' })
  @IsNotEmpty({ message: 'Укажите валюту операции' })
  currency?: string
}

export class ReplaceOperationDto extends CreateOperationDto {}

export class PatchOperationDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt({ message: 'Укажите id карты целым числом' })
  cardId?: number

  @ValidateIf((_object, value) => value !== undefined)
  @IsString({ message: 'Укажите название операции строкой' })
  @IsNotEmpty({ message: 'Укажите название операции' })
  title?: string

  @ValidateIf((_object, value) => value !== undefined)
  @IsNumber({ allowNaN: false, allowInfinity: false }, { message: 'Сумма операции должна быть числом' })
  amount?: number

  @ValidateIf((_object, value) => value !== undefined)
  @IsString({ message: 'Укажите дату операции строкой' })
  @IsNotEmpty({ message: 'Укажите дату операции' })
  date?: string

  @ValidateIf((_object, value) => value !== undefined)
  @IsString({ message: 'Укажите время создания строкой' })
  @IsNotEmpty({ message: 'Укажите время создания операции' })
  createdAt?: string

  @ValidateIf((_object, value) => value !== undefined)
  @IsInt({ message: 'Укажите id перевода целым числом' })
  transferId?: number

  @ValidateIf((_object, value) => value !== undefined)
  @IsString({ message: 'Укажите валюту операции строкой' })
  @IsNotEmpty({ message: 'Укажите валюту операции' })
  currency?: string
}
