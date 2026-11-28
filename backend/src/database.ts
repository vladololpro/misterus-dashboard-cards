import type { MongoMemoryServer } from 'mongodb-memory-server'

let memoryServer: MongoMemoryServer | undefined

export const getDatabaseUri = async (): Promise<string> => {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI

  process.env.MONGOMS_START_TIMEOUT ??= '120000'
  const { MongoMemoryServer: Server } = await import('mongodb-memory-server')
  memoryServer = await Server.create()
  const uri = memoryServer.getUri('misterus')
  process.env.MONGODB_URI = uri
  return uri
}

export const stopDatabase = async (): Promise<void> => {
  if (!memoryServer) return
  await memoryServer.stop()
  memoryServer = undefined
}
