const http = require('node:http')
const port = Number(process.env.FX_MOCK_PORT) || 3002
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`)
  if (url.pathname.endsWith('/RUB')) {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ result: 'success', rates: { USD: 0.01, EUR: 0.009 } }))
    return
  }
  if (url.pathname.endsWith('/USD')) {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ result: 'success', rates: { RUB: 100, EUR: 0.9 } }))
    return
  }
  res.writeHead(404, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({ error: 'not found' }))
})
server.listen(port, '127.0.0.1', () => console.log(`FX mock on ${port}`))
