// KINEO-ROBO-FAMILIA-0612 — guardião offline da família do robô (`bot_family`) em lib/requestIdentity.ts e app/api/events/route.ts.
// Prova:
//   1) lista fechada exata de 12 famílias (sem nunca gravar User-Agent cru);
//   2) `isLikelyBot` NÃO muda de valor em 30 navegadores reais + 14 robôs/varredores + UA vazio/nulo (comparado contra o regex original);
//   3) `app/api/events/route.ts` grava `bot_family` após o spread do cliente (impede forja), tolera cabeçalhos ausentes, e com `ROBO_FAMILIA_0612 = false` omite `bot_family` (igual à main);
//   4) 6 mutantes reais de produção falham alto.
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import ts from 'typescript'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ID_PATH = 'lib/requestIdentity.ts'
const CORE_PATH = 'lib/requestIdentityCore.ts' // CHEGADA-3012: a regra do robô, comum ao servidor e à borda
const ROUTE_PATH = 'app/api/events/route.ts'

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
    const raw = replacements[rel] ?? readFileSync(resolve(root, rel), 'utf8').replace(/\r\n/g, '\n')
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

const SRC = {
  [ID_PATH]: readFileSync(resolve(root, ID_PATH), 'utf8').replace(/\r\n/g, '\n'),
  [CORE_PATH]: readFileSync(resolve(root, CORE_PATH), 'utf8').replace(/\r\n/g, '\n'),
  [ROUTE_PATH]: readFileSync(resolve(root, ROUTE_PATH), 'utf8').replace(/\r\n/g, '\n'),
}

const EXPECTED_FAMILIES = [
  'googlebot',
  'adsbot',
  'bingbot',
  'gptbot',
  'chatgpt-user',
  'oai-searchbot',
  'claudebot',
  'perplexity',
  'headless',
  'monitor',
  'outro',
  'nenhum',
]

// Regra original da main `0982cde96` (nunca pode divergir para nenhum UA)
const ORIG_ROBO = /(bot|crawler|spider|slurp|preview|scanner|monitor|curl|wget|python-requests|headless|proxy|fetcher|validator)/i
const origIsLikelyBot = (ua) => (!ua ? true : ORIG_ROBO.test(ua))

// Tabela de 30 navegadores reais (desktop, mobile, tablet, in-app)
const REAL_BROWSERS_30 = [
  ['Chrome Win11', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'],
  ['Chrome macOS', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'],
  ['Chrome Linux', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'],
  ['Chrome Android', 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.81 Mobile Safari/537.36'],
  ['Chrome iOS', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1'],
  ['Safari macOS', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'],
  ['Safari iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'],
  ['Safari iPad', 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'],
  ['Firefox Win', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0'],
  ['Firefox macOS', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.7; rv:133.0) Gecko/20100101 Firefox/133.0'],
  ['Firefox Linux', 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0'],
  ['Firefox Android', 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0'],
  ['Firefox iOS', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/133.0 Mobile/15E148 Safari/605.1.15'],
  ['Edge Win11', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'],
  ['Edge macOS', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'],
  ['Edge Android', 'Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 EdgA/131.0.2903.51'],
  ['Edge iOS', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 EdgiOS/131.0.2903.51 Mobile/15E148 Safari/605.1.15'],
  ['Opera Win', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 OPR/115.0.0.0'],
  ['Opera Android', 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.6723.107 Mobile Safari/537.36 OPR/85.2.4485.82290'],
  ['Samsung Internet', 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36'],
  ['Vivaldi Win', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Vivaldi/7.0.3495.15'],
  ['ChromeOS', 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'],
  ['DuckDuckGo iOS', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 DuckDuckGo/7 Safari/605.1.15'],
  ['Instagram iOS', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 Instagram 358.0.0.35.90'],
  ['Facebook Android', 'Mozilla/5.0 (Linux; Android 14; SM-A546B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.81 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0.0.63.82;]'],
  ['TikTok iOS', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22A3354 musical_ly_37.1.0 JsSdk/2.0'],
  ['WhatsApp Android', 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'],
  ['LinkedIn iOS', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 [LinkedInApp]/9.30.1456'],
  ['Yandex Browser', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 YaBrowser/24.12.0.0 Safari/537.36'],
  ['Xiaomi MiuiBrowser', 'Mozilla/5.0 (Linux; U; Android 14; en-us; 2311DRK48G Build/UKQ1.230804.001) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.6099.144 Mobile Safari/537.36 XiaoMi/MiuiBrowser/14.21.1-gn'],
]

const BOT_CASES = [
  ['Googlebot desktop', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'googlebot'],
  ['Googlebot smartphone', 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.69 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'googlebot'],
  ['AdsBot-Google', 'AdsBot-Google (+http://www.google.com/adsbot.html)', 'adsbot'],
  ['AdsBot-Google-Mobile', 'Mozilla/5.0 (Linux; Android 5.0; SM-G920A) AppleWebKit (KHTML, like Gecko) Chrome Mobile Safari (compatible; AdsBot-Google-Mobile; +http://www.google.com/mobile/adsbot.html)', 'adsbot'],
  ['Bingbot', 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/116.0.1938.76 Safari/537.36', 'bingbot'],
  ['GPTBot', 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot', 'gptbot'],
  ['ChatGPT-User', 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot', 'chatgpt-user'],
  ['OAI-SearchBot', 'OAI-SearchBot/1.0; +https://openai.com/searchbot', 'oai-searchbot'],
  ['ClaudeBot', 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)', 'claudebot'],
  ['PerplexityBot', 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)', 'perplexity'],
  ['HeadlessChrome', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36', 'headless'],
  ['UptimeRobot monitor', 'Mozilla/5.0+(compatible; UptimeRobot/2.0; http://www.uptimerobot.com/)', 'monitor'],
  ['curl generic', 'curl/8.7.1', 'outro'],
  ['AhrefsBot generic', 'Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)', 'outro'],
  ['Empty UA', '', 'outro'],
  ['Null UA', null, 'outro'],
]

async function runSuite(over = {}, { printTable = false } = {}) {
  const rows = []
  const load = makeLoader(over, {
      'next/server': {
        NextResponse: {
          json: (body, init = {}) => ({ body, status: init.status ?? 200 }),
        },
      },
      '@/lib/supabase/server': {
        createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }),
      },
      '@supabase/supabase-js': {
        createClient: () => ({
          from: () => ({
            insert: async (row) => {
              rows.push(row)
              return { error: null }
            },
          }),
        }),
      },
  })

  const idMod = load(ID_PATH)
  assert.deepEqual([...idMod.BOT_FAMILIES], EXPECTED_FAMILIES, 'BOT_FAMILIES must match closed allowlist')
  const allowed = new Set(EXPECTED_FAMILIES)

  // 1) Tabela de 30 navegadores reais: is_bot idêntico à main (false) e bot_family = 'nenhum'
  assert.equal(REAL_BROWSERS_30.length, 30)
  for (const [label, ua] of REAL_BROWSERS_30) {
    const before = origIsLikelyBot(ua)
    const after = idMod.isLikelyBot(ua)
    const fam = idMod.botFamily(ua)
    assert.equal(after, before, `isLikelyBot changed for real browser: ${label}`)
    assert.equal(after, false, `real browser marked as bot: ${label}`)
    assert.equal(fam, 'nenhum', `real browser misclassified as ${fam}: ${label}`)
    if (printTable) console.log(`  [BROWSER] ${label.padEnd(20)} | is_bot: ${before} -> ${after} | bot_family: ${fam}`)
  }

  // 2) Todos os robôs/varredores + UA ausente: is_bot idêntico à main e bot_family exata na lista fechada
  for (const [label, ua, expectedFam] of BOT_CASES) {
    const before = origIsLikelyBot(ua)
    const after = idMod.isLikelyBot(ua)
    const fam = idMod.botFamily(ua)
    assert.equal(after, before, `isLikelyBot changed for bot case: ${label}`)
    assert.ok(allowed.has(fam), `bot_family outside allowlist: ${fam}`)
    assert.equal(fam, expectedFam, `bot_family mismatch for ${label}: got ${fam}, expected ${expectedFam}`)
    if (printTable) console.log(`  [BOT]     ${label.padEnd(20)} | is_bot: ${before} -> ${after} | bot_family: ${fam}`)
  }

  // 3) Execução real de app/api/events/route.ts
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://offline.test'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'offline-service-key'
  try {
    const routeMod = load(ROUTE_PATH)

    // 3a) AdsBot-Google + tentativa de forjar bot_family/is_bot pelo cliente
    const adsUa = 'AdsBot-Google (+http://www.google.com/adsbot.html)'
    await routeMod.POST({
      nextUrl: { hostname: 'www.usekineo.com' },
      headers: new Headers({ 'user-agent': adsUa, 'x-vercel-ip-country': 'US' }),
      json: async () => ({
        name: 'landing_session_started',
        path: '/create/film',
        session_id: 's1',
        metadata: { bot_family: 'nenhum', is_bot: false, source: 'seo' },
      }),
    })
    assert.equal(rows.length, 1, 'AdsBot event must be stored')
    assert.equal(rows[0].metadata.is_bot, true, 'AdsBot is_bot must be true')
    assert.equal(rows[0].metadata.bot_family, 'adsbot', 'AdsBot bot_family must overwrite client forgery')
    assert.ok(!JSON.stringify(rows[0].metadata).includes('AdsBot-Google'), 'raw User-Agent must never be stored in metadata')

    // 3b) Navegador real tentando forjar bot_family = 'googlebot'
    const chromeUa = REAL_BROWSERS_30[0][1]
    await routeMod.POST({
      nextUrl: { hostname: 'www.usekineo.com' },
      headers: new Headers({ 'user-agent': chromeUa, 'x-vercel-ip-country': 'US' }),
      json: async () => ({
        name: 'landing_session_started',
        path: '/',
        session_id: 's2',
        metadata: { bot_family: 'googlebot' },
      }),
    })
    assert.equal(rows.length, 2)
    assert.equal(rows[1].metadata.is_bot, false)
    assert.equal(rows[1].metadata.bot_family, 'nenhum', 'real browser must stamp nenhum and overwrite client forgery')
    assert.ok(!JSON.stringify(rows[1].metadata).includes('Mozilla/5.0'), 'raw browser UA must never be stored')

    // 3c) Requisição sem cabeçalhos nunca derruba a gravação
    await routeMod.POST({
      nextUrl: { hostname: 'www.usekineo.com' },
      json: async () => ({ name: 'landing_session_started', path: '/', session_id: 's3' }),
    })
    assert.equal(rows.length, 3)
    assert.equal(rows[2].metadata.is_bot, true)
    assert.equal(rows[2].metadata.bot_family, 'outro')

    // 3d) Chave OFF = comportamento da main (sem campo bot_family)
    const offRows = []
    const loadOff = makeLoader({
        ...over,
        [ID_PATH]: (over[ID_PATH] ?? SRC[ID_PATH]).replace('export const ROBO_FAMILIA_0612 = true as boolean', 'export const ROBO_FAMILIA_0612 = false as boolean'),
      }, {
        'next/server': { NextResponse: { json: (body, init = {}) => ({ body, status: init.status ?? 200 }) } },
        '@/lib/supabase/server': { createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) },
        '@supabase/supabase-js': { createClient: () => ({ from: () => ({ insert: async (r) => { offRows.push(r); return { error: null } } }) }) },
      })
    const routeOff = loadOff(ROUTE_PATH)
    await routeOff.POST({
      nextUrl: { hostname: 'www.usekineo.com' },
      headers: new Headers({ 'user-agent': adsUa }),
      json: async () => ({ name: 'landing_session_started', path: '/create/film', session_id: 's4' }),
    })
    assert.equal(offRows.length, 1)
    assert.equal('bot_family' in offRows[0].metadata, false, 'OFF switch must omit bot_family (main parity)')
  } finally {
    if (prevUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl
    if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY; else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey
  }
}

console.log('1) Executando tabela de 30 navegadores reais + 16 casos de robô + rota real...')
await runSuite({}, { printTable: true })
console.log('   OK — 30/30 navegadores reais e 16/16 casos de robô verdes; is_bot 100% preservado; 0 UA cru.')

console.log('2) Executando 6 mutantes de produção (todos devem FALHAR)...')
const mutants = [
  [
    'M1: alterar isLikelyBot para marcar Chrome como robô',
    CORE_PATH,
    'return ROBO.test(ua)',
    'return ROBO.test(ua) || /Chrome\\/131/.test(ua)',
  ],
  [
    'M2: inverter ordem colocando googlebot antes de adsbot',
    CORE_PATH,
    "  ['adsbot', /adsbot-google|mediapartners-google|apis-google|google-adwords|adsbot/i],\n  ['googlebot', /googlebot|google-inspectiontool|googleother|storebot-google|google-extended/i],",
    "  ['googlebot', /googlebot|google-inspectiontool|googleother|storebot-google|google-extended|google/i],\n  ['adsbot', /adsbot-google|mediapartners-google|apis-google|google-adwords|adsbot/i],",
  ],
  [
    'M3: vazar texto cru do User-Agent em botFamily',
    CORE_PATH,
    "return isLikelyBot(ua) ? 'outro' : 'nenhum'",
    "return (ua as any)",
  ],
  [
    'M4: remover carimbo bot_family em app/api/events/route.ts',
    ROUTE_PATH,
    "...(ROBO_FAMILIA_0612 && typeof botFamily === 'function' ? { bot_family: botFamily(uaHeader) } : {}),",
    '',
  ],
  [
    'M5: colocar spread de metadata DEPOIS de bot_family (permite forja do cliente)',
    ROUTE_PATH,
    "      ...metadata,\n      ip_hash: hashIp(clientIp(req.headers)),\n      is_bot: isLikelyBot(uaHeader),\n      // KINEO-ROBO-FAMILIA-0612 — família fechada do robô (nunca UA cru), escrita depois do spread para impedir forja.\n      ...(ROBO_FAMILIA_0612 && typeof botFamily === 'function' ? { bot_family: botFamily(uaHeader) } : {}),",
    "      ip_hash: hashIp(clientIp(req.headers)),\n      is_bot: isLikelyBot(uaHeader),\n      ...(ROBO_FAMILIA_0612 && typeof botFamily === 'function' ? { bot_family: botFamily(uaHeader) } : {}),\n      ...metadata,",
  ],
  [
    'M6: ignorar chave ROBO_FAMILIA_0612 em route.ts (quebra paridade OFF)',
    ROUTE_PATH,
    "...(ROBO_FAMILIA_0612 && typeof botFamily === 'function' ? { bot_family: botFamily(uaHeader) } : {}),",
    "...(typeof botFamily === 'function' ? { bot_family: botFamily(uaHeader) } : {}),",
  ],
]

let killed = 0
for (const [label, file, before, after] of mutants) {
  const original = SRC[file]
  const mutated = original.replace(before, after)
  assert.notEqual(mutated, original, `Mutante não aplicou: ${label}`)
  let failed = false
  try {
    await runSuite({ [file]: mutated })
  } catch {
    failed = true
  }
  assert.equal(failed, true, `MUTANTE SOBREVIVEU: ${label}`)
  killed += 1
  console.log(`   ✓ matou ${label}`)
}

console.log(`\nPASS — KINEO-ROBO-FAMILIA-0612 validado (30 navegadores reais, 16 bots, 0 UA cru) e ${killed}/${mutants.length} mutantes mortos.`)
