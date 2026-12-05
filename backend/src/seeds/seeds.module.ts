import { Module } from '@nestjs/common'
import { MongooseModule } from '@nestjs/mongoose'
import { Card, CardSchema } from '../cards/card.schema'
import { Operation, OperationSchema } from '../operations/operation.schema'
import { Transfer, TransferSchema } from '../transfers/transfer.schema'
import { Counter, CounterSchema } from '../shared/counter.schema'
import { SequenceService } from '../shared/sequence.service'
import { SeedService } from './seed.service'

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Card.name, schema: CardSchema },
      { name: Operation.name, schema: OperationSchema },
      { name: Transfer.name, schema: TransferSchema },
      { name: Counter.name, schema: CounterSchema },
    ]),
  ],
  providers: [SeedService, SequenceService],
})
export class SeedsModule {}
