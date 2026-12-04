import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, ValidateIf } from 'class-validator'

export class CreateOperationDto {
  @IsInt({ message: 'Укажите id карты целым числом' })
  cardId!: number

  @IsString({ message: 'Укажите название операции строкой' })
  @IsNotEmpty({ message: 'Укажите название операции' })
  title!: string

  @IsNumber({ allowNaN: false, allowInfinity: false }, { message: 'Сумма операции должна быть числом' })
  amount!: number

  @IsString({ message: 'Укажите дату операции строкой' })
  @IsNotEmpty({ message: 'Укажите дату операции' })
  date!: string

  @IsString({ message: 'Укажите время создания строкой' })
  @IsNotEmpty({ message: 'Укажите время создания операции' })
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
