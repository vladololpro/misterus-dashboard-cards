import { Module } from '@nestjs/common'
import { MongooseModule } from '@nestjs/mongoose'
import { Card, CardSchema } from './card.schema'
import { CardsController } from './cards.controller'
import { CardsService } from './cards.service'
import { Counter, CounterSchema } from '../shared/counter.schema'
import { SequenceService } from '../shared/sequence.service'

@Module({
  imports: [MongooseModule.forFeature([{ name: Card.name, schema: CardSchema }, { name: Counter.name, schema: CounterSchema }])],
  controllers: [CardsController],
  providers: [CardsService, SequenceService],
  exports: [CardsService, SequenceService],
})
export class CardsModule {}
