// JANEIRO-50-3012 — a rota da casa que deixa o cupom de janeiro pronto antes da virada: a rota de verdade, com a Stripe e o login de mentira.
// Uso: node scripts/test-cupom-de-janeiro-3012.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROTA = 'app/api/admin/cupom-de-janeiro/route.ts', CUPOM = 'lib/billing/monthlyFirstMonthCoupon.ts', REGRA = 'lib/billing/monthlyFirstMonthOffer.ts'
const VIRA = Date.parse('2027-01-01T05:00:00.000Z'), ACABA = Date.parse('2027-02-01T05:00:00.000Z'), HOJE = Date.parse('2026-12-31T12:00:00.000Z'), ID = 'KINEO_JANUARY_2027_50'
const lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const { ADMIN_EMAILS } = createOfflineLoader({ mocks: { '@supabase/supabase-js': { createClient() {} } } })('app/api/admin/_shared/db.ts'), CASA = [...ADMIN_EMAILS][0]
const sumiu = () => Object.assign(new Error('No such coupon'), { code: 'resource_missing', statusCode: 404 })

/** Uma Stripe para todos os processos. Só tem cupons: qualquer outra coisa que a rota tocasse (cliente, sessão, cobrança) quebraria o teste. */
function loja({ ja = {}, falhas = 0 } = {}) {
  const guardados = new Map(Object.entries(ja)), pedidos = [], criados = []
  const api = {
    async retrieve(id) { pedidos.push('lê ' + id); await null; if (!guardados.has(id)) throw sumiu(); return guardados.get(id) },
    async create(p) {
      pedidos.push('cria ' + p.id); await null
      if (falhas > 0) { falhas--; throw new Error('Stripe fora do ar') }
      if (guardados.has(p.id)) throw Object.assign(new Error('already exists'), { code: 'resource_already_exists' })
      criados.push({ ...p }); guardados.set(p.id, { ...p, valid: true, times_redeemed: 0, applies_to: null }); return guardados.get(p.id)
    },
  }
  return { stripe: new Proxy({ coupons: api }, { get: (t, k) => { if (k in t || typeof k === 'symbol' || k === 'then') return t[k]; throw new Error('a rota tocou em stripe.' + String(k)) } }), guardados, pedidos, criados, deixa(n) { falhas = n } }
}
/** Um processo do servidor: tem a memória dele, e a mesma Stripe dos outros. */
function processo(s, { email = null, agora = HOJE, segredo = 'segredo-de-teste', chave = 'sk_test_x', trocas = {} } = {}) {
  const load = createOfflineLoader({
    source: (rel, t) => trocas[rel] ?? t,
    globals: { Date: class extends Date { static now() { return agora } }, process: { env: { CRON_SECRET: segredo ?? undefined, STRIPE_SECRET_KEY: chave } }, console: { ...console, error() {} } },
    mocks: { 'next/server': { NextResponse: { json: (corpo, o) => ({ corpo, status: o?.status ?? 200 }) } }, '@/lib/stripe': { stripe: s.stripe }, '@supabase/supabase-js': { createClient() {} },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: email ? { id: 'u', email } : null } }) } }) } },
  })
  const { GET } = load(ROTA)
  return (autorizacao) => GET(new Request('https://www.usekineo.com/api/admin/cupom-de-janeiro', { headers: autorizacao ? { authorization: autorizacao } : {} }))
}

/** As horas em que uma expressão de cron toca, entre dois instantes (UTC). */
function toques(expressao, de, ate) {
  const [m, h, dia, mes, semana] = expressao.split(' '), cabe = (campo, v) => campo === '*' || campo.split(',').map(Number).includes(v), r = []
  for (let t = Math.ceil(de / 60000) * 60000; t < ate; t += 60000) { const d = new Date(t); if (cabe(m, d.getUTCMinutes()) && cabe(h, d.getUTCHours()) && cabe(dia, d.getUTCDate()) && cabe(mes, d.getUTCMonth() + 1) && cabe(semana, d.getUTCDay())) r.push(t) }
  return r
}

async function prova(trocas = {}) {
  // quem entra: a conta da casa e o cron. Ninguém mais, e sem tocar na Stripe
  for (const [email, aut, segredo] of [[null, null, 'x'], ['cliente@exemplo.test', null, 'x'], [null, 'Bearer errado', 'x'], [null, 'Bearer undefined', null], [null, 'Bearer null', null]]) { const s = loja(), r = await processo(s, { email, segredo, trocas })(aut); assert.equal(r.status, 403, 'entrou ' + email + ' ' + aut); assert.deepEqual(s.pedidos, []) }
  // a primeira vez cria, com os campos exatos; a segunda só lê, neste processo e em outro
  const s = loja(), casa = processo(s, { email: CASA, trocas }), cron = processo(s, { trocas })
  let r = await casa(); assert.deepEqual([r.status, r.corpo.pronto, r.corpo.id, r.corpo.desconto, r.corpo.dura, r.corpo.usos], [200, true, ID, 50, 'once', 0]); assert.ok(r.corpo.nome.length <= 40, 'a Stripe aceita nomes de até 40 letras')
  assert.deepEqual(s.criados, [{ id: ID, percent_off: 50, duration: 'once', name: 'January offer: 50% off first month' }])
  for (const pede of [() => casa(), () => cron('Bearer segredo-de-teste')]) { r = await pede(); assert.deepEqual([r.status, r.corpo.pronto, r.corpo.id], [200, true, ID]) }
  assert.equal(s.criados.length, 1, 'repetir não cria outro')
  // duas ao mesmo tempo, em dois processos: uma cria, a outra lê o que ela criou
  const junto = loja(), dois = await Promise.all([processo(junto, { email: CASA, trocas })(), processo(junto, { email: CASA, trocas })()]); assert.ok(dois.every((x) => x.status === 200 && x.corpo.id === ID)); assert.equal(junto.criados.length, 1)
  assert.ok(junto.pedidos.filter((x) => x === 'cria ' + ID).length === 2, 'as duas tentaram criar')
  // a Stripe recusa: 503 a cada vez, nada guardado como certo, e a vez em que ela volta resolve
  const fora = loja({ falhas: 1e9 }), tenta = processo(fora, { email: CASA, trocas }); for (let i = 0; i < 10; i++) { r = await tenta(); assert.deepEqual([r.status, r.corpo.pronto, r.corpo.id], [503, false, null]) }
  fora.deixa(0); r = await tenta(); assert.deepEqual([r.status, r.corpo.pronto, r.corpo.id], [200, true, ID], 'a 11ª, com a Stripe de volta')
  // o nome já é de outra coisa: nasce o reserva, igual
  const ocupado = loja({ ja: { [ID]: { id: ID, valid: true, percent_off: 30, duration: 'once' } } }); r = await processo(ocupado, { email: CASA, trocas })(); assert.deepEqual([r.status, r.corpo.id, r.corpo.desconto], [200, ID + '_B', 50])
  // antes, durante e depois: em 31/12 já serve; depois de janeiro, sem a chave ou desligado, não toca na Stripe
  for (const agora of [HOJE, VIRA - 1, VIRA, ACABA - 1]) assert.equal((await processo(loja(), { email: CASA, agora, trocas })()).status, 200)
  for (const o of [{ agora: ACABA }, { chave: '' }, { trocas: { ...trocas, [REGRA]: lf(REGRA).replace('JANUARY_2027_LIVE = true', 'JANUARY_2027_LIVE = false') } }]) { const l = loja(); r = await processo(l, { email: CASA, trocas, ...o })(); assert.equal(r.corpo.pronto, false); assert.deepEqual(l.pedidos, [], JSON.stringify(Object.keys(o))) }
  // o cron passa o dia 31 inteiro e a madrugada da virada
  const cronDaCasa = JSON.parse(trocas['vercel.json'] ?? lf('vercel.json')).crons.filter((c) => c.path === '/api/admin/cupom-de-janeiro'); assert.equal(cronDaCasa.length, 1)
  assert.ok(toques(cronDaCasa[0].schedule, Date.parse('2026-12-31T00:00:00Z'), VIRA).length >= 48); assert.ok(toques(cronDaCasa[0].schedule, VIRA - 3600_000, VIRA).length >= 2, 'na última hora'); assert.ok(toques(cronDaCasa[0].schedule, VIRA, VIRA + 3600_000).length >= 2, 'e na primeira')
}

await prova()
const troca = (f, de, para) => { const t = lf(f); assert.equal(t.split(de).length, 2, 'sem âncora única: ' + de.slice(0, 60)); return { [f]: t.replace(de, () => para) } }
const defeitos = [
  ['qualquer conta entra', troca(ROTA, 'Boolean(user) && isAdminEmail(user?.email)', 'Boolean(user)')], ['cron sem segredo', troca(ROTA, 'if (segredo && req', 'if (req')],
  ['o cupom de fim de ano no lugar', troca(ROTA, "ensureMonthlyFirstMonthCoupon(undefined, 'january')", "ensureMonthlyFirstMonthCoupon(undefined, 'holiday')")], ['diz pronto sem olhar', troca(ROTA, 'status: pronto ? 200 : 503', 'status: 200')],
  ['cria depois de janeiro', troca(ROTA, ' || Date.now() >= Date.parse(JANUARY_2027_ENDS_AT)', '')], ['cria com a oferta desligada', troca(ROTA, '!JANUARY_2027_LIVE || Date', 'Date')],
  ['a falha fica guardada', troca(CUPOM, '  if (!pronto) doCliente.delete(id)\n', '')], ['a corrida não lê de novo', troca(CUPOM, '      const corrida = await client.coupons.retrieve(id)\n', '      const corrida = null\n')],
  ['vale para sempre', troca(CUPOM, "duration: 'once',", "duration: 'forever',")], ['o cron não passa no dia 31', troca('vercel.json', '"7,37 * 1,31 1,12 *"', '"7,37 * 1 1 *"')],
]
for (const [nome, trocas] of defeitos) await assert.rejects(prova(trocas), undefined, 'passou: ' + nome)
console.log('ok · o cupom de janeiro antes da virada: só a casa e o cron, cria uma vez, resolve a corrida, tenta de novo depois de 10 falhas, não toca em cobrança · ' + defeitos.length + ' defeitos plantados, todos acusados')
