// KINEO-COMPRA-APPLE-2712 — o mundo do teste da compra pela Apple: as rotas de verdade (as duas portas, /api/me/credits e a rotina do dia) sobre um Postgres em memória com as migrações de verdade, e um
// relógio que anda nos dois lados, no site e no banco. O servidor fala com o banco como service_role e a pessoa como authenticated, com as permissões do banco no ar. Só a assinatura criptográfica é
// de mentira (a de verdade está em scripts/test-compra-apple-2312.mjs). Sem rede, sem chave, sem conta real.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './offline-ts-loader.mjs'
import { MIGRACAO as CREDITO, bancoDoCredito, numaTransacao } from './credito-banco-2612.mjs'

const require = createRequire(import.meta.url)
export const ler = (a) => fs.readFileSync(a, 'utf8').replace(/\r\n/g, '\n')
const acha = (fim) => ['supabase/migrations', 'migrations_pending'].flatMap((d) => fs.readdirSync(d).map((f) => `${d}/${f}`)).find((f) => f.endsWith(`compra_apple_teste_2712${fim}.sql`))
export const TESTE = acha(''), CONFERIR = acha('_CONFERIR'), DESFAZER = acha('_DESFAZER')
export const VIRADA = Date.UTC(2027, 0, 1, 5, 0, 0), MIN = 60_000, HORA = 60 * MIN, DIA = 24 * HORA
export const convertido = (n) => (n > 0 ? Math.ceil((n * 60) / 35) : n)
export const POR_FILME = { 15: 10, 30: 18, 35: 21, 45: 27, 60: 35 }, POR_SEGUNDO = { 15: 15, 30: 30, 35: 35, 45: 45, 60: 60 }
export const PLANO = { starter: 'starter', creator: 'basic', studio: 'pro' }, PRECO = { starter: 9990, creator: 19990, studio: 39990 }
export const APPLE_IP = '17.58.101.20', OUTRO_IP = '189.6.20.7', APP = 'Kineo/8 CFNetwork/1568.200.51 Darwin/24.1.0', NAVEGADOR = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)'

function pglite() {
  try { return require('@electric-sql/pglite').PGlite } catch (cause) {
    if (!process.env.KINEO_PGLITE_PATH) throw new Error('PGlite é obrigatório, ou KINEO_PGLITE_PATH: esta prova nunca é pulada.', { cause })
    return require(process.env.KINEO_PGLITE_PATH).PGlite
  }
}
/** O relógio do banco: as migrações rodam iguais, só com now() trocado por este. */
const RELOGIO = `create function public.relogio() returns timestamptz language sql stable set search_path to '' as $$
  select pg_catalog.now() + coalesce(nullif(pg_catalog.current_setting('kineo.desloca', true), ''), '0')::double precision * interval '1 second' $$`
const doRelogio = (sql) => sql.replace(/\b(?:now|clock_timestamp)\(\)/g, 'public.relogio()')

/** `troca` = [arquivo, de, para] numa migração. `cru` = o SQL como está no arquivo, com o relógio de verdade. */
export async function banco({ troca, semTeste = false, cru = false } = {}) {
  const noRelogio = cru ? (sql) => sql : doRelogio
  const fonte = (a) => { const t = ler(a); if (!troca || troca[0] !== a) return t; assert.equal(t.split(troca[1]).length, 2, `sem âncora única em ${a}: ${troca[1]}`); return t.replace(troca[1], () => troca[2]) }
  const pg = new (pglite())(); await pg.exec(RELOGIO)
  for (const p of bancoDoCredito()) await pg.exec(noRelogio(p))
  // no Supabase, tudo o que nasce em public já vem liberado para os três papéis: quem fecha é a migração
  for (const o of ['tables', 'functions', 'sequences']) await pg.exec(`alter default privileges in schema public grant all on ${o} to anon, authenticated, service_role`)
  await pg.exec("alter table auth.users add column if not exists created_at timestamptz default now()") // o Supabase tem; o retrato de 22/12 não trouxe
  await pg.exec(noRelogio(numaTransacao(fonte(CREDITO)))); if (!semTeste) await pg.exec(noRelogio(numaTransacao(fonte(TESTE))))
  return pg
}

let serie = 0
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), jws = (o) => `${b64({ alg: 'ES256' })}.${b64(o)}.x`
const abre = (t) => JSON.parse(Buffer.from(String(t).split('.')[1], 'base64url').toString('utf8'))
/** A biblioteca da Apple, sem a conta criptográfica: devolve o que está escrito, e recusa outro ambiente ou outro app, como ela. */
class Recusa extends Error { constructor(status) { super('recusa'); this.status = status } }
const STATUS = { INVALID_APP_IDENTIFIER: 3, RETRYABLE_VERIFICATION_FAILURE: 5, INVALID_ENVIRONMENT: 4, 3: 'INVALID_APP_IDENTIFIER', 4: 'INVALID_ENVIRONMENT', 5: 'RETRYABLE_VERIFICATION_FAILURE' }
class Confere {
  constructor(_raizes, _online, ambiente, app) { Object.assign(this, { ambiente, app }) }
  le(t, d = (o) => o) { const o = abre(t), x = d(o); if (x.environment !== this.ambiente) throw new Recusa(STATUS.INVALID_ENVIRONMENT); if (x.bundleId !== undefined && x.bundleId !== this.app) throw new Recusa(STATUS.INVALID_APP_IDENTIFIER); return o }
  async verifyAndDecodeTransaction(t) { return this.le(t) } async verifyAndDecodeRenewalInfo(t) { return this.le(t) } async verifyAndDecodeNotification(t) { return this.le(t, (o) => o.data) }
}
const APPLE_LIB = { Environment: { PRODUCTION: 'Production', SANDBOX: 'Sandbox' }, SignedDataVerifier: Confere, VerificationException: Recusa, VerificationStatus: STATUS }

/** O cliente do Supabase sobre o banco em memória, com o papel de quem chama. */
function cliente(pg, papel, quem, espia = {}) {
  const q = (nome) => `"${String(nome).replace(/"/g, '')}"`
  const roda = async (sql, vals) => {
    try {
      const r = await pg.transaction(async (t) => { await t.exec(`set local role ${papel}`); if (quem) await t.query("select set_config('request.jwt.claim.sub', $1, true)", [quem]); return t.query(sql, vals) })
      return { data: r.rows.map((l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v instanceof Date ? v.toISOString() : v]))), error: null }
    } catch (e) { return { data: null, error: { code: e.code, message: e.message } } }
  }
  const eu = {
    async rpc(nome, args) {
      const antes = await espia.rpc?.(nome, args); if (antes) return antes
      const ks = Object.keys(args), r = await roda(`select public.${q(nome)}(${ks.map((k, i) => `${q(k)} => $${i + 1}`).join(', ')}) as r`, Object.values(args))
      return { data: r.data?.[0]?.r ?? null, error: r.error }
    },
    from(tabela) {
      const onde = [], vals = []; let ordem = '', faixa = '', cols = '*'
      const c = {
        select(x) { cols = x; return c }, eq(k, v) { vals.push(v); onde.push(`${q(k)} = $${vals.length}`); return c }, in(k, v) { vals.push(v); onde.push(`${q(k)} = any($${vals.length})`); return c },
        limit(n) { faixa = ` limit ${n}`; return c }, order(k) { ordem += `${ordem ? ', ' : ' order by '}${q(k)}`; return c }, range(a, b) { faixa = ` limit ${b - a + 1} offset ${a}`; return c },
        async maybeSingle() { const r = await c; return { data: r.data?.[0] ?? null, error: r.error } },
        async insert(linha) { const ks = Object.keys(linha); return roda(`insert into public.${q(tabela)} (${ks.map(q).join(', ')}) values (${ks.map((_, i) => `$${i + 1}`).join(', ')})`, Object.values(linha)) },
        then(ok, falha) { return (async () => { const antes = await espia.le?.(tabela, cols); if (antes) return antes; const r = await roda(`select ${cols} from public.${q(tabela)}${onde.length ? ' where ' + onde.join(' and ') : ''}${ordem}${faixa}`, vals); await espia.leu?.(tabela, cols, r); return r })().then(ok, falha) },
      }
      return c
    },
    auth: { getUser: async () => ({ data: { user: quem ? { id: quem, email: 'pessoa@exemplo.test' } : null } }) },
  }
  return eu
}

/** As rotas sobre `pg`. `troca` = [arquivo, de, para] no código do site; `muda` = o mesmo, para todas as cenas. */
export function mundo(pg, { troca, muda = [] } = {}) {
  const hora = { agora: VIRADA - 5 * DIA }, espia = {}, avisos = []
  let sessao = null, montada
  class Relogio extends Date { constructor(...a) { if (a.length) super(...a); else super(hora.agora) } static now() { return hora.agora } }
  const source = (a, t) => [...muda, ...(troca ? [troca] : [])].filter(([f]) => f === a).reduce((x, [, de, para]) => { assert.equal(x.split(de).length, 2, `sem âncora única em ${a}: ${de}`); return x.replace(de, () => para) }, t)
  const NextResponse = { json: (body, i) => ({ body: JSON.parse(JSON.stringify(body)), status: i?.status ?? 200 }) }
  const registro = { log() {}, warn() {}, error: (...a) => avisos.push(a.join(' ')) }
  const carrega = () => createOfflineLoader({
    source, env: { NEXT_PUBLIC_SUPABASE_URL: 'https://banco.test', SUPABASE_SERVICE_ROLE_KEY: 'chave', CRON_SECRET: 'c', ...(montada ? { KINEO_MONTADA_EM_MS: String(montada) } : {}) }, globals: { Date: Relogio, Headers, console: registro },
    mocks: { 'next/server': { NextResponse }, '@apple/app-store-server-library': APPLE_LIB, '@/lib/stripe': { stripe: {} }, '@supabase/supabase-js': { createClient: () => cliente(pg, 'service_role', null, espia) }, '@/lib/supabase/server': { createClient: () => cliente(pg, 'authenticated', sessao, { le: espia.pessoaLe }) } },
  })
  let L = carrega()
  const um = async (sql, v = []) => (await pg.query(sql, v)).rows[0] ?? null, todos = async (sql, v = []) => (await pg.query(sql, v)).rows
  const pedido = (corpo, { ip = OUTRO_IP, ua = APP, quem } = {}) => ({ headers: new Headers({ 'x-forwarded-for': ip, 'user-agent': ua, ...(quem ? { 'x-draft-owner': quem } : {}) }), text: async () => JSON.stringify(corpo), nextUrl: new URL('https://x.test/?confirm=SEND') })
  const m = {
    hora, espia, avisos, um, todos, L: (a) => L(a),
    /** O relógio vai para esta hora, no site e no banco. */
    async em(ms) { hora.agora = ms; await pg.query("select set_config('kineo.desloca', (($1::double precision - extract(epoch from now()) * 1000) / 1000)::text, false)", [ms]) },
    /** Uma versão do site montada nesta hora entra no ar. */
    publica(quando) { montada = quando; L = carrega() },
    async pessoa(perfil = {}, criada = hora.agora) {
      const id = `00000000-0000-4000-8000-${String(++serie).padStart(12, '0')}`; await pg.query('insert into auth.users (id, email, created_at) values ($1, $2, $3)', [id, `p${serie}@exemplo.test`, new Date(criada).toISOString()])
      const c = { video_credits: 35, plan: 'free', is_pro: false, has_paid: false, credit_rule: null, ...perfil }, ks = Object.keys(c)
      await pg.query(`update public.profiles set ${ks.map((k, i) => `${k} = $${i + 2}`).join(', ')} where id = $1`, [id, ...Object.values(c)]); return id
    },
    conta: async (id) => { const c = await um('select video_credits v, credit_rule r, plan p, is_pro b from public.profiles where id = $1', [id]); return [c.v, c.r ?? 'filme', c.p, c.b] },
    saldo: async (id) => (await um('select video_credits v from public.profiles where id = $1', [id])).v,
    gasta: (id, n) => pg.query('update public.profiles set video_credits = greatest(video_credits - $2, 0) where id = $1', [id, n]),
    poe: (id, n) => pg.query('update public.profiles set video_credits = $2 where id = $1', [id, n]),
    /** Outra compra, por outro caixa, leva a conta para a regra por segundo. */
    outraCompra: (id) => pg.query("select public.set_credit_rule_2612($1, 'segundo', '{\"source\":\"stripe\",\"reference\":\"cs\"}')", [id]),
    marca: async (t) => (await um('select credit_rule r from public.apple_subscriptions where original_transaction_id = $1 and environment = $2', [t.originalTransactionId, t.environment]))?.r ?? null,
    eventos: async (nome, id) => (await todos('select metadata m from public.events where name = $1 and user_id = $2 order by created_at, id', [nome, id])).map((x) => x.m),
    /** Tudo o que a compra poderia mexer, para comparar antes e depois. */
    retrato: async (id) => JSON.stringify([await um('select * from public.profiles where id = $1', [id]), await todos('select * from public.apple_subscriptions where user_id = $1 order by 1, 2', [id]), await todos('select * from public.apple_grants where user_id = $1 order by n', [id])]),
    tx: (quem, nome, extra = {}) => { const n = ++serie, compra = extra.purchaseDate ?? hora.agora; return { transactionId: 't' + n, originalTransactionId: 'o' + n, bundleId: 'com.usekineo.app', productId: `com.usekineo.app.${nome}.monthly`, purchaseDate: compra, originalPurchaseDate: compra, expiresDate: compra + 30 * DIA, quantity: 1, type: 'Auto-Renewable Subscription', appAccountToken: quem, inAppOwnershipType: 'PURCHASED', signedDate: hora.agora, environment: 'Production', transactionReason: 'PURCHASE', storefront: 'USA', price: PRECO[nome], currency: 'USD', ...extra } },
    /** A mesma assinatura, no período seguinte, começando agora. */
    renova: (t, extra = {}) => ({ ...t, transactionId: 'r' + ++serie, transactionReason: 'RENEWAL', purchaseDate: hora.agora, expiresDate: hora.agora + 30 * DIA, signedDate: hora.agora, ...extra }),
    /** Outra compra da mesma assinatura: subida de plano, ou volta depois de vencer. */
    denovo: (t, nome, extra = {}) => ({ ...t, transactionId: 'c' + ++serie, transactionReason: 'PURCHASE', productId: `com.usekineo.app.${nome}.monthly`, purchaseDate: hora.agora, expiresDate: hora.agora + 30 * DIA, signedDate: hora.agora, price: PRECO[nome], ...extra }),
    /** A porta do app, com a sessão da pessoa. */
    async app(t, quem, opcoes = {}) { sessao = quem; return L('app/api/apple/transactions/route.ts').POST(pedido({ signedTransaction: jws(t) }, { quem, ...opcoes })) },
    /** A porta dos avisos da Apple. */
    async aviso(tipo, t, { sub, renovacao = {}, assinado = hora.agora, id = 'n' + ++serie } = {}) {
      return L('app/api/apple/notifications/route.ts').POST(pedido({ signedPayload: jws({ notificationType: tipo, ...(sub ? { subtype: sub } : {}), notificationUUID: id, version: '2.0', signedDate: assinado, data: { environment: t.environment, bundleId: 'com.usekineo.app', appAppleId: 6849405131, signedTransactionInfo: jws(t), signedRenewalInfo: jws({ environment: t.environment, originalTransactionId: t.originalTransactionId, autoRenewProductId: t.productId, productId: t.productId, autoRenewStatus: 1, signedDate: assinado, ...renovacao }) } }) }))
    },
    /** GET /api/me/credits, como o app o lê. */
    async tela(quem, opcoes = {}) { sessao = quem; const r = await L('app/api/me/credits/route.ts').GET(pedido(null, opcoes)); assert.equal(r.status, 200); return r.body },
    async rotina() { const r = await L('app/api/cron/apple-annual-refill/route.ts').GET({ ...pedido(null), headers: new Headers({ authorization: 'Bearer c' }) }); return { status: r.status, ...r.body } },
  }
  return m
}
