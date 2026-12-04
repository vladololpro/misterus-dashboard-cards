import { Body, Controller, Post } from '@nestjs/common'
import { TransfersService } from './transfers.service'
import { ConfirmTransferDto, QuoteTransferDto, TransferDto } from './transfer.dto'
import type { TransferQuote, TransferResult } from '../shared/types'

@Controller('api/transfers')
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @Post('quote')
  quote(@Body() dto: QuoteTransferDto): Promise<TransferQuote> {
    return this.transfersService.quote(dto)
  }

  @Post('confirm')
  confirm(@Body() dto: ConfirmTransferDto): Promise<TransferResult> {
    return this.transfersService.confirm(dto)
  }

  @Post()
  transfer(@Body() dto: TransferDto): Promise<TransferResult> {
    return this.transfersService.transfer(dto)
  }
}
