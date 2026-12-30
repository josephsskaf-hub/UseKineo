// Diagnostic: which await loses the review context on this runtime.
import { AsyncLocalStorage } from 'node:async_hooks'
import { createRequire } from 'node:module'
const { NextRequest, NextResponse } = createRequire(import.meta.url)('next/server')
const s = new AsyncLocalStorage(), log = (n) => console.log(n, s.getStore() !== undefined)
console.log(process.version, process.platform, process.execArgv.join(' '), process.env.NODE_OPTIONS || '')
await s.run({}, async () => {
  log('entrou'); await 0; log('await 0')
  const r = new NextRequest('https://plugin.usekineo.com/x', { method: 'POST', headers: { host: 'plugin.usekineo.com', 'content-type': 'application/json' }, body: '{"a":1}' })
  log('pedido'); await r.text(); log('text()')
  await import('node:fs/promises'); log('import()'); await new Promise(ok => setTimeout(ok, 5)); log('timer')
  await s.run({ b: 1 }, async () => { log('dentro'); const q = new NextRequest('https://plugin.usekineo.com/x', { method: 'POST', body: '{}' }); await q.text(); log('dentro text()'); await import('node:os'); log('dentro import()'); await NextResponse.json({}).json(); log('dentro json()') })
})
process.exit(1)
