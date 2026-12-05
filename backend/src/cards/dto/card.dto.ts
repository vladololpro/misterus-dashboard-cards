import { IsBoolean, IsIn, IsNumber, IsString, Matches, Min, ValidateIf } from 'class-validator'

export class CreateCardDto {
  @IsString({ message: 'Укажите номер карты строкой' })
  @Matches(/^\d{4}(?: \d{4}){3}$/, { message: 'Номер карты должен содержать 16 цифр в формате 0000 0000 0000 0000' })
  number!: string

  @IsNumber({ allowNaN: false, allowInfinity: false }, { message: 'Баланс должен быть числом' })
  @Min(0, { message: 'Баланс не может быть отрицательным' })
  balance!: number

  @IsString({ message: 'Укажите валюту строкой' })
  @IsIn(['₽', '$', '€', 'RUB', 'USD', 'EUR'], { message: 'Валюта должна быть ₽, $, €, RUB, USD или EUR' })
  currency!: string

  @IsBoolean({ message: 'Статус блокировки должен быть true или false' })
  isBlocked!: boolean

  @IsString({ message: 'Укажите срок действия строкой' })
  @Matches(/^(0[1-9]|1[0-2])\/\d{2}$/, { message: 'Срок действия должен быть в формате ММ/ГГ' })
  expiry!: string

  @IsString({ message: 'Укажите CVV строкой' })
  @Matches(/^\d{3}$/, { message: 'CVV должен содержать 3 цифры' })
  cvv!: string

  @IsIn(['Mir', 'Visa', 'MasterCard'], { message: 'Тип карты должен быть Mir, Visa или MasterCard' })
  type!: 'Mir' | 'Visa' | 'MasterCard'
}

export class ReplaceCardDto extends CreateCardDto {}

export class PatchCardDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsString({ message: 'Укажите номер карты строкой' })
  @Matches(/^\d{4}(?: \d{4}){3}$/, { message: 'Номер карты должен содержать 16 цифр в формате 0000 0000 0000 0000' })
  number?: string

  @ValidateIf((_object, value) => value !== undefined)
  @IsNumber({ allowNaN: false, allowInfinity: false }, { message: 'Баланс должен быть числом' })
  @Min(0, { message: 'Баланс не может быть отрицательным' })
  balance?: number

  @ValidateIf((_object, value) => value !== undefined)
  @IsString({ message: 'Укажите валюту строкой' })
  @IsIn(['₽', '$', '€', 'RUB', 'USD', 'EUR'], { message: 'Валюта должна быть ₽, $, €, RUB, USD или EUR' })
  currency?: string

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean({ message: 'Статус блокировки должен быть true или false' })
  isBlocked?: boolean

  @ValidateIf((_object, value) => value !== undefined)
  @IsString({ message: 'Укажите срок действия строкой' })
  @Matches(/^(0[1-9]|1[0-2])\/\d{2}$/, { message: 'Срок действия должен быть в формате ММ/ГГ' })
  expiry?: string

  @ValidateIf((_object, value) => value !== undefined)
  @IsString({ message: 'Укажите CVV строкой' })
  @Matches(/^\d{3}$/, { message: 'CVV должен содержать 3 цифры' })
  cvv?: string

  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(['Mir', 'Visa', 'MasterCard'], { message: 'Тип карты должен быть Mir, Visa или MasterCard' })
  type?: 'Mir' | 'Visa' | 'MasterCard'
}
