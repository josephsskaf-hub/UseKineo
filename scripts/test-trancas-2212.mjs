#!/usr/bin/env node
// KINEO-TRANCAS-2212 — guardião das portas que gastam dinheiro nosso.
// (1) EXECUTA a rota real da miniatura (com a lib da porta, a do plano e a do gravador de eventos de verdade; OpenAI, login e banco são dublês):
//     sem conta não compra nada, cada conta tem teto em 24 h, dez pedidos no mesmo segundo não furam o teto e o texto do fornecedor não vaza.
// (2) VARRE todas as rotas de app/: quem compra IA no próprio arquivo precisa passar por uma porta (login, segredo, assinatura) ANTES, em qualquer
//     caminho. As exceções são públicas por decisão e ficam escritas aqui, com o motivo.
// (3) A rota pública de vídeo (/api/video-proxy), que servia página de terceiros no nosso endereço, não volta.
// Cada regra quebrada de propósito (mutante) tem de deixar o guardião vermelho no critério dela.
// Rodar: node scripts/test-trancas-2212.mjs
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROTA = 'app/api/generate-thumbnail/route.ts', LIB = 'lib/miniaturaPorta2212.ts', EVENTOS = 'app/api/events/route.ts'
const EVENTO = 'thumbnail_requested_2212', HORA = 3_600_000
const le = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const REAL = Object.fromEntries([ROTA, LIB, EVENTOS].map((f) => [f, le(f)]))

// ── dublês ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Um mundo por caso: a conta logada, o plano dela, o que já está no banco e como o banco e a OpenAI se comportam. */
function mundo(F, { conta = 'conta-a', email = 'pessoa@example.com', plano = 'free', antes = [], banco = 'ok', ia = 'ok', personagem = null } = {}) {
  const linhas = antes.map((h) => (typeof h === 'number' ? { name: EVENTO, user_id: 'conta-a', created_at: new Date(Date.now() - h * HORA).toISOString() } : h))
  const diario = [] // a ordem do que aconteceu: 'gravou', 'gerar', 'editar'
  const passo = () => new Promise((ok) => setImmediate(ok)) // toda ida ao banco dá a vez aos outros pedidos
  const tabelaEventos = () => {
    const filtros = []
    let desde = null, soContagem = false
    const q = {
      select: (_c, o) => { soContagem = o?.count === 'exact' && o?.head === true; return q },
      eq: (c, v) => { filtros.push([c, v]); return q },
      gte: (c, v) => { desde = [c, v]; return q },
      insert: async (linha) => {
        await passo()
        if (banco === 'nao-grava') return { error: { message: 'fora' } }
        linhas.push({ created_at: new Date().toISOString(), ...linha }); diario.push('gravou')
        return { error: null }
      },
      then: (ok, ko) => passo().then(() => {
        if (banco === 'lanca') throw new Error('rede')
        if (banco === 'nao-le' || (banco === 'nao-rele' && diario.includes('gravou'))) return { count: null, error: { message: 'fora' } }
        if (banco === 'sem-numero') return { count: null, error: null }
        const n = linhas.filter((l) => filtros.every(([c, v]) => l[c] === v) && (!desde || l[desde[0]] >= desde[1])).length
        return { count: soContagem ? n : null, error: null }
      }).then(ok, ko),
    }
    return q
  }
  const compra = (tipo) => async () => {
    diario.push(tipo)
    if (ia !== 'ok') throw new Error(ia)
    return { data: [{ b64_json: 'AAAA' }] }
  }
  const perfil = { select: () => perfil, eq: () => perfil, single: async () => ({ data: { plan: plano, is_pro: false, video_credits: 0 }, error: null }) }
  const carrega = createOfflineLoader({
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://banco.invalid', SUPABASE_SERVICE_ROLE_KEY: 'servico', OPENAI_API_KEY: 'x' },
    globals: { fetch: async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }), Date, setTimeout, clearTimeout, Error }, // Error: a rota pergunta "instanceof Error"
    source: (rel, src) => F[rel] ?? src,
    mocks: {
      'next/server': { NextResponse: { json: (corpo, o) => ({ status: o?.status ?? 200, corpo }) } },
      openai: { __esModule: true, default: class { images = { generate: compra('gerar'), edit: compra('editar') } }, toFile: async () => 'arquivo' },
      '@supabase/supabase-js': { createClient: () => ({ from: tabelaEventos }) },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: conta ? { id: conta, email } : null } }) }, from: () => perfil }) },
      '@/lib/characters': { getCharacter: async () => personagem },
    },
  })
  const rota = carrega(ROTA)
  const pede = (corpo = {}) => rota.POST({ json: async () => ({ prompt: 'a lighthouse at night', style: 'cinematic', count: 3, ...corpo }) })
  return { rota, pede, diario, linhas, comprou: () => diario.filter((x) => x === 'gerar' || x === 'editar').length }
}

const falhas = []
let total = 0
const ok = (lista, cond, nome) => { total++; if (!cond) lista.push(nome) }

/** Toda a parte executada, contra um conjunto de fontes (as reais ou as de um mutante). */
async function porta(F) {
  const R = []
  const caso = async (nome, opcoes, corpo, espera) => {
    try { const m = mundo(F, opcoes); const r = await m.pede(corpo); ok(R, espera(r, m), nome) } catch (e) { ok(R, false, `${nome} (${String(e.message).slice(0, 60)})`) }
  }
  const semCompra = (status) => (r, m) => r.status === status && m.comprou() === 0
  await caso('sem conta: 401 e nada comprado', { conta: null }, {}, (r, m) => semCompra(401)(r, m) && m.linhas.length === 0 && /Sign in/.test(r.corpo.error))
  await caso('sem conta, pedindo personagem: 401', { conta: null, personagem: { image_url: 'https://x.invalid/a.png' } }, { characterId: 'c' }, semCompra(401))
  await caso('grátis, 1º pedido: 3 imagens, contado antes de comprar', {}, {}, (r, m) => r.status === 200 && r.corpo.images.length === 3 && m.diario.join() === 'gravou,gerar,gerar,gerar' && m.linhas[0].user_id === 'conta-a')
  await caso('grátis, 4º pedido do dia ainda passa', { antes: [1, 2, 3] }, { count: 1 }, (r, m) => r.status === 200 && m.comprou() === 1)
  await caso('grátis, 5º pedido do dia: 429, sem compra e sem contar', { antes: [1, 2, 3, 4] }, {}, (r, m) => semCompra(429)(r, m) && m.linhas.length === 4 && /Come back tomorrow/.test(r.corpo.error))
  await caso('pedido de ontem não conta', { antes: [25, 26, 27, 28] }, {}, (r, m) => r.status === 200 && m.comprou() === 3)
  await caso('pedido de 23 h conta', { antes: [23, 23, 23, 23] }, {}, semCompra(429))
  await caso('pedido de outra conta não conta', { antes: [1, 2, 3, 4].map((h) => ({ name: EVENTO, user_id: 'conta-b', created_at: new Date(Date.now() - h * HORA).toISOString() })) }, {}, (r) => r.status === 200)
  await caso('outro evento da mesma conta não conta', { antes: [1, 2, 3, 4].map((h) => ({ name: 'page_view', user_id: 'conta-a', created_at: new Date(Date.now() - h * HORA).toISOString() })) }, {}, (r) => r.status === 200)
  for (const plano of ['starter', 'basic', 'pro', 'business']) await caso(`pagante ${plano} passa do teto grátis`, { plano, antes: [1, 2, 3, 4, 5, 6, 7, 8] }, {}, (r, m) => r.status === 200 && m.comprou() === 3)
  await caso('conta da casa passa do teto grátis em qualquer plano', { email: 'smoketest@usekineo.com', antes: [1, 2, 3, 4, 5] }, {}, (r) => r.status === 200)
  await caso('pagante tem freio em 100', { plano: 'pro', antes: Array(100).fill(1) }, {}, (r, m) => semCompra(429)(r, m) && !/upgrade/i.test(r.corpo.error))
  for (const banco of ['nao-le', 'lanca', 'sem-numero', 'nao-grava', 'nao-rele']) await caso(`banco ${banco}: 503 e nada comprado`, { banco }, {}, (r, m) => semCompra(503)(r, m) && /try again/.test(r.corpo.error))
  const rosto = { image_url: 'https://x.invalid/a.png', traits: null, name: 'Rick' }
  await caso('personagem: conta antes de comprar', { personagem: rosto }, { characterId: 'c' }, (r, m) => r.status === 200 && m.diario.join() === 'gravou,editar,editar,editar')
  await caso('personagem no teto: 429 sem compra', { personagem: rosto, antes: [1, 2, 3, 4] }, { characterId: 'c' }, semCompra(429))
  await caso('personagem que não existe não gasta o pedido', {}, { characterId: 'c' }, (r, m) => semCompra(404)(r, m) && m.linhas.length === 0)
  await caso('texto curto não gasta o pedido', {}, { prompt: 'a' }, (r, m) => semCompra(400)(r, m) && m.linhas.length === 0)
  await caso('erro do fornecedor: a tela não vê o texto cru', { ia: 'Billing hard limit has been reached for org-abc123' }, {}, (r) => r.status === 500 && !/billing|org-/i.test(JSON.stringify(r.corpo)))
  await caso('recusa por conteúdo continua explicada', { ia: 'Rejected by our safety system' }, {}, (r) => r.status === 422 && /rephras/i.test(r.corpo.error))
  try {
    const m = mundo(F), rs = await Promise.all(Array.from({ length: 10 }, () => m.pede({ count: 1 })))
    ok(R, m.comprou() <= 4 && rs.filter((r) => r.status === 200).length === m.comprou() && rs.every((r) => [200, 429].includes(r.status)), 'dez pedidos no mesmo segundo: no máximo 4 compram')
    ok(R, m.rota.fetchCache === 'force-no-store' && m.rota.dynamic === 'force-dynamic', 'o contador nunca é lido do cache do Next')
  } catch (e) { ok(R, false, `rajada (${e.message})`) }
  const lista = F[EVENTOS].slice(F[EVENTOS].indexOf('const SERVER_ONLY_EVENTS = new Set(['), F[EVENTOS].indexOf('\n])', F[EVENTOS].indexOf('const SERVER_ONLY_EVENTS = new Set([')))
  ok(R, new RegExp(`^  '${EVENTO}',$`, 'm').test(lista) && F[LIB].includes(`'${EVENTO}'`), 'o navegador não grava o contador')
  return R
}

// ── varredura: compra de IA sem porta antes ──────────────────────────────────────────────────────────────────────────────────────────────
const K = ts.SyntaxKind
const COMPRA = /(?:^|\.)(?:images\.(?:generate|edit)|audio\.speech\.create|audio\.transcriptions\.create|chat\.completions\.(?:create|parse)|responses\.create|fal\.subscribe|queue\.submit)$|^(?:generateTTS|submitFalQueue\w*|submitToFal\w*|submitCreatomateRender|submitAnimateJob|generateSceneImage\w*|transcribeTTS\w*)$/
const PORTA = /(?:^|\.)getUser$|(?:Gate|Auth|gate|auth)\w*$|^(?:verify\w+|constructEvent|autoriza\w*|isAdminEmail|isInternalEmail|contaDaCasa\w*|admitirSonda\w*|loadVerified\w*|timingSafeEqual)$|\.constructEvent$/
const PUBLICAS = {
  'app/api/demo-hooks/route.ts': 'demonstração pública: gpt-4o-mini, 220 tokens, limite por IP',
  'app/api/demo-script/route.ts': 'demonstração pública: gpt-4o-mini, 420 tokens, limite por IP',
  'app/api/public/viral-score/route.ts': 'ferramenta pública: gpt-4o-mini, 400 tokens, limite por IP',
}
/** Os métodos HTTP de um arquivo que chegam a uma compra por um caminho sem porta incondicional antes. */
function semPorta(nome, texto) {
  const sf = ts.createSourceFile(nome, texto, ts.ScriptTarget.Latest, true), funcs = new Map()
  sf.forEachChild((n) => {
    if (n.kind === K.FunctionDeclaration && n.name && n.body) funcs.set(n.name.text, n)
    if (n.kind === K.VariableStatement) for (const d of n.declarationList.declarations) if (d.initializer && (d.initializer.kind === K.ArrowFunction || d.initializer.kind === K.FunctionExpression)) funcs.set(d.name.getText(sf), d.initializer)
  })
  const chamada = (n) => (n.kind === K.CallExpression ? n.expression.getText(sf).replace(/\s+/g, '') : '')
  const condicional = (n, fim) => {
    for (let f = n, p = n.parent; p && f !== fim; f = p, p = p.parent) {
      if ((p.kind === K.IfStatement && f !== p.expression) || (p.kind === K.ConditionalExpression && f !== p.condition)) return true
      if ([K.CatchClause, K.CaseClause, K.DefaultClause].includes(p.kind)) return true
    }
    return false
  }
  const memo = new Map()
  // { compra: a função chega a uma compra; protege: tem porta incondicional; aberta: alguma compra sem porta antes }
  const examina = (f) => {
    if (memo.has(f)) return memo.get(f)
    const r = { compra: false, protege: false, aberta: false }
    memo.set(f, r)
    const visita = (n) => {
      const t = chamada(n), outra = funcs.get(t)
      if ((PORTA.test(t) || (n.kind === K.PropertyAccessExpression && n.name.text === 'CRON_SECRET') || (outra && outra !== f && examina(outra).protege)) && !condicional(n, f.body)) r.protege = true
      if (COMPRA.test(t)) { r.compra = true; if (!r.protege) r.aberta = true }
      else if (outra && outra !== f && examina(outra).compra) { r.compra = true; if (!r.protege && examina(outra).aberta) r.aberta = true }
      n.forEachChild(visita)
    }
    visita(f.body)
    return r
  }
  return ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'].filter((m) => funcs.has(m) && examina(funcs.get(m)).aberta)
}
const rotas = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? rotas(`${d}/${e.name}`) : /^route\.tsx?$/.test(e.name) ? [`${d}/${e.name}`] : []))
const TODAS = rotas('app').map((f) => [f, le(f)])
/** Rotas abertas que não estão na lista das públicas, e nomes da lista que já não precisam estar nela. */
function varre(fontes) {
  const abertas = fontes.filter(([f, s]) => semPorta(f, s).length > 0).map(([f]) => f)
  return { novas: abertas.filter((f) => !(f in PUBLICAS)), sobrando: Object.keys(PUBLICAS).filter((f) => !abertas.includes(f)) }
}
const proxy = (existe, fontes) => !existe('app/api/video-proxy/route.ts') && !fontes.some((s) => s.includes('/api/video-proxy'))

// ── o código real ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
falhas.push(...(await porta(REAL)))
const V = varre(TODAS)
ok(falhas, V.novas.length === 0, `toda rota que compra IA tem porta antes — sem porta: ${V.novas.join(', ')}`)
ok(falhas, V.sobrando.length === 0, `a lista das públicas não guarda rota que já tem porta: ${V.sobrando.join(', ')}`)
const telas = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? telas(`${d}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${d}/${e.name}`] : []))
ok(falhas, proxy(existsSync, ['app', 'components', 'lib'].flatMap(telas).map((f) => readFileSync(f, 'utf8'))), 'a rota pública de vídeo não existe e ninguém a chama')
if (falhas.length) { console.error(`VERMELHO no código real:\n - ${falhas.join('\n - ')}`); process.exit(1) }

// ── mutantes da rota executada: [o que quebra, arquivo, de, para, critério que tem de acusar] ─────────────────────────────────────────────
const M = [
  ['login some', ROTA, `    if (!user) {\n      return NextResponse.json({ error: 'Sign in to create thumbnails.' }, { status: 401 })\n    }\n`, '', /sem conta/],
  ['porta some do caminho comum', ROTA, `    const recusa = await recusaSemGasto() // KINEO-TRANCA-MINIATURA-2212\n    if (recusa) return recusa\n\n    // Generate`, '    // Generate', /5º pedido/],
  ['porta some do personagem', ROTA, `      const recusa = await recusaSemGasto() // KINEO-TRANCA-MINIATURA-2212\n      if (recusa) return recusa\n`, '', /personagem no teto/],
  ['recusa ignorada', ROTA, `    if (recusa) return recusa\n\n    // Generate`, '\n    // Generate', /5º pedido/],
  ['sem contador libera', ROTA, `if (veredito === 'pode') return null`, `if (veredito !== 'limite') return null`, /banco nao-le/],
  ['pagante com teto de grátis', ROTA, `isInternalEmail(user.email) || (await fetchUserPlan(supabase, user.id)).tier !== 'free'`, 'false', /pagante starter/],
  ['conta da casa com teto de grátis', ROTA, 'isInternalEmail(user.email) || ', '', /conta da casa/],
  ['todos pagantes', ROTA, `isInternalEmail(user.email) || (await fetchUserPlan(supabase, user.id)).tier !== 'free'`, 'true', /5º pedido/],
  ['texto cru volta', ROTA, `{ error: 'Could not create the thumbnail. Please try again.' }`, '{ error: msg }', /texto cru/],
  ['cache do Next volta', ROTA, `export const fetchCache = 'force-no-store'`, `const fetchCache = 'force-no-store'`, /cache do Next/],
  ['porta antes da conferência do personagem', ROTA, `      const character = await getCharacter(user.id, characterId.trim())\n`, `      const cedo = await recusaSemGasto()\n      if (cedo) return cedo\n      const character = await getCharacter(user.id, characterId.trim())\n`, /personagem que não existe/],
  ['teto grátis maior', LIB, 'MINIATURAS_GRATIS_24H_2212 = 4', 'MINIATURAS_GRATIS_24H_2212 = 5', /5º pedido/],
  ['teto grátis menor', LIB, 'MINIATURAS_GRATIS_24H_2212 = 4', 'MINIATURAS_GRATIS_24H_2212 = 3', /4º pedido/],
  ['pagante sem freio', LIB, 'MINIATURAS_PAGANTE_24H_2212 = 100', 'MINIATURAS_PAGANTE_24H_2212 = 1e9', /freio em 100/],
  ['conta as linhas de todo mundo', LIB, `      .eq('user_id', userId)\n`, '', /outra conta/],
  ['conta qualquer evento', LIB, `      .eq('name', MINIATURA_EVENTO_2212)\n`, '', /outro evento/],
  ['janela curta', LIB, '24 * 60 * 60 * 1000', '12 * 60 * 60 * 1000', /23 h/],
  ['janela longa', LIB, '24 * 60 * 60 * 1000', '48 * 60 * 60 * 1000', /ontem/],
  ['erro de leitura vira zero', LIB, `return error || typeof count !== 'number' ? null : count`, 'return count ?? 0', /banco nao-le/],
  ['número ausente vira zero', LIB, `error || typeof count !== 'number' ? null : count`, 'error ? null : count ?? 0', /sem-numero/],
  ['exceção vira zero', LIB, `  } catch {\n    return null\n  }`, `  } catch {\n    return 0\n  }`, /banco lanca/],
  ['gravação que falhou libera', LIB, `  if (!gravou) return 'sem_contador'\n`, '', /nao-grava/],
  ['não conta de novo depois de gravar', LIB, `  return depois > teto ? 'limite' : 'pode'`, `  return 'pode'`, /mesmo segundo/],
  ['releitura que falhou libera', LIB, `  if (depois === null) return 'sem_contador'\n`, '', /nao-rele/],
  ['recusa também conta', LIB, `  if (antes >= teto) return 'limite'\n`, '', /sem contar/],
  ['recusa do pagante manda assinar', LIB, `    error: pagante\n`, `    error: !pagante\n`, /freio em 100|5º pedido/],
  ['navegador grava o contador', EVENTOS, `  '${EVENTO}',\n`, '', /navegador/],
]
const vivos = []
for (const [nome, arquivo, de, para, criterio] of M) {
  if (REAL[arquivo].split(de).length !== 2) { vivos.push(`${nome}: âncora não encontrada uma única vez`); continue }
  const R = await porta({ ...REAL, [arquivo]: REAL[arquivo].replace(de, () => para) })
  if (!R.some((f) => criterio.test(f))) vivos.push(`${nome}: passou (vermelhos: ${R.join(' | ') || 'nenhum'})`)
}

// ── mutantes da varredura ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const COMPRAR = `await openai.images.generate({ model: 'x' })`
const LOGIN = `const { data: { user } } = await supabase.auth.getUser()\n  if (!user) return NextResponse.json({}, { status: 401 })`
const S = [
  ['a rota da miniatura como era (login só no personagem)', true, `export async function POST(req) {\n  if (req.characterId) {\n    ${LOGIN}\n  }\n  ${COMPRAR}\n}`],
  ['sem porta nenhuma', true, `export async function POST() { ${COMPRAR} }`],
  ['porta depois da compra', true, `export async function POST() {\n  ${COMPRAR}\n  ${LOGIN}\n}`],
  ['compra escondida em outra função', true, `async function faz() { ${COMPRAR} }\nexport async function GET() { await faz() }`],
  ['porta só no catch', true, `export async function POST() { try { x() } catch { ${LOGIN} }\n ${COMPRAR} }`],
  ['login antes', false, `export async function POST() {\n  ${LOGIN}\n  ${COMPRAR}\n}`],
  ['login em outra função, antes', false, `async function entra() { ${LOGIN} }\nexport async function POST() { await entra(); ${COMPRAR} }`],
  ['login e compra na mesma função chamada', false, `async function faz() { ${LOGIN}\n ${COMPRAR} }\nexport const POST = () => faz()`],
  ['segredo do agendador antes', false, `export async function GET(req) { if (req.h !== process.env.CRON_SECRET) return\n ${COMPRAR} }`],
  ['rota que não compra nada', false, `export async function GET() { return 1 }`],
]
for (const [nome, vermelho, codigo] of S) if ((semPorta('caso.ts', codigo).length > 0) !== vermelho) vivos.push(`varredura · ${nome}: esperava ${vermelho ? 'vermelho' : 'verde'}`)
if (varre([['app/api/nova/route.ts', S[1][2]]]).novas.length !== 1) vivos.push('varredura · rota nova sem porta não acusou')
if (proxy(() => true, [])) vivos.push('proxy · a rota de volta não acusou')
if (proxy(() => false, [`fetch('/api/video-proxy?url=' + u)`])) vivos.push('proxy · chamada nova não acusou')

if (vivos.length) { console.error(`MUTANTES VIVOS:\n - ${vivos.join('\n - ')}`); process.exit(1) }
console.log(`PASS test-trancas-2212 (${TODAS.length} rotas varridas · ${M.length + S.length + 3} quebras de propósito, todas acusadas)`)
