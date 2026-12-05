import { Module } from '@nestjs/common'
import { MongooseModule } from '@nestjs/mongoose'
import { Operation, OperationSchema } from './operation.schema'
import { OperationsController } from './operations.controller'
import { OperationsService } from './operations.service'
import { Counter, CounterSchema } from '../shared/counter.schema'
import { SequenceService } from '../shared/sequence.service'

@Module({
  imports: [MongooseModule.forFeature([{ name: Operation.name, schema: OperationSchema }, { name: Counter.name, schema: CounterSchema }])],
  controllers: [OperationsController],
  providers: [OperationsService, SequenceService],
  exports: [OperationsService, SequenceService],
})
export class OperationsModule {}
