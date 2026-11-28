import { Body, Controller, Post } from '@nestjs/common'
import { TransfersService } from './transfers.service'
import { TransferDto } from './transfer.dto'
import type { TransferResult } from '../shared/types'

@Controller('api/transfers')
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @Post()
  transfer(@Body() dto: TransferDto): Promise<TransferResult> {
    return this.transfersService.transfer(dto)
  }
}
