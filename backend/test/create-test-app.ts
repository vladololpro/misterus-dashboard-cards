import 'reflect-metadata'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '../src/app.module'
import { createValidationPipe } from '../src/common/validation.pipe'

export interface TestContext {
  app: INestApplication
  close: () => Promise<void>
}

export const createTestApp = async (): Promise<TestContext> => {
  process.env.MONGOMS_START_TIMEOUT ??= '120000'
  const { MongoMemoryServer } = await import('mongodb-memory-server')
  const mongo = await MongoMemoryServer.create()
  process.env.MONGODB_URI = mongo.getUri('test')

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
  const app = moduleRef.createNestApplication()
  app.useGlobalPipes(createValidationPipe())
  await app.init()

  return {
    app,
    close: async () => {
      await app.close()
      await mongo.stop()
    },
  }
}
