#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// GUARDIÃO — WATERMARK-COOKIE-READER-1012 (10/12/2026)
//
// Executa o handler POST REAL de `app/api/track-signup-source/route.ts` em
// runtime offline (sem rede nem banco) para provar:
//   1. Positivo: cookie httpOnly `kineo_wm_src=watermark` (gravado por /free)
//      preenche `signup_utm_source='watermark'`, `signup_utm_medium='video'` e
//      `signup_utm_campaign='free_fast'` quando body/kineo_src/perfil estão vazios.
//   2. Positivo: substitui estimativa `ai_assistant_likely` no perfil pela origem
//      atestada `watermark`.
//   3. Negativo 1: body com origem explícita (`instagram/dm/ponte_1012`) vence
//      o cookie `kineo_wm_src=watermark`.
//   4. Negativo 2: cookie `kineo_src` (`chatgpt`) vence `kineo_wm_src=watermark`.
//   5. Negativo 3: perfil que já tem origem conhecida (`google`, mesmo com
//      `medium/campaign` nulos) NUNCA recebe `watermark`, `video` ou `free_fast`
//      (zero contaminação cruzada de canais).
//   6. Negativo 4: valor adulterado/PII em `kineo_wm_src` (`john-doe`, `12345`)
//      é ignorado completamente (zero gravação).
//   7. Negativo 5 (contraprova kineo 3d 22:30): perfil com atribuição parcial
//      (`source=null`, `medium=cpc`, `campaign=gs_brand`, ou só `medium`, ou só
//      `campaign`) é preservado sem receber `watermark` (zero mistura de canais).
//   8. Negativo 6 (precedência com clique pago): coexistência de `kineo_paid_click`
//      válido (com UTM ou só `gclid` auto-tag / `gbraid` iOS) + `kineo_wm_src=watermark`
//      dá precedência ao clique pago; clique pago expirado/adulterado cai no fallback
//      `watermark`.
//   9. 10 mutantes reais morrem em execução.
//
// Rodar: node scripts/test-watermark-cookie-reader-1012.mjs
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

function loadRoute(routeSrc, existingProfile = {}) {
  const updates = []
  const cache = new Map()
  const mocks = {
    'next/server': {
      NextResponse: {
        json: (body, init) => ({ body, status: init?.status ?? 200 }),
      },
    },
    '@/lib/supabase/server': {
      createClient: () => ({
        auth: {
          getUser: async () => ({
            data: { user: { id: 'user-test-1', email: 'buyer@example.com' } },
          }),
        },
        from: () => ({
          select: () => ({
            eq: () => ({
              single: async () => ({ data: { ...existingProfile }, error: null }),
            }),
          }),
          update: (patch) => {
            updates.push(JSON.parse(JSON.stringify(patch)))
            return { eq: async () => ({ error: null }) }
          },
        }),
      }),
    },
    '@/lib/reverseTrial': {
      ensureReverseTrial: async () => {},
      maybeActivateReverseTrial: async () => {},
    },
  }

  const load = (rel) => {
    if (cache.has(rel)) return cache.get(rel).exports
    const raw = rel === 'app/api/track-signup-source/route.ts' ? routeSrc : read(rel)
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
      throw new Error(`Offline loader refused dependency: ${spec} (from ${rel})`)
    }
    vm.runInNewContext(
      js,
      {
        module: mod,
        exports: mod.exports,
        require: reqFn,
        process,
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

  const route = load('app/api/track-signup-source/route.ts')
  return { POST: route.POST, updates }
}

async function callPost(routeSrc, { body = {}, cookies = {}, profile = {}, headers = {} } = {}) {
  const { POST, updates } = loadRoute(routeSrc, profile)
  const h = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]))
  const res = await POST({
    nextUrl: new URL('https://www.usekineo.com/api/track-signup-source'),
    headers: { get: (k) => h.get(String(k).toLowerCase()) ?? null },
    cookies: {
      get: (k) => (Object.prototype.hasOwnProperty.call(cookies, k) ? { value: cookies[k] } : undefined),
    },
    json: async () => body,
  })
  return { res, patch: updates[0] ?? {} }
}

async function verifyContract(routeSrc) {
  const errs = []
  const assert = (c, m) => { if (!c) errs.push(m) }

  // 1) Positivo: só cookie httpOnly kineo_wm_src=watermark (cenário ITP/OAuth/revisita)
  const r1 = await callPost(routeSrc, {
    cookies: { kineo_wm_src: 'watermark' },
    headers: { 'x-vercel-ip-country': 'US' },
  })
  assert(r1.patch.signup_utm_source === 'watermark', `1) esperava watermark, veio ${JSON.stringify(r1.patch)}`)
  assert(r1.patch.signup_utm_medium === 'video', `1) esperava medium=video, veio ${JSON.stringify(r1.patch)}`)
  assert(r1.patch.signup_utm_campaign === 'free_fast', `1) esperava campaign=free_fast, veio ${JSON.stringify(r1.patch)}`)

  // 2) Positivo: substitui estimativa `ai_assistant_likely` no perfil
  const r2 = await callPost(routeSrc, {
    cookies: { kineo_wm_src: 'watermark' },
    profile: { signup_utm_source: 'ai_assistant_likely', signup_country: 'US' },
  })
  assert(r2.patch.signup_utm_source === 'watermark', `2) deveria promover estimativa para watermark: ${JSON.stringify(r2.patch)}`)
  assert(r2.patch.signup_utm_medium === 'video' && r2.patch.signup_utm_campaign === 'free_fast',
    `2) faltou medium/campaign no upgrade: ${JSON.stringify(r2.patch)}`)

  // 3) Negativo: body com origem explícita (DM Manychat) vence cookie watermark
  const r3 = await callPost(routeSrc, {
    body: { signup_utm_source: 'instagram', signup_utm_medium: 'dm', signup_utm_campaign: 'ponte_1012' },
    cookies: { kineo_wm_src: 'watermark' },
  })
  assert(r3.patch.signup_utm_source === 'instagram', `3) DM deveria vencer watermark: ${JSON.stringify(r3.patch)}`)
  assert(r3.patch.signup_utm_medium === 'dm' && r3.patch.signup_utm_campaign === 'ponte_1012',
    `3) DM medium/campaign corrompido: ${JSON.stringify(r3.patch)}`)

  // 4) Negativo: cookie kineo_src (chatgpt) vence kineo_wm_src
  const r4 = await callPost(routeSrc, {
    cookies: {
      kineo_src: encodeURIComponent(JSON.stringify({ utm_source: 'chatgpt' })),
      kineo_wm_src: 'watermark',
    },
  })
  assert(r4.patch.signup_utm_source === 'chatgpt', `4) kineo_src deveria vencer watermark: ${JSON.stringify(r4.patch)}`)
  assert(!('signup_utm_medium' in r4.patch) && !('signup_utm_campaign' in r4.patch),
    `4) watermark vazou medium/campaign sobre kineo_src: ${JSON.stringify(r4.patch)}`)

  // 5) Negativo: perfil já com origem conhecida (`google`, medium/campaign nulos) NUNCA é contaminado
  const r5 = await callPost(routeSrc, {
    cookies: { kineo_wm_src: 'watermark' },
    profile: { signup_utm_source: 'google', signup_country: 'US' },
  })
  assert(Object.keys(r5.patch).length === 0, `5) perfil google foi contaminado por watermark: ${JSON.stringify(r5.patch)}`)

  // 6) Negativo: cookie adulterado / PII é ignorado
  const r6 = await callPost(routeSrc, {
    cookies: { kineo_wm_src: 'john-doe' },
  })
  assert(!('signup_utm_source' in r6.patch) && !('signup_utm_medium' in r6.patch) && !('signup_utm_campaign' in r6.patch),
    `6) valor arbitrário/PII em kineo_wm_src vazou: ${JSON.stringify(r6.patch)}`)

  // 7) Negativos (contraprova kineo 3d 22:30): perfil com atribuição parcial (medium/campaign)
  // NUNCA recebe watermark (evita registro de canais misturados watermark + cpc/gs_brand).
  const r7a = await callPost(routeSrc, {
    cookies: { kineo_wm_src: 'watermark' },
    profile: { signup_utm_source: null, signup_utm_medium: 'cpc', signup_utm_campaign: 'gs_brand', signup_country: 'US' },
  })
  assert(Object.keys(r7a.patch).length === 0,
    `7a) perfil parcial (cpc/gs_brand) foi contaminado por watermark: ${JSON.stringify(r7a.patch)}`)

  const r7b = await callPost(routeSrc, {
    cookies: { kineo_wm_src: 'watermark' },
    profile: { signup_utm_source: null, signup_utm_medium: 'cpc', signup_utm_campaign: null, signup_country: 'US' },
  })
  assert(Object.keys(r7b.patch).length === 0,
    `7b) perfil parcial (só medium=cpc) foi contaminado por watermark: ${JSON.stringify(r7b.patch)}`)

  const r7c = await callPost(routeSrc, {
    cookies: { kineo_wm_src: 'watermark' },
    profile: { signup_utm_source: null, signup_utm_medium: null, signup_utm_campaign: 'gs_brand', signup_country: 'US' },
  })
  assert(Object.keys(r7c.patch).length === 0,
    `7c) perfil parcial (só campaign=gs_brand) foi contaminado por watermark: ${JSON.stringify(r7c.patch)}`)

  // 8) Precedência explícita na coexistência com clique pago (`kineo_paid_click` > `kineo_wm_src`)
  const nowSec = Math.floor(Date.now() / 1000)
  const paidFullCookie = encodeURIComponent(JSON.stringify({
    v: 1, s: 'google', m: 'cpc', c: 'gs_kling4', t: 'kling 4', k: 'gclid', i: 'CjwKtestGclid123456', a: nowSec - 60,
  }))
  const r8a = await callPost(routeSrc, {
    cookies: { kineo_paid_click: paidFullCookie, kineo_wm_src: 'watermark' },
  })
  assert(
    r8a.patch.signup_utm_source === 'google' &&
    r8a.patch.signup_utm_medium === 'cpc' &&
    r8a.patch.signup_utm_campaign === 'gs_kling4' &&
    r8a.patch.gclid === 'CjwKtestGclid123456',
    `8a) clique pago completo deveria vencer watermark sem mistura: ${JSON.stringify(r8a.patch)}`,
  )

  // 8b) Clique pago só com gclid auto-tag (sem UTM) + watermark: preserva gclid sem gravar watermark
  const paidAutoTagCookie = encodeURIComponent(JSON.stringify({
    v: 1, s: null, m: null, c: null, t: null, k: 'gclid', i: 'CjwKautoTag123456', a: nowSec - 60,
  }))
  const r8b = await callPost(routeSrc, {
    cookies: { kineo_paid_click: paidAutoTagCookie, kineo_wm_src: 'watermark' },
  })
  assert(
    r8b.patch.gclid === 'CjwKautoTag123456' && !('signup_utm_source' in r8b.patch) && !('signup_utm_campaign' in r8b.patch),
    `8b) clique pago auto-tag (gclid) foi misturado com watermark: ${JSON.stringify(r8b.patch)}`,
  )

  // 8c) Clique pago iOS só com gbraid (sem UTM nem gclid) + watermark: não atribui organicamente a watermark
  const paidGbraidCookie = encodeURIComponent(JSON.stringify({
    v: 1, s: null, m: null, c: null, t: null, k: 'gbraid', i: '0AAAAADgbraidTest1234', a: nowSec - 60,
  }))
  const r8c = await callPost(routeSrc, {
    cookies: { kineo_paid_click: paidGbraidCookie, kineo_wm_src: 'watermark' },
  })
  assert(
    !('signup_utm_source' in r8c.patch) && !('signup_utm_medium' in r8c.patch) && !('signup_utm_campaign' in r8c.patch),
    `8c) clique pago iOS (gbraid) foi sobrescrito por watermark: ${JSON.stringify(r8c.patch)}`,
  )

  // 8d) Clique pago expirado/adulterado não bloqueia o fallback válido de watermark
  const expiredPaidCookie = encodeURIComponent(JSON.stringify({
    v: 1, s: 'google', m: 'cpc', c: 'gs_old', t: null, k: 'gclid', i: 'CjwKexpired123456', a: nowSec - 120 * 24 * 3600,
  }))
  const r8d = await callPost(routeSrc, {
    cookies: { kineo_paid_click: expiredPaidCookie, kineo_wm_src: 'watermark' },
  })
  assert(
    r8d.patch.signup_utm_source === 'watermark' &&
    r8d.patch.signup_utm_medium === 'video' &&
    r8d.patch.signup_utm_campaign === 'free_fast',
    `8d) clique pago expirado bloqueou fallback válido de watermark: ${JSON.stringify(r8d.patch)}`,
  )

  return errs
}

const src = read('app/api/track-signup-source/route.ts')
const baseErrs = await verifyContract(src)
if (baseErrs.length) {
  console.error('✗ CONTRATO FALHOU:')
  for (const e of baseErrs) console.error('  -', e)
  process.exit(1)
}
console.log('✓ Contrato real de track-signup-source + kineo_wm_src passou (13 cenários, 0 mistura, 0 PII)')

const MUTANTS = [
  {
    name: 'M1: remove leitura do cookie kineo_wm_src',
    from: "const hasWatermarkCookie = req.cookies.get('kineo_wm_src')?.value === 'watermark'",
    to: 'const hasWatermarkCookie = false',
  },
  {
    name: 'M2: aceita qualquer valor em kineo_wm_src (permite PII/forja)',
    from: "req.cookies.get('kineo_wm_src')?.value === 'watermark'",
    to: "Boolean(req.cookies.get('kineo_wm_src')?.value)",
  },
  {
    name: 'M3: remove guarda !profileHasKnownOrigin (contamina perfil google com video/free_fast)',
    from: 'if (hasWatermarkCookie && !profileHasKnownOrigin && !requestHasKnownOrigin && !hasPaidClickOrigin) {',
    to: 'if (hasWatermarkCookie && !requestHasKnownOrigin && !hasPaidClickOrigin) {',
  },
  {
    name: 'M4: remove guarda !requestHasKnownOrigin (sobrescreve DM Manychat / kineo_src)',
    from: 'if (hasWatermarkCookie && !profileHasKnownOrigin && !requestHasKnownOrigin && !hasPaidClickOrigin) {',
    to: 'if (hasWatermarkCookie && !profileHasKnownOrigin && !hasPaidClickOrigin) {',
  },
  {
    name: 'M5: trata estimativa ai_assistant_likely como origem conhecida (impede promoção para watermark)',
    from: '(profile?.signup_utm_source && profile.signup_utm_source !== AI_ASSISTANT_LIKELY_SOURCE)',
    to: 'Boolean(profile?.signup_utm_source)',
  },
  {
    name: 'M6: esquece de gravar signup_utm_campaign=free_fast',
    from: "if (!profile?.signup_utm_campaign) patch.signup_utm_campaign = 'free_fast'",
    to: '// mutante: sem campaign',
  },
  {
    name: 'M7: omite profile?.signup_utm_medium do predicado (mistura canal em perfil parcial só com medium)',
    from: '      profile?.signup_utm_medium ||\n',
    to: '',
  },
  {
    name: 'M8: omite profile?.signup_utm_campaign do predicado (mistura canal em perfil parcial só com campaign)',
    from: '      profile?.signup_utm_campaign ||\n',
    to: '',
  },
  {
    name: 'M9: remove guarda !hasPaidClickOrigin (mistura clique pago auto-tag/gbraid com watermark)',
    from: 'if (hasWatermarkCookie && !profileHasKnownOrigin && !requestHasKnownOrigin && !hasPaidClickOrigin) {',
    to: 'if (hasWatermarkCookie && !profileHasKnownOrigin && !requestHasKnownOrigin) {',
  },
  {
    name: 'M10: trata cookie kineo_paid_click cru sem parsePaidClick (cookie expirado/adulterado bloqueia watermark)',
    from: 'hasPaidClickOrigin = Boolean(parsePaidClick(req.cookies.get(PAID_CLICK_COOKIE)?.value, Date.now()))',
    to: 'hasPaidClickOrigin = Boolean(req.cookies.get(PAID_CLICK_COOKIE)?.value)',
  },
]

let killed = 0
for (const m of MUTANTS) {
  if (!src.includes(m.from)) { console.error('✗ Mutante não ancorou:', m.name); process.exit(1) }
  const errs = await verifyContract(src.replace(m.from, m.to))
  if (errs.length === 0) { console.error('✗ Mutante SOBREVIVEU:', m.name); process.exit(1) }
  killed += 1
  console.log(`✓ Mutante morto (${killed}/${MUTANTS.length}): ${m.name} -> ${errs[0]}`)
}

console.log(`\nPASS · WATERMARK-COOKIE-READER-1012 (${killed}/${MUTANTS.length} mutantes mortos)`)
