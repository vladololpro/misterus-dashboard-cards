import { Module } from '@nestjs/common'
import { MongooseModule } from '@nestjs/mongoose'
import { CardsModule } from '../cards/cards.module'
import { OperationsModule } from '../operations/operations.module'
import { FxModule } from '../fx/fx.module'
import { TransfersController } from './transfers.controller'
import { TransfersService } from './transfers.service'
import { Transfer, TransferSchema } from './transfer.schema'

@Module({
  imports: [
    CardsModule,
    OperationsModule,
    FxModule,
    MongooseModule.forFeature([{ name: Transfer.name, schema: TransferSchema }]),
  ],
  controllers: [TransfersController],
  providers: [TransfersService],
})
export class TransfersModule {}
