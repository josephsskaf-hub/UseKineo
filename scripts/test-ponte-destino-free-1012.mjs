#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// GUARDIÃO — PONTE-DESTINO-1012 (10/12/2026)
//
// Prova em execução real do handler GET de `app/free/route.ts`:
//   1. `/free` redireciona 307 para a home `/` (nunca `/free-ai-shorts-generator`
//      nem `/text-to-video-shorts`), preservando `utm_source=watermark`,
//      `utm_medium=video`, `utm_campaign=free_fast`, cookie `kineo_wm_src` e
//      evento `watermark_landing`.
//   2. Parâmetros de atribuição explícitos (ex.: `utm_source=kineo_user&
//      utm_medium=video_desc&ref=...&utm_content=...`) sobrevivem ao 307 sem
//      serem sobrescritos; parâmetros estranhos não vazam.
//   3. O fallback do catch externo também redireciona 307 para `TARGET`.
//   4. 6 mutantes reais executados contra GET morrem.
//
// Rodar: node scripts/test-ponte-destino-free-1012.mjs
// ════════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const ts = require(join(ROOT, 'node_modules', 'typescript'))

const ROUTE_REL = 'app/free/route.ts'
const src = readFileSync(join(ROOT, ROUTE_REL), 'utf8').replace(/\r\n/g, '\n')

function loadRoute(sourceCode) {
  const js = ts.transpileModule(sourceCode, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText

  const recordedEvents = []

  class FakeNextResponse {
    constructor(body, init = {}) {
      this.body = body
      this.status = init.status ?? 200
      this.headers = new Map(Object.entries(init.headers ?? {}))
      this._cookies = new Map()
      this.cookies = {
        set: (name, value, opts) => {
          this._cookies.set(name, { value, opts })
        },
      }
    }
    static redirect(url, status = 307) {
      return new FakeNextResponse(null, { status, headers: { Location: String(url) } })
    }
  }

  const mod = { exports: {} }
  const customRequire = (id) => {
    if (id === 'next/server') return { NextResponse: FakeNextResponse }
    if (id === '@/lib/serverEvents') {
      return {
        writeServerEvent: async (ev) => {
          recordedEvents.push(ev)
          return true
        },
      }
    }
    throw new Error(`Unexpected import in app/free/route.ts: ${id}`)
  }

  new Function('module', 'exports', 'require', js)(mod, mod.exports, customRequire)
  return { GET: mod.exports.GET, recordedEvents }
}

function makeReq(urlStr, { cookies = {}, headers = {} } = {}) {
  const u = new URL(urlStr)
  const h = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]))
  return {
    nextUrl: u,
    cookies: {
      get: (k) => (Object.prototype.hasOwnProperty.call(cookies, k) ? { value: cookies[k] } : undefined),
    },
    headers: {
      get: (k) => h.get(String(k).toLowerCase()) ?? null,
    },
  }
}

async function verifyContract(sourceCode) {
  const errors = []
  const assert = (cond, msg) => {
    if (!cond) errors.push(msg)
  }

  const { GET, recordedEvents } = loadRoute(sourceCode)
  assert(typeof GET === 'function', 'GET não exportado')
  if (typeof GET !== 'function') return errors

  // 0) VOLTA kineo 3d (19:59/20:28): primeira visita SEM cookie com utm_source explícito
  //    (ex.: descrição do YouTube `utm_source=kineo_user&utm_medium=video_desc`) deve
  //    preservar as tags no redirect 307 para `/`, SEM gravar cookie `kineo_wm_src` e
  //    SEM gravar `watermark_landing` (não mistura coorte nem grava UTM livre no evento).
  const resDesc = await GET(
    makeReq(
      'https://www.usekineo.com/free?utm_source=kineo_user&utm_medium=video_desc&ref=ABCDEF23&utm_content=vid_99&evil=dropme',
      {
        headers: {
          'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0',
          'x-vercel-ip-country': 'US',
        },
      },
    ),
  )
  assert(resDesc.status === 307, `esperava 307 em /free?utm_source=kineo_user, veio ${resDesc.status}`)
  const locDesc = new URL(resDesc.headers.get('Location'), 'https://www.usekineo.com')
  assert(locDesc.pathname === '/', `destino errado com UTM explícito: ${locDesc.pathname}`)
  assert(locDesc.searchParams.get('utm_source') === 'kineo_user', `utm_source explícito perdido: ${locDesc.search}`)
  assert(locDesc.searchParams.get('utm_medium') === 'video_desc', `utm_medium explícito perdido: ${locDesc.search}`)
  assert(locDesc.searchParams.get('ref') === 'ABCDEF23', `ref perdido: ${locDesc.search}`)
  assert(locDesc.searchParams.get('utm_content') === 'vid_99', `utm_content perdido: ${locDesc.search}`)
  assert(!locDesc.searchParams.has('evil'), `parâmetro estranho não foi filtrado: ${locDesc.search}`)
  assert(!resDesc._cookies.has('kineo_wm_src'), 'acesso video_desc sem cookie NÃO pode gravar cookie kineo_wm_src=watermark')
  assert(recordedEvents.length === 0, `acesso video_desc sem cookie NÃO pode gravar watermark_landing (veio ${recordedEvents.length})`)

  // 0b) VOLTA FOCAL kineo 3d (21:00): chaves repetidas (`utm_source=&utm_source=kineo_user`)
  //     devem resolver a origem UMA única vez: home recebe `kineo_user/video_desc` SEM
  //     injetar `utm_campaign=free_fast`, SEM cookie `kineo_wm_src` e SEM `watermark_landing`.
  const resDup = await GET(
    makeReq(
      'https://www.usekineo.com/free?utm_source=&utm_source=kineo_user&utm_medium=video_desc',
      {
        headers: {
          'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0',
          'x-vercel-ip-country': 'US',
        },
      },
    ),
  )
  assert(resDup.status === 307, `esperava 307 em chaves repetidas, veio ${resDup.status}`)
  const locDup = new URL(resDup.headers.get('Location'), 'https://www.usekineo.com')
  assert(locDup.pathname === '/', `destino errado em chaves repetidas: ${locDup.pathname}`)
  assert(locDup.searchParams.get('utm_source') === 'kineo_user', `utm_source repetido perdido: ${locDup.search}`)
  assert(locDup.searchParams.get('utm_medium') === 'video_desc', `utm_medium repetido perdido: ${locDup.search}`)
  assert(!locDup.searchParams.has('utm_campaign'), `chaves repetidas NÃO podem injetar utm_campaign=free_fast: ${locDup.search}`)
  assert(!resDup._cookies.has('kineo_wm_src'), 'chaves repetidas com utm_source=kineo_user NÃO podem gravar cookie watermark')
  assert(recordedEvents.length === 0, `chaves repetidas NÃO podem gravar watermark_landing (veio ${recordedEvents.length})`)

  // 0c) Chave válida seguida de chave vazia (`utm_source=kineo_user&utm_source=`) também não carimba watermark
  const resDup2 = await GET(
    makeReq(
      'https://www.usekineo.com/free?utm_source=kineo_user&utm_source=&utm_medium=video_desc',
      { headers: { 'user-agent': 'Mozilla/5.0 Chrome/130.0.0.0', 'x-vercel-ip-country': 'US' } },
    ),
  )
  const locDup2 = new URL(resDup2.headers.get('Location'), 'https://www.usekineo.com')
  assert(locDup2.searchParams.get('utm_source') === 'kineo_user', `utm_source válido seguido de vazio perdido: ${locDup2.search}`)
  assert(!locDup2.searchParams.has('utm_campaign'), `utm_source válido seguido de vazio injetou free_fast: ${locDup2.search}`)
  assert(!resDup2._cookies.has('kineo_wm_src'), 'utm_source válido seguido de vazio gravou cookie watermark')
  assert(recordedEvents.length === 0, 'utm_source válido seguido de vazio gravou watermark_landing')

  // 1) Marca d'água pura (sem cookie, sem utm_source): /free -> / com os 3 UTMs padrão + cookie + watermark_landing
  const res1 = await GET(
    makeReq('https://www.usekineo.com/free', {
      headers: {
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0',
        'x-vercel-ip-country': 'US',
      },
    }),
  )
  assert(res1.status === 307, `esperava 307 em /free, veio ${res1.status}`)
  const loc1 = new URL(res1.headers.get('Location'), 'https://www.usekineo.com')
  assert(loc1.pathname === '/', `destino errado em /free: ${loc1.pathname}`)
  assert(!loc1.pathname.includes('free-ai-shorts-generator'), 'destino antigo /free-ai-shorts-generator vazou')
  assert(!loc1.pathname.includes('text-to-video-shorts'), 'destino /text-to-video-shorts vazou')
  assert(loc1.searchParams.get('utm_source') === 'watermark', `utm_source perdido: ${loc1.search}`)
  assert(loc1.searchParams.get('utm_medium') === 'video', `utm_medium perdido: ${loc1.search}`)
  assert(loc1.searchParams.get('utm_campaign') === 'free_fast', `utm_campaign perdido: ${loc1.search}`)
  assert(res1._cookies.get('kineo_wm_src')?.value === 'watermark', 'cookie first-touch kineo_wm_src ausente')
  assert(res1._cookies.get('kineo_wm_src')?.opts?.httpOnly === true, 'cookie kineo_wm_src não é httpOnly')
  assert(recordedEvents.length === 1, `esperava 1 evento watermark_landing, veio ${recordedEvents.length}`)
  const ev1 = recordedEvents[0]
  assert(ev1?.name === 'watermark_landing', `nome de evento errado: ${ev1?.name}`)
  assert(ev1?.path === '/free', `path do evento errado: ${ev1?.path}`)
  assert(ev1?.metadata?.source === 'watermark', `metadata.source errado: ${ev1?.metadata?.source}`)
  assert(ev1?.metadata?.country === 'US', `metadata.country errado: ${ev1?.metadata?.country}`)
  assert(ev1?.metadata?.client_class === 'browser', `client_class errado: ${ev1?.metadata?.client_class}`)

  // 2) Revisita com cookie já gravado não duplica watermark_landing
  const res2 = await GET(
    makeReq('https://www.usekineo.com/free', { cookies: { kineo_wm_src: 'watermark' } }),
  )
  assert(res2.status === 307, `esperava 307 na revisita, veio ${res2.status}`)
  assert(recordedEvents.length === 1, 'revisita com cookie não deveria duplicar watermark_landing')

  // 3) Ref extra sem utm_source mantém os 3 UTMs padrão de marca d'água + preserva ref
  const res3 = await GET(
    makeReq('https://www.usekineo.com/free?ref=ZYXW9876', { cookies: { kineo_wm_src: 'watermark' } }),
  )
  const loc3 = new URL(res3.headers.get('Location'), 'https://www.usekineo.com')
  assert(loc3.searchParams.get('utm_source') === 'watermark', `utm_source default perdido com ref: ${loc3.search}`)
  assert(loc3.searchParams.get('utm_medium') === 'video', `utm_medium default perdido com ref: ${loc3.search}`)
  assert(loc3.searchParams.get('utm_campaign') === 'free_fast', `utm_campaign default perdido com ref: ${loc3.search}`)
  assert(loc3.searchParams.get('ref') === 'ZYXW9876', `ref perdido junto aos defaults: ${loc3.search}`)

  // 4) Fallback do catch externo mantém 307 + TARGET novo
  const prevErr = console.error
  console.error = () => {}
  let resCatch
  try {
    resCatch = await GET({ nextUrl: null })
  } finally {
    console.error = prevErr
  }
  assert(resCatch.status === 307, `catch deveria retornar 307, veio ${resCatch.status}`)
  const locCatch = resCatch.headers.get('Location')
  assert(
    locCatch === '/?utm_source=watermark&utm_medium=video&utm_campaign=free_fast',
    `Location do catch errado: ${locCatch}`,
  )

  return errors
}

const baseErrors = await verifyContract(src)
if (baseErrors.length > 0) {
  console.error('✗ CONTRATO FALHOU NO CÓDIGO REAL:')
  for (const e of baseErrors) console.error('  -', e)
  process.exit(1)
}
console.log('✓ Contrato real de app/free/route.ts passou (4 cenários, 0 erros)')

const MUTANTS = [
  {
    name: 'M1: volta destino antigo /free-ai-shorts-generator',
    from: "const TARGET_PATH = '/'",
    to: "const TARGET_PATH = '/free-ai-shorts-generator'",
  },
  {
    name: 'M1b: aponta /text-to-video-shorts (reprovado no celular)',
    from: "const TARGET_PATH = '/'",
    to: "const TARGET_PATH = '/text-to-video-shorts'",
  },
  {
    name: 'M2: perde utm_source=watermark',
    from: "['utm_source', 'watermark'],",
    to: '',
  },
  {
    name: 'M3: perde utm_medium=video',
    from: "['utm_medium', 'video'],",
    to: '',
  },
  {
    name: 'M4: perde utm_campaign=free_fast',
    from: "['utm_campaign', 'free_fast'],",
    to: '',
  },
  {
    name: 'M5: ignora UTMs explícitos de entrada (ex.: kineo_user / ref)',
    from: 'if (!ALLOWED_TRACKING_PARAM.test(key)) continue',
    to: 'continue',
  },
  {
    name: 'M6: remove gravação do evento watermark_landing',
    from: "name: 'watermark_landing',",
    to: "name: 'wrong_event',",
  },
  {
    name: 'M7: carimba cookie/evento watermark em visita sem cookie com utm_source explícito (video_desc)',
    from: 'const firstTouch = !hasExplicitSource && !req.cookies.get(COOKIE)?.value',
    to: 'const firstTouch = !req.cookies.get(COOKIE)?.value',
  },
  {
    name: 'M8: lê só a 1ª ocorrência de utm_source (.get) em vez da origem resolvida (quebra ?utm_source=&utm_source=kineo_user)',
    from: 'const hasExplicitSource = sanitized.has(\'utm_source\')',
    to: 'const hasExplicitSource = Boolean(reqUrl.searchParams.get(\'utm_source\')?.trim())',
  },
]

let killed = 0
for (const m of MUTANTS) {
  if (!src.includes(m.from)) {
    console.error(`✗ Mutante não ancorou: ${m.name}`)
    process.exit(1)
  }
  const mutated = src.replace(m.from, m.to)
  const errs = await verifyContract(mutated)
  if (errs.length === 0) {
    console.error(`✗ Mutante SOBREVIVEU: ${m.name}`)
    process.exit(1)
  }
  killed += 1
  console.log(`✓ Mutante morto (${killed}/${MUTANTS.length}): ${m.name} -> ${errs[0]}`)
}

console.log(`\nPASS · PONTE-DESTINO-1012 (${killed}/${MUTANTS.length} mutantes mortos)`)
