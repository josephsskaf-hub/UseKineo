// The hourly job that closes finished trials must read every open row.
// Runs the real route against an in-memory table that, like PostgREST, never
// returns more than 1000 rows per request. Counter-proof: with one page only,
// the finished trial behind 1000 rows without a clock is never reached.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const NOW = Date.now(), DAY = 86_400_000, iso = (ms) => new Date(ms).toISOString()
const ROTA = 'app/api/cron/trial-downgrade/route.ts'
const conta = (id, x) => ({ id, plan: 'free', has_paid: false, video_credits: 0, trial_status: 'expired', trial_ends_at: iso(NOW + DAY), trial_credits_used: 10, trial_credits_granted: 10, trial_variant: '3d', ...x })
const semRelogio = (n) => Array.from({ length: n }, (_, i) => conta('s' + String(i).padStart(5, '0'), { trial_status: 'region_paid_only', trial_ends_at: null, trial_credits_used: 0, trial_credits_granted: 0 }))

function banco(linhas, { falha = false, releitura = false } = {}) {
  const escritas = [], paginas = []; let leituras = 0
  const from = (tabela) => {
    const f = [], ordem = []; let colunas = null, faixa = null, patch = null, conta1 = false, um = false, teto = 1000
    const roda = () => {
      if (tabela !== 'profiles') return { data: [], error: null }
      if (falha && !patch && !um && !conta1) return { data: null, error: { message: 'fora do ar' } }
      let r = linhas.filter((l) => f.every((g) => g(l)))
      if (conta1) return { data: null, count: r.length, error: null }
      if (patch) { r.forEach((l) => { Object.assign(l, patch); escritas.push(l.id) }); return { data: r.map(({ id }) => ({ id })), error: null } }
      if (um) return { data: r[0] ? { ...r[0] } : null, error: null }
      r = [...r].sort((a, b) => { for (const [k, nulos] of ordem) { const x = a[k], y = b[k]; if (x === y) continue; if (x == null) return nulos ? -1 : 1; if (y == null) return nulos ? 1 : -1; return x < y ? -1 : 1 } return 0 })
      r = faixa ? r.slice(faixa[0], faixa[1] + 1) : r.slice(0, teto)
      // releitura: the first read comes back empty and the second one breaks on its second page
      if (releitura) { leituras++; if (leituras === 1) return { data: [], error: null }; if (faixa?.[0] > 0) return { data: null, error: { message: 'fora do ar' } } }
      paginas.push(r.length)
      return { data: r.slice(0, 1000).map((l) => Object.fromEntries(colunas.map((k) => [k, l[k]]))), error: null }
    }
    const q = {
      select: (c, o) => { colunas = String(c).split(',').map((k) => k.trim()); if (o?.head) conta1 = true; return q },
      eq: (k, v) => { f.push((l) => l[k] === v); return q },
      not: (k, op, v) => { f.push(op === 'is' ? (l) => l[k] != null : (l) => !v.slice(1, -1).split(',').includes(l[k])); return q },
      order: (k, o) => { ordem.push([k, o?.nullsFirst === true]); return q },
      range: (a, b) => { faixa = [a, b]; return q },
      limit: (n) => { teto = Math.min(n, 1000); return q },
      update: (p) => { patch = p; return q },
      maybeSingle: () => { um = true; return Promise.resolve(roda()) },
      then: (ok, no) => Promise.resolve().then(roda).then(ok, no),
    }
    return q
  }
  return { from, escritas, paginas }
}

async function rodada(linhas, { fonte, ...o } = {}) {
  const db = banco(linhas, o), eventos = []
  const carregar = createOfflineLoader({
    env: { CRON_SECRET: 'x', NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1', SUPABASE_SERVICE_ROLE_KEY: 'x' },
    mocks: {
      'next/server': { NextResponse: { json: (corpo, i) => ({ corpo, status: i?.status ?? 200 }) } },
      '@supabase/supabase-js': { createClient: () => db },
      '@/lib/serverEvents': { writeServerEvent: async (e) => { eventos.push(e) } },
      '../serverEvents': { writeServerEvent: async (e) => { eventos.push(e) } },
    },
    source: (rel, texto) => (rel === ROTA && fonte ? fonte(texto) : texto),
  })
  const r = await carregar(ROTA).GET({ headers: { get: () => 'Bearer x' } })
  return { ...r, db, eventos }
}

const casos = () => [...semRelogio(1044), conta('teto'), conta('relogio', { trial_status: 'active', trial_ends_at: iso(NOW - DAY), trial_credits_used: 0, video_credits: 10 }), conta('vivo', { trial_status: 'active', trial_credits_used: 0, video_credits: 10 }), conta('pagou', { has_paid: true, trial_ends_at: iso(NOW - DAY), video_credits: 90 }), conta('fechado', { trial_status: 'downgraded' })]
const acha = (l, id) => l.find((x) => x.id === id)
let ok = 0
const prova = (nome, fn) => { fn(); ok++; console.log('ok ' + nome) }

const linhas = casos(), r = await rodada(linhas)
prova('lê além das mil primeiras', () => { assert.equal(r.status, 200); assert.equal(r.corpo.cohort_rows, 1048); assert.equal(r.corpo.cohort_count, 1048); assert.deepEqual(r.db.paginas, [1000, 48]) })
prova('fecha quem gastou tudo e quem passou do prazo', () => { assert.equal(acha(linhas, 'teto').trial_status, 'downgraded'); assert.equal(acha(linhas, 'relogio').trial_status, 'downgraded'); assert.equal(acha(linhas, 'relogio').video_credits, 0) })
prova('quem pagou guarda o saldo', () => { assert.equal(acha(linhas, 'pagou').trial_status, 'converted'); assert.equal(acha(linhas, 'pagou').video_credits, 90) })
prova('teste em dia, conta sem relógio e conta já fechada ficam iguais', () => { assert.equal(acha(linhas, 'vivo').trial_status, 'active'); assert.equal(acha(linhas, 'vivo').video_credits, 10); assert.deepEqual([...r.db.escritas].sort(), ['pagou', 'relogio', 'teto']) })
const outra = await rodada(linhas)
prova('a rodada seguinte não repete ninguém', () => { assert.equal(outra.corpo.processed, 0); assert.equal(outra.db.escritas.length, 0) })
const cheia = [...semRelogio(1044), ...Array.from({ length: 130 }, (_, i) => conta('t' + i))], c1 = await rodada(cheia)
prova('o teto de 100 escritas por rodada continua', () => { assert.equal(c1.corpo.processed, 100); assert.equal(c1.corpo.deferred, 30) })
const queda = await rodada(casos(), { falha: true })
prova('leitura com erro responde 500 e não escreve', () => { assert.equal(queda.status, 500); assert.equal(queda.db.escritas.length, 0) })
const meia = await rodada([...semRelogio(1000), conta('teto')], { releitura: true })
prova('releitura que falha no meio responde 500 e não escreve', () => { assert.equal(meia.status, 500); assert.equal(meia.corpo.error, 'cohort_query_failed'); assert.equal(meia.db.escritas.length, 0) })
const emDia = () => [...semRelogio(1000), ...Array.from({ length: 100 }, (_, i) => conta('d' + String(i).padStart(3, '0'), { trial_status: 'active', trial_credits_granted: 30, video_credits: 20 })), conta('z-teto')]
const vagas = emDia(), cv = await rodada(vagas)
prova('quem ainda tem cota não ocupa a vaga de quem já gastou a sua', () => { assert.equal(cv.corpo.due, 1); assert.deepEqual(cv.db.escritas, ['z-teto']); assert.equal(acha(vagas, 'd000').trial_status, 'active'); assert.equal(acha(vagas, 'd000').video_credits, 20) })
const semCota = await rodada(emDia(), { fonte: (t) => { const a = ", trial_credits_granted'"; assert.equal(t.split(a).length, 2); return t.replace(a, "'") } })
prova('contraprova: sem a cota de cada conta, a única devida fica para depois', () => { assert.equal(semCota.corpo.processed, 100); assert.equal(semCota.db.escritas.length, 0) })
const muda = await rodada([...semRelogio(1000), conta('teto')], { releitura: true, fonte: (t) => { const a = 'if (retry.error) {'; assert.equal(t.split(a).length, 2); return t.replace(a, 'if (false) {') } })
prova('contraprova: sem olhar o erro da releitura, a rotina falaria outra coisa', () => assert.notEqual(muda.corpo.error, 'cohort_query_failed'))
const antes = casos()
const v = await rodada(antes, { fonte: (t) => { const a = 'const { data: openTrials, error } = await readCohort()'; assert.equal(t.split(a).length, 2); return t.replace(a, "const { data: openTrials, error } = await db.from('profiles').select(cohortSelect).not('trial_status', 'is', null).not('trial_status', 'in', terminalFilter).order('trial_ends_at', { ascending: true, nullsFirst: true }).limit(1000)") } })
prova('contraprova: com uma página só, ninguém é fechado', () => { assert.equal(v.status, 200); assert.equal(v.corpo.processed, 0); assert.equal(acha(antes, 'teto').trial_status, 'expired') })
assert.ok(!readFileSync(ROTA, 'utf8').includes('readUnpaginated'))
console.log(`\n${ok} provas verdes`)
