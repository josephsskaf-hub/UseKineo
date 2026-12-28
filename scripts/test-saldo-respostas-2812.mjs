// A recusa e o aviso de estorno das rotas de mídia. Sem banco, rede ou saldo real.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let debit, returned, refunds = 0, paused = false, semSaldo = null, cobrancas = 0, gerou = 0, perfil = { data: { video_credits: 5 }, error: null }
const load = createOfflineLoader({
  env: { FAL_KEY: 'offline' },
  mocks: {
    crypto: { randomUUID: () => 'offline' },
    'next/server': { NextResponse: { json: (body, { status }) => ({ status, ...body }) } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: 'offline' } } }) } }) },
    '@/lib/credits/debit': { debitVideoCredits: async () => { cobrancas++; return debit } },
    '@/lib/credits/mediaBalance': { mediaBalanceRefusal: async () => semSaldo },
    '@/lib/credits/refund': { refundRenderCredits: async () => { refunds++; if (returned === null) throw Error('offline'); return returned } },
    '@/lib/safety/contentModeration': { moderateContent: async () => ({ ok: true, allowed: true }) },
    '@/lib/safety/moderationPolicy': {}, '@/lib/imageStore': {}, '@/lib/audioStore': {},
    '@/lib/internalAccounts': { contaDaCasaExata: () => false },
    '@/lib/serverEvents': { writeServerEvent: async () => {} },
    '@/lib/falAlert': { looksExhausted: () => paused, falErrorText: () => '', alertFalExhausted: async () => {} },
    '@fal-ai/client': { fal: { config() {}, subscribe: async () => { gerou++; throw Error('offline') } } },
  },
})
for (const path of ['images/generate', 'images/edit', 'images/upscale', 'audio/generate']) {
  const { POST } = load('app/api/' + path + '/route.ts')
  const call = () => POST({ json: async () => ({
    text: 'An orange kite.', prompt: 'An orange kite.', model: path.startsWith('audio') ? 'minimax' : 'dev',
    url: 'https://fal.media/mock.jpg', instruction: 'Make it blue.',
  }) })
  const before = refunds
  for (const error of [null, { message: 'debit service unavailable' }, { message: 'balance read failed' }]) {
    debit = { data: null, error }
    const result = await call()
    assert.equal(result.code, 'debit_failed', path + JSON.stringify(result))
    assert.equal(result.status, 503)
    assert.match(result.error, /try again/i)
  }
  debit = { data: null, error: { message: 'insufficient balance' } }
  const shortage = await call()
  assert.equal(shortage.status, 402)
  assert.equal(shortage.code, 'credits')
  assert.equal(refunds, before)
  debit = { data: 0, error: null }
  for (paused of path === 'images/generate' ? [false, true] : [false]) {
    for (returned of [0, null, 1]) {
      const count = refunds
      const failure = await call()
      assert.equal(refunds, count + 1)
      assert.equal(/refunded/i.test(failure.error), returned > 0, path)
      assert.notEqual(failure.code, 'credits')
    }
  }
  // SALDO-DA-MIDIA-2812 — sem saldo, a rota para antes de cobrar e de gerar.
  const cobradas = cobrancas, geradas = gerou
  semSaldo = { status: 402, body: { error: 'Not enough credits.', code: 'credits', balance: 0 } }
  const zerado = await call()
  semSaldo = null
  assert.equal(zerado.status, 402, path); assert.equal(zerado.code, 'credits')
  assert.equal(cobrancas, cobradas, path + ' cobrou de quem não tem saldo'); assert.equal(gerou, geradas, path + ' gerou de graça')
  console.log('OK', path)
}
// A leitura do saldo: falta, sobra, exato, sem leitura e sem chave.
const saldo = createOfflineLoader({ env: { NEXT_PUBLIC_SUPABASE_URL: 'https://x.test', SUPABASE_SERVICE_ROLE_KEY: 'offline' },
  mocks: { '@supabase/supabase-js': { createClient: () => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => { if (perfil === null) throw Error('offline'); return perfil } }) }) }) }) } } })('lib/credits/mediaBalance.ts').mediaBalanceRefusal
const pede = async (creditos, custo) => { perfil = { data: { video_credits: creditos }, error: null }; return saldo('a', custo) }
assert.equal((await pede(0, 1)).body.code, 'credits'); assert.equal((await pede(2, 3)).status, 402); assert.equal((await pede(2, 3)).body.balance, 2)
assert.equal(await pede(3, 3), null); assert.equal(await pede(40, 3), null)
for (const p of [null, { data: null, error: null }, { data: { video_credits: null }, error: null }, { data: null, error: { message: 'x' } }]) { perfil = p; assert.equal((await saldo('a', 1)).body.code, 'debit_failed') }
console.log('OK saldo lido antes de gerar')
