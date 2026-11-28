import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { createValidationPipe } from './common/validation.pipe'
import { getDatabaseUri, stopDatabase } from './database'

async function bootstrap(): Promise<void> {
  process.env.MONGODB_URI = await getDatabaseUri()

  const app = await NestFactory.create(AppModule)
  app.enableCors()
  app.useGlobalPipes(createValidationPipe())

  const port = Number(process.env.PORT) || 3001
  await app.listen(port)
  console.log(`NestJS server on http://localhost:${port}`)

  const shutdown = async () => {
    await app.close()
    await stopDatabase()
    process.exit(0)
  }

  process.on('SIGINT', () => void shutdown())
  process.on('SIGTERM', () => void shutdown())
}

void bootstrap()
