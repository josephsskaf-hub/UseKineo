// Lembretes D+1. A rota real atende um lote instantâneo, com relógio, banco e Resend em memória.
import assert from 'node:assert/strict'
import { format } from 'node:util'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const perfis = Array.from({ length: 14 }, (_, i) => ({ id: 'id-' + i, email: i + '@example.test' }))
const pedidos = [], marcados = [], logs = []
const log = (...args) => logs.push(format(...args))
const banco = { from: () => ({ update: dados => ({ eq: (_, id) => {
  if (dados.reminder_sent_at) marcados.push(id)
  return { error: null }
} }) }) }
let agora = 10000
const fetch = async (url, op) => {
  if (!url.startsWith('https://api.resend.com/')) return Response.json({ sent: 0, error: perfis[0].email })
  const [para] = JSON.parse(op.body).to
  const repetir = pedidos.at(-1)?.para === para
  pedidos.push({ para, corpo: op.body, quando: agora })
  if (para === perfis[12].email) throw new Error(para)
  const recusa = (para === perfis[9].email && !repetir) || para === perfis[10].email
  const status = recusa ? 429 : para === perfis[11].email ? 500 : 200
  return new Response(para, { status, headers: para === perfis[9].email ? { 'Retry-After': '2' } : {} })
}
const load = createOfflineLoader({
  env: { KINEO_LIFECYCLE_EMAILS_ENABLED: 'true', CRON_SECRET: 'x', RESEND_API_KEY: 'x', NEXT_PUBLIC_SUPABASE_URL: 'https://example.test', SUPABASE_SERVICE_ROLE_KEY: 'x' },
  globals: { fetch, console: { log, error: log, warn: log }, Date: class extends Date { static now() { return agora } }, setTimeout(f, ms) { agora += ms; f() } },
  mocks: {
    'next/server': { NextResponse: { json: body => body } },
    '@supabase/supabase-js': { createClient: () => banco },
    '@/lib/supabase/readAll': { readAll: async (_, { table }) => ({ data: table === 'profiles' ? perfis : [] }) },
    '@/lib/lifecycle/suppression': { loadLifecycleSuppression: async () => ({ isSuppressed: () => false }) },
    '@/lib/credits/regraDaConta2701': { regrasParaTexto: async () => () => 'filme' },
    '@/lib/emailSuppression': { emailFooterHtml: () => '', emailFooterText: () => '', unsubscribeHeaders: () => ({}) },
  },
})
const rota = load('app/api/cron/send-reminders/route.ts')
const { sent, failed } = await rota.GET({ headers: { get: () => 'Bearer x' } })
assert.deepEqual(pedidos.map(p => p.para), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 10, 10, 11, 12, 13].map(i => perfis[i].email))
for (const [i, p] of pedidos.entries()) {
  if (!i) continue
  const anterior = pedidos[i - 1], espera = p.quando - anterior.quando
  assert.ok(espera >= 125, 'até oito pedidos por segundo, inclusive após erro')
  if (p.para === anterior.para) {
    assert.ok(espera >= (p.para === perfis[9].email ? 2000 : 1000), 'esperou após o 429')
    assert.equal(p.corpo, anterior.corpo)
  }
}
assert.deepEqual([sent, failed], [11, 3])
assert.deepEqual(marcados, [...perfis.slice(0, 10), perfis[13]].map(p => p.id))
assert.doesNotMatch(logs.join(' '), /@example\.test/)
for (const p of perfis.slice(10, 13)) assert.ok(logs.some(l => l.includes(p.id)))
console.log('Lembretes · ritmo, 429, erro definitivo, marcação e privacidade OK')
