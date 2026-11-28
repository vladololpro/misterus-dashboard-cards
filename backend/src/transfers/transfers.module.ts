import { Module } from '@nestjs/common'
import { CardsModule } from '../cards/cards.module'
import { OperationsModule } from '../operations/operations.module'
import { TransfersController } from './transfers.controller'
import { TransfersService } from './transfers.service'

@Module({
  imports: [CardsModule, OperationsModule],
  controllers: [TransfersController],
  providers: [TransfersService],
})
export class TransfersModule {}
