// KINEO-COMPRA-APPLE-2312 — assinatura comprada no app do iPhone.
// Parte 1: assinatura de verdade. Uma cadeia de certificados feita aqui com openssl (não é a da Apple) assina transações e avisos, e a
//          biblioteca oficial confere. Parte 2: o banco. A migração roda num Postgres em memória (PGlite), com contas inventadas, pelas
//          mesmas funções das rotas. Parte 3: as portas (sessão, chave, checkouts). Parte 4: duas entregas ao mesmo tempo, em duas conexões
//          de um PostgreSQL de verdade (só onde os binários dele existem, como na máquina do GitHub; aqui a ausência é avisada).
// Parte 5: contraprovas. Uso: node scripts/test-compra-apple-2312.mjs (tudo). Em pedaços: --contraprovas=0 (partes 1 a 4) e
//          --contraprovas=1/3, 2/3, 3/3 (só um terço da parte 5). Sem rede, sem .env, sem Apple, sem Supabase.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cobrancas } from './test-support/credito-banco-2612.mjs' // KINEO-CREDITO-POR-SEGUNDO-2612

const require = createRequire(import.meta.url)
const ts = require('typescript')
const ler = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
globalThis.fetch = () => { throw new Error('este teste não usa rede') }
let PGlite
try { ({ PGlite } = require('@electric-sql/pglite')) } catch (error) {
  if (!process.env.KINEO_PGLITE_PATH) throw new Error('PGlite é obrigatório ou KINEO_PGLITE_PATH: esta prova nunca é pulada.', { cause: error })
  ;({ PGlite } = require(process.env.KINEO_PGLITE_PATH))
}
const MIGRACAO = ler('supabase/migrations/20261223030000_compra_apple_2312.sql')
const DESFAZER = ler('migrations_pending/2026-12-23_compra_apple_2312_DESFAZER.sql')
const BASE = ler('scripts/test-support/conta-trancada-base-2212.sql')
const GUARDA = ler(['supabase/migrations', 'migrations_pending'].flatMap((d) => readdirSync(d).map((f) => `${d}/${f}`)).find((f) => f.endsWith('_conta_trancada_2212.sql')))
const EVENTOS = 'create table if not exists public.events (id uuid primary key default gen_random_uuid(), name text not null, user_id uuid references auth.users(id) on delete set null, path text, session_id text, metadata jsonb, created_at timestamptz default now()); grant all on public.events to service_role;'

// KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito da conta entra no banco antes do site que a lê
const COBRANCAS = cobrancas()
const CREDITO = ler(['supabase/migrations', 'migrations_pending'].flatMap((d) => readdirSync(d).map((f) => `${d}/${f}`)).find((f) => f.endsWith('credito_por_segundo_2612.sql')))
// KINEO-COMPRA-APPLE-2712 — a lista das contas de teste e a recarga do ano conferida: o banco como fica com a compra ligada
const acha = (fim) => ['supabase/migrations', 'migrations_pending'].flatMap((d) => readdirSync(d).map((f) => `${d}/${f}`)).find((f) => f.endsWith(`compra_apple_teste_2712${fim}.sql`))
const TESTE = ler(acha('')); const DESFAZER_TESTE = ler(acha('_DESFAZER')); const CHAVE = 'lib/payments/apple/chave.ts'
const pedaco = process.argv.find((a) => a.startsWith('--contraprovas='))?.slice(15) ?? 'tudo'
assert.match(pedaco, /^(tudo|0|[1-9]\/[1-9])$/)
const [parte, partes] = pedaco.split('/').map(Number)
let passou = 0
const erros = []
async function caso(nome, fn) {
  if (partes && !nome.startsWith('contraprova: ')) return
  try { await fn(); passou++; console.log(`  ok  ${nome}`) } catch (e) { erros.push(nome); console.log(`  FALHOU  ${nome}: ${String(e.message).split('\n').slice(0, 6).join(' | ')}`) }
}

// ── carregar o TypeScript do site, com troca de texto (contraprova) e módulos falsos ────────────────────────────────────────────
function carregador({ falsos = {}, trocas = {} } = {}) {
  const cache = new Map()
  const abrir = (arquivo) => {
    if (cache.has(arquivo)) return cache.get(arquivo).exports
    let src = ler(arquivo)
    // esta prova usa a cota de hoje em qualquer data; a compra pela regra nova está em scripts/test-credito-por-segundo-2612.mjs
    if (arquivo === 'lib/credits/regraDoCredito2701.ts') { const chave = 'CREDITO_POR_SEGUNDO_2701_LIGADO: boolean = '; assert.equal(src.split(chave + 'true').length, 2); src = src.replace(chave + 'true', chave + 'false') }
    for (const [de, para] of trocas[arquivo] ?? []) { assert.equal(src.split(de).length, 2, `contraprova sem âncora única em ${arquivo}: ${de}`); src = src.replace(de, () => para) }
    const js = ts.transpileModule(src, { fileName: arquivo, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
    const modulo = { exports: {} }
    cache.set(arquivo, modulo)
    new Function('require', 'module', 'exports', js)((id) => {
      if (id in falsos) return falsos[id]
      const interno = id.startsWith('@/') ? id.slice(2) : id.startsWith('.') ? new URL(id, 'file:///' + arquivo).pathname.slice(1) : null
      if (interno) return abrir(['.ts', '.tsx', '/index.ts'].map((x) => interno + x).find((x) => existsSync(x)))
      return require(id)
    }, modulo, modulo.exports)
    return modulo.exports
  }
  return abrir
}

// ── cadeia própria, no formato que a biblioteca exige ───────────────────────────────────────────────────────────────────────────
const pasta = mkdtempSync(join(tmpdir(), 'compra-apple-'))
process.on('exit', () => rmSync(pasta, { recursive: true, force: true }))
const ssl = (...args) => execFileSync('openssl', args, { cwd: pasta, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, MSYS_NO_PATHCONV: '1' } })
function cadeia(nome) {
  writeFileSync(join(pasta, `${nome}.cnf`), `[req]\ndistinguished_name=dn\nprompt=no\n[dn]\nCN=${nome}\n[ca]\nbasicConstraints=critical,CA:true\nkeyUsage=critical,keyCertSign,cRLSign\n[meio]\nbasicConstraints=critical,CA:true\nkeyUsage=critical,keyCertSign\n1.2.840.113635.100.6.2.1=DER:0500\n[folha]\nbasicConstraints=critical,CA:false\nkeyUsage=critical,digitalSignature\n1.2.840.113635.100.6.11.1=DER:0500\n`)
  const chave = (x) => ssl('ecparam', '-name', 'prime256v1', '-genkey', '-noout', '-out', `${nome}-${x}.key`)
  const cert = (x, pai, ext) => {
    chave(x)
    if (!pai) return ssl('req', '-x509', '-new', '-sha256', '-key', `${nome}-${x}.key`, '-days', '30', '-config', `${nome}.cnf`, '-extensions', ext, '-subj', `/CN=${nome} ${x}`, '-out', `${nome}-${x}.pem`)
    ssl('req', '-new', '-sha256', '-key', `${nome}-${x}.key`, '-config', `${nome}.cnf`, '-subj', `/CN=${nome} ${x}`, '-out', `${nome}-${x}.csr`)
    return ssl('x509', '-req', '-sha256', '-in', `${nome}-${x}.csr`, '-CA', `${nome}-${pai}.pem`, '-CAkey', `${nome}-${pai}.key`, '-set_serial', String(Math.floor(Math.random() * 1e9) + 2), '-days', '30', '-extfile', `${nome}.cnf`, '-extensions', ext, '-out', `${nome}-${x}.pem`)
  }
  cert('raiz', null, 'ca'); cert('meio', 'raiz', 'meio'); cert('folha', 'meio', 'folha')
  const der = (x) => Buffer.from(ler(join(pasta, `${nome}-${x}.pem`)).replace(/-----[^-]+-----|\s/g, ''), 'base64')
  const x5c = ['folha', 'meio', 'raiz'].map((x) => der(x).toString('base64'))
  const chaveFolha = require('node:crypto').createPrivateKey(ler(join(pasta, `${nome}-folha.key`)))
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const assinar = (corpo, opcoes = {}) => {
    const texto = `${b64({ alg: 'ES256', x5c: opcoes.x5c ?? x5c })}.${b64(corpo)}`
    return `${texto}.${require('node:crypto').sign('sha256', Buffer.from(texto), { key: chaveFolha, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`
  }
  return { raiz: der('raiz'), assinar, x5c }
}
const boa = cadeia('casa')
const outra = cadeia('estranha')

// ── dados inventados ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const DIA = 86_400_000
const agora = Date.now()
const uid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
let serie = 0
const tx = (user, extra = {}) => {
  serie++
  const inicio = extra.purchaseDate ?? agora - 60_000
  return {
    transactionId: `t${serie}`, originalTransactionId: `o${serie}`, bundleId: 'com.usekineo.app', productId: 'com.usekineo.app.creator.monthly',
    purchaseDate: inicio, originalPurchaseDate: inicio, expiresDate: inicio + 30 * DIA, quantity: 1, type: 'Auto-Renewable Subscription',
    appAccountToken: user, inAppOwnershipType: 'PURCHASED', signedDate: agora - 50_000, environment: 'Production', transactionReason: 'PURCHASE',
    storefront: 'USA', price: 24990, currency: 'USD', ...extra,
  }
}
const aviso = (tipo, subtipo, t, renovacao = {}, extra = {}) => boa.assinar({
  notificationType: tipo, ...(subtipo ? { subtype: subtipo } : {}), notificationUUID: `n-${++serie}`, version: '2.0', signedDate: extra.signedDate ?? agora,
  data: {
    environment: t.environment, bundleId: 'com.usekineo.app', appAppleId: 6849405131, bundleVersion: '1',
    signedTransactionInfo: boa.assinar(t),
    signedRenewalInfo: boa.assinar({ environment: t.environment, originalTransactionId: t.originalTransactionId, autoRenewProductId: t.productId, productId: t.productId, autoRenewStatus: 1, signedDate: agora, ...renovacao }),
  }, ...(extra.corpo ?? {}),
})

// ── banco em memória e o mesmo `admin` que as rotas recebem ─────────────────────────────────────────────────────────────────────
function adminDe(db) {
  const q = (nome) => `"${nome.replace(/"/g, '')}"`
  const executar = async (sql, vals) => { try { return { data: (await db.query(sql, vals)).rows, error: null } } catch (e) { return { data: null, error: { code: e.code, message: e.message } } } }
  return {
    async rpc(nome, args) {
      const ks = Object.keys(args)
      const r = await executar(`select public.${q(nome)}(${ks.map((k, i) => `${q(k)} => $${i + 1}`).join(', ')}) as r`, Object.values(args))
      return { data: r.data?.[0]?.r ?? null, error: r.error }
    },
    from(tabela) {
      const onde = []; const vals = []; let ordem = ''; let faixa = ''; let cols = '*'; let mudar = null
      const cadeia = {
        select(c) { cols = c; return cadeia },
        eq(c, v) { vals.push(v); onde.push(`${q(c)} = $${vals.length}`); return cadeia },
        is(c) { onde.push(`${q(c)} is null`); return cadeia },
        in(c, v) { vals.push(v); onde.push(`${q(c)} = any($${vals.length})`); return cadeia },
        limit(n) { faixa = ` limit ${n}`; return cadeia },
        order(c) { ordem += `${ordem ? ', ' : ' order by '}${q(c)}`; return cadeia },
        range(a, b) { faixa = ` limit ${b - a + 1} offset ${a}`; return cadeia },
        update(patch) { mudar = patch; return cadeia },
        async single() { return cadeia.maybeSingle() },
        async maybeSingle() { const r = await cadeia; return { data: r.data?.[0] ?? null, error: r.error } },
        async insert(row) { const ks = Object.keys(row); return executar(`insert into public.${q(tabela)} (${ks.map(q).join(', ')}) values (${ks.map((_, i) => `$${i + 1}`).join(', ')})`, Object.values(row)) },
        then(ok, falha) {
          if (mudar) { const ks = Object.keys(mudar); return executar(`update public.${q(tabela)} set ${ks.map((k, i) => `${q(k)} = $${vals.length + i + 1}`).join(', ')} where ${onde.join(' and ')} returning ${cols}`, [...vals, ...Object.values(mudar)]).then(ok, falha) }
          return executar(`select ${cols} from public.${q(tabela)}${onde.length ? ` where ${onde.join(' and ')}` : ''}${ordem}${faixa}`, vals).then((r) => ({ ...r, data: r.data?.map((l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v instanceof Date ? v.toISOString() : v]))) ?? null })).then(ok, falha) },
      }
      return cadeia
    },
  }
}

async function mundo({ sql = MIGRACAO, trocas = {} } = {}) {
  const db = new PGlite()
  await db.exec(BASE)
  await db.exec(`begin; ${GUARDA}; commit;`)
  await db.exec(EVENTOS)
  await db.exec(`begin; ${sql}; commit;`)
  await db.exec(`begin; ${sql}; commit;`) // de novo: nada muda
  await db.exec(`${COBRANCAS} begin; ${CREDITO}; commit;`)
  await db.exec(`alter table auth.users add column if not exists created_at timestamptz default now(); begin; ${TESTE}; commit;`)
  const abrir = carregador({ trocas })
  const { createAppleVerifier } = abrir('lib/payments/apple/verify.ts')
  const { handleSignedTransaction, handleNotification } = abrir('lib/payments/apple/apply.ts')
  const { appleDeps } = abrir('lib/payments/apple/server.ts')
  const { grantSubscriptionPlan, grantOneTimePackCredits, renewSubscriptionCredits } = abrir('lib/payments/grant.ts')
  const admin = adminDe(db)
  const verificadores = Object.fromEntries(['Sandbox', 'Production'].map((e) => [e, createAppleVerifier(e, { roots: [boa.raiz], onlineChecks: false })]))
  const deps = { ...appleDeps(admin, '/teste'), verifierFor: (e) => verificadores[e] }
  const um = async (s, v) => (await db.query(s, v)).rows[0] ?? null
  let n = 0
  return {
    db, admin, deps, um,
    /** A conta entra na lista das contas de teste. */
    naLista: (id) => db.query("insert into public.apple_sandbox_accounts (user_id, expires_at) values ($1, now() + interval '30 days')", [id]),
    concede: (a, pedido) => grantSubscriptionPlan(a, { regra: 'filme', ...pedido }),
    async pessoa(patch = {}) {
      const id = uid(1000 + ++n)
      await db.query('insert into auth.users (id, email) values ($1, $2)', [id, `p${n}@example.com`])
      const campos = { video_credits: 0, is_pro: false, plan: 'free', cinematic_tokens: 0, has_paid: false, ...patch }
      const ks = Object.keys(campos)
      await db.query(`update public.profiles set ${ks.map((k, i) => `${k} = $${i + 2}`).join(', ')} where id = $1`, [id, ...Object.values(campos)])
      return id
    },
    avulso: (id, credits) => grantOneTimePackCredits(admin, { userId: id, credits }), // o pacote avulso de verdade
    // renovação do site com o código de verdade. Dodo grava saldo absoluto; os outros usam lib/credits/renewalBalance.ts. 'lido' = saldo que a rota leu antes.
    async renovaSite(id, trilho, lido) {
      {
        const c = await um('select * from public.profiles where id = $1', [id])
        if (trilho === 'dodo') return await renewSubscriptionCredits(admin, { userId: id, tier: 'starter', subscriptionId: c.dodo_subscription_id, subscriptionColumn: 'dodo_subscription_id', regra: 'filme' })
        const { renewalBalance, siteRenewalMark } = abrir('lib/credits/renewalBalance.ts'); const r = renewalBalance(lido ?? c.video_credits, C.starter)
        const { error } = await admin.from('profiles').update({ video_credits: r.balance, is_pro: true, plan: 'starter', cinematic_tokens: 0, ...siteRenewalMark(r.grant) }).eq('id', id).select('id').maybeSingle(); assert.equal(error, null)
      }
    },
    resto: async (id) => (await um('select coalesce(sum(remaining), 0)::int n from public.apple_grants where user_id = $1', [id])).n,
    async doisTrilhos(trilho, gasto) { const id = await this.pessoa({ plan: 'starter', is_pro: true, [`${trilho}_subscription_id`]: `${trilho}_${++n}` }); const t = tx(id); await this.app(t, id); if (gasto) await this.gasta(id, gasto); return [id, t] },
    gasta: (id, n) => db.query('update public.profiles set video_credits = greatest(coalesce(video_credits, 0) - $2, 0) where id = $1', [id, n]), // a mesma conta do débito
    conta: (id) => um('select * from public.profiles where id = $1', [id]),
    assinatura: (t) => um('select * from public.apple_subscriptions where original_transaction_id = $1', [t.originalTransactionId]),
    eventos: async (nome, id) => (await db.query('select * from public.events where name = $1 and user_id is not distinct from $2', [nome, id])).rows,
    envelhecer: (t, dias) => db.query(`update public.apple_subscriptions set period_started_at = period_started_at - make_interval(days => $2), expires_at = expires_at - make_interval(days => $2),
      last_signed_at = last_signed_at - make_interval(days => $2) where original_transaction_id = $1`, [t.originalTransactionId, dias]),
    app: (t, quem) => handleSignedTransaction(boa.assinar(t), quem, deps),
    cru: (jws, quem) => handleSignedTransaction(jws, quem, deps),
    apple: (...a) => handleNotification(aviso(...a), deps),
    apos: (jws) => handleNotification(jws, deps),
  }
}
const renova = (t, extra = {}) => ({ ...t, transactionId: `r${++serie}`, transactionReason: 'RENEWAL', purchaseDate: t.expiresDate - 29 * DIA, expiresDate: t.expiresDate + 30 * DIA, signedDate: agora, ...extra })

const { TIER_CREDITS, APPLE_MONTHLY_PRICES_USD_MINOR: MENSAL, ANNUAL_PRICES } = carregador()('lib/checkoutPricing.ts')
const C = TIER_CREDITS

// ── cenários do banco: lista de [nome, função]; as contraprovas rodam a mesma lista ─────────────────────────────────────────────
const HORA = 40_000 // faz as vezes de uma hora: a cadeia de teste nasce agora e a biblioteca só tolera 60 s de diferença
const fim = async (m, id) => { const c = await m.conta(id); return [c.plan, c.is_pro, c.video_credits] }
const CENARIOS = [
  ['reembolso das 13h e volta das 14h, em qualquer ordem e repetidos: fica a volta, com o mesmo saldo e plano', async (m) => {
    for (const ordem of ['CGRV', 'CGVR', 'CGRRVV', 'CGVRVR', 'CGVVRR', 'CGRVR', 'RCV', 'RVC', 'VCR', 'VRC', 'VRCRV']) {
      const id = await m.pessoa({ video_credits: 20 }); const t = tx(id); const gasto = ordem.includes('G') ? 120 : 0
      for (const x of ordem) {
        if (x === 'C') await m.app(t, id)
        else if (x === 'G') await m.gasta(id, gasto)
        else if (x === 'R') assert.equal((await m.apple('REFUND', null, { ...t, revocationDate: agora - HORA - 500 }, {}, { signedDate: agora - HORA })).status, 200)
        else assert.equal((await m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora })).status, 200)
      }
      assert.deepEqual(await fim(m, id), ['basic', true, 20 + C.basic - gasto], ordem); assert.equal((await m.assinatura(t)).status, 'active', ordem)
      if (ordem.indexOf('V') < ordem.indexOf('R')) assert.equal((await m.eventos('apple_refund', id)).length, 0, ordem)
    }
  }],
  ['volta das 13h e novo reembolso das 14h, em qualquer ordem e repetidos: fica o reembolso', async (m) => {
    for (const ordem of ['CGVR', 'CGRV', 'CGRVRV', 'CGVRR', 'VCR', 'RCV', 'RVC', 'VRC']) {
      const id = await m.pessoa({ video_credits: 20 }); const t = tx(id)
      for (const x of ordem) {
        if (x === 'C') await m.app(t, id)
        else if (x === 'G') await m.gasta(id, 120)
        else if (x === 'R') await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }, {}, { signedDate: agora })
        else await m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora - HORA })
      }
      assert.deepEqual(await fim(m, id), ['free', false, 20], ordem)
    }
  }],
  ['reembolso e volta com a mesma data: vale a volta nas duas ordens', async (m) => {
    for (const ordem of ['RV', 'VR', 'VRV', 'RVR']) {
      const id = await m.pessoa(); const t = tx(id); await m.app(t, id); await m.gasta(id, 50)
      for (const x of ordem) await (x === 'R' ? m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }, {}, { signedDate: agora }) : m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora }))
      assert.deepEqual(await fim(m, id), ['basic', true, C.basic - 50], ordem)
    }
  }],
  ['o app reenvia a transação reembolsada das 13h depois da volta das 14h: nada muda', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id); await m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora })
    const r = await m.app({ ...t, revocationDate: agora - HORA - 500, signedDate: agora - HORA }, id); assert.deepEqual([r.status, r.body.state], [200, 'recorded']); assert.deepEqual(await fim(m, id), ['basic', true, C.basic])
  }],
  ['o mesmo número de transação no Sandbox não decide pela compra de verdade', async (m) => {
    const id = await m.pessoa(); await m.naLista(id); const t = tx(id)
    // KINEO-COMPRA-APPLE-2712: o aviso de teste vem antes, porque com assinatura de verdade viva o teste nem entra
    await m.apple('REFUND_REVERSED', null, { ...t, environment: 'Sandbox' }, {}, { signedDate: agora }); await m.app(t, id); await m.apple('REFUND', null, { ...t, revocationDate: agora - HORA }, {}, { signedDate: agora - HORA })
    assert.equal((await m.um("select count(*)::int n from public.apple_decisions where transaction_id = $1", [t.transactionId])).n, 2)
    assert.equal((await m.um("select state from public.apple_decisions where transaction_id = $1 and environment = 'Production'", [t.transactionId])).state, 'reverted')
  }],
  ['cota da Apple gasta por inteiro e 35 avulsos: os 35 ficam no reembolso, no reenvio, na volta e num novo reembolso', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id); await m.gasta(id, C.basic); await m.avulso(id, 35)
    const volta = { ...t, revocationDate: agora - 500 }; const saldo = async () => (await m.conta(id)).video_credits
    await m.apple('REFUND', null, volta, {}, { signedDate: agora - 4 }); assert.deepEqual(await fim(m, id), ['free', false, 35])
    await m.apple('REFUND', null, volta, {}, { signedDate: agora - 3 }); assert.equal(await saldo(), 35)
    await m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora - 2 }); assert.deepEqual(await fim(m, id), ['basic', true, 35])
    await m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora - 1 }); assert.equal(await saldo(), 35)
    await m.apple('REFUND', null, volta, {}, { signedDate: agora }); assert.equal(await saldo(), 35)
  }],
  ['gasto parcial com avulso antes e depois: sai só o resto da Apple, volta igual e sai de novo igual', async (m) => {
    const id = await m.pessoa({ video_credits: 20 }); const t = tx(id); await m.app(t, id); await m.gasta(id, 40); await m.avulso(id, 35)
    const volta = { ...t, revocationDate: agora - 500 }; const saldo = async () => (await m.conta(id)).video_credits; const cheio = 20 + C.basic - 40 + 35
    assert.equal(await saldo(), cheio)
    await m.apple('REFUND', null, volta, {}, { signedDate: agora - 3 }); assert.equal(await saldo(), 55)
    await m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora - 2 }); assert.equal(await saldo(), cheio)
    await m.apple('REFUND', null, volta, {}, { signedDate: agora - 1 }); assert.equal(await saldo(), 55)
    await m.gasta(id, 30); await m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora }); assert.equal(await saldo(), cheio - 30)
  }],
  ['duas compras da Apple na mesma conta: o gasto sai da mais antiga e cada reembolso tira só o seu', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id); await m.envelhecer(t, 31); await m.apple('EXPIRED', 'VOLUNTARY', t)
    const u = tx(id, { originalTransactionId: t.originalTransactionId }); await m.apple('SUBSCRIBED', 'RESUBSCRIBE', u); await m.gasta(id, C.basic + 50); assert.equal((await m.conta(id)).video_credits, C.basic - 50)
    await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }); assert.deepEqual(await fim(m, id), ['basic', true, C.basic - 50])
    await m.apple('REFUND', null, { ...u, revocationDate: agora - 500 }); assert.deepEqual(await fim(m, id), ['free', false, 0])
  }],
  ['subir de plano com a cota antiga gasta: o avulso fica na subida e no reembolso', async (m) => {
    const id = await m.pessoa(); const t = tx(id, { productId: 'com.usekineo.app.starter.monthly' }); await m.app(t, id); await m.gasta(id, C.starter); await m.avulso(id, 35)
    const s = tx(id, { originalTransactionId: t.originalTransactionId, productId: 'com.usekineo.app.studio.monthly', purchaseDate: agora - 1000 }); await m.apple('DID_CHANGE_RENEWAL_PREF', 'UPGRADE', s)
    assert.equal((await m.conta(id)).video_credits, 35 + C.pro); await m.apple('REFUND', null, { ...s, revocationDate: agora - 500 }); assert.equal((await m.conta(id)).video_credits, 35)
  }],
  ['o site regrava o plano sem baixar o saldo (renovação que nada soma, aviso de estado): o reembolso ainda tira o que é da Apple', async (m) => {
    const id = await m.pessoa({ plan: 'starter', is_pro: true, stripe_subscription_id: 'sub_10' }); const t = tx(id); await m.app(t, id); await m.avulso(id, 35)
    await m.db.query("update public.profiles set video_credits = $2, plan = 'starter', is_pro = true where id = $1", [id, C.basic + 35]); await m.db.query("update public.profiles set plan = 'starter', is_pro = true where id = $1", [id])
    await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }); assert.deepEqual(await fim(m, id), ['starter', true, 35])
  }],
  ['o site troca o saldo inteiro pela cota de lá: o reembolso da Apple não tira a cota do site', async (m) => {
    const id = await m.pessoa({ plan: 'starter', is_pro: true, dodo_subscription_id: 'dodo_10' }); const t = tx(id); await m.app(t, id)
    await m.renovaSite(id, 'dodo'); assert.deepEqual(await fim(m, id), ['basic', true, C.starter])
    await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }); assert.deepEqual(await fim(m, id), ['starter', true, C.starter])
  }],
  ['renovação do site que troca o saldo: sobrando 0, 10, 39, 40, 41 ou 150 da Apple, a cota inteira fica no reembolso, no reenvio, na volta e num novo reembolso', async (m) => {
    for (const sobra of [0, 10, 39, 40, 41, 150]) {
      const [id, t] = await m.doisTrilhos('dodo', C.basic - sobra); await m.renovaSite(id, 'dodo'); const saldo = async () => (await m.conta(id)).video_credits
      assert.deepEqual([await saldo(), await m.resto(id)], [C.starter, 0], String(sobra)); const volta = { ...t, revocationDate: agora - 500 }
      await m.apple('REFUND', null, volta, {}, { signedDate: agora - 4 }); assert.deepEqual(await fim(m, id), ['starter', true, C.starter], String(sobra))
      await m.apple('REFUND', null, volta, {}, { signedDate: agora - 3 }); assert.equal(await saldo(), C.starter)
      await m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora - 2 }); await m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora - 1 }); assert.equal(await saldo(), C.starter)
      await m.apple('REFUND', null, volta, {}, { signedDate: agora }); assert.equal(await saldo(), C.starter)
    }
  }],
  ['gasto e avulso depois da renovação do site: o reembolso não tira nada deles', async (m) => {
    for (const sobra of [10, 40, 150]) {
      const [id, t] = await m.doisTrilhos('dodo', C.basic - sobra); await m.renovaSite(id, 'dodo'); await m.gasta(id, 15); await m.avulso(id, 35)
      await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }); assert.equal((await m.conta(id)).video_credits, C.starter - 15 + 35, String(sobra))
    }
  }],
  ['renovação do site que preserva o avulso (Stripe, PayPal, anual, resgate, troca anual): reembolso deixa a cota nova e todo o avulso', async (m) => {
    // [sobra da Apple, avulso] -> saldo renovado e saldo depois do reembolso
    for (const trilho of ['stripe', 'paypal']) for (const [sobra, avulso] of [[0, 0], [10, 0], [39, 0], [40, 0], [41, 0], [150, 0], [0, 35], [10, 35], [150, 35], [5, 20]]) {
      const [id, t] = await m.doisTrilhos(trilho, C.basic - sobra); if (avulso) await m.avulso(id, avulso); const antes = sobra + avulso
      await m.renovaSite(id, trilho); assert.equal((await m.conta(id)).video_credits, Math.max(antes, C.starter))
      await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }, {}, { signedDate: agora - 2 }); const fica = (await m.conta(id)).video_credits
      assert.equal(fica, Math.max(antes, C.starter) - Math.max(0, sobra - Math.min(antes, C.starter)), `${trilho} ${sobra}+${avulso}`); assert.ok(fica >= C.starter && fica >= avulso)
      await m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora - 1 }); assert.equal((await m.conta(id)).video_credits, Math.max(antes, C.starter))
    }
    const [id, t] = await m.doisTrilhos('stripe', 0); await m.avulso(id, 35); await m.renovaSite(id, 'stripe') // 150 + 35: a cota de 40 entra no lugar de 40 da Apple
    await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }); assert.equal((await m.conta(id)).video_credits, C.starter + 35)
  }],
  ['reembolso, renovação do site e volta: a volta não devolve o que a cota nova já cobriu', async (m) => {
    for (const [sobra, volta] of [[10, 40], [39, 40], [40, 40], [41, 41], [150, 150]]) {
      const [id, t] = await m.doisTrilhos('stripe', C.basic - sobra); await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }, {}, { signedDate: agora - 3 }); assert.equal((await m.conta(id)).video_credits, 0)
      await m.renovaSite(id, 'stripe'); assert.equal((await m.conta(id)).video_credits, C.starter)
      await m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora - 2 }); assert.equal((await m.conta(id)).video_credits, volta, String(sobra)); assert.ok(await m.resto(id) <= volta)
    }
  }],
  ['reembolso no meio da renovação da Stripe (saldo lido antes): o crédito reembolsado não volta e a cota fica', async (m) => {
    const [id, t] = await m.doisTrilhos('stripe', 0); await m.avulso(id, 35); const lido = (await m.conta(id)).video_credits
    await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }); assert.equal((await m.conta(id)).video_credits, 35)
    await m.renovaSite(id, 'stripe', lido); assert.equal((await m.conta(id)).video_credits, C.starter)
  }],
  ['reembolso desfeito no meio da renovação (saldo lido antes): nada do que voltou se perde, nas duas ordens e com aviso repetido', async (m) => {
    for (const trilho of ['stripe', 'paypal']) for (const [sobra, fim] of [[1, 40], [39, 40], [40, 40], [41, 41], [150, 150]]) for (const voltaAntes of [true, false]) {
      const [id, t] = await m.doisTrilhos(trilho, C.basic - sobra); const nome = `${trilho} ${sobra} ${voltaAntes}`; const saldo = async () => (await m.conta(id)).video_credits
      await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }, {}, { signedDate: agora - 3 }); const lido = await saldo(); assert.equal(lido, 0)
      const volta = () => m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora - 2 })
      if (voltaAntes) { await volta(); assert.equal(await saldo(), sobra, nome); await m.renovaSite(id, trilho, lido) } else { await m.renovaSite(id, trilho, lido); await volta() }
      assert.equal(await saldo(), fim, nome); assert.equal(await m.resto(id), fim - C.starter, nome)
      await volta(); assert.equal(await saldo(), fim, `${nome} repetido`)
      await m.apple('REFUND', null, { ...t, revocationDate: agora - 400 }, {}, { signedDate: agora - 1 }); assert.equal(await saldo(), C.starter, `${nome} reembolso de novo`)
    }
  }],
  ['avulso comprado no meio da renovação (saldo lido antes) fica', async (m) => {
    const [id] = await m.doisTrilhos('stripe', 0); await m.gasta(id, C.basic); await m.avulso(id, 60); await m.renovaSite(id, 'stripe', 0); assert.equal((await m.conta(id)).video_credits, 60)
  }],
  ['Dodo segue a regra dela: o saldo vira a cota, mesmo com o reembolso desfeito no meio', async (m) => {
    const [id, t] = await m.doisTrilhos('dodo', 0); await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }, {}, { signedDate: agora - 3 }); await m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora - 2 })
    assert.equal((await m.conta(id)).video_credits, C.basic); await m.renovaSite(id, 'dodo'); assert.deepEqual([(await m.conta(id)).video_credits, await m.resto(id), (await m.conta(id)).apple_site_quota], [C.starter, 0, null])
  }],
  ['o recado da cota nunca fica gravado, e o navegador não consegue usá-lo', async (m) => {
    const [id, t] = await m.doisTrilhos('dodo', 0); assert.equal((await m.conta(id)).apple_site_quota, null)
    await m.db.exec(`begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${id}', true); update public.profiles set apple_site_quota = 40 where id = '${id}'; update public.profiles set apple_site_quota = -40 where id = '${id}'; commit;`)
    assert.deepEqual([(await m.conta(id)).apple_site_quota, await m.resto(id)], [null, C.basic]); await m.renovaSite(id, 'dodo'); assert.equal((await m.conta(id)).apple_site_quota, null)
    await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }); assert.equal((await m.conta(id)).video_credits, C.starter)
  }],
  ['o acompanhamento falha na renovação do site: a renovação entra e o reembolso sai certo depois', async (m) => {
    const [id, t] = await m.doisTrilhos('dodo', C.basic - 40); await m.db.exec('alter table public.apple_grants add constraint quebra2 check (remaining > 0) not valid')
    try { await m.renovaSite(id, 'dodo') } finally { await m.db.exec('alter table public.apple_grants drop constraint quebra2') }
    assert.equal((await m.conta(id)).video_credits, C.starter); await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }); assert.equal((await m.conta(id)).video_credits, C.starter)
  }],
  ['navegador regravando o próprio plano, com o saldo um a menos, não apaga a origem do saldo', async (m) => {
    const id = await m.pessoa({ plan: 'basic', is_pro: true, stripe_subscription_id: 'sub_11' }); const t = tx(id); await m.app(t, id)
    await m.db.exec(`begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${id}', true); update public.profiles set is_pro = true, plan = 'basic', video_credits = video_credits - 1 where id = '${id}'; commit;`)
    assert.equal((await m.conta(id)).video_credits, C.basic - 1); await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }); assert.equal((await m.conta(id)).video_credits, 0)
  }],
  ['o acompanhamento falha: o saldo é gravado, o gasto fica anotado e o reembolso sai certo', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id); await m.avulso(id, 35); const faltas = async () => (await m.um('select count(*)::int n, coalesce(sum(spent), 0)::int s from public.apple_track_misses where user_id = $1', [id]))
    await m.db.exec('alter table public.apple_grants add constraint quebra check (remaining not between 1 and 149) not valid')
    try { await m.gasta(id, 60) } finally { await m.db.exec('alter table public.apple_grants drop constraint quebra') }
    assert.equal((await m.conta(id)).video_credits, C.basic + 35 - 60); assert.deepEqual(await faltas(), { n: 1, s: 60 })
    await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }); assert.deepEqual(await fim(m, id), ['free', false, 35]); assert.deepEqual(await faltas(), { n: 0, s: 0 })
  }],
  ['nem a anotação da falha funciona: o saldo é gravado do mesmo jeito', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id)
    await m.db.exec('alter table public.apple_grants rename to fora_g; alter table public.apple_track_misses rename to fora_m')
    try { await m.gasta(id, 60) } finally { await m.db.exec('alter table public.fora_g rename to apple_grants; alter table public.fora_m rename to apple_track_misses') }
    assert.equal((await m.conta(id)).video_credits, C.basic - 60)
  }],
  ['conta sem crédito da Apple sai antes da conta; leitura da Apple fora não derruba a cobrança do site', async (m) => {
    const id = await m.pessoa({ video_credits: 100, stripe_subscription_id: 'sub_13' }); const { d } = await m.um("select pg_get_functiondef('public.apple_spend(uuid, integer)'::regprocedure) d")
    await m.db.exec("create or replace function public.apple_spend(p_user uuid, p_spent integer) returns void language plpgsql security definer set search_path to '' as $$ begin raise exception 'não era para chegar aqui'; end $$")
    try { await m.gasta(id, 30) } finally { await m.db.exec(d) }
    assert.equal((await m.um('select count(*)::int n from public.apple_track_misses where user_id = $1', [id])).n, 0)
    await m.db.exec('alter table public.apple_subscriptions rename to fora_s')
    try { await m.db.query("update public.profiles set video_credits = 150, plan = 'basic', is_pro = true where id = $1", [id]) } finally { await m.db.exec('alter table public.fora_s rename to apple_subscriptions') }
    assert.deepEqual(await fim(m, id), ['basic', true, 150])
  }],
  ['ordem das travas: toda função pega a linha da conta antes de tocar nas concessões', async (m) => {
    const fs = (await m.db.query("select proname nome, prosrc src from pg_proc where pronamespace = 'public'::regnamespace and proname like 'apple\\_%'")).rows; const mexe = /(update|delete from|insert into) public\.apple_grants|from public\.apple_grants[^;]*for update|apple_close_quota\(/
    const trava = fs.find((f) => f.nome === 'apple_lock_user').src; const conta = trava.indexOf('from public.profiles where id = p_user for update'); assert.ok(conta > 0 && conta < trava.indexOf('apple_settle('))
    const portas = fs.filter((f) => mexe.test(f.src) && !['apple_close_quota', 'apple_spend', 'apple_site_renewal'].includes(f.nome)); assert.deepEqual(portas.map((f) => f.nome).sort(), ['apple_apply_transaction', 'apple_refill_month', 'apple_restore_transaction', 'apple_revert_transaction'])
    for (const f of portas) { const p = f.src.indexOf('perform public.apple_lock_user('); assert.ok(p > 0 && p < f.src.search(mexe), f.nome) }
    // a renovação do site é gatilho ANTES da gravação em profiles: a linha da conta já está travada por quem gravou
    assert.match((await m.um("select pg_get_triggerdef(oid) d from pg_trigger where tgname = 'zz_apple_site_renewal'")).d, /BEFORE UPDATE OF apple_site_quota ON public\.profiles FOR EACH ROW/)
  }],
  ['reembolso que falhou, volta no meio e a Apple reenvia o mesmo aviso: vale a volta', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id); const bom = m.deps.rpc
    const jws = aviso('REFUND', null, { ...t, revocationDate: agora - HORA - 500 }, {}, { signedDate: agora - HORA }) // no reenvio o aviso é o mesmo, com o mesmo signedDate
    m.deps.rpc = async () => { throw new Error('fora') }; const calado = console.error; console.error = () => {}
    try { assert.equal((await m.apos(jws)).status, 500) } finally { m.deps.rpc = bom; console.error = calado }
    await m.apple('REFUND_REVERSED', null, t, {}, { signedDate: agora - 1000 }); assert.equal((await m.apos(jws)).body.state, 'stale'); assert.deepEqual(await fim(m, id), ['basic', true, C.basic])
  }],
  ['quem não compra pela Apple: gasto, pacote e renovação do site dão as mesmas contas', async (m) => {
    const id = await m.pessoa({ plan: 'basic', is_pro: true, stripe_subscription_id: 'sub_12', video_credits: 100 }); await m.gasta(id, 30); await m.avulso(id, 35); assert.equal((await m.conta(id)).video_credits, 105)
    await m.db.query("update public.profiles set video_credits = 150, plan = 'basic', is_pro = true where id = $1", [id]); await m.gasta(id, 500); assert.deepEqual(await fim(m, id), ['basic', true, 0])
    assert.equal((await m.um('select count(*)::int n from public.apple_grants where user_id = $1', [id])).n, 0)
  }],
  ['compra: plano entra, créditos somam, pagamento uma vez', async (m) => {
    const id = await m.pessoa({ video_credits: 20 }); const t = tx(id)
    const r = await m.app(t, id)
    assert.equal(r.status, 200); assert.deepEqual([r.body.state, r.body.plan, r.body.credits], ['granted', 'basic', 20 + C.basic])
    const c = await m.conta(id); assert.deepEqual([c.plan, c.is_pro, c.video_credits, c.has_paid], ['basic', true, 20 + C.basic, true])
    const [p, ...mais] = await m.eventos('payment_success', id)
    assert.equal(mais.length, 0); assert.deepEqual([p.metadata.provider, p.metadata.amount_total, p.metadata.currency, p.metadata.tier], ['apple', 2499, 'usd', 'basic'])
  }],
  ['a mesma compra pelo app, de novo pelo app e pelo aviso: uma concessão', async (m) => {
    const id = await m.pessoa(); const t = tx(id)
    await m.app(t, id)
    assert.equal((await m.app(t, id)).body.state, 'already_granted')
    const a = aviso('SUBSCRIBED', 'INITIAL_BUY', t)
    assert.equal((await m.apos(a)).body.state, 'already_granted'); assert.equal((await m.apos(a)).body.state, 'already_recorded')
    assert.equal((await m.conta(id)).video_credits, C.basic); assert.equal((await m.eventos('payment_success', id)).length, 1)
    assert.equal(Number((await m.um('select count(*) n from public.apple_events')).n) >= 1, true)
  }],
  ['duas entregas disparadas juntas: uma concessão', async (m) => {
    const id = await m.pessoa(); const t = tx(id)
    const rs = await Promise.all([m.app(t, id), m.apple('SUBSCRIBED', 'INITIAL_BUY', t), m.app(t, id)])
    assert.deepEqual(rs.map((r) => r.body.state).sort(), ['already_granted', 'already_granted', 'granted']); assert.equal((await m.conta(id)).video_credits, C.basic)
  }],
  ['renovação: a cota do mês não acumula e o crédito comprado à parte fica', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id)
    await m.db.query('update public.profiles set video_credits = 7 where id = $1', [id])
    const r1 = renova(t); assert.equal((await m.apple('DID_RENEW', null, r1)).body.state, 'granted'); assert.equal((await m.conta(id)).video_credits, C.basic)
    await m.db.query('update public.profiles set video_credits = $2 where id = $1', [id, C.basic + 1000])
    await m.apple('DID_RENEW', 'BILLING_RECOVERY', renova(r1, { purchaseDate: r1.purchaseDate + DIA })); assert.equal((await m.conta(id)).video_credits, C.basic + 1000)
    assert.equal((await m.eventos('payment_success', id)).length, 3)
  }],
  ['subir de plano no meio do mês: sai a cota antiga, entra a nova, o resto fica', async (m) => {
    const id = await m.pessoa({ video_credits: 300 }); const t = tx(id, { productId: 'com.usekineo.app.starter.monthly' }); await m.app(t, id)
    const s = tx(id, { originalTransactionId: t.originalTransactionId, productId: 'com.usekineo.app.studio.monthly', purchaseDate: agora - 1000 })
    assert.equal((await m.apple('DID_CHANGE_RENEWAL_PREF', 'UPGRADE', s)).body.state, 'granted')
    const c = await m.conta(id); assert.deepEqual([c.plan, c.video_credits, c.cinematic_tokens], ['pro', 300 + C.pro, 1])
    assert.equal((await m.app({ ...t, isUpgraded: true }, id)).body.state, 'recorded')
  }],
  ['descer de plano: nada muda agora, vale na renovação', async (m) => {
    const id = await m.pessoa(); const t = tx(id, { productId: 'com.usekineo.app.studio.monthly' }); await m.app(t, id)
    await m.apple('DID_CHANGE_RENEWAL_PREF', 'DOWNGRADE', t, { autoRenewProductId: 'com.usekineo.app.starter.monthly' })
    assert.equal((await m.conta(id)).plan, 'pro'); assert.equal((await m.assinatura(t)).next_product_id, 'com.usekineo.app.starter.monthly')
    await m.apple('DID_RENEW', null, renova(t, { productId: 'com.usekineo.app.starter.monthly' }))
    const c = await m.conta(id); assert.deepEqual([c.plan, c.cinematic_tokens], ['starter', 0])
  }],
  ['desligou a renovação: continua até vencer; venceu: volta ao grátis e o saldo fica', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id)
    await m.apple('DID_CHANGE_RENEWAL_STATUS', 'AUTO_RENEW_DISABLED', t, { autoRenewStatus: 0 })
    assert.equal((await m.conta(id)).plan, 'basic'); assert.equal((await m.assinatura(t)).auto_renews, false)
    await m.envelhecer(t, 31); await m.apple('EXPIRED', 'VOLUNTARY', t)
    const c = await m.conta(id); assert.deepEqual([c.plan, c.is_pro, c.video_credits], ['free', false, C.basic])
    const volta = tx(id, { originalTransactionId: t.originalTransactionId }); await m.apple('SUBSCRIBED', 'RESUBSCRIBE', volta)
    const d = await m.conta(id); assert.deepEqual([d.plan, d.video_credits, (await m.assinatura(t)).auto_renews], ['basic', C.basic * 2, true])
  }],
  ['aviso de vencimento velho ou de período anterior não derruba quem renovou', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id); await m.apple('DID_RENEW', null, renova(t))
    await m.apple('EXPIRED', 'BILLING_RETRY', t, {}, { signedDate: agora - DIA }); assert.equal((await m.conta(id)).plan, 'basic')
    await m.apple('EXPIRED', 'BILLING_RETRY', t, {}, { signedDate: agora + 1000 }); assert.equal((await m.conta(id)).plan, 'basic')
    assert.equal((await m.assinatura(t)).status, 'active')
  }],
  ['cartão recusado: com carência mantém; sem carência cai no fim do período', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id); await m.envelhecer(t, 31)
    await m.apple('DID_FAIL_TO_RENEW', 'GRACE_PERIOD', t, { gracePeriodExpiresDate: agora + 5 * DIA }, { signedDate: agora - 3000 })
    assert.equal((await m.conta(id)).plan, 'basic')
    await m.apple('DID_FAIL_TO_RENEW', null, t, {}, { signedDate: agora - 2000 }); assert.equal((await m.conta(id)).plan, 'free')
    await m.apple('DID_RENEW', 'BILLING_RECOVERY', renova(t)); assert.equal((await m.conta(id)).plan, 'basic'); assert.equal((await m.conta(id)).video_credits, C.basic)
  }],
  ['reembolso depois da compra: tira plano e o que sobrou, nunca abaixo de zero; desfeito: devolve igual', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id)
    await m.db.query('update public.profiles set video_credits = 30 where id = $1', [id])
    const volta = { ...t, revocationDate: agora - 500, revocationReason: 0 }
    await m.apple('REFUND', null, volta); await m.apple('REFUND', null, volta)
    let c = await m.conta(id); assert.deepEqual([c.plan, c.video_credits], ['free', 0]); assert.equal((await m.eventos('apple_refund', id)).length, 1)
    assert.equal((await m.app(t, id)).body.state, 'already_granted'); assert.equal((await m.conta(id)).video_credits, 0)
    await m.apple('REFUND_REVERSED', null, t); await m.apple('REFUND_REVERSED', null, t)
    c = await m.conta(id); assert.deepEqual([c.plan, c.video_credits], ['basic', 30])
  }],
  ['reembolso antes da compra: não concede; desfeito: concede uma vez', async (m) => {
    const id = await m.pessoa(); const t = tx(id)
    await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 })
    const r = await m.app(t, id); assert.deepEqual([r.status, r.body.state], [200, 'recorded']); assert.equal((await m.conta(id)).video_credits, 0)
    await m.apple('REFUND_REVERSED', null, t); await m.apple('REFUND_REVERSED', null, t); assert.equal((await m.conta(id)).video_credits, C.basic)
  }],
  ['reembolso de um mês antigo não tira o crédito do mês atual', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id); await m.apple('DID_RENEW', null, renova(t))
    await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 })
    const c = await m.conta(id); assert.deepEqual([c.plan, c.video_credits], ['basic', C.basic])
  }],
  ['duas lojas: crédito pago entra, fica o maior plano e, vencendo a Apple, vale o do site', async (m) => {
    const id = await m.pessoa({ plan: 'starter', is_pro: true, video_credits: 10, stripe_subscription_id: 'sub_1', stripe_customer_id: 'cus_1' })
    const t = tx(id, { productId: 'com.usekineo.app.studio.monthly' }); await m.app(t, id)
    let c = await m.conta(id); assert.deepEqual([c.plan, c.video_credits, c.stripe_subscription_id], ['pro', 10 + C.pro, 'sub_1']); assert.equal((await m.eventos('apple_two_stores', id)).length, 1)
    await m.envelhecer(t, 31); await m.apple('EXPIRED', 'VOLUNTARY', t)
    c = await m.conta(id); assert.deepEqual([c.plan, c.is_pro], ['starter', true])
  }],
  ['Stripe e Dodo reenviam a ativação com a Apple segurando o plano maior: um crédito só', async (m) => {
    for (const coluna of ['stripe_subscription_id', 'dodo_subscription_id']) {
      const id = await m.pessoa(); await m.app(tx(id, { productId: 'com.usekineo.app.studio.monthly' }), id)
      const pedido = { userId: id, tier: 'starter', subscriptionId: 'sub_' + coluna, subscriptionColumn: coluna }
      assert.equal((await m.concede(m.admin, pedido)).resumed, false); assert.equal((await m.concede(m.admin, pedido)).resumed, true)
      const c = await m.conta(id); assert.deepEqual([c.plan, c.video_credits], ['pro', C.pro + C.starter])
      await assert.rejects(m.concede({ from: (t) => { if (t === 'apple_subscriptions') throw new Error('fora'); return m.admin.from(t) } }, pedido)); assert.equal((await m.conta(id)).video_credits, C.pro + C.starter)
      assert.equal((await m.concede(m.admin, { ...pedido, subscriptionId: 'outra' })).resumed, false)
    }
  }],
  ['cobrança do site falha e volta no mesmo plano: vencendo a Apple, quem paga no site continua', async (m) => {
    const id = await m.pessoa({ plan: 'pro', is_pro: true, stripe_subscription_id: 'sub_5', cinematic_tokens: 1 }); const t = tx(id, { productId: 'com.usekineo.app.studio.monthly' }); await m.app(t, id)
    await m.db.query("update public.profiles set is_pro = false, plan = 'free' where id = $1", [id]); assert.equal((await m.conta(id)).plan, 'pro')
    await m.db.query("update public.profiles set is_pro = true, plan = 'pro' where id = $1", [id])
    await m.envelhecer(t, 31); await m.apple('EXPIRED', 'VOLUNTARY', t); const c = await m.conta(id); assert.deepEqual([c.plan, c.is_pro], ['pro', true])
  }],
  ['reembolsada, assina menor no site, reembolso desfeito: vencendo a Apple, volta ao plano do site', async (m) => {
    const id = await m.pessoa(); const t = tx(id, { productId: 'com.usekineo.app.studio.monthly' }); await m.app(t, id); await m.apple('REFUND', null, { ...t, revocationDate: agora - 500 }); assert.equal((await m.conta(id)).plan, 'free')
    await m.db.query("update public.profiles set is_pro = true, plan = 'starter', stripe_subscription_id = 'sub_6' where id = $1", [id]); assert.equal((await m.conta(id)).plan, 'starter')
    await m.apple('REFUND_REVERSED', null, t); assert.equal((await m.conta(id)).plan, 'pro')
    await m.envelhecer(t, 31); await m.apple('EXPIRED', 'VOLUNTARY', t); const c = await m.conta(id); assert.deepEqual([c.plan, c.is_pro], ['starter', true])
  }],
  ['venceu, trocou de plano no site e voltou a assinar na Apple: a volta é para o plano de agora', async (m) => {
    const id = await m.pessoa({ plan: 'starter', is_pro: true, stripe_subscription_id: 'sub_7' }); const t = tx(id, { productId: 'com.usekineo.app.studio.monthly' }); await m.app(t, id)
    await m.envelhecer(t, 31); await m.apple('EXPIRED', 'VOLUNTARY', t); await m.db.query("update public.profiles set plan = 'basic' where id = $1", [id])
    await m.apple('SUBSCRIBED', 'RESUBSCRIBE', tx(id, { originalTransactionId: t.originalTransactionId, productId: 'com.usekineo.app.studio.monthly' })); assert.equal((await m.conta(id)).plan, 'pro')
    await m.envelhecer(t, 31); await m.apple('EXPIRED', 'VOLUNTARY', t); assert.equal((await m.conta(id)).plan, 'basic')
  }],
  ['reembolso da renovação que nada somou não tira o pacote avulso; desfeito, nada soma', async (m) => {
    const id = await m.pessoa(); const t = tx(id, { productId: 'com.usekineo.app.starter.monthly' }); await m.app(t, id)
    await m.db.query('update public.profiles set video_credits = 100 where id = $1', [id]); const r = renova(t); await m.apple('DID_RENEW', null, r); assert.equal((await m.conta(id)).video_credits, 100)
    await m.apple('REFUND', null, { ...r, revocationDate: agora - 500 }); assert.equal((await m.conta(id)).video_credits, 100)
    await m.apple('REFUND_REVERSED', null, r); assert.equal((await m.conta(id)).video_credits, 100)
  }],
  ['reembolso da troca de plano: sai a cota nova, o avulso fica', async (m) => {
    const id = await m.pessoa({ video_credits: 300 }); const t = tx(id, { productId: 'com.usekineo.app.starter.monthly' }); await m.app(t, id)
    const s = tx(id, { originalTransactionId: t.originalTransactionId, productId: 'com.usekineo.app.studio.monthly', purchaseDate: agora - 1000 }); await m.apple('DID_CHANGE_RENEWAL_PREF', 'UPGRADE', s)
    await m.apple('REFUND', null, { ...s, revocationDate: agora - 500 }); assert.equal((await m.conta(id)).video_credits, 300)
  }],
  ['teste do site começando com a Apple viva não derruba o plano pago', async (m) => {
    const id = await m.pessoa(); const t = tx(id, { productId: 'com.usekineo.app.studio.monthly' }); await m.app(t, id)
    await m.db.query("update public.profiles set is_pro = true, plan = 'starter_trial', stripe_subscription_id = 'sub_8' where id = $1", [id]); assert.equal((await m.conta(id)).plan, 'pro')
  }],
  ['maior plano do site não desce com a compra menor na Apple', async (m) => {
    const id = await m.pessoa({ plan: 'pro', is_pro: true, stripe_subscription_id: 'sub_2', cinematic_tokens: 1 }); const t = tx(id); await m.app(t, id)
    const c = await m.conta(id); assert.deepEqual([c.plan, c.cinematic_tokens], ['pro', 1])
  }],
  ['outro trilho tenta tirar o plano: a conta da Apple fica, e cai quando a Apple vence', async (m) => {
    const id = await m.pessoa({ plan: 'starter', is_pro: true, stripe_subscription_id: 'sub_3', stripe_customer_id: 'cus_3' }); const t = tx(id, { productId: 'com.usekineo.app.studio.monthly' }); await m.app(t, id)
    await m.db.query("update public.profiles set is_pro = false, plan = 'free', cinematic_tokens = 0 where id = $1", [id])
    let c = await m.conta(id); assert.deepEqual([c.plan, c.is_pro, c.cinematic_tokens], ['pro', true, 1])
    await m.apple('DID_RENEW', null, renova(t)); assert.equal((await m.um("select mode from public.apple_grants where user_id = $1 order by n desc limit 1", [id])).mode, 'set')
    await m.envelhecer(t, 70); await m.apple('EXPIRED', 'VOLUNTARY', t); c = await m.conta(id); assert.deepEqual([c.plan, c.is_pro], ['free', false])
  }],
  ['vínculo velho de assinatura encerrada não vira segunda loja', async (m) => {
    const id = await m.pessoa({ dodo_subscription_id: 'dodo_velha' }); const t = tx(id); await m.app(t, id)
    assert.equal((await m.eventos('apple_two_stores', id)).length, 0); await m.apple('DID_RENEW', null, renova(t)); assert.equal((await m.conta(id)).video_credits, C.basic)
    await m.envelhecer(t, 70); await m.apple('EXPIRED', 'VOLUNTARY', t); assert.equal((await m.conta(id)).plan, 'free')
  }],
  ['site assina plano menor depois da Apple: fica o maior e, vencendo a Apple, vale o do site', async (m) => {
    const id = await m.pessoa(); const t = tx(id, { productId: 'com.usekineo.app.studio.monthly' }); await m.app(t, id)
    await m.db.query("update public.profiles set is_pro = true, plan = 'starter', stripe_subscription_id = 'sub_4' where id = $1", [id]); assert.equal((await m.conta(id)).plan, 'pro')
    await m.envelhecer(t, 31); await m.apple('EXPIRED', 'VOLUNTARY', t); assert.equal((await m.conta(id)).plan, 'starter')
  }],
  ['outra conta e conta que não existe: nada concedido, CEO avisada', async (m) => {
    const id = await m.pessoa(); const b = await m.pessoa(); const t = tx(id); assert.equal((await m.app(t, b)).status, 403)
    await m.app(t, id); const troca = renova(t, { appAccountToken: b })
    assert.equal((await m.app(troca, b)).status, 403); assert.equal((await m.conta(b)).video_credits, 0); assert.equal((await m.eventos('apple_purchase_other_account', b)).length, 1)
    const sem = tx(uid(999999)); assert.equal((await m.apple('SUBSCRIBED', 'INITIAL_BUY', sem)).body.state, 'orphan'); assert.equal((await m.app(tx(undefined), id)).status, 400)
    assert.equal((await m.eventos('apple_purchase_orphan', null)).length, 2)
  }],
  ['conta apagada: o registro da cobrança fica sem a pessoa e os avisos seguintes não quebram', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id); await m.db.query('delete from auth.users where id = $1', [id])
    assert.equal((await m.assinatura(t)).user_id, null)
    assert.equal((await m.apple('REFUND', null, { ...t, revocationDate: agora })).status, 200); assert.equal((await m.apple('DID_RENEW', null, renova(t))).body.state, 'orphan')
  }],
  ['Sandbox só concede em conta da lista e não conta como pagamento', async (m) => {
    const id = await m.pessoa(); const t = tx(id, { environment: 'Sandbox' })
    assert.deepEqual([(await m.app(t, id)).body.state, (await m.conta(id)).plan], ['recorded', 'free']); await m.naLista(id)
    assert.deepEqual([(await m.app(t, id)).body.state, (await m.conta(id)).plan], ['granted', 'basic']); assert.equal((await m.eventos('payment_success', id)).length, 0)
  }],
  ['entrega atrasada de período encerrado: anota, não concede, CEO avisada', async (m) => {
    const id = await m.pessoa(); const t = tx(id, { purchaseDate: agora - 60 * DIA }); assert.equal((await m.app(t, id)).body.state, 'recorded')
    assert.deepEqual([(await m.conta(id)).plan, (await m.eventos('apple_purchase_late', id)).length], ['free', 1])
  }],
  ['aviso de assinatura que ainda não temos: concede e aplica a mudança', async (m) => {
    const id = await m.pessoa(); const t = tx(id); await m.apple('DID_CHANGE_RENEWAL_STATUS', 'AUTO_RENEW_DISABLED', t, { autoRenewStatus: 0 })
    assert.deepEqual([(await m.conta(id)).plan, (await m.assinatura(t)).auto_renews], ['basic', false])
  }],
  ['navegador não lê as tabelas nem chama as funções', async (m) => {
    for (const papel of ['anon', 'authenticated']) {
      for (const t of ['apple_events', 'apple_subscriptions', 'apple_grants', 'apple_decisions', 'apple_track_misses']) for (const p of ['select', 'insert', 'update', 'delete']) assert.equal((await m.um(`select has_table_privilege('${papel}', 'public.${t}', '${p}') v`)).v, false)
      const fs = (await m.db.query("select p.oid::regprocedure::text f, has_function_privilege($1, p.oid, 'execute') v from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'apple\\_%'", [papel])).rows
      assert.ok(fs.length >= 17); assert.deepEqual(fs.filter((f) => f.v), [])
    }
    const id = await m.pessoa(); const t = tx(id); await m.app(t, id)
    await m.db.exec(`begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${id}', true); update public.profiles set is_pro = false, plan = 'free', video_credits = 5 where id = '${id}'; commit;`)
    assert.deepEqual([(await m.conta(id)).plan, (await m.conta(id)).video_credits], ['basic', 5])
    // com vínculo do site: o navegador também não mexe na anotação de qual plano é de lá
    const dois = await m.pessoa({ plan: 'starter', is_pro: true, stripe_subscription_id: 'sub_9' }); const u = tx(dois, { productId: 'com.usekineo.app.studio.monthly' }); await m.app(u, dois); const antes = await m.assinatura(u)
    await m.db.exec(`begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${dois}', true); update public.profiles set is_pro = false, plan = 'free' where id = '${dois}'; commit;`)
    assert.deepEqual(await m.assinatura(u), antes); assert.deepEqual([(await m.conta(dois)).plan, (await m.conta(dois)).is_pro], ['pro', true])
  }],
]

console.log('Parte 1 · assinatura')
const M = await mundo()
await caso('raiz da Apple embutida confere com a impressão digital publicada; outra raiz é recusada', async () => {
  const { appleRootG3 } = carregador()('lib/payments/apple/verify.ts')
  assert.match(new (require('node:crypto').X509Certificate)(appleRootG3()).subject, /Apple Root CA - G3/); assert.throws(() => appleRootG3(boa.raiz.toString('base64')))
})
await caso('cadeia de outra raiz, texto mexido, sem assinatura e ambiente de brinquedo: 400 e nada gravado', async () => {
  const id = await M.pessoa(); const t = tx(id)
  const certo = boa.assinar(t); const [h, , s] = certo.split('.')
  const mexido = `${h}.${Buffer.from(JSON.stringify({ ...t, productId: 'com.usekineo.app.studio.yearly' })).toString('base64url')}.${s}`
  const nenhuma = `${Buffer.from(JSON.stringify({ alg: 'none', x5c: boa.x5c })).toString('base64url')}.${certo.split('.')[1]}.`
  for (const jws of [outra.assinar(t), outra.assinar(t, { x5c: boa.x5c }), mexido, nenhuma, 'a.b.c', '', null, 7, boa.assinar({ ...t, environment: 'Xcode' }), boa.assinar({ ...t, environment: 'LocalTesting' }), 'x'.repeat(70_000)]) assert.equal((await M.cru(jws, id)).status, 400)
  assert.equal((await M.conta(id)).video_credits, 0); assert.equal(await M.assinatura(t), null)
})
await caso('outro app, produto fora do catálogo, compra em família e compra avulsa: 400', async () => {
  const id = await M.pessoa()
  for (const x of [{ bundleId: 'com.outro.app' }, { productId: 'com.usekineo.app.business.monthly' }, { inAppOwnershipType: 'FAMILY_SHARED' }, { type: 'Consumable' }]) assert.equal((await M.app(tx(id, x), id)).status, 400)
  const t = tx(id); const falso = aviso('SUBSCRIBED', null, t, {}, { corpo: { data: { environment: 'Production', bundleId: 'com.usekineo.app', appAppleId: 1, signedTransactionInfo: boa.assinar(t) } } })
  assert.equal((await M.apos(falso)).status, 400)
  const trocado = aviso('SUBSCRIBED', null, t, {}, { corpo: { data: { environment: 'Production', bundleId: 'com.usekineo.app', appAppleId: 6849405131, signedTransactionInfo: outra.assinar(t) } } })
  assert.equal((await M.apos(trocado)).status, 400); assert.equal((await M.conta(id)).video_credits, 0)
})
await caso('checagem online ligada no site; rede fora vira 503 e nada é gravado', async () => {
  const { createAppleVerifier } = carregador()('lib/payments/apple/verify.ts')
  assert.match(ler('lib/payments/apple/verify.ts'), /options\.onlineChecks \?\? true/)
  assert.doesNotMatch(['app/api/apple/transactions/route.ts', 'app/api/apple/notifications/route.ts', 'lib/payments/apple/server.ts'].map(ler).join('\n'), /onlineChecks|roots/)
  const id = await M.pessoa(); const t = tx(id); const real = createAppleVerifier('Production', { roots: [boa.raiz], onlineChecks: true })
  await assert.rejects(real.transaction(boa.assinar(t)), { name: 'AppleVerifyError' }) // a cadeia de teste não diz onde consultar
  const { VerificationException, VerificationStatus, SignedDataVerifier } = require('@apple/app-store-server-library')
  const guardado = SignedDataVerifier.prototype.checkOCSPStatus
  SignedDataVerifier.prototype.checkOCSPStatus = async () => { throw new VerificationException(VerificationStatus.RETRYABLE_VERIFICATION_FAILURE) }
  try {
    const { handleSignedTransaction } = carregador()('lib/payments/apple/apply.ts')
    await assert.rejects(real.transaction(boa.assinar(t)), { kind: 'retry' })
    const mesmo = carregador(); const { createAppleVerifier: criar } = mesmo('lib/payments/apple/verify.ts')
    const r = await mesmo('lib/payments/apple/apply.ts').handleSignedTransaction(boa.assinar(t), id, { ...M.deps, verifierFor: () => criar('Production', { roots: [boa.raiz], onlineChecks: true }) })
    assert.equal(r.status, 503); assert.equal(typeof handleSignedTransaction, 'function'); assert.equal(await M.assinatura(t), null)
  } finally { SignedDataVerifier.prototype.checkOCSPStatus = guardado }
})
await caso('banco fora: 500, e o aviso não fica marcado como recebido', async () => {
  const id = await M.pessoa(); const t = tx(id); const jws = aviso('SUBSCRIBED', null, t); const bom = M.deps.rpc; const antes = await M.um('select count(*)::int n from public.apple_events')
  M.deps.rpc = async () => { throw new Error('fora') }
  try { assert.equal((await M.apos(jws)).status, 500); assert.equal((await M.app(t, id)).status, 500) } finally { M.deps.rpc = bom }
  assert.deepEqual(await M.um('select count(*)::int n from public.apple_events'), antes); assert.equal((await M.apos(jws)).body.state, 'granted')
})
await caso('aviso de teste e avisos sem transação: gravados, 200', async () => {
  const jws = boa.assinar({ notificationType: 'TEST', notificationUUID: 'n-teste', version: '2.0', signedDate: agora, data: { environment: 'Sandbox', bundleId: 'com.usekineo.app', appAppleId: 6849405131 } })
  assert.equal((await M.apos(jws)).body.state, 'recorded'); assert.equal((await M.apos(jws)).body.state, 'already_recorded')
})

console.log('Parte 2 · banco')
for (const [nome, fn] of CENARIOS) await caso(nome, () => fn(M))
await caso('a tela e o banco dão a mesma resposta para "assinatura viva"', async () => {
  const { appleSubAlive } = carregador()('lib/payments/apple/viva.ts')
  for (const status of ['active', 'grace', 'retry', 'expired', 'revoked']) for (const d of [-9, -6, 1]) for (const g of [null, -1, 3]) {
    const s = { status, expires_at: new Date(Date.now() + d * DIA).toISOString(), grace_until: g === null ? null : new Date(Date.now() + g * DIA).toISOString() }
    assert.equal(appleSubAlive(s, Date.now()), (await M.um('select public.apple_sub_alive($1, $2, $3) v', [s.status, s.expires_at, s.grace_until])).v, JSON.stringify(s))
  }
})
await caso('catálogo: seis produtos, crédito e preço do código; moeda estrangeira vai pelo preço de tabela com o cobrado ao lado', async () => {
  const { APPLE_PRODUCT_IDS, appleProduct, applePaymentAmount } = carregador()('lib/payments/apple/catalog.ts')
  assert.equal(APPLE_PRODUCT_IDS.length, 6)
  for (const [nome, tier] of [['starter', 'starter'], ['creator', 'basic'], ['studio', 'pro']]) for (const [fim, preco] of [['monthly', MENSAL], ['yearly', Object.fromEntries(Object.entries(ANNUAL_PRICES).map(([t, x]) => [t, x.usd]))]]) {
    const p = appleProduct(`com.usekineo.app.${nome}.${fim}`); assert.deepEqual([p.tier, p.credits, p.listUsdMinor], [tier, C[tier], preco[tier]])
  }
  const p = appleProduct('com.usekineo.app.studio.monthly')
  assert.deepEqual(applePaymentAmount(p, 129900, 'BRL'), { amount_total: 12990, currency: 'brl' })
  assert.deepEqual(applePaymentAmount(p, 4500000, 'JPY'), { amount_total: MENSAL.pro, currency: 'usd', amount_source: 'list_price_usd', charged_amount: 4500, charged_currency: 'jpy' })
})

console.log('Parte 3 · portas')
const proibido = { from() { throw new Error('leu o banco com a chave desligada') }, rpc() { throw new Error('leu o banco com a chave desligada') } }
function rotas({ usuario = null, admin = proibido, trocas } = {}) {
  return carregador({ trocas, falsos: { '@supabase/supabase-js': { createClient: () => admin }, '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: usuario } }) } }) } } })
}
const { NextRequest } = (() => { try { return require('next/server') } catch { return require('next/server.js') } })()
const pedir = (url, corpo, headers = {}) => new NextRequest(`http://localhost${url}`, corpo === undefined ? { headers } : { method: 'POST', body: JSON.stringify(corpo), headers })
Object.assign(process.env, { NEXT_PUBLIC_SUPABASE_URL: 'http://localhost', SUPABASE_SERVICE_ROLE_KEY: 'teste', CRON_SECRET: 'segredo-de-teste' })
await caso('chave desligada: 404 nas portas, rotina do dia responde 200 sem fazer nada e nenhuma leitura das tabelas novas', async () => {
  const abrir = rotas({ usuario: { id: uid(1) }, trocas: { [CHAVE]: [['COMPRA_PELA_APPLE_LIGADA: boolean = true', 'COMPRA_PELA_APPLE_LIGADA: boolean = false']] } })
  assert.equal((await abrir('app/api/apple/transactions/route.ts').POST(pedir('/api/apple/transactions', {}))).status, 404)
  assert.equal((await abrir('app/api/apple/notifications/route.ts').POST(pedir('/api/apple/notifications', {}))).status, 404)
  assert.equal((await abrir('app/api/cron/apple-annual-refill/route.ts').GET(pedir('/api/cron/apple-annual-refill', undefined, { authorization: 'Bearer segredo-de-teste' }))).status, 200)
  assert.equal(await abrir('lib/payments/apple/viva.ts').applePlanOnTop(proibido, uid(1), { sameSubscription: true, isPro: true }), false)
  const v = abrir('lib/payments/apple/viva.ts'); assert.equal(await v.hasLiveAppleSubscription(uid(1)), false)
  assert.deepEqual([await v.billingSource(uid(1), 'basic'), await v.billingSource(uid(1), 'free'), await v.billingSource(uid(1), null)], ['site', null, null])
})
await caso('sem sessão 401; cabeçalho de outra conta 403; corpo ruim ou grande 400', async () => {
  const eu = { id: uid(1) }; const ir = (usuario, corpo, h) => rotas({ usuario })('app/api/apple/transactions/route.ts').POST(pedir('/api/apple/transactions', corpo, h))
  assert.equal((await ir(null, {})).status, 401); assert.equal((await ir(eu, {})).status, 403); assert.equal((await ir(eu, {}, { 'x-draft-owner': uid(2) })).status, 403)
  assert.equal((await ir(eu, {}, { 'x-draft-owner': uid(1) })).status, 400); assert.equal((await ir(eu, { signedTransaction: 'x'.repeat(70_000) }, { 'x-draft-owner': uid(1) })).status, 400)
})
await caso('conta com Apple viva: billing "apple"; leitura que falha não fecha o caixa', async () => {
  const id = await M.pessoa(); await M.app(tx(id), id)
  const v = rotas({ admin: M.admin })('lib/payments/apple/viva.ts'); assert.equal(await v.hasLiveAppleSubscription(id), true); assert.equal(await v.billingSource(id, 'basic'), 'apple')
  const antes = console.error; console.error = () => {}
  try { assert.equal(await rotas()('lib/payments/apple/viva.ts').hasLiveAppleSubscription(id), false) } finally { console.error = antes }
})
await caso('recarga do anual: ensaio não escreve; depois um crédito por mês vencido, uma vez; vencida sem aviso é encerrada', async () => {
  const id = await M.pessoa(); const t = tx(id, { productId: 'com.usekineo.app.creator.yearly', expiresDate: agora + 365 * DIA }); await M.app(t, id)
  await M.db.query("update public.apple_subscriptions set period_started_at = now() - interval '75 days' where original_transaction_id = $1", [t.originalTransactionId])
  await M.db.query('update public.profiles set video_credits = 3 where id = $1', [id])
  const morto = await M.pessoa(); const u = tx(morto); await M.app(u, morto); await M.envelhecer(u, 45)
  const ir = async (q, h = { authorization: 'Bearer segredo-de-teste' }) => { const r = await rotas({ admin: M.admin })('app/api/cron/apple-annual-refill/route.ts').GET(pedir(`/api/cron/apple-annual-refill${q}`, undefined, h)); return { status: r.status, corpo: await r.json() } }
  assert.equal((await ir('?confirm=SEND', {})).status, 401)
  const meus = (r) => r.corpo.refills.filter((x) => x.original === t.originalTransactionId)
  assert.deepEqual(meus(await ir('')).map((x) => [x.month, x.state]), [[1, 'planned'], [2, 'planned']]); assert.equal((await M.conta(id)).video_credits, 3); assert.equal((await M.conta(morto)).plan, 'basic')
  assert.deepEqual(meus(await ir('?confirm=SEND')).map((x) => x.state), ['granted', 'granted']); assert.equal((await M.conta(id)).video_credits, C.basic); assert.equal((await M.conta(morto)).plan, 'free')
  await M.db.query('update public.profiles set video_credits = 1 where id = $1', [id]); assert.equal(meus(await ir('?confirm=SEND')).length, 0); assert.equal((await M.conta(id)).video_credits, 1)
  assert.equal((await M.um('select public.apple_refill_month($1, $2, 5, 10) r', ['Production', t.originalTransactionId])).r.state, 'not_due')
  // reembolso do ano: sai só o que ainda é do plano (1 crédito); o que entrou por fora fica
  await M.db.query('update public.profiles set video_credits = $2 where id = $1', [id, C.basic + 1000]); await M.apple('REFUND', null, { ...t, revocationDate: agora }); assert.equal((await M.conta(id)).video_credits, C.basic + 999)
})
await caso('os checkouts recusam assinatura nova e deixam o pacote avulso; a rotina está agendada com o token', async () => {
  const s = ler('app/api/stripe/checkout/route.ts'); const corpo = s.slice(s.indexOf('async function buildAndRedirect('), s.indexOf('async function buildGuestSubscriptionAndRedirect('))
  assert.equal(s.split('hasLiveAppleSubscription(').length, 2); assert.ok(corpo.indexOf('hasLiveAppleSubscription(user.id)') > corpo.indexOf('if (!profile) {') && corpo.indexOf('hasLiveAppleSubscription(user.id)') < corpo.indexOf('stripe.checkout.sessions.create'))
  const d = ler('app/api/dodo/checkout/route.ts'); assert.match(d, /if \(tier && \(await hasLiveAppleSubscription\(user\.id\)\)\)/)
  const india = d.slice(d.indexOf('async function handleIndia0912')); assert.ok(india.indexOf('hasLiveAppleSubscription(user.id)') > 0 && india.indexOf('hasLiveAppleSubscription(user.id)') < india.indexOf('createDodoIndiaCheckout({'))
  assert.match(ler('app/api/paypal/checkout/route.ts'), /intent\.kind !== 'pack' && \(await hasLiveAppleSubscription\(user\.id\)\)/)
  assert.match(ler('app/api/me/credits/route.ts'), /const app = await camposDoApp\(supabase, user\.id, plan, [\s\S]*json\(\{ \.\.\.app, credits:/)
  assert.equal(JSON.parse(ler('vercel.json')).crons.filter((c) => c.path === '/api/cron/apple-annual-refill?confirm=SEND').length, 1)
})
await caso('desfazer: com cobrança gravada as tabelas ficam; vazias, saem; as contas não mudam', async () => {
  const antes = (await M.db.query('select id, plan, video_credits from public.profiles order by id')).rows
  await M.db.exec(`begin; ${DESFAZER_TESTE}; commit; begin; ${DESFAZER}; commit;`)
  assert.deepEqual((await M.db.query('select id, plan, video_credits from public.profiles order by id')).rows, antes)
  const sobra = async () => (await M.um("select (select count(*)::int from pg_proc where proname like 'apple\\_%') f, (select count(*)::int from pg_class where relname in ('apple_events', 'apple_grants', 'apple_subscriptions', 'apple_decisions', 'apple_track_misses')) t"))
  assert.deepEqual(await sobra(), { f: 0, t: 4 })
  await M.db.exec(`truncate public.apple_events, public.apple_grants, public.apple_subscriptions, public.apple_decisions; begin; ${DESFAZER}; commit;`); assert.deepEqual(await sobra(), { f: 0, t: 0 })
})

console.log('Parte 4 · duas conexões')
const casas = existsSync('/usr/lib/postgresql') ? readdirSync('/usr/lib/postgresql').map((v) => `/usr/lib/postgresql/${v}/bin`).filter((b) => existsSync(`${b}/initdb`) && existsSync(`${b}/psql`)) : []
const bin = process.env.KINEO_PG_BIN ?? casas.at(-1)
if (!bin && process.env.GITHUB_ACTIONS) await caso('PostgreSQL de verdade nesta máquina', () => assert.fail('sem initdb e psql em /usr/lib/postgresql: a prova de duas conexões não rodou'))
else if (!bin) console.log('  AVISO: sem PostgreSQL nesta máquina; a prova de duas conexões não rodou aqui.')
else await caso('duas sessões com a mesma compra, e a mesma pessoa em duas assinaturas: soma certa', async () => {
  const dados = join(pasta, 'pg'); const base = ['-h', pasta, '-p', '55432', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qAt', 'postgres']
  const psql = (sql) => new Promise((ok, falha) => {
    const p = spawn(`${bin}/psql`, base); let saiu = ''; let ruim = ''
    p.stdout.on('data', (d) => { saiu += d }); p.stderr.on('data', (d) => { ruim += d })
    p.on('error', falha); p.on('close', (c) => (c === 0 ? ok(saiu.trim()) : falha(new Error(ruim)))); p.stdin.end(sql)
  })
  execFileSync(`${bin}/initdb`, ['-D', dados, '-U', 'postgres', '-A', 'trust', '--no-sync'], { stdio: 'ignore' })
  execFileSync(`${bin}/pg_ctl`, ['-D', dados, '-w', '-o', `-p 55432 -k ${pasta} -c listen_addresses=''`, '-l', join(pasta, 'pg.log'), 'start'], { stdio: 'ignore' })
  try {
    await psql(`${BASE}\n${EVENTOS}\nbegin; ${MIGRACAO}; commit;`)
    const u = uid(77); await psql(`insert into auth.users (id, email) values ('${u}', 'dois@example.com'); update public.profiles set video_credits = 0 where id = '${u}';`)
    const compra = (t, o, extra = '') => `begin; select public.apple_apply_transaction('${u}', 'Production', '${t}', '${o}', 'p', 'basic', false, 'PURCHASE', 150, now() - interval '1 minute', now() + interval '30 days', now())->>'state'; ${extra} commit;`
    const rs = await Promise.all([psql(compra('T1', 'O1', 'select pg_sleep(1);')), psql(compra('T1', 'O1')), psql(compra('T1', 'O1'))])
    assert.deepEqual(rs.map((r) => r.split('\n')[0]).sort(), ['already_granted', 'already_granted', 'granted'])
    await Promise.all([psql(compra('T2', 'O2', 'select pg_sleep(1);')), psql(compra('T3', 'O3', 'select pg_sleep(1);')), psql(compra('T4', 'O4'))])
    assert.equal(await psql(`select video_credits from public.profiles where id = '${u}'`), '600')
    // a volta das 14h e o reembolso das 13h ao mesmo tempo, na mesma transação: fica a volta
    const decide = (nome, hora, extra = '') => `begin; select public.${nome}('Production', 'T1', 'O1', timestamptz '2026-12-23 ${hora}:00+00')->>'state'; ${extra} commit;`
    await Promise.all([psql(decide('apple_restore_transaction', 14, 'select pg_sleep(1);')), psql(decide('apple_revert_transaction', 13)), psql(decide('apple_revert_transaction', 13))])
    assert.equal(await psql(`select video_credits || ' ' || (select status from public.apple_subscriptions where original_transaction_id = 'O1') from public.profiles where id = '${u}'`), '600 active')
    // débito ao vivo contra reembolso e contra renovação: o débito segura a conta, a Apple chega no meio, e só depois o gatilho toca nas concessões
    const corrida = async (n, daApple) => {
      const v = uid(n); await psql(`insert into auth.users (id, email) values ('${v}', 'c${n}@example.com'); update public.profiles set video_credits = 0 where id = '${v}'; ${compra(`R${n}`, `S${n}`).replace(u, v)} update public.profiles set video_credits = video_credits + 35 where id = '${v}';`)
      const debito = psql(`begin; select 1 from public.profiles where id = '${v}' for update; select pg_sleep(2); update public.profiles set video_credits = video_credits - 60 where id = '${v}'; commit;`)
      await new Promise((ok) => setTimeout(ok, 700))
      const quebrou = (await Promise.allSettled([debito, psql(daApple(v, n))])).filter((r) => r.status === 'rejected').map((r) => String(r.reason.message).split('\n')[0])
      return [quebrou, await psql(`select video_credits || ' ' || (select coalesce(sum(remaining), 0) from public.apple_grants where user_id = '${v}') || ' ' || (select count(*) from public.apple_track_misses) from public.profiles where id = '${v}'`)]
    }
    const reembolso = (_, n) => `select public.apple_revert_transaction('Production', 'R${n}', 'S${n}', now())`
    const renovacao = (v, n) => `select public.apple_apply_transaction('${v}', 'Production', 'N${n}', 'S${n}', 'p', 'basic', false, 'RENEWAL', 150, now(), now() + interval '31 days', now())`
    assert.deepEqual(await corrida(81, reembolso), [[], '35 0 0']) // 150 + 35 - 60 = 125; da Apple sobravam 90
    assert.deepEqual(await corrida(82, renovacao), [[], '150 25 0']) // 125 completado até 150
    // renovação do site contra reembolso ao vivo, nas duas ordens de chegada: a cota de 40 fica inteira
    const disputa = async (n, primeiro) => {
      const v = uid(n); await psql(`insert into auth.users (id, email) values ('${v}', 'c${n}@example.com'); update public.profiles set video_credits = 0, plan = 'starter', is_pro = true, dodo_subscription_id = 'd${n}' where id = '${v}'; ${compra(`R${n}`, `S${n}`).replace(u, v)} update public.profiles set video_credits = video_credits - 110 where id = '${v}';`)
      const site = "update public.profiles set video_credits = 40, plan = 'starter', is_pro = true, apple_site_quota = -40 where id = '" + v + "'"
      const passos = primeiro === 'site' ? [site, reembolso(v, n)] : [reembolso(v, n), site]
      const a = psql(`begin; ${passos[0]}; select pg_sleep(2); commit;`); await new Promise((ok) => setTimeout(ok, 700)); await Promise.all([a, psql(passos[1])])
      return psql(`select video_credits || ' ' || (select coalesce(sum(remaining), 0) from public.apple_grants where user_id = '${v}') || ' ' || (select count(*) from public.apple_track_misses) from public.profiles where id = '${v}'`)
    }
    assert.equal(await disputa(84, 'site'), '40 0 0'); assert.equal(await disputa(85, 'reembolso'), '40 0 0')
    // renovação da Stripe (leu saldo 0) contra o reembolso desfeito ao vivo, nas duas ordens: o que a Apple devolveu fica
    const desfeito = async (n, sobra, primeiro) => {
      const v = uid(n); await psql(`insert into auth.users (id, email) values ('${v}', 'c${n}@example.com'); update public.profiles set video_credits = 0, plan = 'starter', is_pro = true, stripe_subscription_id = 's${n}' where id = '${v}'; ${compra(`R${n}`, `S${n}`).replace(u, v)} update public.profiles set video_credits = video_credits - ${150 - sobra} where id = '${v}'; select public.apple_revert_transaction('Production', 'R${n}', 'S${n}', now() - interval '20 seconds');`)
      const site = "update public.profiles set video_credits = 40, plan = 'starter', is_pro = true, apple_site_quota = 40 where id = '" + v + "'"
      const volta = `select public.apple_restore_transaction('Production', 'R${n}', 'S${n}', now() - interval '10 seconds')`
      const passos = primeiro === 'site' ? [site, volta] : [volta, site]
      const a = psql(`begin; ${passos[0]}; select pg_sleep(2); commit;`); await new Promise((ok) => setTimeout(ok, 700)); await Promise.all([a, psql(passos[1])])
      return psql(`select video_credits || ' ' || (select coalesce(sum(remaining), 0) from public.apple_grants where user_id = '${v}') || ' ' || (select count(*) from public.apple_track_misses) from public.profiles where id = '${v}'`)
    }
    assert.equal(await desfeito(86, 150, 'volta'), '150 110 0'); assert.equal(await desfeito(87, 150, 'site'), '150 110 0')
    assert.equal(await desfeito(88, 41, 'volta'), '41 1 0'); assert.equal(await desfeito(89, 41, 'site'), '41 1 0')
    // contraprova no banco de verdade: sem a linha da conta na trava, as duas sessões se travam (uma cai, ou o gatilho anota a falta)
    const linha = '  perform 1 from public.profiles where id = p_user for update;\n'; const semLinha = MIGRACAO.slice(MIGRACAO.indexOf('create or replace function public.apple_lock_user('), MIGRACAO.indexOf('-- Tira o plano só se')); assert.equal(semLinha.split(linha).length, 2)
    await psql(semLinha.replace(linha, '')); assert.notDeepEqual(await corrida(83, reembolso), [[], '35 0 0'])
  } finally { execFileSync(`${bin}/pg_ctl`, ['-D', dados, '-m', 'immediate', 'stop'], { stdio: 'ignore' }) }
})

console.log('Parte 5 · contraprovas (cada mudança precisa derrubar pelo menos um cenário)')
const trocaSql = (de, para) => { assert.equal(MIGRACAO.split(de).length, 2, `âncora da contraprova: ${de}`); return { sql: MIGRACAO.replace(de, () => para) } }
const A = 'lib/payments/apple/apply.ts'
const CONTRAPROVAS = [
  ['concede de novo a transação repetida', trocaSql("  select g.mode, g.user_id into feita from public.apple_grants g where g.key = chave;", "  chave := chave || clock_timestamp()::text; select g.mode, g.user_id into feita from public.apple_grants g where g.key = chave;")],
  ['renovação zera o comprado à parte', trocaSql("modo := 'set'; depois := greatest(antes, p_credits);", "modo := 'set'; depois := p_credits;")],
  ['reembolso retira cota já substituída', trocaSql('transaction_id <> p_transaction_id and (remaining > 0 or returnable > 0)', 'transaction_id <> p_transaction_id and false')],
  ['reembolso calculado sobre o saldo total', trocaSql('least(coalesce(saldo, 0), g.remaining)', 'least(coalesce(saldo, 0), g.credits)')],
  ['gasto não desconta da cota da Apple', trocaSql('  perform public.apple_spend(p_user, p_spent);', '')],
  ['gasto sai da compra mais nova', trocaSql('sum(a.remaining) over (order by a.n rows', 'sum(a.remaining) over (order by a.n desc rows')],
  ['renovação do site não diz que renovou', { trocas: { 'lib/credits/renewalBalance.ts': [['applePurchaseEnabled() ?', 'false ?']] } }],
  ['a cota só troca de origem quando o saldo cai', trocaSql('perform public.apple_track(new.id, cota - subiu);', 'if new.video_credits < old.video_credits then perform public.apple_track(new.id, cota - subiu); end if;')],
  ['renovação do site zera toda a origem Apple, até a que sobreviveu', trocaSql('perform public.apple_track(new.id, cota - subiu);', 'perform public.apple_track(new.id, 100000);')],
  ['a volta devolve o que a cota nova já cobriu', trocaSql('set returnable = g.returnable - x.sai', 'set returnable = g.returnable')],
  ['renovação com saldo lido antes traz de volta o reembolsado', trocaSql('if not zera then new.video_credits := greatest(coalesce(old.video_credits, 0), cota); end if;', '')],
  ['renovação com saldo lido antes apaga o que a Apple devolveu', trocaSql('if not zera then new.video_credits := greatest(coalesce(old.video_credits, 0), cota); end if;', 'new.video_credits := least(new.video_credits, greatest(coalesce(old.video_credits, 0), cota));')],
  ['a regra da Dodo se perde no banco', trocaSql('if not zera then new', 'if true then new')],
  ['a Dodo não avisa que zera', { trocas: { 'lib/payments/grant.ts': [["...siteRenewalMark(credits, 'zera')", '...siteRenewalMark(credits)']] } }],
  ['site regravando o plano zera a origem Apple', trocaSql("  if navegador then\n    if new.plan is not distinct", "  if not navegador then perform public.apple_spend(new.id, 100000); end if;\n  if navegador then\n    if new.plan is not distinct")],
  ['erro no acompanhamento derruba o débito', trocaSql("exception when others then\n  raise warning 'apple_track %: % (%)'", "exception when division_by_zero then\n  raise warning 'apple_track %: % (%)'")],
  ['erro na anotação derruba o débito', trocaSql("exception when others then\n    raise warning 'apple_track % not", "exception when division_by_zero then\n    raise warning 'apple_track % not")],
  ['gasto anotado nunca é descontado', trocaSql('if falta > 0 then perform', 'if false then perform')],
  ['conta sem Apple não sai antes', trocaSql('p_spent <= 0 or not exists (select 1 from public.apple_grants where user_id = p_user and remaining > 0)', 'p_spent <= 0')],
  ['leitura da Apple fora derruba a cobrança do site', trocaSql("exception when others then\n    raise warning 'apple_keep_plan", "exception when division_by_zero then\n    raise warning 'apple_keep_plan")],
  ['trava da conta sem a linha de profiles', trocaSql('  perform 1 from public.profiles where id = p_user for update;\n', '')],
  ['reembolso toca nas concessões antes da conta', trocaSql("  decisao := public.apple_decide(p_environment, p_transaction_id, 'reverted', p_signed);", "  perform 1 from public.apple_grants where environment = p_environment and transaction_id = p_transaction_id for update; decisao := public.apple_decide(p_environment, p_transaction_id, 'reverted', p_signed);")],
  ['reembolso datado pela chegada', { trocas: { [A]: [["(await revert(p, deps, signed)).state", '(await revert(p, deps, new Date().toISOString())).state']] } }],
  ['volta devolve sem anotar a origem', trocaSql('remaining = g.returnable where', 'remaining = 0 where')],
  ['volta devolve a cota inteira', trocaSql('coalesce(video_credits, 0) + g.returnable', 'coalesce(video_credits, 0) + g.credits')],
  ['subida de plano desconta a cota cheia', trocaSql('coalesce(sum(g.remaining), 0) into resto', 'coalesce(max(g.credits), 0) into resto')],
  ['aviso atrasado vale', trocaSql("if found and (p_signed < d.signed_at or", 'if found and (false or')],
  ['empate de datas decidido pela chegada', trocaSql("(p_signed = d.signed_at and d.state = 'restored' and p_state = 'reverted')", '(false)')],
  ['volta que chega primeiro não fica anotada', trocaSql("decisao := public.apple_decide(p_environment, p_transaction_id, 'restored', p_signed);", "decisao := case when exists (select 1 from public.apple_decisions where environment = p_environment and transaction_id = p_transaction_id) then public.apple_decide(p_environment, p_transaction_id, 'restored', p_signed) else 'new' end;")],
  ['decisão de um ambiente vale no outro', trocaSql('select * into d from public.apple_decisions where environment = p_environment and transaction_id', 'select * into d from public.apple_decisions where transaction_id')],
  ['aviso atrasado conta como reembolso', { trocas: { [A]: [["if (r.state === 'stale') return { state: 'stale', userId: p.userId }", '']] } }],
  ['reenvio do site soma de novo', { trocas: { 'lib/payments/apple/viva.ts': [["if (!applePurchaseEnabled() || !row.sameSubscription || row.isPro !== true) return false", 'return false']] } }],
  ['gatilho só olha valor diferente', trocaSql('for each row\n  execute function public.apple_keep_plan()', 'for each row\n  when (old.plan is distinct from new.plan or old.is_pro is distinct from new.is_pro)\n  execute function public.apple_keep_plan()')],
  ['reembolso desfeito não anota o plano do site', trocaSql(", other_plan = case when outro then perfil.plan end, stale_links = case when outro then null else vinculos end, last_signed_at", ', last_signed_at')],
  ['volta a assinar com a anotação velha', trocaSql('coalesce(case when not caida then assinatura.other_plan end, perfil.plan)', 'coalesce(assinatura.other_plan, perfil.plan)')],
  ['navegador apaga a anotação', trocaSql("in ('authenticated', 'anon');", "in ('ninguem');")],
  ['vencimento de período anterior vale', trocaSql("interval '1 minute' then novo := null", "interval '900 days' then novo := null")],
  ['gatilho desligado', trocaSql('  if plano is null then return new; end if;', '  return new;')],
  ['vínculo velho conta como segunda loja', trocaSql('else vinculos end)', 'else null end)')],
  ['volta ao grátis mesmo com plano do site', trocaSql("  if vinculos <> '' and vinculos is distinct from p_stale then", '  if false then')],
  ['conta da transação ignorada na porta do app', { trocas: { [A]: [['if (p.userId && p.userId !== sessionUserId.toLowerCase())', 'if (false)']] } }],
]
for (const [i, [nome, opcoes]] of CONTRAPROVAS.entries()) if (pedaco === 'tudo' || (partes && i % partes === parte - 1)) await caso(`contraprova: ${nome}`, async () => {
  const m = await mundo(opcoes); const caiu = []
  for (const [c, fn] of CENARIOS) { try { await fn(m) } catch { caiu.push(c); break } }
  await m.db.close(); assert.ok(caiu.length > 0, 'nenhum cenário percebeu a mudança'); console.log(`      pega em: ${caiu[0]}`)
})

console.log(`\n${passou} ok, ${erros.length} falhas`)
if (erros.length) { for (const e of erros) console.log(`FALHOU: ${e}`); process.exit(1) }
process.exit(0)
