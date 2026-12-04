import type { MongoMemoryReplSet, MongoMemoryServer } from 'mongodb-memory-server'

let memoryServer: MongoMemoryServer | MongoMemoryReplSet | undefined

const isReplSet = (server: MongoMemoryServer | MongoMemoryReplSet): server is MongoMemoryReplSet =>
  'servers' in server

export const getDatabaseUri = async (): Promise<string> => {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI

  process.env.MONGOMS_START_TIMEOUT ??= '120000'
  const { MongoMemoryReplSet } = await import('mongodb-memory-server')
  memoryServer = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  })
  const uri = memoryServer.getUri('misterus')
  process.env.MONGODB_URI = uri
  return uri
}

export const stopDatabase = async (): Promise<void> => {
  if (!memoryServer) return
  await memoryServer.stop({ doCleanup: true, force: false })
  memoryServer = undefined
}

export const isInMemoryReplSet = (): boolean => Boolean(memoryServer && isReplSet(memoryServer))
