const { spawn } = require('node:child_process')
const fs = require('node:fs')
const net = require('node:net')
const os = require('node:os')
const path = require('node:path')

const projectRoot = path.resolve(__dirname, '..', '..')
const mongoPort = Number(process.env.MONGO_PORT) || 27017
const dbPath = fs.mkdtempSync(path.join(os.tmpdir(), 'misterus-mongo-'))

let mongoProcess
let serverProcess
let shuttingDown = false

const findMongod = (dir) => {
  if (!dir || !fs.existsSync(dir)) return null
  return fs.readdirSync(dir)
    .filter((name) => name.startsWith('mongod-'))
    .map((name) => path.join(dir, name))
    .find((file) => fs.statSync(file).isFile()) ?? null
}

const mongodBinary = [
  process.env.MONGOMS_SYSTEM_BINARY,
  path.join(projectRoot, 'node_modules/.cache/mongodb-memory-server'),
  path.join(os.homedir(), '.cache/mongodb-binaries'),
  path.join(projectRoot, 'mongodb-binaries'),
].map((value) => (fs.existsSync(value) && fs.statSync(value).isDirectory() ? findMongod(value) : value))
  .find((value) => value && fs.existsSync(value))

const waitForPort = (attempts = 60) => new Promise((resolve, reject) => {
  const socket = net.createConnection({ host: '127.0.0.1', port: mongoPort })

  socket.once('connect', () => {
    socket.end()
    resolve()
  })

  socket.once('error', () => {
    socket.destroy()
    if (attempts <= 1) reject(new Error(`MongoDB did not start on port ${mongoPort}`))
    else setTimeout(() => waitForPort(attempts - 1).then(resolve, reject), 200)
  })
})

const cleanup = () => {
  if (serverProcess && !serverProcess.killed) serverProcess.kill()
  if (mongoProcess && !mongoProcess.killed) mongoProcess.kill('SIGINT')
  try {
    fs.rmSync(dbPath, { recursive: true, force: true })
  } catch {
    process.stdout.write('')
  }
}

const stop = (code = 0) => {
  if (shuttingDown) return
  shuttingDown = true
  cleanup()
  process.exit(code)
}

const startServer = (uri) => {
  serverProcess = spawn(process.execPath, [path.join(projectRoot, 'backend/dist/server.cjs')], {
    stdio: 'inherit',
    env: { ...process.env, MONGODB_URI: uri },
  })
  serverProcess.on('exit', (code) => stop(code ?? 0))
  serverProcess.on('error', () => stop(1))
}

const start = async () => {
  if (process.env.MONGODB_URI) {
    startServer(process.env.MONGODB_URI)
    return
  }

  if (!mongodBinary) {
    startServer('')
    return
  }

  mongoProcess = spawn(mongodBinary, [
    '--dbpath', dbPath,
    '--port', String(mongoPort),
    '--bind_ip', '127.0.0.1',
    '--replSet', 'rs0',
    '--noauth',
  ], { stdio: ['ignore', 'ignore', 'inherit'] })
  mongoProcess.on('error', () => stop(1))

  await waitForPort()
  const { MongoClient } = require('mongodb')
  const client = new MongoClient(`mongodb://127.0.0.1:${mongoPort}/?directConnection=true`)
  await client.connect()
  try {
    await client.db('admin').command({ replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host: `127.0.0.1:${mongoPort}` }] } })
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    if (!msg.includes('already initialized')) throw error
  } finally {
    await client.close()
  }
  startServer(`mongodb://127.0.0.1:${mongoPort}/misterus?replicaSet=rs0&directConnection=true`)
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
void start().catch(() => stop(1))
