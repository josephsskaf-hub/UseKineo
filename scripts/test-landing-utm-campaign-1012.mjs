#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// GUARDIÃO — LANDING-UTM-CAMPAIGN-1012 (10/12/2026 · VOLTA kineo 3d 20:59)
//
// Executa em runtime offline (sem rede nem banco):
//   A) `components/SourceCapture.tsx` REAL + `lib/growth/landingUtmAllowlist.ts`
//      + `lib/acquisitionSource.ts`;
//   B) coletor `app/api/events/route.ts` REAL (`POST`) com Supabase mockado.
//
// Prova:
//   1. Positivos (cliente + coletor): DM Manychat (`dm` / `ponte_1012`) e bio
//      (`social` / `bio`), além de `video_desc` / `yt_related` / `free_fast`.
//   2. Negativos (cliente + coletor direto, inclusive os 3 formatos permitidos
//      por regex de slug da contraprova do kineo 3d):
//      - nome em slug (`john-doe` / `maria_silva`) -> `null`;
//      - telefone em dígitos (`5511999998888` / `14155550199`) -> `null`;
//      - UUID (`550e8400-e29b-41d4-a716-446655440000`) -> `null`;
//      - e-mail, HTML, espaços, >80 chars -> `null`;
//      - superfície interna (`surface='homepage'` mesmo com dm/ponte_1012) -> `null`;
//      - pouso limpo -> `null`.
//   3. 8 mutantes reais (cliente, allowlist e coletor) morrem em execução.
//
// Rodar: node scripts/test-landing-utm-campaign-1012.mjs
// ════════════════════════════════════════════════════════════════════════════
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import crypto from 'node:crypto'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const ts = require(join(ROOT, 'node_modules', 'typescript'))

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')

function resolveLocal(rel) {
  for (const c of [rel, `${rel}.ts`, `${rel}.tsx`, `${rel}/index.ts`]) {
    const abs = join(ROOT, c)
    if (existsSync(abs) && statSync(abs).isFile()) return c
  }
  return null
}

function loadTs(code, fileName, customRequire) {
  const js = ts.transpileModule(code, {
    fileName,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.React,
    },
  }).outputText
  const mod = { exports: {} }
  new Function('module', 'exports', 'require', js)(mod, mod.exports, customRequire)
  return mod.exports
}

const acqMod = loadTs(read('lib/acquisitionSource.ts'), 'lib/acquisitionSource.ts', () => {
  throw new Error('unexpected import in lib/acquisitionSource.ts')
})
const eligMod = loadTs(read('lib/growth/landingSessionEligibility.ts'), 'lib/growth/landingSessionEligibility.ts', () => {
  throw new Error('unexpected import in landingSessionEligibility.ts')
})
const uiMod = loadTs(read('lib/ui/interfaceLanguage.ts'), 'lib/ui/interfaceLanguage.ts', () => {
  throw new Error('unexpected import in interfaceLanguage.ts')
})

function runClientLanding(files, urlStr, referrer = '') {
  const allowMod = loadTs(files['lib/growth/landingUtmAllowlist.ts'], 'lib/growth/landingUtmAllowlist.ts', () => {
    throw new Error('unexpected import in landingUtmAllowlist.ts')
  })
  const u = new URL(urlStr)
  const events = []
  const store = new Map()

  const prevWindow = globalThis.window
  const prevDoc = globalThis.document
  const prevSession = globalThis.sessionStorage
  const prevPerf = globalThis.performance

  globalThis.window = {
    location: {
      href: u.href,
      pathname: u.pathname,
      search: u.search,
      hash: u.hash,
      hostname: u.hostname,
      protocol: u.protocol,
    },
  }
  globalThis.document = { referrer, cookie: '' }
  globalThis.sessionStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)) },
  }
  globalThis.performance = {
    getEntriesByType: () => [{ name: u.href }],
  }

  try {
    const mod = loadTs(files['components/SourceCapture.tsx'], 'components/SourceCapture.tsx', (id) => {
      if (id === 'react') return { useEffect: (fn) => fn() }
      if (id === '@/lib/analytics') {
        return {
          captureSourceOnce: () => {},
          trackEvent: (name, meta) => { events.push({ name, meta }) },
        }
      }
      if (id === '@/lib/deviceClass') return { deviceClass: () => 'mobile' }
      if (id === '@/lib/ui/interfaceLanguage') return uiMod
      if (id === '@/lib/referral') return { captureRefOnce: () => {} }
      if (id === '@/lib/growth/paidClickAttribution') return { paidClickCookieWrite: () => null }
      if (id === '@/lib/acquisitionSource') return acqMod
      if (id === '@/lib/growth/landingSessionEligibility') return eligMod
      if (id === '@/lib/growth/landingUtmAllowlist') return allowMod
      throw new Error(`unexpected import in SourceCapture.tsx: ${id}`)
    })
    mod.default()
  } finally {
    globalThis.window = prevWindow
    globalThis.document = prevDoc
    globalThis.sessionStorage = prevSession
    globalThis.performance = prevPerf
  }

  return events.find((e) => e.name === 'landing_session_started')?.meta ?? null
}

function loadCollector(files) {
  const inserted = []
  const cache = new Map()
  const mocks = {
    'next/server': { NextResponse: { json: (body, init) => ({ body, status: init?.status ?? 200 }) } },
    '@/lib/supabase/server': {
      createClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }),
    },
    '@supabase/supabase-js': {
      createClient: () => ({
        from: () => ({
          insert: async (row) => {
            inserted.push(JSON.parse(JSON.stringify(row)))
            return { error: null }
          },
        }),
      }),
    },
  }

  const fakeEnv = {
    ...process.env,
    VERCEL_ENV: 'production',
    NEXT_PUBLIC_SUPABASE_URL: 'https://fixture.invalid',
    SUPABASE_SERVICE_ROLE_KEY: 'fixture-only',
  }

  const load = (rel) => {
    if (cache.has(rel)) return cache.get(rel).exports
    const raw = files[rel] ?? read(rel)
    const js = ts.transpileModule(raw, {
      fileName: rel,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText
    const mod = { exports: {} }
    cache.set(rel, mod)
    const reqFn = (spec) => {
      if (spec in mocks) return mocks[spec]
      if (spec === 'crypto' || spec === 'node:crypto') return crypto
      let target = null
      if (spec.startsWith('@/')) target = resolveLocal(spec.slice(2))
      else if (spec.startsWith('.')) target = resolveLocal(posix.normalize(posix.join(posix.dirname(rel), spec)))
      if (target) return load(target)
      throw new Error(`Offline collector loader refused dependency: ${spec} (from ${rel})`)
    }
    vm.runInNewContext(
      js,
      {
        module: mod,
        exports: mod.exports,
        require: reqFn,
        process: { ...process, env: fakeEnv },
        console,
        URL,
        URLSearchParams,
        Headers,
        Math,
        Date,
        JSON,
        Set,
        Map,
        RegExp,
        Object,
        Array,
        String,
        Number,
        Boolean,
        Error,
      },
      { filename: rel },
    )
    return mod.exports
  }

  const route = load('app/api/events/route.ts')
  return { POST: route.POST, inserted }
}

async function postLanding(collector, metadata) {
  const before = collector.inserted.length
  await collector.POST({
    nextUrl: new URL('https://www.usekineo.com/api/events'),
    headers: new Headers({
      'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',
      'x-vercel-ip-country': 'US',
    }),
    cookies: { get: () => undefined },
    json: async () => ({
      name: 'landing_session_started',
      path: '/',
      session_id: '00000000-0000-4000-8000-000000000001',
      metadata,
    }),
  })
  return collector.inserted.length > before ? collector.inserted[collector.inserted.length - 1] : null
}

async function verifyContract(files) {
  const errs = []
  const assert = (c, m) => { if (!c) errs.push(m) }

  // ── A) Cliente (`components/SourceCapture.tsx`) ──────────────────────────
  // 1) DM Manychat (positivo principal)
  const dm = runClientLanding(files, 'https://www.usekineo.com/?utm_source=instagram&utm_medium=dm&utm_campaign=ponte_1012')
  assert(Boolean(dm), 'cliente: DM Manychat não emitiu landing_session_started')
  if (dm) {
    assert(dm.utm_source === 'instagram', `cliente: DM utm_source errado: ${dm.utm_source}`)
    assert(dm.utm_medium === 'dm', `cliente: DM utm_medium errado: ${dm.utm_medium}`)
    assert(dm.utm_campaign === 'ponte_1012', `cliente: DM utm_campaign errado: ${dm.utm_campaign}`)
    assert(dm.source === 'instagram', `cliente: DM source errado: ${dm.source}`)
    assert(dm.surface === null, `cliente: DM surface deveria ser null: ${dm.surface}`)
  }

  const radio = runClientLanding(files, 'https://www.usekineo.com/create/film?duration=15&intent_campaign=radio_1212&utm_source=instagram&utm_medium=dm&utm_campaign=radio_1212&utm_content=film')
  assert(radio?.utm_source === 'instagram' && radio.utm_medium === 'dm' && radio.utm_campaign === 'radio_1212',
    `cliente: campanha do Reel perdida: ${JSON.stringify(radio)}`)

  // 2) Bio Instagram (`/s/instagram` -> `social` / `bio`)
  const bio = runClientLanding(files, 'https://www.usekineo.com/?utm_source=instagram&utm_medium=social&utm_campaign=bio')
  assert(bio?.utm_medium === 'social' && bio?.utm_campaign === 'bio', `cliente: bio errada: ${JSON.stringify(bio)}`)

  // 3) Maiúsculas / espaços nas pontas de valores aprovados normalizados
  const upper = runClientLanding(files, 'https://www.usekineo.com/?utm_source=YouTube&utm_medium=%20Video_Desc%20&utm_campaign=%20YT_Related%20')
  assert(upper?.utm_medium === 'video_desc', `cliente: normalização utm_medium falhou: ${upper?.utm_medium}`)
  assert(upper?.utm_campaign === 'yt_related', `cliente: normalização utm_campaign falhou: ${upper?.utm_campaign}`)

  // 3b) Google Search Ads, Plugin ChatGPT / Conector Claude e e-mails de recuperação/ciclo (cliente)
  const gAds = runClientLanding(files, 'https://www.usekineo.com/ai-video-generator/kling-4?utm_source=google&utm_medium=cpc&utm_campaign=gs_kling4')
  assert(gAds?.utm_medium === 'cpc' && gAds?.utm_campaign === 'gs_kling4',
    `cliente: Google Ads gs_kling4 caiu fora da allowlist: ${JSON.stringify(gAds)}`)

  const plugin = runClientLanding(files, 'https://www.usekineo.com/?utm_source=chatgpt_plugin&utm_medium=referral&utm_campaign=kineo_chatgpt_plugin')
  assert(plugin?.utm_medium === 'referral' && plugin?.utm_campaign === 'kineo_chatgpt_plugin',
    `cliente: Plugin kineo_chatgpt_plugin caiu fora da allowlist: ${JSON.stringify(plugin)}`)

  const recov = runClientLanding(files, 'https://www.usekineo.com/pricing?utm_source=lifecycle&utm_medium=email&utm_campaign=checkout_recovery')
  assert(recov?.utm_medium === 'email' && recov?.utm_campaign === 'checkout_recovery',
    `cliente: E-mail checkout_recovery caiu fora da allowlist: ${JSON.stringify(recov)}`)

  // 3b-bis) Dia do Impulso (`utm_campaign=impulso` nos 5 canais oficiais: email, social, video, referral, dm)
  for (const med of ['email', 'social', 'video', 'referral', 'dm']) {
    const imp = runClientLanding(files, `https://www.usekineo.com/?utm_source=youtube&utm_medium=${med}&utm_campaign=impulso`)
    assert(imp?.utm_medium === med && imp?.utm_campaign === 'impulso',
      `cliente: impulso (${med}) caiu fora da allowlist: ${JSON.stringify(imp)}`)
  }

  // 3c) Paridade contra as fontes vivas (GS_GRUPOS e CHANNEL_TAGS): nenhuma campanha real fica de fora
  const gsMod = loadTs(read('lib/growth/googleAdsTeste0111.ts'), 'lib/growth/googleAdsTeste0111.ts', () => ({}))
  const allowModCheck = loadTs(files['lib/growth/landingUtmAllowlist.ts'], 'lib/growth/landingUtmAllowlist.ts', () => ({}))
  for (const g of gsMod.GS_GRUPOS) {
    const camp = gsMod.gsCampaign(g)
    assert(allowModCheck.allowedLandingUtmCampaign(camp) === camp, `paridade GS_GRUPOS: faltou ${camp} em APPROVED_LANDING_UTM_CAMPAIGNS`)
  }
  for (const camp of ['kineo_chatgpt_plugin', 'kineo_claude_connector', 'kineo_gpt_store', 'kineo_assistant_link', 'kineo_paste_page', 'checkout_recovery', 'checkout_hot_nudge', 'card_declined', 'trial_offer_d5']) {
    assert(allowModCheck.allowedLandingUtmCampaign(camp) === camp, `paridade plugin/lifecycle: faltou ${camp} em APPROVED_LANDING_UTM_CAMPAIGNS`)
  }

  // 4) Negativo: pouso orgânico sem UTM
  const bare = runClientLanding(files, 'https://www.usekineo.com/')
  assert(bare?.utm_source === null && bare?.utm_medium === null && bare?.utm_campaign === null, `cliente: pouso limpo deveria ter UTMs null: ${JSON.stringify(bare)}`)

  // 5) Negativo: superfície interna zera utm_medium/utm_campaign MESMO com valores da lista fechada
  const internal = runClientLanding(files, 'https://www.usekineo.com/?utm_source=homepage&utm_medium=dm&utm_campaign=ponte_1012')
  assert(internal?.surface === 'homepage', `cliente: surface interna perdida: ${internal?.surface}`)
  assert(internal?.utm_source === null, `cliente: surface interna vazou em utm_source: ${internal?.utm_source}`)
  assert(internal?.utm_medium === null, `cliente: surface interna vazou em utm_medium: ${internal?.utm_medium}`)
  assert(internal?.utm_campaign === null, `cliente: surface interna vazou em utm_campaign: ${internal?.utm_campaign}`)

  // 6) Negativos PII em texto permitido por regex de slug (contraprova kineo 3d 20:59)
  const slugName = runClientLanding(files, 'https://www.usekineo.com/?utm_source=instagram&utm_medium=john-doe&utm_campaign=maria_silva')
  assert(slugName?.utm_medium === null, `cliente: nome em slug vazou em utm_medium: ${slugName?.utm_medium}`)
  assert(slugName?.utm_campaign === null, `cliente: nome em slug vazou em utm_campaign: ${slugName?.utm_campaign}`)

  const phone = runClientLanding(files, 'https://www.usekineo.com/?utm_source=instagram&utm_medium=5511999998888&utm_campaign=14155550199')
  assert(phone?.utm_medium === null, `cliente: telefone vazou em utm_medium: ${phone?.utm_medium}`)
  assert(phone?.utm_campaign === null, `cliente: telefone vazou em utm_campaign: ${phone?.utm_campaign}`)

  const uuid = runClientLanding(files, 'https://www.usekineo.com/?utm_source=instagram&utm_medium=550e8400-e29b-41d4-a716-446655440000&utm_campaign=123e4567-e89b-12d3-a456-426614174000')
  assert(uuid?.utm_medium === null, `cliente: UUID vazou em utm_medium: ${uuid?.utm_medium}`)
  assert(uuid?.utm_campaign === null, `cliente: UUID vazou em utm_campaign: ${uuid?.utm_campaign}`)

  // 7) Negativos clássicos: e-mail, HTML, >80 chars, espaços
  const pii = runClientLanding(files, 'https://www.usekineo.com/?utm_source=instagram&utm_medium=dm&utm_campaign=joao@gmail.com')
  assert(pii?.utm_campaign === null && pii?.utm_medium === 'dm', `cliente: e-mail/dm falhou: ${JSON.stringify(pii)}`)

  const xss = runClientLanding(files, `https://www.usekineo.com/?utm_source=instagram&utm_medium=${encodeURIComponent('<script>x</script>')}&utm_campaign=${'a'.repeat(81)}`)
  assert(xss?.utm_medium === null && xss?.utm_campaign === null, `cliente: HTML/>80 vazou: ${JSON.stringify(xss)}`)

  // ── B) Coletor do servidor (`app/api/events/route.ts` POST real) ─────────
  const collector = loadCollector(files)

  // Positivos no coletor: DM e Bio
  const srvDm = await postLanding(collector, { utm_source: 'instagram', utm_medium: 'dm', utm_campaign: 'ponte_1012', surface: null })
  assert(srvDm?.metadata?.utm_medium === 'dm' && srvDm?.metadata?.utm_campaign === 'ponte_1012',
    `coletor: DM rejeitado: ${JSON.stringify(srvDm?.metadata)}`)

  for (const channel of ['instagram','youtube','tiktok']) {
    for (let day=1; day<=7; day++) {
      const tag='tico_1612_d'+day
      const landing=runClientLanding(files,'https://www.usekineo.com/originals?story=tico&utm_source='+channel+'&utm_medium=social&utm_campaign='+tag)
      assert(landing?.utm_source===channel && landing?.utm_medium==='social' && landing?.utm_campaign===tag, 'Tico landing '+channel+' '+tag)
      const result=await postLanding(collector,{utm_source:channel,utm_medium:'social',utm_campaign:tag,surface:null})
      assert(result?.metadata?.utm_source===channel && result?.metadata?.utm_campaign===tag && result?.metadata?.utm_medium==='social','Tico collector '+channel+' '+tag)
    }
  }
  for(const tag of ['tico_1612_d0','tico_1612_d8','tico_1612_d1_extra']) {
    const result=await postLanding(collector,{utm_source:'instagram',utm_medium:'social',utm_campaign:tag,surface:null})
    assert(result?.metadata?.utm_campaign===null,'Tico invalid tag '+tag)
  }
  for (const tag of ['radio_1212', 'radio_1212_extra']) {
    const saved = await postLanding(collector, { utm_source: 'instagram', utm_medium: 'dm', utm_campaign: tag, surface: null })
    assert(saved?.metadata?.utm_medium === 'dm' && saved.metadata.utm_campaign === (tag === 'radio_1212' ? tag : null),
      `coletor: resultado inesperado para ${tag}: ${JSON.stringify(saved?.metadata)}`)
  }

  const srvBio = await postLanding(collector, { utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'bio', surface: null })
  assert(srvBio?.metadata?.utm_medium === 'social' && srvBio?.metadata?.utm_campaign === 'bio',
    `coletor: bio rejeitada: ${JSON.stringify(srvBio?.metadata)}`)

  const srvAds = await postLanding(collector, { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'gs_kling4', surface: null })
  assert(srvAds?.metadata?.utm_medium === 'cpc' && srvAds?.metadata?.utm_campaign === 'gs_kling4',
    `coletor: Google Ads gs_kling4 rejeitado: ${JSON.stringify(srvAds?.metadata)}`)

  const srvPlugin = await postLanding(collector, { utm_source: 'chatgpt_plugin', utm_medium: 'referral', utm_campaign: 'kineo_chatgpt_plugin', surface: null })
  assert(srvPlugin?.metadata?.utm_medium === 'referral' && srvPlugin?.metadata?.utm_campaign === 'kineo_chatgpt_plugin',
    `coletor: plugin kineo_chatgpt_plugin rejeitado: ${JSON.stringify(srvPlugin?.metadata)}`)

  const srvRecov = await postLanding(collector, { utm_source: 'lifecycle', utm_medium: 'email', utm_campaign: 'checkout_recovery', surface: null })
  assert(srvRecov?.metadata?.utm_medium === 'email' && srvRecov?.metadata?.utm_campaign === 'checkout_recovery',
    `coletor: checkout_recovery rejeitado: ${JSON.stringify(srvRecov?.metadata)}`)

  const srvImp = await postLanding(collector, { utm_source: 'watermark', utm_medium: 'social', utm_campaign: 'impulso', surface: null })
  assert(srvImp?.metadata?.utm_medium === 'social' && srvImp?.metadata?.utm_campaign === 'impulso',
    `coletor: impulso rejeitado: ${JSON.stringify(srvImp?.metadata)}`)

  // Negativos enviados DIRETO ao coletor (forjados sem passar pelo SourceCapture)
  const srvSlug = await postLanding(collector, { utm_source: 'instagram', utm_medium: 'john-doe', utm_campaign: 'maria_silva', surface: null })
  assert(srvSlug?.metadata?.utm_medium === null && srvSlug?.metadata?.utm_campaign === null,
    `coletor: nome em slug vazou para o banco: ${JSON.stringify(srvSlug?.metadata)}`)

  const srvPhone = await postLanding(collector, { utm_source: 'instagram', utm_medium: '5511999998888', utm_campaign: '14155550199', surface: null })
  assert(srvPhone?.metadata?.utm_medium === null && srvPhone?.metadata?.utm_campaign === null,
    `coletor: telefone vazou para o banco: ${JSON.stringify(srvPhone?.metadata)}`)

  const srvUuid = await postLanding(collector, {
    utm_source: 'instagram',
    utm_medium: '550e8400-e29b-41d4-a716-446655440000',
    utm_campaign: '123e4567-e89b-12d3-a456-426614174000',
    surface: null,
  })
  assert(srvUuid?.metadata?.utm_medium === null && srvUuid?.metadata?.utm_campaign === null,
    `coletor: UUID vazou para o banco: ${JSON.stringify(srvUuid?.metadata)}`)

  // Superfície interna forjada no coletor com rótulos válidos
  const srvInternal = await postLanding(collector, { utm_source: null, utm_medium: 'dm', utm_campaign: 'ponte_1012', surface: 'homepage' })
  assert(srvInternal?.metadata?.utm_medium === null && srvInternal?.metadata?.utm_campaign === null,
    `coletor: superfície interna deixou dm/ponte_1012 passar: ${JSON.stringify(srvInternal?.metadata)}`)

  // Legado sem as chaves não injeta chaves extras
  const srvLegacy = await postLanding(collector, { source: 'chatgpt.com' })
  assert(!('utm_medium' in (srvLegacy?.metadata ?? {})) && !('utm_campaign' in (srvLegacy?.metadata ?? {})),
    `coletor: injetou chaves ausentes em payload legado: ${JSON.stringify(srvLegacy?.metadata)}`)

  return errs
}

const baseFiles = {
  'components/SourceCapture.tsx': read('components/SourceCapture.tsx'),
  'lib/growth/landingUtmAllowlist.ts': read('lib/growth/landingUtmAllowlist.ts'),
  'app/api/events/route.ts': read('app/api/events/route.ts'),
}

const baseErrs = await verifyContract(baseFiles)
if (baseErrs.length) {
  console.error('✗ CONTRATO FALHOU:')
  for (const e of baseErrs) console.error('  -', e)
  process.exit(1)
}
console.log('✓ Contrato real de SourceCapture.tsx + app/api/events/route.ts passou (DM/bio + bloqueio de slug/telefone/UUID/superfície interna nos dois lados)')

const MUTANTS = [
  {
    name: 'M1: remove utm_campaign do evento landing_session_started no cliente',
    file: 'components/SourceCapture.tsx',
    from: 'utm_campaign: utmCampaign,',
    to: '',
  },
  {
    name: 'M2: remove utm_medium do evento landing_session_started no cliente',
    file: 'components/SourceCapture.tsx',
    from: 'utm_medium: utmMedium,',
    to: '',
  },
  {
    name: 'M3: troca lista fechada de utm_campaign por regex livre (deixa slug/telefone/UUID passar)',
    file: 'lib/growth/landingUtmAllowlist.ts',
    from: 'return APPROVED_LANDING_UTM_CAMPAIGNS.has(token) ? token : null',
    to: 'return /^[a-z0-9][a-z0-9_-]{0,79}$/.test(token) ? token : null',
  },
  {
    name: 'M4: troca lista fechada de utm_medium por regex livre (deixa slug/telefone/UUID passar)',
    file: 'lib/growth/landingUtmAllowlist.ts',
    from: 'return APPROVED_LANDING_UTM_MEDIUMS.has(token) ? token : null',
    to: 'return /^[a-z0-9][a-z0-9_-]{0,79}$/.test(token) ? token : null',
  },
  {
    name: 'M5: remove guarda de superfície interna em utmCampaign no cliente',
    file: 'components/SourceCapture.tsx',
    from: "utmCampaign = surface ? null : allowedLandingUtmCampaign(sp.get('utm_campaign'))",
    to: "utmCampaign = allowedLandingUtmCampaign(sp.get('utm_campaign'))",
  },
  {
    name: 'M6: remove guarda de superfície interna em utmMedium no cliente',
    file: 'components/SourceCapture.tsx',
    from: "utmMedium = surface ? null : allowedLandingUtmMedium(sp.get('utm_medium'))",
    to: "utmMedium = allowedLandingUtmMedium(sp.get('utm_medium'))",
  },
  {
    name: 'M7: remove validação no coletor /api/events (deixa POST forjado gravar PII)',
    file: 'app/api/events/route.ts',
    from: "if (typeof sanitizarUtmPouso === 'function') sanitizarUtmPouso(name, stampedMetadata)",
    to: '// mutante: sem sanitizarUtmPouso no coletor',
  },
  {
    name: 'M8: remove guarda de superfície interna no coletor /api/events',
    file: 'lib/growth/landingUtmAllowlist.ts',
    from: 'typeof metadata.surface === \'string\' && metadata.surface.trim().length > 0',
    to: 'false',
  },
  {
    name: 'M9: remove gs_kling4 da lista fechada (derruba campanha Google Search Ads)',
    file: 'lib/growth/landingUtmAllowlist.ts',
    from: "  'gs_kling4',\n",
    to: '',
  },
  {
    name: 'M10: remove kineo_chatgpt_plugin da lista fechada (derruba campanha Plugin ChatGPT)',
    file: 'lib/growth/landingUtmAllowlist.ts',
    from: "  'kineo_chatgpt_plugin',\n",
    to: '',
  },
  {
    name: 'M11: remove checkout_recovery da lista fechada (derruba e-mail de recuperação)',
    file: 'lib/growth/landingUtmAllowlist.ts',
    from: "  'checkout_recovery',\n",
    to: '',
  },
  {
    name: 'M12: remove impulso da lista fechada (derruba medição do Dia do Impulso)',
    file: 'lib/growth/landingUtmAllowlist.ts',
    from: "  'impulso',\n",
    to: '',
  },
  {
    name: 'M13: remove a campanha do Reel do rádio',
    file: 'lib/growth/landingUtmAllowlist.ts',
    from: "  'radio_1212',\n",
    to: '',
  },
]

let killed = 0
for (const m of MUTANTS) {
  const orig = baseFiles[m.file]
  if (!orig.includes(m.from)) { console.error('✗ Mutante não ancorou:', m.name); process.exit(1) }
  const errs = await verifyContract({ ...baseFiles, [m.file]: orig.replace(m.from, m.to) })
  if (errs.length === 0) { console.error('✗ Mutante SOBREVIVEU:', m.name); process.exit(1) }
  killed += 1
  console.log(`✓ Mutante morto (${killed}/${MUTANTS.length}): ${m.name} -> ${errs[0]}`)
}

console.log(`\nPASS · LANDING-UTM-CAMPAIGN-1012 (${killed}/${MUTANTS.length} mutantes mortos)`)
