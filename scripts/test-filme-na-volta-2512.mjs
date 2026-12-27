// FILME-NA-VOLTA-2512 — a aba que volta repete o mesmo pedido; nessa hora o próprio filme já encerrou o teste e já usou a cota da semana.
// Roda a rota INTEIRA (POST de /api/generate-video-cinematic) com o banco de mentira: o pedido nasce, é cobrado e fechado pelas funções reais, a conta
// passa ao estado de depois do filme e o MESMO pedido volta. Sem rede: qualquer chamada para fora derruba o teste.
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const require = createRequire(import.meta.url)
const ROTA = 'app/api/generate-video-cinematic/route.ts', SEGREDO = 'segredo-de-teste-so-daqui', DONO = '11111111-1111-4111-8111-111111111111'
let ok = 0; const falhas = []
const checa = (n, c, ver) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  ✗ ' + n + (ver === undefined ? '' : ' :: ' + JSON.stringify(ver).slice(0, 400))) } }
const copia = x => JSON.parse(JSON.stringify(x))

// ── banco de mentira: filtros do PostgREST sobre linhas em memória ──
function banco(tabelas) {
  const pegar = (linha, campo) => { const [c, ...r] = campo.split(/->>|->/); return r.reduce((o, k) => (o == null ? undefined : o[k]), linha[c]) }
  const notas = { inserts: [], rpc: [] }
  let recusarPedido = false
  const quebradas = new Set()
  const from = tabela => {
    const linhas = tabelas[tabela] ??= []
    const f = []; let acao = 'ler', dados = null, teto = Infinity, contar = false, soContar = false, ordem = null
    const passa = l => f.every(g => g(l))
    const rodar = () => {
      if (quebradas.has(tabela)) return { data: null, error: { code: '57014', message: 'leitura caiu' } }
      if (acao === 'inserir') {
        for (const d of [].concat(dados)) {
          if (tabela === 'events' && d.name === 'cinematic_submission_claim' && recusarPedido) { notas.pedido = copia(d); return { data: null, error: { code: 'XX', message: 'parado pelo teste' } } }
          const chave = tabela === 'credit_debits' ? 'render_id' : 'id'
          if (d[chave] !== undefined && linhas.some(l => l[chave] === d[chave])) return { data: null, error: { code: '23505', message: 'duplicate key' } }
          const nova = { created_at: new Date().toISOString(), ...copia(d) }; linhas.push(nova); notas.inserts.push([tabela, d.name ?? d.render_id])
        }
        return { data: copia([].concat(dados)), error: null }
      }
      const achadas = linhas.filter(passa)
      if (acao === 'mudar') { for (const l of achadas) Object.assign(l, copia(dados)); return { data: copia(achadas), error: null } }
      if (acao === 'apagar') { tabelas[tabela] = linhas.filter(l => !passa(l)); return { data: copia(achadas), error: null } }
      const saida = [...achadas]; if (ordem) saida.sort((a, b) => (a[ordem[0]] < b[ordem[0]] ? -1 : 1) * (ordem[1] ? 1 : -1))
      return { data: soContar ? null : copia(saida.slice(0, teto)), error: null, ...(contar ? { count: achadas.length } : {}) }
    }
    const q = {
      select: (_c, o) => { contar ||= !!o?.count; soContar ||= !!o?.head; return q },
      insert: d => { acao = 'inserir'; dados = d; return q }, upsert: d => { acao = 'inserir'; dados = d; return q },
      update: d => { acao = 'mudar'; dados = d; return q }, delete: () => { acao = 'apagar'; return q },
      eq: (c, v) => { f.push(l => String(pegar(l, c)) === String(v)); return q }, neq: (c, v) => { f.push(l => pegar(l, c) !== v); return q },
      in: (c, v) => { f.push(l => v.includes(pegar(l, c))); return q }, is: (c, v) => { f.push(l => (pegar(l, c) ?? null) === v); return q },
      gte: (c, v) => { f.push(l => pegar(l, c) >= v); return q }, gt: (c, v) => { f.push(l => pegar(l, c) > v); return q }, lte: (c, v) => { f.push(l => pegar(l, c) <= v); return q }, lt: (c, v) => { f.push(l => pegar(l, c) < v); return q },
      contains: (c, v) => { f.push(l => Object.entries(v).every(([k, x]) => pegar(l, c)?.[k] === x)); return q },
      not: () => q, or: () => q, filter: () => q, match: () => q, like: () => q, ilike: () => q, range: () => q, abortSignal: () => q, returns: () => q,
      order: (c, o) => { ordem = [c, o?.ascending !== false]; return q }, limit: n => { teto = n; return q },
      maybeSingle: async () => { const r = rodar(); return r.error ? r : { data: r.data?.[0] ?? null, error: null } },
      single: async () => { const r = rodar(); return r.error ? r : r.data?.[0] ? { data: r.data[0], error: null } : { data: null, error: { code: 'PGRST116', message: 'no rows' } } },
      then: (a, b) => Promise.resolve().then(rodar).then(a, b),
    }
    return q
  }
  const rpc = async (nome, args) => {
    notas.rpc.push([nome, copia(args ?? {})])
    if (nome !== 'debit_video_credits_service') return { data: null, error: { code: 'PGRST202', message: 'função não existe no teste ' + nome } }
    const conta = (tabelas.profiles ?? []).find(l => l.id === args.p_user), livro = tabelas.credit_debits ??= []
    if (livro.some(l => l.render_id === args.p_render)) return { data: conta.video_credits, error: null } // repetido: devolve o saldo e não tira nada
    if (conta.video_credits < args.p_cost) return { data: null, error: { message: 'insufficient balance' } }
    conta.video_credits -= args.p_cost; livro.push({ render_id: args.p_render, user_id: args.p_user, amount: args.p_cost, refunded_at: null })
    return { data: conta.video_credits, error: null }
  }
  return { from, tabelas, notas, rpc, parar: v => { recusarPedido = v }, quebrar: t => quebradas.add(t) }
}

// ── um mundo: a rota inteira com um banco próprio ──
const NEXT = require('next/server')
const TEXTO = 'HOOK: A lighthouse keeper hears a knock at midnight.\nHe opens the door and finds only wet footprints on the stone floor.\nThey lead up the stairs, straight to the lamp.\nPAYOFF: The lamp is lit, and he never lit it.'
const CORPO = { prompt: TEXTO, script_mode: 'verbatim', engine: 'seedance', duration: 15, language: 'en', aspect: '9:16', look: 'photoreal', original_idea: 'A lighthouse keeper hears a knock at midnight', generationId: '2db9e115-aaaa-4bbb-8ccc-000000000001' }
const RESPOSTA = { ok: true, generationId: CORPO.generationId, fal_request_ids: ['0b7c1f00-1111-4222-8333-444455556666'], fal_models: ['google/gemini-omni-flash-1.2/text-to-video'], quality: 'cinematic_ai', guardado: 'a resposta do primeiro envio' }
const plataforma = Object.fromEntries(['node:async_hooks', 'async_hooks', 'node:buffer', 'node:fs', 'fs', 'node:path', 'path', 'node:util', 'util', 'node:os', 'os'].map(n => [n, require(n)]))
function mundo({ perfil = {}, muda = null } = {}) {
  const agora = Date.now(), avisos = []
  const db = banco({ profiles: [{ id: DONO, email: 'pessoa@exemplo.com', plan: 'free', is_pro: false, has_paid: false, credit_rule: null /* KINEO-CREDITO-POR-SEGUNDO-2612: a coluna existe e nasce vazia */, video_credits: 10, trial_status: 'active', trial_ends_at: new Date(agora + 3 * 864e5).toISOString(), trial_credits_granted: 10, trial_credits_used: 0, signup_country: 'US', last_country: 'US', created_at: new Date(agora - 6e5).toISOString(), ...perfil }] })
  const usuario = { id: DONO, email: 'pessoa@exemplo.com', created_at: new Date(agora - 6e5).toISOString() }
  const guarda = tipo => (...a) => avisos.push(tipo + ' ' + a.map(x => x?.stack ? String(x.stack).slice(0, 300) : typeof x === 'string' ? x : JSON.stringify(x)).join(' '))
  const proibida = nome => () => { throw new Error('fora do teste: ' + nome) }
  const load = createOfflineLoader({
    evaluationTimeoutMs: 180_000,
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://banco.test', SUPABASE_SERVICE_ROLE_KEY: SEGREDO, OPENAI_API_KEY: 'x', FAL_KEY: 'x', KINEO_REVERSE_TRIAL_ENABLED: 'true' },
    source: (arquivo, texto) => arquivo === ROTA && muda ? muda(texto) : texto,
    globals: { console: { log: guarda('log'), info: guarda('info'), warn: guarda('warn'), error: guarda('error') }, setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask, structuredClone, performance, AbortSignal, AbortController, Headers, Response, Request, crypto: globalThis.crypto, fetch: async () => { throw new Error('rede proibida') } },
    mocks: {
      ...plataforma, 'node:child_process': {}, child_process: {}, 'next/server': NEXT, 'next/headers': { cookies: () => ({ get: () => undefined, getAll: () => [] }), headers: () => new Headers() },
      '@/lib/stripe': new Proxy({}, { get: (_, k) => k === '__esModule' ? true : proibida('stripe ' + String(k)) }),
      '@/lib/supabase/server': { createClient: () => ({ ...db, auth: { getUser: async () => ({ data: { user: usuario }, error: null }) } }) },
      '@supabase/supabase-js': { createClient: () => db },
      '@fal-ai/client': { fal: { config() {}, queue: {}, subscribe: proibida('fal') }, createFalClient: () => ({}) },
    },
  })
  const { POST } = load(ROTA), claim = load('lib/cinematic/claim.ts')
  const pedir = async (troca = {}) => {
    const r = await POST(new NEXT.NextRequest('https://www.usekineo.com/api/generate-video-cinematic', { method: 'POST', body: JSON.stringify({ ...CORPO, ...troca }), headers: { 'content-type': 'application/json', 'x-vercel-ip-country': 'US', 'user-agent': 'Mozilla/5.0' } }))
    return { status: r.status, corpo: await r.json() }
  }
  return { db, pedir, claim, avisos, perfil: db.tabelas.profiles[0] }
}
// O filme nasce, é cobrado e fechado pelas funções reais; depois a conta fica como a de quem acabou de gastar o teste nele.
async function filmeFeito({ ate = 'settled', debito = {}, semDebito = false, depois = {}, muda = null } = {}) {
  const m = mundo({ muda }), chave = { db: m.db, secret: SEGREDO, userId: DONO, generationId: CORPO.generationId }
  m.db.parar(true); m.primeira = await m.pedir(); m.db.parar(false)
  const nasceu = m.db.notas.pedido
  if (!nasceu) return m
  const id = nasceu.id, x = nasceu.metadata
  m.db.tabelas.events = (m.db.tabelas.events ?? []).concat([{ created_at: new Date().toISOString(), ...copia(nasceu) }])
  if (ate !== 'pending') { m.fechou = await m.claim.completeCinematicClaim({ ...chave, fingerprint: x.fingerprint, creditCost: x.credit_cost, quality: x.quality, engine: x.engine, response: RESPOSTA, falRequestIds: RESPOSTA.fal_request_ids, falModels: RESPOSTA.fal_models }) }
  if (ate === 'settled') { m.liquidou = await m.claim.settleCinematicClaim({ ...chave, reason: 'provider_submitted_and_debited', renderId: 'cinematic-' + id }) }
  if (!semDebito) m.db.tabelas.credit_debits = [{ render_id: 'cinematic-' + id, user_id: DONO, kind: 'video', amount: x.credit_cost, created_at: new Date().toISOString(), refunded_at: null, ...debito }]
  if (ate === 'settled') m.db.tabelas.videos = [{ id: 'v1', user_id: DONO, status: 'completed', quality_mode: x.quality, video_url: 'https://banco.test/filme.mp4', render_id: 'r1', duration: 15, credits_used: x.credit_cost, created_at: new Date().toISOString() }]
  Object.assign(m.perfil, { video_credits: 0, trial_credits_used: 10, trial_status: 'downgraded' }, depois)
  m.gravadosAntes = m.db.notas.inserts.length; m.debitosAntes = copia(m.db.tabelas.credit_debits ?? [])
  return m
}
const mesmaResposta = r => r.status === 200 && r.corpo.guardado === RESPOSTA.guardado && r.corpo.generationId === CORPO.generationId && JSON.stringify(r.corpo.fal_request_ids) === JSON.stringify(RESPOSTA.fal_request_ids)
const nadaCobrado = m => JSON.stringify(m.db.tabelas.credit_debits ?? []) === JSON.stringify(m.debitosAntes) && m.perfil.video_credits === 0
// Sobra crédito na conta: assim quem recusa é o portão de plano, e não o de saldo, que vem depois.
const SOBRA = { video_credits: 10 }
const recusa = r => r.status === 402 && r.corpo.reason === 'trial_ended'
// Fora do teste e sem direito à cota da semana: só o conserto deixa passar.
const SEM_COTA = { trial_status: 'region_paid_only' }


// ── os casos ──
const OUTRO = '22222222-2222-4222-8222-222222222222'
const casos = {
  async voltaDoCasoReal(muda) { const m = await filmeFeito({ muda }); m.volta = await m.pedir(); return m },
}
const so = process.argv[2] // 'casos' ou 'mutantes': as duas partes rodam ao mesmo tempo na bateria do PC
if (so !== 'mutantes') {
  const m = await casos.voltaDoCasoReal()
  checa('o pedido nasce: a conta em teste chega até a trava de repetição', !!m.db.notas.pedido && m.fechou?.ok === true && m.liquidou?.ok === true, [m.primeira, m.fechou, m.liquidou])
  checa('volta com o teste encerrado pelo próprio filme: recebe o filme guardado', mesmaResposta(m.volta), m.volta)
  checa('volta: nada é cobrado de novo', nadaCobrado(m), m.db.tabelas.credit_debits)
  checa('volta: não nasce outro pedido e a cota da semana não é gasta de novo', m.db.tabelas.events.filter(e => e.name === 'cinematic_submission_claim').length === 1 && !m.db.tabelas.events.some(e => e.name === 'free_weekly_film_admitted'))
  for (const [nome, depois] of [
    ['teste ainda marcado ativo, com o teto de créditos batido', { trial_status: 'active', trial_credits_used: 10 }],
    ['prazo do teste vencido', { trial_status: 'active', trial_credits_used: 0, trial_ends_at: new Date(Date.now() - 1000).toISOString() }],
    ['conta de região, com o filme grátis já feito', { trial_status: 'region_paid_only' }],
  ]) { const n = await filmeFeito({ depois }); const r = await n.pedir(); checa('volta: ' + nome, mesmaResposta(r) && nadaCobrado(n), r) }

  const feito = await filmeFeito({ ate: 'done', depois: SEM_COTA }); const rFeito = await feito.pedir()
  checa('voltou antes de o pedido ser liquidado: recebe o filme, liquida e não cobra de novo', mesmaResposta(rFeito) && nadaCobrado(feito) && feito.db.tabelas.events.find(e => e.name === 'cinematic_submission_claim').metadata.status === 'settled', rFeito)
  const andando = await filmeFeito({ ate: 'pending', depois: SEM_COTA }); const rAndando = await andando.pedir()
  checa('voltou com o envio em andamento: a tela segue esperando, sem parede de plano', rAndando.status === 409 && rAndando.corpo.pending === true && nadaCobrado(andando), rAndando)

  const outroTexto = await filmeFeito(); const rTexto = await outroTexto.pedir({ prompt: TEXTO.replace('midnight', 'dawn') })
  checa('outro texto com o mesmo número de pedido: não passa por filme repetido', rTexto.status === 409 && !rTexto.corpo.guardado && nadaCobrado(outroTexto), rTexto)
  const novo = await filmeFeito({ depois: SOBRA }); const rNovo = await novo.pedir({ generationId: '2db9e115-aaaa-4bbb-8ccc-000000000002' })
  checa('filme novo com o teste encerrado: a parede de plano continua', recusa(rNovo) && novo.perfil.video_credits === 10, rNovo)
  for (const [nome, opcoes] of [
    ['débito estornado', { debito: { refunded_at: new Date().toISOString() } }],
    ['sem débito no livro', { semDebito: true }],
    ['débito de outra conta', { debito: { user_id: OUTRO } }],
  ]) { const n = await filmeFeito({ ...opcoes, depois: SOBRA }); const r = await n.pedir(); checa(nome + ': a parede de plano continua', recusa(r) && !r.corpo.guardado, r) }
  const caiu = await filmeFeito({ depois: SOBRA }); caiu.db.quebrar('credit_debits'); const rCaiu = await caiu.pedir()
  checa('leitura do livro caiu: a parede de sempre, nunca um filme a mais', recusa(rCaiu), rCaiu)
}

if (so !== 'casos') {
  const linha = fs.readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n').split('\n').find(l => l.includes('const pedidoPagoNaVolta2512 ='))
  const por = (a, b) => texto => { if (texto.split(a).length !== 2) throw new Error('mutante sem alvo único: ' + a.slice(0, 60)); return texto.replace(a, () => b) }
  const semDebito = async muda => { const n = await filmeFeito({ semDebito: true, depois: SOBRA, muda }); return recusa(await n.pedir()) }
  for (const [nome, muda, segue] of [
    ['sem o conserto (o portão de antes)', por('if (!pedidoPagoNaVolta2512) {', 'if (true) {'), async x => mesmaResposta((await casos.voltaDoCasoReal(x)).volta)],
    ['sem conferir o débito', por(linha, linha.replace('await geracaoJaDebitada(user.id, generationId)', 'true')), semDebito],
    ['qualquer pedido passa', por(linha, 'const pedidoPagoNaVolta2512 = true'), async x => { const n = await filmeFeito({ depois: SOBRA, muda: x }); return recusa(await n.pedir({ generationId: '2db9e115-aaaa-4bbb-8ccc-000000000002' })) }],
    ['débito estornado conta como pago', por('return data.user_id === userId && !data.refunded_at', 'return data.user_id === userId'), async x => { const n = await filmeFeito({ debito: { refunded_at: new Date().toISOString() }, depois: SOBRA, muda: x }); return recusa(await n.pedir()) }],
    ['só o pedido liquidado passa', por(linha, linha.replace(" || pedido2412?.status === 'done' || pedido2412?.status === 'pending'", '')), async x => { const n = await filmeFeito({ ate: 'done', depois: SEM_COTA, muda: x }); return mesmaResposta(await n.pedir()) }],
    ['o envio em andamento fica de fora', por(linha, linha.replace(" || pedido2412?.status === 'pending'", '')), async x => { const n = await filmeFeito({ ate: 'pending', depois: SEM_COTA, muda: x }); return (await n.pedir()).status === 409 }],
  ]) checa('defeito plantado é pego: ' + nome, !(await segue(muda)))
}

console.log('\n' + ok + ' certos, ' + falhas.length + ' errados')
if (falhas.length) { console.log(falhas.map(f => ' - ' + f).join('\n')); process.exit(1) }
