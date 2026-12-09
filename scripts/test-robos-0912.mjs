// KINEO-ROBOS-0912 — guardião offline do robô de User-Agent de navegador no pouso (país do servidor CN/SG/HK + origem
// ai_assistant_likely → is_bot=true + bot_reason). Roda com: npx tsx scripts/test-robos-0912.mjs (sem rede, sem banco).
// Prova, EXECUTANDO app/api/events/route.ts → POST com o insert do Supabase interceptado:
//   1) CN/SG/HK + ai_assistant_likely no pouso = is_bot true + bot_reason 'cn_sg_hk_sem_origem' (bot_family intacto);
//   2) NÃO marca: outro país, sem país, origem conhecida, pouso direto (sem origem), outro evento, país forjado pelo
//      navegador; o UA de robô continua mandando (sem bot_reason por cima);
//   3) o bot_reason mandado pelo navegador é apagado no pouso (outro evento fica intacto); chave OFF = linha igual à de antes (sem tocar em bot_reason);
//   4) os pousos REAIS das contas de CN/SG/HK dos últimos 120 dias (consulta de 09/12) passam sem marca: 0 humano pego;
//   5) /admin/funnel e o painel de crescimento tiram o robô e dizem o que medem;
//   6) mutantes reais morrem.
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import ts from 'typescript'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ID_PATH = 'lib/requestIdentity.ts'
const ROUTE_PATH = 'app/api/events/route.ts'
const FUNNEL_PATH = 'app/api/admin/funnel/route.ts'
const FUNNEL_UI_PATH = 'app/(dashboard)/admin/funnel/FunnelClient.tsx'
const GROWTH_PATH = 'lib/admin/readGrowthDays0612.ts'
const GROWTH_READ_PATH = 'lib/admin/fluxoPaisLeitura.ts'
const read = (rel) => readFileSync(resolve(root, rel), 'utf8').replace(/\r\n/g, '\n')
const SRC = Object.fromEntries([ID_PATH, ROUTE_PATH, FUNNEL_PATH, FUNNEL_UI_PATH, GROWTH_PATH, GROWTH_READ_PATH].map((p) => [p, read(p)]))

function resolveLocal(rel) {
  for (const c of [rel, `${rel}.ts`, `${rel}.tsx`, `${rel}/index.ts`]) {
    const abs = join(root, c)
    if (existsSync(abs) && statSync(abs).isFile()) return c
  }
  return null
}

function makeLoader(replacements = {}, mocks = {}) {
  const cache = new Map()
  const load = (rel) => {
    if (cache.has(rel)) return cache.get(rel).exports
    const raw = replacements[rel] ?? read(rel)
    const js = ts.transpileModule(raw, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
      fileName: rel,
    }).outputText
    const mod = { exports: {} }
    cache.set(rel, mod)
    const req = (spec) => {
      if (spec in mocks) return mocks[spec]
      if (spec === 'crypto' || spec === 'node:crypto') return crypto
      let target = null
      if (spec.startsWith('@/')) target = resolveLocal(spec.slice(2))
      else if (spec.startsWith('.')) target = resolveLocal(posix.normalize(posix.join(posix.dirname(rel), spec)))
      if (target) return load(target)
      throw new Error(`Offline loader refused dependency: ${spec} (from ${rel})`)
    }
    vm.runInNewContext(
      js,
      { module: mod, exports: mod.exports, require: req, process, console, URL, URLSearchParams, Headers, Math, Date, JSON, Set, Map, RegExp, Object, Array, String, Number, Boolean, Error },
      { filename: rel },
    )
    return mod.exports
  }
  return load
}

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
const AI = { device: 'desktop', referrer_host: null, utm_source: null, surface: null, source: 'ai_assistant_likely', source_known: false, source_inferred: true }
const POUSO = 'landing_session_started'

// Pousos reais (sem dado pessoal) das contas criadas em CN/SG/HK nos últimos 120 dias — consulta só-leitura de 09/12.
// Nenhum pode ser marcado. Os que vieram antes de 03/12 não tinham país no evento: aqui recebem o país do cadastro,
// o pior caso para a regra.
const HUMANOS_CN_SG_HK = [
  ['HK', 'chatgpt.com', '/ai-ugc-ads'], ['HK', 'nav', '/signup'], ['HK', null, '/made-with-kineo'], ['HK', null, '/create/film'],
  ['HK', 'taaft', '/'], ['CN', null, '/'], ['CN', 'nav', '/signup'], ['SG', 'bing.com', '/how-much-do-youtube-shorts-pay'],
  ['HK', 'wool.7887.mom', '/facts'], ['SG', 'chatgpt.com', '/ai-video-generator/for/faceless-videos'],
  ['CN', '10minutemail.com', '/'], ['CN', 'gptdemo.net', '/'], ['HK', null, '/'], ['SG', null, '/studio/create'], ['SG', 'taaft', '/'],
  ['CN', 'nav', '/'], ['CN', 'toolify.ai', '/'], ['SG', null, '/'], ['CN', null, '/generate'],
]

async function runSuite(over = {}) {
  const rows = []
  const mocks = {
    'next/server': { NextResponse: { json: (body, init = {}) => ({ body, status: init.status ?? 200 }) } },
    '@/lib/supabase/server': { createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) },
    '@supabase/supabase-js': { createClient: () => ({ from: () => ({ insert: async (row) => { rows.push(row); return { error: null } } }) }) },
  }
  const load = makeLoader(over, mocks)
  const idMod = load(ID_PATH)
  const acq = load('lib/acquisitionSource.ts')

  // A cópia literal da origem estimada = a constante da origem.
  const probe = idMod.motivoRoboSemOrigem(POUSO, { country: 'CN', source: acq.AI_ASSISTANT_LIKELY_SOURCE })
  assert.equal(probe, 'cn_sg_hk_sem_origem', 'a regra precisa casar com AI_ASSISTANT_LIKELY_SOURCE de lib/acquisitionSource')
  assert.equal(idMod.BOT_REASON_SEM_ORIGEM, 'cn_sg_hk_sem_origem')
  assert.equal(idMod.motivoRoboSemOrigem('home_plans_button_shown', { country: 'CN', source: acq.AI_ASSISTANT_LIKELY_SOURCE }), null, 'a regra é só do pouso')
  assert.deepEqual([...idMod.PAISES_ROBO_SEM_ORIGEM].sort(), ['CN', 'HK', 'SG'])

  // 4) humanos reais com conta: nenhum marcado.
  for (const [country, source, path] of HUMANOS_CN_SG_HK) {
    const meta = { country, source, is_bot: false }
    assert.equal(idMod.motivoRoboSemOrigem(POUSO, meta), null, `humano com conta marcado: ${country} ${source} ${path}`)
  }

  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const prevEnv = process.env.VERCEL_ENV
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://offline.test'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'offline-service-key'
  delete process.env.VERCEL_ENV
  try {
    const route = load(ROUTE_PATH)
    const post = async ({ name = POUSO, metadata = {}, country, ua = CHROME }) => {
      const headers = new Headers({ 'user-agent': ua, 'x-forwarded-for': '203.0.113.9' })
      if (country !== undefined) headers.set('x-vercel-ip-country', country)
      const before = rows.length
      await route.POST({
        nextUrl: { hostname: 'www.usekineo.com' },
        headers,
        cookies: { get: () => undefined },
        json: async () => ({ name, path: '/effects', session_id: 'sess-0912', metadata }),
      })
      assert.equal(rows.length, before + 1, `evento não gravado (${name} ${country})`)
      return rows[rows.length - 1].metadata
    }

    // 1) marca
    for (const [c, ua] of [['CN', CHROME], ['SG', CHROME], ['HK', IPHONE], ['cn', CHROME]]) {
      const m = await post({ metadata: { ...AI }, country: c, ua })
      assert.equal(m.is_bot, true, `${c}: is_bot deveria ser true`)
      assert.equal(m.bot_reason, 'cn_sg_hk_sem_origem', `${c}: bot_reason`)
      assert.equal(m.bot_family, 'nenhum', `${c}: bot_family continua o do User-Agent`)
      assert.equal(m.country, c.toUpperCase())
      assert.equal(m.source, 'ai_assistant_likely')
    }
    // 2) não marca
    const naoMarca = [
      ['US + ai', { metadata: { ...AI }, country: 'US' }],
      ['BR + ai', { metadata: { ...AI }, country: 'BR' }],
      ['sem país + ai', { metadata: { ...AI } }],
      ['XX + ai', { metadata: { ...AI }, country: 'XX' }],
      ['CN direto (sem origem)', { metadata: { ...AI, source: null, source_inferred: false }, country: 'CN' }],
      ['CN chatgpt.com', { metadata: { ...AI, source: 'chatgpt.com', referrer_host: 'chatgpt.com', source_known: true, source_inferred: false }, country: 'CN' }],
      ['HK taaft', { metadata: { ...AI, source: 'taaft', utm_source: 'taaft', source_known: true, source_inferred: false }, country: 'HK' }],
      ['CN + ai em outro evento com país (home_plans_button_shown)', { name: 'home_plans_button_shown', metadata: { ...AI }, country: 'CN' }],
      ['país forjado pelo navegador (CN) com servidor US', { metadata: { ...AI, country: 'CN' }, country: 'US' }],
      ['país forjado pelo navegador (CN) sem cabeçalho', { metadata: { ...AI, country: 'SG' } }],
    ]
    for (const [label, input] of naoMarca) {
      const m = await post(input)
      assert.equal(m.is_bot, false, `${label}: is_bot deveria ser false`)
      assert.equal('bot_reason' in m, false, `${label}: sem bot_reason`)
    }
    // UA de robô manda: is_bot true, sem bot_reason por cima.
    {
      const m = await post({ metadata: { ...AI }, country: 'CN', ua: GOOGLEBOT })
      assert.equal(m.is_bot, true)
      assert.equal('bot_reason' in m, false, 'UA de robô não ganha o motivo novo')
      assert.equal(m.bot_family, 'googlebot')
    }
    // 3) bot_reason forjado pelo navegador é apagado (pouso humano e outro evento).
    {
      const m = await post({ metadata: { ...AI, bot_reason: 'cn_sg_hk_sem_origem' }, country: 'US' })
      assert.equal('bot_reason' in m, false, 'bot_reason do navegador precisa sumir')
      assert.equal(m.is_bot, false)
      // Revisão 09/12: outro evento não muda, nem o bot_reason que ele traga.
      const m2 = await post({ name: 'clip_surface_impression', metadata: { bot_reason: 'x' }, country: 'CN' })
      assert.equal(m2.bot_reason, 'x', 'outro evento: bot_reason intacto')
      assert.equal(m2.is_bot, false)
    }
  } finally {
    if (prevUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl
    if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY; else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey
    if (prevEnv !== undefined) process.env.VERCEL_ENV = prevEnv
  }

  // 3) chave OFF = sem marca e sem tocar no bot_reason do cliente (comportamento anterior).
  {
    const offRows = []
    const loadOff = makeLoader({
      ...over,
      [ID_PATH]: (over[ID_PATH] ?? SRC[ID_PATH]).replace('export const ROBO_SEM_ORIGEM_0912 = true as boolean', 'export const ROBO_SEM_ORIGEM_0912 = false as boolean'),
    }, { ...mocks, '@supabase/supabase-js': { createClient: () => ({ from: () => ({ insert: async (r) => { offRows.push(r); return { error: null } } }) }) } })
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://offline.test'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'offline-service-key'
    try {
      const routeOff = loadOff(ROUTE_PATH)
      await routeOff.POST({
        nextUrl: { hostname: 'www.usekineo.com' },
        headers: new Headers({ 'user-agent': CHROME, 'x-vercel-ip-country': 'CN' }),
        cookies: { get: () => undefined },
        json: async () => ({ name: POUSO, path: '/effects', session_id: 's-off', metadata: { ...AI, bot_reason: 'cliente' } }),
      })
    } finally {
      if (prevUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl
      if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY; else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey
    }
    assert.equal(offRows.length, 1)
    assert.equal(offRows[0].metadata.is_bot, false, 'OFF: sem marca')
    assert.equal(offRows[0].metadata.bot_reason, 'cliente', 'OFF: linha igual à de antes')
  }

  // 5) leitores: o /admin/funnel tira o robô (mistura de origem e visitantes de SEO) e o rótulo diz "humanas";
  //    o painel de crescimento lê bot_reason e dá nome ao robô novo.
  const funnel = over[FUNNEL_PATH] ?? SRC[FUNNEL_PATH]
  assert.match(funnel, /if \(isBotLanding\(event\)\) \{ landingBotSessions \+= 1; continue \}/, 'funnel: mistura de origem tira o robô')
  assert.match(funnel, /isOrganicLandingPath\(event\.path\) && !isBotLanding\(event\)/, 'funnel: visitantes de SEO tiram o robô')
  assert.match(funnel, /return flag === true \|\| flag === 'true'/, 'funnel: robô = is_bot true')
  assert.match(funnel, /botSessions: landingBotSessions,/, 'funnel: robôs contados à parte')
  const ui = over[FUNNEL_UI_PATH] ?? SRC[FUNNEL_UI_PATH]
  assert.match(ui, /Human landing sessions by source/, 'tela: rótulo diz que são sessões humanas')
  assert.match(ui, /robot sessions left out/, 'tela: mostra quantos robôs ficaram de fora')
  const growth = over[GROWTH_PATH] ?? SRC[GROWTH_PATH]
  assert.match(growth, /l\.bot_reason === BOT_REASON_SEM_ORIGEM \? 'CN\/SG\/HK sem origem'/, 'crescimento: rótulo do robô novo')
  const growthRead = over[GROWTH_READ_PATH] ?? SRC[GROWTH_READ_PATH]
  assert.match(growthRead, /bot_reason:metadata->>bot_reason'/, 'crescimento: leitura traz bot_reason')
}

console.log('1) contrato (rota executada + leitores)')
await runSuite()
console.log('   OK — CN/SG/HK + ai_assistant_likely marcado; 10 casos não marcados; UA de robô intacto; 19 pousos humanos reais sem marca.')

console.log('2) mutantes (todos precisam morrer)')
const mutants = [
  ['M1: US entra na lista de países', ID_PATH, "new Set(['CN', 'SG', 'HK'])", "new Set(['CN', 'SG', 'HK', 'US'])"],
  ['M2: regra sem a condição da origem', ID_PATH, '  if (metadata.source !== ORIGEM_IA_PROVAVEL) return null\n', ''],
  ['M3: regra vale para qualquer evento', ID_PATH, '  if (name !== EVENTO_POUSO_ROBO) return null\n', ''],
  ['M4: bot_reason do navegador não é apagado', ID_PATH, '    delete metadata.bot_reason\n', ''],
  ['M5: motivo novo por cima do UA de robô', ID_PATH, '  if (metadata.is_bot === true) return null // o User-Agent já disse; o motivo novo não se sobrepõe\n', ''],
  ['M6: chave OFF ignorada', ID_PATH, '  if (!ROBO_SEM_ORIGEM_0912) return\n', ''],
  ['M7: origem copiada errada', ID_PATH, "const ORIGEM_IA_PROVAVEL = 'ai_assistant_likely'", "const ORIGEM_IA_PROVAVEL = 'ai_assistant'"],
  ['M8: marca sem gravar is_bot', ID_PATH, '    metadata.is_bot = true\n', ''],
  ['M9: rota sem a chamada', ROUTE_PATH, "    if (typeof marcarRoboSemOrigem === 'function') marcarRoboSemOrigem(name, stampedMetadata)\n", ''],
  ['M10: rota chama antes do país do servidor', ROUTE_PATH,
    "carimbarPaisDaVisita(stampedMetadata, req.headers)\n",
    "carimbarPaisDaVisita(stampedMetadata, req.headers)\n    stampedMetadata.country = metadata.country ?? stampedMetadata.country\n"],
  ['M11: rota marca o metadata do cliente (antes do spread)', ROUTE_PATH,
    "marcarRoboSemOrigem(name, stampedMetadata)", "marcarRoboSemOrigem(name, metadata)"],
  ['M12: funnel volta a contar robô na mistura', FUNNEL_PATH, '      if (isBotLanding(event)) { landingBotSessions += 1; continue }\n', ''],
  ['M13: funnel volta a contar robô nos visitantes de SEO', FUNNEL_PATH, ' && !isBotLanding(event) // KINEO-ROBOS-0912', ' // KINEO-ROBOS-0912'],
  ['M14: tela volta ao rótulo antigo', FUNNEL_UI_PATH, 'Human landing sessions by source', 'Landing sessions by source'],
  ['M16: apaga bot_reason de qualquer evento', ID_PATH, '    if (name !== EVENTO_POUSO_ROBO) return\n    delete metadata.bot_reason\n', '    delete metadata.bot_reason\n'],
  ['M15: crescimento sem bot_reason na leitura', GROWTH_READ_PATH, ',bot_reason:metadata->>bot_reason', ''],
]
let killed = 0
for (const [label, file, before, after] of mutants) {
  const original = SRC[file]
  const mutated = original.replace(before, after)
  assert.notEqual(mutated, original, `mutante não aplicou (âncora não casou): ${label}`)
  let failed = false
  try { await runSuite({ [file]: mutated }) } catch { failed = true }
  assert.equal(failed, true, `MUTANTE SOBREVIVEU: ${label}`)
  killed += 1
  console.log(`   ✓ matou ${label}`)
}
console.log(`\nPASS — KINEO-ROBOS-0912: regra executada na rota real, 0 humano com conta marcado, ${killed}/${mutants.length} mutantes mortos.`)
