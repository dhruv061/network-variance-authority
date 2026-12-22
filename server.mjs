import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { mkdirSync, readFileSync } from 'node:fs'
import { empty, normalizeInventory, validate } from './src/inventory.mjs'
import {readCloud} from './src/connector.mjs'
import { accessConfig, isAllowedHost, isAllowedOrigin } from './src/access.mjs'

process.umask(0o077)
const directory = process.env.NETSPACE_DATA || './data'
mkdirSync(directory, {recursive:true})
const database = new DatabaseSync(`${directory}/netspace.sqlite`)
database.exec('CREATE TABLE IF NOT EXISTS inventory (id INTEGER PRIMARY KEY CHECK (id=1), revision INTEGER NOT NULL, body TEXT NOT NULL)')
database.prepare('INSERT OR IGNORE INTO inventory VALUES (1,0,?)').run(JSON.stringify(empty))
const read = database.prepare('SELECT revision,body FROM inventory WHERE id=1')
const write = database.prepare('UPDATE inventory SET revision=revision+1, body=? WHERE id=1 AND revision=?')
const types = {js:'text/javascript', css:'text/css', html:'text/html', svg:'image/svg+xml', woff2:'font/woff2',woff:'font/woff'}
const access = accessConfig()
const server = createServer(async (request,response) => {
  const port = server.address().port
  const host = request.headers.host
  const send = (code, body) => {
    response.writeHead(code, {'Content-Type':'application/json'})
    response.end(JSON.stringify(body))
  }
  response.setHeader('Cache-Control','no-store')
  response.setHeader('X-Content-Type-Options','nosniff')
  response.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  if (!isAllowedHost(host, port, access)) return send(403,{error:'Local access only.'})
  const discovery = request.url === '/api/clouds/fetch'
  if (request.url === '/api/inventory' || discovery) {
    if (!discovery && request.method === 'GET') {
      const {revision,body} = read.get()
      const defaults = {pritunlServer:(process.env.NVA_PRITUNL_SERVER || '').trim()}
      return send(200,{revision,data:normalizeInventory(JSON.parse(body)),defaults})
    }
    if (request.method !== (discovery?'POST':'PUT') || !isAllowedOrigin(request.headers.origin, host, access) || request.headers['content-type'] !== 'application/json') return send(403,{error:'Use the local app for this action.'})
    try {
      const chunks = []
      let size = 0
      for await (const chunk of request) {
        size += chunk.length
        if (discovery && size>256) return send(413,{error:'Invalid provider request.'})
        if (size > 10000000) return send(413,{error:'Inventory exceeds 10 MB. Reduce logo sizes.'})
        chunks.push(chunk)
      }
      const payload = JSON.parse(Buffer.concat(chunks).toString())
      if (discovery) {
        const {clouds} = normalizeInventory(JSON.parse(read.get().body))
        if (!clouds.some(cloud=>cloud.id===payload.cloud && cloud.enabled)) return send(400,{error:'Choose an enabled cloud provider.'})
        const controller = new AbortController()
        response.on('close',()=>controller.abort())
        try { return send(200,{rows:await readCloud(payload.cloud,controller.signal)}) }
        catch (error) { return send(422,{error:error.message}) }
      }
      const {revision} = payload
      const data = normalizeInventory(payload.data)
      validate(data,JSON.parse(read.get().body))
      if (!Number.isSafeInteger(revision) || !write.run(JSON.stringify(data),revision).changes) return send(409,{error:'Another tab changed the inventory. Refresh before retrying.'})
      return send(200,{revision:revision+1})
    } catch (error) {
      return send(400,{error:error.message})
    }
  }
  const file = request.url === '/' ? 'index.html' : request.url.slice(1)
  if (request.method !== 'GET' || !/^[\w-]+\.(css|js|html|svg|woff2?)$/.test(file)) return send(404,{error:'Not found'})
  try {
    const body = readFileSync(`dist/${file}`)
    response.writeHead(200,{'Content-Type':types[file.split('.').pop()]})
    response.end(body)
  } catch { send(404,{error:'Not found'}) }
})
const bindAddress = process.argv.includes('--container') ? '0.0.0.0' : '127.0.0.1'
server.listen(Number(process.env.PORT || 4317),bindAddress,() => console.log(`NVA: http://127.0.0.1:${server.address().port}`))
