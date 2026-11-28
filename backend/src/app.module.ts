import { Module } from '@nestjs/common'
import { APP_FILTER } from '@nestjs/core'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { MongooseModule } from '@nestjs/mongoose'
import { ApiExceptionsFilter } from './common/http-exception.filter'
import { CardsModule } from './cards/cards.module'
import { OperationsModule } from './operations/operations.module'
import { SeedsModule } from './seeds/seeds.module'
import { TransfersModule } from './transfers/transfers.module'
import { DemoModule } from './demo/demo.module'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI') ?? 'mongodb://127.0.0.1:27017/misterus',
      }),
    }),
    CardsModule,
    OperationsModule,
    TransfersModule,
    DemoModule,
    SeedsModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: ApiExceptionsFilter }],
})
export class AppModule {}
