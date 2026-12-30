#!/usr/bin/env node
import { resolveDynamic } from './test-support/dynamic-offline.mjs'
// ════════════════════════════════════════════════════════════════════════════
// GUARDIÃO — CREATE-ENTRY-REDIRECTED-LEGACY-1012 (10/12/2026)
//
// Executa a página REAL `app/create/[tab]/page.tsx` + módulo REAL
// `lib/create/legacyRedirectEvent.ts` em runtime offline (sem rede nem banco,
// `@/lib/serverEvents` mockado) para provar:
//   1. Prova do 17º envio: `/create/film` com gclid/gbraid/wbraid/srsltid/gad_source
//      NÃO redireciona e grava ZERO eventos `create_entry_redirected_legacy`.
//   2. Desvio real `/create/film` → `/studio` (ex.: `resume=...&gclid=...&john-doe=...`)
//      preserva o redirect com query intacta e grava EXATAMENTE 1 evento contendo
//      APENAS nomes de chaves da lista fechada (ZERO valores, ZERO URL, ZERO PII).
//   3. Desvio real `/create/cartoon` → `/kids-cartoon` grava EXATAMENTE 1 evento
//      (`tab='cartoon'`, `dest='/kids-cartoon'`) e cartoon suportado grava ZERO.
//   4. Uma vez por carga: prefetch do App Router (`next-router-prefetch` /
//      `purpose: prefetch` / `sec-purpose: prefetch`) NÃO grava evento.
//   5. Classificação de robô (`human` / `bot_like` / `headless`).
//   6. Fail-open em erro e timeout de 500 ms: falha ou lentidão em
//      `writeServerEvent` NUNCA derruba nem trava o `redirect(...)`.
//   7. 9 mutantes reais (página + módulo) morrem em execução.
//
// Rodar: node scripts/test-create-entry-redirected-legacy-1012.mjs
// ════════════════════════════════════════════════════════════════════════════
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const ts = require(join(ROOT, 'node_modules', 'typescript'))
const React = require(join(ROOT, 'node_modules', 'react'))

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')

function resolveLocal(rel) {
  for (const c of [rel, `${rel}.ts`, `${rel}.tsx`, `${rel}/index.ts`]) {
    const abs = join(ROOT, c)
    if (existsSync(abs) && statSync(abs).isFile()) return c
  }
  return null
}

const dummyComp = (name) => {
  const fn = () => null
  Object.defineProperty(fn, 'name', { value: name })
  return { __esModule: true, default: fn }
}

function loadPage(files, { headersMap = {}, writeServerEventImpl } = {}) {
  const events = []
  const cache = new Map()
  const hdrs = new Headers(headersMap)

  const mocks = {
    react: React,
    'next/headers': {
      headers: () => hdrs,
      cookies: () => ({ get: () => undefined }),
    },
    'next/navigation': {
      redirect: (url) => { throw { __redirect: url } },
      notFound: () => { throw { __notFound: true } },
    },
    '@/lib/serverEvents': {
      writeServerEvent: async (payload) => {
        if (writeServerEventImpl) return await writeServerEventImpl(payload, events)
        events.push(JSON.parse(JSON.stringify(payload)))
        return true
      },
    },
    '@/lib/supabase/server': {
      createClient: () => ({
        auth: { getUser: async () => ({ data: { user: null }, error: null }) },
      }),
    },
    '@/lib/siteNovoServer': { isSiteNovoExposedForEmail: () => true },
    '@/lib/siteNovoContext': { SiteNovoProvider: ({ children }) => children },
    '@/components/growth/LinhaDeJaneiro': { JaneiroNaPagina: ({ children }) => children },
    '@/lib/cinematic/filmLook2511Server': { filmLookAccount: () => false },
    '@/lib/create/publicEditorServer': { publicEditor: (tab) => tab === 'film' || tab === 'cartoon' || tab === 'ads' },
    '@/lib/create/publicFilmEditorServer': { publicFilmEditor: () => true },
    '@/components/create/CreateShell': dummyComp('CreateShell'),
    '@/components/create/StudioNaMoldura': dummyComp('StudioNaMoldura'),
    '@/components/create/KidsCartoonNaCaixa': dummyComp('KidsCartoonNaCaixa'),
    '@/components/create/ClipNaMoldura': dummyComp('ClipNaMoldura'),
    '@/components/kidsCartoon/KidsVendaPanel': dummyComp('KidsVendaPanel'),
    '@/components/ads/PessoaFalandoPainel': dummyComp('PessoaFalandoPainel'),
    '@/components/StudioIdeaArrival': dummyComp('StudioIdeaArrival'),
    '@/app/(dashboard)/ads/v2/AdsV2Workspace': dummyComp('AdsV2Workspace'),
    './AbaComChegada': dummyComp('AbaComChegada'),
  }

  const fakeEnv = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: 'https://fixture.invalid',
    SUPABASE_SERVICE_ROLE_KEY: 'fixture-key',
  }

  const load = (rel) => {
    if (cache.has(rel)) return cache.get(rel).exports
    const raw = files[rel] ?? read(rel)
    const js = ts.transpileModule(resolveDynamic(raw), {
      fileName: rel,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.React,
        esModuleInterop: true,
      },
    }).outputText
    const mod = { exports: {} }
    cache.set(rel, mod)
    const reqFn = (spec) => {
      if (spec.endsWith('.css')) return {}
      if (spec in mocks) return mocks[spec]
      let target = null
      if (spec.startsWith('@/')) target = resolveLocal(spec.slice(2))
      else if (spec.startsWith('.')) target = resolveLocal(posix.normalize(posix.join(posix.dirname(rel), spec)))
      if (target) return load(target)
      throw new Error(`Offline loader refused dependency: ${spec} (from ${rel})`)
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
        setTimeout,
        clearTimeout,
        Promise,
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
        React,
      },
      { filename: rel },
    )
    return mod.exports
  }

  const pageMod = load('app/create/[tab]/page.tsx')
  const helperMod = load('lib/create/legacyRedirectEvent.ts')
  return { Page: pageMod.default, helperMod, events }
}

async function runPage(files, { tab, searchParams, headersMap = {}, writeServerEventImpl } = {}) {
  const defaultHeaders = {
    'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1',
    'x-vercel-ip-country': 'US',
    ...headersMap,
  }
  const { Page, events } = loadPage(files, { headersMap: defaultHeaders, writeServerEventImpl })
  let redirectedTo = null
  let threw = null
  try {
    await Page({ params: { tab }, searchParams })
  } catch (err) {
    if (err && typeof err === 'object' && '__redirect' in err) redirectedTo = err.__redirect
    else threw = err
  }
  return { redirectedTo, threw, events }
}

async function verifyContract(files, { skipTimeoutTest = false } = {}) {
  const errs = []
  const assert = (c, m) => { if (!c) errs.push(m) }

  // 1) Prova do 17º envio: /create/film com gclid/gbraid/wbraid/srsltid/gad_source NÃO redireciona e grava 0 eventos
  const r1 = await runPage(files, {
    tab: 'film',
    searchParams: {
      gclid: 'CjwK123456',
      gbraid: '0AAAAAD1234',
      wbraid: '0BBBBBB5678',
      srsltid: 'AfmBO12345',
      gad_source: '1',
      utm_source: 'google',
      utm_medium: 'cpc',
      utm_campaign: 'gs_kling4',
    },
  })
  assert(r1.threw === null, `1) erro inesperado em /create/film pago: ${r1.threw}`)
  assert(r1.redirectedTo === null, `1) /create/film pago não deveria redirecionar, foi para: ${r1.redirectedTo}`)
  assert(r1.events.length === 0, `1) /create/film sem desvio gravou ${r1.events.length} eventos`)

  // 2) Desvio real /create/film → /studio (resume + gclid + chaves PII)
  const r2 = await runPage(files, {
    tab: 'film',
    searchParams: {
      resume: 'secret-job-999',
      gclid: 'CjwK_SECRET_VALUE',
      'john-doe': 'joao@gmail.com',
      '5511999998888': 'tel-privado',
      '550e8400-e29b-41d4-a716-446655440000': 'uuid-val',
      utm_john_doe: 'slug-utm',
    },
  })
  assert(r2.threw === null, `2) erro inesperado no desvio film: ${r2.threw}`)
  assert(typeof r2.redirectedTo === 'string' && r2.redirectedTo.startsWith('/studio?'), `2) esperava redirect /studio?, veio ${r2.redirectedTo}`)
  assert(r2.events.length === 1, `2) esperava exatamente 1 evento, vieram ${r2.events.length}`)
  if (r2.events[0]) {
    const ev = r2.events[0]
    const raw = JSON.stringify(ev)
    assert(ev.name === 'create_entry_redirected_legacy', `2) nome errado: ${ev.name}`)
    assert(ev.path === '/create/film', `2) path errado: ${ev.path}`)
    assert(ev.metadata.tab === 'film' && ev.metadata.dest === '/studio', `2) tab/dest errados: ${raw}`)
    assert(JSON.stringify(ev.metadata.query_keys) === JSON.stringify(['gclid', 'resume']),
      `2) query_keys deveria ser ['gclid','resume'], veio ${JSON.stringify(ev.metadata.query_keys)}`)
    assert(ev.metadata.unlisted_key_count === 4 && ev.metadata.total_key_count === 6,
      `2) contagens erradas: ${raw}`)
    assert(ev.metadata.has_paid_tracking_key === true && ev.metadata.has_unlisted_key === true,
      `2) flags booleanas erradas: ${raw}`)
    assert(ev.metadata.is_bot === false && ev.metadata.client_class === 'human',
      `2) classificação humana errada: ${raw}`)
    for (const forbidden of ['secret-job-999', 'CjwK_SECRET_VALUE', 'john-doe', 'joao@gmail.com', '5511999998888', 'tel-privado', '550e8400', 'uuid-val', 'utm_john_doe', 'slug-utm']) {
      assert(!raw.includes(forbidden), `2) PII/valor vazou no evento (${forbidden}): ${raw}`)
    }
  }

  // 3) Desvio real /create/cartoon → /kids-cartoon (parâmetro funcional cartoon não suportado)
  const r3 = await runPage(files, {
    tab: 'cartoon',
    searchParams: { character: 'secret-character-999', utm_source: 'instagram' },
  })
  assert(r3.threw === null, `3) erro inesperado no desvio cartoon: ${r3.threw}`)
  assert(typeof r3.redirectedTo === 'string' && r3.redirectedTo.startsWith('/kids-cartoon?'), `3) esperava /kids-cartoon?, veio ${r3.redirectedTo}`)
  assert(r3.events.length === 1, `3) cartoon esperava 1 evento, vieram ${r3.events.length}`)
  if (r3.events[0]) {
    const raw = JSON.stringify(r3.events[0])
    assert(r3.events[0].metadata.tab === 'cartoon' && r3.events[0].metadata.dest === '/kids-cartoon', `3) tab/dest cartoon errado: ${raw}`)
    assert(JSON.stringify(r3.events[0].metadata.query_keys) === JSON.stringify(['character', 'utm_source']), `3) query_keys cartoon errado: ${raw}`)
    assert(r3.events[0].metadata.has_paid_tracking_key === false, `3) cartoon não tinha chave paga: ${raw}`)
    assert(!raw.includes('secret-character-999'), `3) valor vazou no evento cartoon: ${raw}`)
  }

  // 4) Negativo: cartoon suportado não desvia e grava 0 eventos
  const r4 = await runPage(files, {
    tab: 'cartoon',
    searchParams: { character: 'leo', gclid: 'CjwK123456' },
  })
  assert(r4.threw === null && r4.redirectedTo === null && r4.events.length === 0,
    `4) cartoon suportado deveria ficar em /create/cartoon com 0 eventos: redirect=${r4.redirectedTo} events=${r4.events.length}`)

  // 5) Uma vez por carga: prefetch e prerender do App Router/navegador NÃO gravam evento
  for (const [label, hdr] of [
    ['next-router-prefetch', { 'next-router-prefetch': '1' }],
    ['purpose:prefetch', { purpose: 'prefetch' }],
    ['sec-purpose:prefetch', { 'sec-purpose': 'prefetch' }],
    ['sec-purpose:prefetch;prerender', { 'sec-purpose': 'prefetch;prerender' }],
    ['sec-purpose:prerender', { 'sec-purpose': 'prerender' }],
    ['purpose:prerender', { purpose: 'prerender' }],
  ]) {
    const rp = await runPage(files, {
      tab: 'film',
      searchParams: { resume: '1' },
      headersMap: hdr,
    })
    assert(rp.redirectedTo === '/studio?resume=1', `5) prefetch/prerender (${label}) quebrou redirect: ${rp.redirectedTo}`)
    assert(rp.events.length === 0, `5) prefetch/prerender (${label}) gravou evento sem visita ativa (${rp.events.length})`)
  }

  // 6) Classificação de robô (bot_like e headless)
  const rb1 = await runPage(files, {
    tab: 'film',
    searchParams: { resume: '1' },
    headersMap: { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' },
  })
  assert(rb1.events[0]?.metadata?.is_bot === true && rb1.events[0]?.metadata?.client_class === 'bot_like',
    `6a) Googlebot mal classificado: ${JSON.stringify(rb1.events[0]?.metadata)}`)

  const rb2 = await runPage(files, {
    tab: 'film',
    searchParams: { resume: '1' },
    headersMap: { 'user-agent': 'Mozilla/5.0 HeadlessChrome/120.0.0.0' },
  })
  assert(rb2.events[0]?.metadata?.is_bot === true && rb2.events[0]?.metadata?.client_class === 'headless',
    `6b) Headless mal classificado: ${JSON.stringify(rb2.events[0]?.metadata)}`)

  // 7) Fail-open em erro do banco: redirect continua funcionando
  const rErr = await runPage(files, {
    tab: 'film',
    searchParams: { resume: '1' },
    writeServerEventImpl: async () => { throw new Error('supabase offline') },
  })
  assert(rErr.threw === null && rErr.redirectedTo === '/studio?resume=1',
    `7) erro em writeServerEvent derrubou o redirect: threw=${rErr.threw} redirect=${rErr.redirectedTo}`)

  // 8) Fail-open em timeout (escrita lenta + partida fria / loadWriter lento na MESMA janela de 500 ms)
  if (!skipTimeoutTest) {
    let slowTimer
    let calledAt = 0
    const rSlow = await runPage(files, {
      tab: 'film',
      searchParams: { resume: '1' },
      writeServerEventImpl: () => {
        calledAt = Date.now()
        return new Promise((resolve) => { slowTimer = setTimeout(() => resolve(true), 1600) })
      },
    })
    const elapsed = calledAt ? Date.now() - calledAt : 9999
    clearTimeout(slowTimer)
    assert(rSlow.threw === null && rSlow.redirectedTo === '/studio?resume=1',
      `8a) timeout quebrou redirect: ${rSlow.redirectedTo}`)
    assert(calledAt > 0 && elapsed < 1000, `8a) timeout de 500 ms não disparou na escrita lenta (levou ${elapsed} ms)`)

    // 8b) Contraprova kineo 3d (23:51): inicialização do escritor em 750 ms + escrita imediata
    // DEVE respeitar a mesma janela de 500 ms (retorna false em < 700 ms e não grava tardiamente).
    const { helperMod } = loadPage(files)
    let coldWrites = 0
    let coldTimer
    const coldT0 = Date.now()
    const coldOk = await helperMod.recordCreateEntryLegacyRedirect({
      tab: 'film',
      dest: '/studio',
      searchParams: { resume: '1' },
      headers: new Headers({ 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1' }),
      timeoutMs: 120,
      loadWriter: () =>
        new Promise((resolve) => {
          coldTimer = setTimeout(
            () =>
              resolve(async () => {
                coldWrites += 1
                return true
              }),
            260,
          )
        }),
    })
    const coldElapsed = Date.now() - coldT0
    assert(coldOk === false, `8b) partida fria lenta deveria estourar o teto e devolver false, veio ${coldOk}`)
    assert(coldElapsed < 220, `8b) partida fria ficou fora da janela do timeout (levou ${coldElapsed} ms para teto 120 ms)`)
    // Aguarda o loader lento concluir para provar 0 gravação tardia após o timeout
    await new Promise((resolve) => setTimeout(resolve, 180))
    clearTimeout(coldTimer)
    assert(coldWrites === 0, `8b) gravação tardia vazou após timeout da partida fria (${coldWrites})`)
  }

  return errs
}

const baseFiles = {
  'app/create/[tab]/page.tsx': read('app/create/[tab]/page.tsx'),
  'lib/create/legacyRedirectEvent.ts': read('lib/create/legacyRedirectEvent.ts'),
}

const baseErrs = await verifyContract(baseFiles)
if (baseErrs.length) {
  console.error('✗ CONTRATO FALHOU:')
  for (const e of baseErrs) console.error('  -', e)
  process.exit(1)
}
console.log('✓ Contrato real de app/create/[tab]/page.tsx + create_entry_redirected_legacy passou (8 cenários, 0 PII, 0 desvios pagos no 17º, prefetch/fail-open ok)')

const MUTANTS = [
  {
    name: 'M1: remove gravação do evento no desvio film → /studio',
    file: 'app/create/[tab]/page.tsx',
    from: "await recordCreateEntryLegacyRedirect({ tab: 'film', dest: '/studio', searchParams, headers: reqHeaders })",
    to: '// mutante: sem evento film',
    skipTimeout: true,
  },
  {
    name: 'M2: remove gravação do evento no desvio cartoon → /kids-cartoon',
    file: 'app/create/[tab]/page.tsx',
    from: "await recordCreateEntryLegacyRedirect({ tab: 'cartoon', dest: '/kids-cartoon', searchParams, headers: reqHeaders })",
    to: '// mutante: sem evento cartoon',
    skipTimeout: true,
  },
  {
    name: 'M3: grava nome de chave livre fora da lista fechada (vaza john-doe / telefone / UUID)',
    file: 'lib/create/legacyRedirectEvent.ts',
    from: '      unlistedKeyCount += 1',
    to: '      known.add(rawKey)',
    skipTimeout: true,
  },
  {
    name: 'M4: vaza valor da query na metadata',
    file: 'lib/create/legacyRedirectEvent.ts',
    from: '      known.add(matched)',
    to: '      known.add(`${matched}=${String(rawVal)}`)',
    skipTimeout: true,
  },
  {
    name: 'M5: remove guarda de prefetch (duplica contagem em prefetch do App Router)',
    file: 'lib/create/legacyRedirectEvent.ts',
    from: '    if (isPrefetchHeaders(input.headers)) return false',
    to: '    // mutante: sem guarda prefetch',
    skipTimeout: true,
  },
  {
    name: 'M6: esquece de marcar has_paid_tracking_key',
    file: 'lib/create/legacyRedirectEvent.ts',
    from: '      if (PAID_TRACKING_QUERY_KEYS.has(lower)) hasPaidTrackingKey = true',
    to: '      // mutante: sem flag paga',
    skipTimeout: true,
  },
  {
    name: 'M7: remove Promise.race com timeout de 500 ms (trava redirect quando banco/loader atrasa)',
    file: 'lib/create/legacyRedirectEvent.ts',
    from: '      return await Promise.race([workPromise, timeoutPromise])',
    to: '      return await workPromise',
    skipTimeout: false,
  },
  {
    name: 'M8: remove fail-open .catch(() => false) + try/catch (erro de banco quebra redirect)',
    file: 'lib/create/legacyRedirectEvent.ts',
    from: '      })().catch(() => false)',
    to: '      })()',
    extraReplace: {
      from: '  } catch {\n    return false\n  }',
      to: '  } catch (e) {\n    throw e\n  }',
    },
    skipTimeout: true,
  },
  {
    name: 'M9: desliga classificação de robô (trata Googlebot/Headless como humano)',
    file: 'lib/create/legacyRedirectEvent.ts',
    from: '  const client = classifyLegacyRedirectClient(ua)',
    to: "  const client = { is_bot: false, client_class: 'human' as const }",
    skipTimeout: true,
  },
  {
    name: 'M10: omite guarda de Sec-Purpose: prerender (grava evento sem visita ativa)',
    file: 'lib/create/legacyRedirectEvent.ts',
    from: "    secPurpose.includes('prerender')",
    to: '    false',
    skipTimeout: true,
  },
  {
    name: 'M11: omite guarda if (timedOut) após loader lento (vaza gravação tardia pós-timeout)',
    file: 'lib/create/legacyRedirectEvent.ts',
    from: '        if (timedOut) return false',
    to: '        // mutante: sem trava timedOut',
    skipTimeout: false,
  },
]

let killed = 0
for (const m of MUTANTS) {
  let mutated = baseFiles[m.file]
  if (!mutated.includes(m.from)) { console.error('✗ Mutante não ancorou:', m.name); process.exit(1) }
  mutated = mutated.replace(m.from, m.to)
  if (m.extraReplace) {
    if (!mutated.includes(m.extraReplace.from)) { console.error('✗ Mutante extra não ancorou:', m.name); process.exit(1) }
    mutated = mutated.replace(m.extraReplace.from, m.extraReplace.to)
  }
  const errs = await verifyContract({ ...baseFiles, [m.file]: mutated }, { skipTimeoutTest: m.skipTimeout })
  if (errs.length === 0) { console.error('✗ Mutante SOBREVIVEU:', m.name); process.exit(1) }
  killed += 1
  console.log(`✓ Mutante morto (${killed}/${MUTANTS.length}): ${m.name} -> ${errs[0]}`)
}

console.log(`\nPASS · CREATE-ENTRY-REDIRECTED-LEGACY-1012 (${killed}/${MUTANTS.length} mutantes mortos)`)
