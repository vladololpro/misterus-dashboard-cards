import { Module } from '@nestjs/common'
import { MongooseModule } from '@nestjs/mongoose'
import { Card, CardSchema } from '../cards/card.schema'
import { Operation, OperationSchema } from '../operations/operation.schema'
import { SeedService } from './seed.service'

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Card.name, schema: CardSchema },
      { name: Operation.name, schema: OperationSchema },
    ]),
  ],
  providers: [SeedService],
})
export class SeedsModule {}
