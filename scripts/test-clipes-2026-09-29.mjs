#!/usr/bin/env node
// KINEO-CLIPES-2026-09-29 — guardião do clipe avulso (/clips). Node puro: transpila os módulos puros de lib/clips e os
// EXECUTA com dependências falsas (nada de fal, banco ou crédito de verdade); o resto é leitura de arquivo.
// Prova: preço = tabela proposta · durações reais por motor · motor escondido recusado · duração fora da lista recusada ·
// foto de outra conta recusada · moderação antes do débito · estorno em toda falha · MP4 no nosso bucket antes de
// "pronto" · idempotência · nenhuma rota nova sob generate-video-* · rede de estorno no cron · 16 línguas.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { execSync, execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { semLetras0111Exato } from './test-support/desfaz-clipe-sem-letras-0111.mjs' // reancorado KINEO-CLIPE-SEM-LETRAS-0111

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(root, p), 'utf8')
const ts = createRequire(join(root, 'package.json'))('typescript')
let checks = 0
const ok = (v, label) => { assert.ok(v, label); checks += 1 }
const equal = (a, b, label) => { assert.deepEqual(a, b, label); checks += 1 }

const cache = new Map()
function loadTs(p) {
  if (cache.has(p)) return cache.get(p).exports
  const out = ts.transpileModule(read(p), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, fileName: p }).outputText
  const mod = { exports: {} }
  cache.set(p, mod)
  const req = (name) => {
    if (name === '../cinematic/newFilmPolicy' && p === 'lib/clips/clipFlow.ts') return loadTs('lib/cinematic/newFilmPolicy.ts')
    if (name.startsWith('./')) return loadTs(posix.join(posix.dirname(p), name.slice(2) + '.ts'))
    if (name.startsWith('@/')) return loadTs(name.slice(2) + '.ts') // reancorado KINEO-PRECOS-CLIPES-KLING25-1610 — decisão do fundador 15/10: clipPricing passou a ler o piso de @/lib/checkoutPricing
    throw new Error(`${p}: import inesperado ${name} (módulo precisa ser puro)`)
  }
  new Function('require', 'module', 'exports', out)(req, mod, mod.exports)
  return mod.exports
}

const cat = loadTs('lib/clips/clipCatalog.ts')
const price = loadTs('lib/clips/clipPricing.ts')
const flow = loadTs('lib/clips/clipFlow.ts')
const copy = loadTs('lib/clips/clipCopy.ts')
const engineCost = loadTs('lib/credits/engineCost.ts')

// ─── 1. Durações reais por motor (schema da fal, 29/09) ─────────────────────
const EXPECTED_SECONDS = {
  seedance: [5, 7, 10, 12],
  kling: [5, 10],
  hollywood: [5, 7, 10, 15],
  veo: [6, 8],
  h3: [5, 7, 10, 15],
  omni: [5, 7, 10],
  s25: [5, 7, 10, 15],
}
for (const [engine, secs] of Object.entries(EXPECTED_SECONDS)) {
  equal(cat.offeredSecondsFor(engine), secs, `durações reais ${engine}`)
  for (const s of secs) ok(cat.CLIP_ENGINES[engine].falSeconds.includes(s), `${engine} ${s}s é aceito pelo schema (sem emenda)`)
}
equal([...cat.CLIP_TARGET_SECONDS], [5, 7, 10, 15], 'alvos do fundador 5/7/10/15')
equal(cat.nearestAcceptedSeconds([4, 6, 8], 5), 6, 'empate vai para o maior (Veo 5 → 6)')
equal(cat.nearestAcceptedSeconds([4, 6, 8], 15), null, 'Veo não chega a 15 (mais de 3 s de distância)')
equal(cat.nearestAcceptedSeconds([5, 10], 15), null, 'Kling 2.5: 15 fica a 5 s do 10 — sem botão de 15')
equal(cat.CLIP_ENGINES.omni.t2vModel, null, 'Omni não tem text-to-video (schema)')
equal(cat.modesFor('omni'), ['i2v'], 'Omni só com foto')

// ─── 2. Preço = tabela proposta ──────────────────────────────────────────────
const EXPECTED_CREDITS = {
  seedance: { 5: 5, 7: 5, 10: 5, 12: 5 },
  kling: { 5: 5, 10: 8 },
  hollywood: { 5: 8, 7: 11, 10: 16, 15: 23 },
  veo: { 6: 7, 8: 9 },
  h3: { 5: 5, 7: 5, 10: 7, 15: 11 },
  omni: { 5: 12, 7: 17, 10: 23 },
  s25: { 5: 12, 7: 16, 10: 23, 15: 35 },
}
for (const [engine, table] of Object.entries(EXPECTED_CREDITS)) {
  equal(Object.keys(table).map(Number), EXPECTED_SECONDS[engine], `tabela cobre as durações de ${engine}`)
  for (const [s, cr] of Object.entries(table)) {
    // KINEO-LIGA-TUDO-2026-10-05 — a tabela de 29/09 continua viva como REGRA (clipCreditCostRegra2909); o preço cobrado
    // passou a ser a régua de mercado (CLIP_PRECO_MERCADO_PUBLIC=true, fundador 05/10), provada em test-clip-preco-mercado.
    equal(price.clipCreditCostRegra2909(engine, Number(s)), cr, `${engine} ${s}s = ${cr} cr (regra de 29/09)`)
    equal(price.clipCreditCost(engine, Number(s), true), price.clipCreditCost(engine, Number(s), false), `${engine} ${s}s: foto e texto custam igual (fal cobra igual)`)
    const m = price.clipMarginAtStudio(engine, Number(s))
    if (engine === 's25' && price.CLIP_S25_CREDITS) {
      // REANCORADO 06/10 (KINEO-S25-CLIPES-2026-10-06): o clipe do 2.5 tem PREÇO DECIDIDO pelo fundador (opção C, igualar a
      // Runway Pro, chamariz — lib/clips/clipPricing.ts CLIP_S25_CREDITS), abaixo do piso de 40% de propósito. A trava aqui
      // passa a ser: o preço cobrado é o da constante e a margem no Studio (custo da casa) fica ≥ 25% (a trava do CEO). As
      // travas finas (25% no Creator com o custo conservador da fal, cobertura das durações, recusa do não pagante antes do
      // débito, selo do motor) estão em scripts/test-s25-clipes-2026-10-06.mjs.
      equal(price.clipCreditCost(engine, Number(s)), price.CLIP_S25_CREDITS[s], `${engine} ${s}s = preço decidido (${price.CLIP_S25_CREDITS[s]} cr)`)
      ok(m >= 0.25 - 1e-9, `${engine} ${s}s: margem ${(m * 100).toFixed(1)}% ≥ 25% (preço decidido pelo fundador)`)
    } else if (price.CLIP_PRECO_MERCADO_PUBLIC) {
      ok(m >= 0.4 - 1e-9, `${engine} ${s}s: margem ${(m * 100).toFixed(1)}% ≥ piso de 40% da régua de mercado`)
    } else {
      ok(m >= price.filmMarginAtStudio(engine) - 1e-9, `${engine} ${s}s: margem ${(m * 100).toFixed(1)}% ≥ margem do filme`)
      ok(m >= price.CLIP_MARGIN_FLOOR - 1e-9, `${engine} ${s}s: margem ≥ piso`)
    }
  }
}
assert.throws(() => price.clipCreditCost('kling', 7.5), /positive integer/); checks += 1
// Créditos do filme e piso do Modo Clipe continuam ligados à fonte de cobrança.
for (const [engine, spec] of Object.entries(price.CLIP_COSTS)) {
  equal(spec.filmCredits, engineCost.creditCostFor(spec.filmQuality, true), `filmCredits de ${engine} = creditCostFor(${spec.filmQuality})`)
}
// Fundador 04/11, KINEO-PRECO-MERCADO-0411: os planos mudaram, os clipes NÃO.
// A régua histórica permanece congelada em 54,90/300; acompanhar TIER_PRICES
// aqui mudaria a cobrança dos clipes sem decisão. A tabela completa acima
// continua sendo executada, e os planos atuais conservam suas invariantes.
equal(price.STUDIO_PLAN_USD_CENTS, 5490, 'régua de clipes congelada em 5490 centavos (04/11)')
equal(price.STUDIO_PLAN_CREDITS, 300, 'régua de clipes congelada em 300 créditos (04/11)')
equal(loadTs('lib/checkoutPricing.ts').checkPricingInvariants(), [], 'planos atuais respeitam suas próprias invariantes')
equal(Number(/export const CLIP_CREDITS = (\d+)/.exec(read('lib/cinematic/shotSpec.ts'))[1]), price.CLIP_MIN_CREDITS, 'piso = preço do Modo Clipe do Studio')

// ─── 3. Payload da fal por motor ─────────────────────────────────────────────
const U = '11111111-2222-3333-4444-555555555555'
const OTHER = '99999999-8888-7777-6666-555555555555'
const SUPA = 'https://abc.supabase.co'
const PHOTO = `${SUPA}/storage/v1/object/public/avatars/${U}/foto.jpg`
const req = (engine, seconds, extra = {}) => {
  const r = cat.validateClipRequest({ engine, seconds, aspect: '9:16', prompt: 'a storm over the sea at dusk', imageUrl: null, ...extra }, { userId: U, supabaseUrl: SUPA })
  assert.ok(r.ok, `${engine} ${seconds} deveria validar: ${r.error}`)
  return r.request
}
const k25 = cat.buildClipFalInput(req('kling', 10))
equal([k25.duration, k25.aspect_ratio], ['10', '9:16'], 'Kling 2.5 t2v: duração string + formato')
const k25i = cat.buildClipFalInput(req('kling', 5, { imageUrl: PHOTO }))
equal([k25i.image_url, 'aspect_ratio' in k25i], [PHOTO, false], 'Kling 2.5 i2v: foto = 1º quadro, formato da foto')
const veo = cat.buildClipFalInput(req('veo', 6))
equal([veo.duration, veo.generate_audio, veo.resolution], ['6s', false, '1080p'], 'Veo: "6s", sem áudio, 1080p')
const h3 = cat.buildClipFalInput(req('h3', 15, { aspect: '1:1' }))
equal([h3.duration, h3.aspect_ratio, h3.resolution], [15, '1:1', '768P'], 'H3: inteiro, 1:1, 768P')
// Preserve the Seedance 1.5 contract at the parent of KINEO-SEEDANCE-SAI-1111.
// Evaluate only the historical request builder and its own local dependencies.
const historical = new Map()
function clipBeforeSwitch(file) {
  if (historical.has(file)) return historical.get(file)
  const source = execFileSync('git', ['show', 'c32c69380489e42b2773cf81204b5b81f9b64257:' + file], { cwd: root, encoding: 'utf8' })
  const out = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const old = {}
  historical.set(file, old)
  new Function('exports', 'require', out)(old, name => {
    if (name.startsWith('./')) return clipBeforeSwitch(posix.join(posix.dirname(file), name.slice(2) + '.ts'))
    if (name.startsWith('@/lib/')) return clipBeforeSwitch(name.slice(2) + '.ts')
    throw new Error('Unexpected historical clip dependency: ' + name)
  })
  return old
}
const legacyCat = clipBeforeSwitch('lib/clips/clipCatalog.ts')
const oldRequest = legacyCat.validateClipRequest({ engine: 'seedance', seconds: 12, aspect: '9:16', prompt: 'a storm over the sea at dusk', imageUrl: PHOTO }, { userId: U, supabaseUrl: SUPA })
ok(oldRequest.ok, 'foto válida antes da troca do motor')
const sd = legacyCat.buildClipFalInput(oldRequest.request)
equal([sd.duration, sd.aspect_ratio, sd.generate_audio, sd.image_url], ['12', 'auto', false, PHOTO], 'Seedance i2v: auto, sem áudio')
// Payload contract only. Current eligibility is enforced separately by clipFlow.
const turbo = cat.buildClipFalInput(req('seedance', 12, { imageUrl: PHOTO }))
equal([cat.CLIP_ENGINES.seedance.i2vModel, turbo.duration, turbo.resolution, turbo.prompt_expansion_mode, turbo.image_url],
  ['minimax/h3-max-turbo/image-to-video', 12, '768P', 'disabled', PHOTO], 'H3 Turbo i2v: resolução, duração inteira e foto')
ok(!('aspect_ratio' in turbo) && !('generate_audio' in turbo), 'H3 Turbo i2v: enquadramento vem da foto, sem parâmetro de áudio')
const k3 = cat.buildClipFalInput(req('hollywood', 7))
equal([k3.duration, k3.generate_audio], ['7', false], 'Kling 3: sem áudio (preço de US$ 0,112/s)')
const om = cat.buildClipFalInput(req('omni', 10, { imageUrl: PHOTO, aspect: '16:9' }))
equal([om.duration, om.aspect_ratio], [10, '16:9'], 'Omni: inteiro + formato explícito')

// ─── 4. Validação: duração, modo, formato, foto alheia ───────────────────────
const bad = (input, code) => {
  const r = cat.validateClipRequest({ engine: 'kling', seconds: 5, aspect: '9:16', prompt: 'a storm over the sea', imageUrl: null, ...input }, { userId: U, supabaseUrl: SUPA })
  equal([r.ok, r.code], [false, code], `recusa ${code}: ${JSON.stringify(input)}`)
}
bad({ seconds: 7 }, 'seconds')                       // Kling 2.5 não faz 7
bad({ engine: 'veo', seconds: 5 }, 'seconds')        // Veo não faz 5 (faz 6)
bad({ seconds: 5.5 }, 'seconds')
bad({ engine: 'sora' }, 'engine')
bad({ engine: 'omni', seconds: 5 }, 'mode')          // Omni sem foto
bad({ engine: 'veo', seconds: 6, aspect: '1:1' }, 'aspect')
bad({ prompt: 'ab' }, 'prompt')
bad({ prompt: 'x'.repeat(1001) }, 'prompt')
for (const foreign of [
  `${SUPA}/storage/v1/object/public/avatars/${OTHER}/foto.jpg`,
  `https://evil.example/storage/v1/object/public/avatars/${U}/foto.jpg`,
  `${SUPA}/storage/v1/object/public/avatars/${U}x/foto.jpg`,
  `${SUPA}/storage/v1/object/public/avatars/${U}/../${OTHER}/foto.jpg`,
  `${SUPA}/storage/v1/object/public/avatars/${U}/%2e%2e/${OTHER}/foto.jpg`,
  `${SUPA}/storage/v1/object/public/renders/${U}/foto.jpg`,
  `${SUPA}/storage/v1/object/public/avatars/${U}/`,
  `${SUPA}/storage/v1/object/public/avatars/${U}/foto.jpg?x=1`,
]) {
  equal(cat.ownedClipImageUrl(foreign, U, SUPA), null, `foto recusada: ${foreign.replace(SUPA, '<supa>')}`)
  bad({ imageUrl: foreign }, 'image')
}
equal(cat.ownedClipImageUrl(PHOTO, U, SUPA), PHOTO, 'foto própria aceita')
// KINEO-PRODUCAO-ADS-2026-10-01 — a imagem GERADA pela própria conta no /images (renders/images/<uid>/) também vira clipe;
// a de outra conta, a pasta que só começa com o uid, o '..' e a raiz de renders/<uid>/ continuam recusados.
const GERADA = `${SUPA}/storage/v1/object/public/renders/images/${U}/plano.png`
equal(cat.ownedClipImageUrl(GERADA, U, SUPA), GERADA, 'imagem gerada da própria conta aceita (Produção)')
for (const foreign of [
  `${SUPA}/storage/v1/object/public/renders/images/${OTHER}/plano.png`,
  `${SUPA}/storage/v1/object/public/renders/images/${U}x/plano.png`,
  `${SUPA}/storage/v1/object/public/renders/images/${U}/../${OTHER}/plano.png`,
  `${SUPA}/storage/v1/object/public/renders/images/${U}/`,
  `${SUPA}/storage/v1/object/public/renders/clips/${U}/plano.png`,
]) equal(cat.ownedClipImageUrl(foreign, U, SUPA), null, `imagem recusada: ${foreign.replace(SUPA, '<supa>')}`)

// ─── 5. Visibilidade ─────────────────────────────────────────────────────────
equal(cat.clipEngineAccess({ paused: false, launchVisible: true, planAllowed: true }), { ok: true }, 'motor liberado')
equal(cat.clipEngineAccess({ paused: true, launchVisible: true, planAllowed: true }).reason, 'paused', 'pausado recusa')
equal(cat.clipEngineAccess({ paused: false, launchVisible: false, planAllowed: true }).reason, 'hidden', 'interno recusa conta de fora')
equal(cat.clipEngineAccess({ paused: false, launchVisible: true, planAllowed: false }).reason, 'plan', 'fora do plano recusa')

// ─── 6. Fluxo do pedido (dependências falsas, ordem gravada) ─────────────────
const NOW = Date.parse('2026-09-29T12:00:00Z')
function fakeSubmitDeps(over = {}) {
  const calls = []
  const rows = new Map()
  const deps = {
    supabaseUrl: SUPA,
    engineAccess: () => ({ ok: true }),
    findByKey: async (_u, key) => { calls.push('find'); return rows.get(key) ?? null },
    countActive: async () => { calls.push('count'); return 0 },
    verifyImage: async () => { calls.push('verify') },
    moderate: async () => { calls.push('moderate'); return { ok: true } },
    getBalance: async () => { calls.push('balance'); return 100 },
    newId: () => 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    insertPending: async (row) => { calls.push('insert'); rows.set(row.idempotency_key, row); return { ok: true } },
    debit: async (ref, cr) => { calls.push(`debit:${ref}:${cr}`); return { ok: true, balance: 100 - cr } },
    refund: async (ref) => { calls.push(`refund:${ref}`); return 8 },
    submit: async (model) => { calls.push(`submit:${model}`); return { ok: true, requestId: 'req_1' } },
    markSubmitted: async () => { calls.push('markSubmitted'); return true },
    markFailed: async (_id, reason, refunded) => { calls.push(`markFailed:${reason}:${refunded}`); return true },
    event: async (name) => { calls.push(`event:${name}`) },
    now: () => NOW,
    ...over,
  }
  return { deps, calls, rows }
}
const body = (over = {}) => ({ engine: 'kling', seconds: 10, aspect: '9:16', prompt: 'a storm over the sea at dusk', imageUrl: null, ...over })
const KEY = 'clip-ui-test-0001'

{
  const { deps, calls } = fakeSubmitDeps()
  const r = await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body() })
  equal([r.ok, r.status, r.clip.status, r.clip.credits, r.clip.billing_reference], [true, 202, 'processing', price.clipCreditCost('kling', 10, false), 'clips-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'], 'pedido feliz: 202, processing, preço do catálogo (KINEO-LIGA-TUDO-2026-10-05), chave clips-')
  const iMod = calls.indexOf('moderate'), iDebit = calls.findIndex((c) => c.startsWith('debit:'))
  ok(iMod >= 0 && iDebit > iMod, 'moderação ANTES do débito')
  ok(calls.indexOf('insert') < iDebit, 'linha (trava de idempotência) nasce antes do débito')
  ok(iDebit < calls.findIndex((c) => c.startsWith('submit:')), 'débito antes do envio pago')
  ok(!calls.some((c) => c.startsWith('refund')), 'sucesso não estorna')
  ok(calls.includes('event:clip_requested'), 'clip_requested gravado')
}
{
  const { deps, calls } = fakeSubmitDeps({ engineAccess: () => ({ ok: false, reason: 'hidden', status: 404 }) })
  const r = await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body({ engine: 's25', seconds: 5 }) })
  equal([r.ok, r.status, r.code], [false, 404, 'engine_hidden'], 'motor escondido recusado')
  equal(calls, [], 'motor escondido: nada consultado, moderado ou cobrado')
}
{
  const { deps, calls } = fakeSubmitDeps({ engineAccess: () => ({ ok: false, reason: 'paused', status: 409 }) })
  const r = await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body({ engine: 'omni', seconds: 5, imageUrl: PHOTO }) })
  equal([r.ok, r.code, calls.length], [false, 'engine_paused', 0], 'motor pausado recusado sem custo')
}
{
  const { deps, calls } = fakeSubmitDeps()
  const r = await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body({ seconds: 7 }) })
  equal([r.ok, r.code, calls.length], [false, 'seconds', 0], 'duração fora da lista recusada sem custo')
}
{
  const { deps, calls } = fakeSubmitDeps()
  const r = await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body({ imageUrl: `${SUPA}/storage/v1/object/public/avatars/${OTHER}/f.jpg` }) })
  equal([r.ok, r.status, r.code, calls.length], [false, 403, 'image', 0], 'foto de outra conta recusada antes de tudo')
}
{
  const { deps, calls } = fakeSubmitDeps({ moderate: async () => { return { ok: false, reason: 'blocked', status: 422, message: 'no' } } })
  const r = await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body({ imageUrl: PHOTO, seconds: 5 }) })
  equal([r.ok, r.code], [false, 'moderation'], 'moderação barra')
  ok(!calls.some((c) => c.startsWith('debit') || c === 'insert' || c.startsWith('submit')), 'barrado pela moderação: sem linha, sem débito, sem fal')
}
{
  const { deps, calls } = fakeSubmitDeps({ getBalance: async () => 3 })
  const r = await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body() })
  equal([r.ok, r.status, r.code], [false, 402, 'credits'], 'saldo insuficiente = 402')
  ok(!calls.some((c) => c.startsWith('debit') || c === 'insert'), 'sem saldo: nada cobrado')
}
for (const [label, submit, reason] of [
  ['recusa explícita', async () => ({ ok: false, ambiguous: false, error: 'fal 422' }), 'provider_rejected'],
  ['resposta ambígua', async () => ({ ok: false, ambiguous: true, error: 'timeout' }), 'submit_ambiguous'],
]) {
  const { deps, calls } = fakeSubmitDeps({ submit })
  const r = await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body() })
  equal([r.ok, r.code], [false, reason], `${label}: falha`)
  ok(calls.includes('refund:clips-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'), `${label}: ESTORNA pela chave do débito`)
  ok(calls.includes(`markFailed:${reason}:8`), `${label}: fecha failed com o valor devolvido`)
  ok(calls.includes('event:clip_failed'), `${label}: clip_failed gravado`)
}
{
  const { deps, calls } = fakeSubmitDeps({ debit: async () => ({ ok: false, error: 'insufficient' }), refund: async (ref) => { calls.push(`refund:${ref}`); return 0 } })
  const r = await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body() })
  equal([r.ok, r.code], [false, 'debit_failed'], 'débito falhou')
  ok(calls.some((c) => c.startsWith('refund:')), 'débito falhou: estorno pela mesma chave (o RPC pode ter gravado)')
  ok(!calls.some((c) => c.startsWith('submit:')), 'débito falhou: nada vai para a fal')
}
{
  // Idempotência: o mesmo pedido de novo devolve a MESMA linha e não cobra.
  const { deps, calls } = fakeSubmitDeps()
  await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body() })
  calls.length = 0
  const again = await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body() })
  equal([again.ok, again.replay], [true, true], 'replay pela chave')
  ok(!calls.some((c) => c.startsWith('debit') || c.startsWith('submit')), 'replay não debita nem reenvia')
  const other = await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body({ prompt: 'outro pedido diferente' }) })
  equal([other.ok, other.status], [false, 409], 'mesma chave com outro conteúdo = 409')
}
{
  // Corrida: duas abas passam da checagem; a segunda perde o INSERT (UNIQUE) e devolve a linha da vencedora, sem débito.
  const winner = { fingerprint: flow.clipFingerprint(req('kling', 10)), status: 'processing', id: 'w' }
  let lookups = 0
  const { deps, calls } = fakeSubmitDeps({
    findByKey: async () => { lookups += 1; return lookups === 1 ? null : winner },
    insertPending: async () => ({ ok: false, conflict: true }),
  })
  const r = await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body() })
  equal([r.ok, r.replay, r.clip.id], [true, true, 'w'], 'conflito no INSERT = replay da vencedora')
  ok(!calls.some((c) => c.startsWith('debit')), 'perdedora da corrida não debita')
}
{
  const { deps } = fakeSubmitDeps()
  const r = await flow.submitClip(deps, { userId: U, idempotencyKey: 'curta', body: body() })
  equal([r.ok, r.code], [false, 'idempotency'], 'chave inválida recusada')
}
{
  const { deps, calls } = fakeSubmitDeps({ countActive: async () => flow.CLIP_MAX_ACTIVE })
  const r = await flow.submitClip(deps, { userId: U, idempotencyKey: KEY, body: body() })
  equal([r.ok, r.status], [false, 429], 'teto de clipes em andamento')
  ok(!calls.some((c) => c.startsWith('debit')), 'teto: nada cobrado')
}
equal(Object.keys(flow.clipTelemetry({ id: 'x', engine: 'kling', seconds: 5, mode: 'image', credits: 5 })).sort(), ['clip_id', 'credits', 'engine', 'seconds', 'with_image'], 'telemetria sem dado pessoal (sem texto, foto ou e-mail)')

// ─── 7. Entrega (settleClip) ─────────────────────────────────────────────────
const baseRow = (over = {}) => ({
  id: 'c1', user_id: U, idempotency_key: KEY, fingerprint: 'f', billing_reference: 'clips-c1', engine: 'kling', mode: 'text',
  model: 'fal-ai/kling-video/v2.5-turbo/pro/text-to-video', seconds: 10, aspect: '9:16', prompt: 'p', image_url: null, credits: 8,
  fal_usd: 0.7, status: 'processing', fal_request_id: 'req_1', video_url: null, failure_reason: null, credits_refunded: 0,
  created_at: new Date(NOW - 60_000).toISOString(), ...over,
})
function fakeSettleDeps(over = {}) {
  const calls = []
  const deps = {
    poll: async () => { calls.push('poll'); return { state: 'done', url: 'https://v3.fal.media/files/x.mp4' } },
    persist: async (row) => { calls.push('persist'); return `${SUPA}/storage/v1/object/public/renders/clips/${row.user_id}/${row.id}.mp4` },
    refund: async (ref) => { calls.push(`refund:${ref}`); return 8 },
    markDone: async (_id, url) => { calls.push(`markDone:${url}`); return true },
    markFailed: async (_id, reason, refunded) => { calls.push(`markFailed:${reason}:${refunded}`); return true },
    event: async (name) => { calls.push(`event:${name}`) },
    now: () => NOW,
    ...over,
  }
  return { deps, calls }
}
{
  const { deps, calls } = fakeSettleDeps()
  const r = await flow.settleClip(deps, baseRow())
  equal(r.status, 'done', 'pronto')
  ok(calls.indexOf('persist') >= 0 && calls.indexOf('persist') < calls.findIndex((c) => c.startsWith('markDone')), 'MP4 persistido ANTES de marcar pronto')
  ok(calls.some((c) => c.startsWith('markDone:') && c.includes('/renders/clips/') && !c.includes('fal.media')), 'pronto grava a URL NOSSA, nunca a da fal')
  ok(calls.includes('event:clip_delivered') && !calls.some((c) => c.startsWith('refund')), 'entregue: evento e nenhum estorno')
}
{
  const { deps, calls } = fakeSettleDeps({ persist: async () => { calls.push('persist'); throw new Error('bucket down') } })
  const r = await flow.settleClip(deps, baseRow())
  equal(r.status, 'processing', 'persistência falhou: continua processing (tenta no próximo poll)')
  ok(!calls.some((c) => c.startsWith('markDone')), 'persistência falhou: NUNCA marca pronto')
  const { deps: d2, calls: c2 } = fakeSettleDeps({ persist: async () => { throw new Error('bucket down') } })
  const old = await flow.settleClip(d2, baseRow({ created_at: new Date(NOW - flow.CLIP_EXPIRE_MS - 1).toISOString() }))
  equal(old.status, 'failed', 'persistência falhou além do prazo: falha')
  ok(c2.includes('refund:clips-c1'), 'persistência falhou além do prazo: ESTORNA')
}
for (const [label, poll, row, reason] of [
  ['falha terminal da fal', async () => ({ state: 'failed', error: '422' }), baseRow(), 'provider_failed'],
  ['prazo vencido', async () => ({ state: 'running' }), baseRow({ created_at: new Date(NOW - flow.CLIP_EXPIRE_MS - 1).toISOString() }), 'expired'],
  ['envio perdido (pending sem request_id)', async () => ({ state: 'running' }), baseRow({ status: 'pending', fal_request_id: null, created_at: new Date(NOW - flow.CLIP_PENDING_STALE_MS - 1).toISOString() }), 'submit_lost'],
]) {
  const { deps, calls } = fakeSettleDeps({ poll })
  const r = await flow.settleClip(deps, row)
  equal([r.status, r.failure_reason, r.credits_refunded], ['failed', reason, 8], `${label}: falha com estorno`)
  ok(calls.includes('refund:clips-c1'), `${label}: ESTORNA pela chave do débito`)
  ok(calls.includes('event:clip_failed'), `${label}: clip_failed`)
}
{
  const { deps, calls } = fakeSettleDeps({ poll: async () => ({ state: 'unknown' }) })
  const r = await flow.settleClip(deps, baseRow())
  equal(r.status, 'processing', 'transporte da fal instável (jovem): espera, não estorna')
  ok(!calls.some((c) => c.startsWith('refund')), 'instável: nenhum estorno')
}
{
  // Dois atores (aba + cron): quem não moveu a linha não grava evento; o estorno é idempotente no banco.
  const { deps, calls } = fakeSettleDeps({ poll: async () => ({ state: 'failed', error: 'x' }), refund: async () => 0, markFailed: async () => false })
  await flow.settleClip(deps, baseRow())
  ok(!calls.includes('event:clip_failed'), 'perdeu a corrida: sem evento duplicado')
  const { deps: d3, calls: c3 } = fakeSettleDeps()
  await flow.settleClip(d3, baseRow({ status: 'done', video_url: 'x' }))
  equal(c3, [], 'linha terminal não é tocada')
}

// ─── 8. Fiação real (leitura de arquivo) ─────────────────────────────────────
const route = read('app/api/clips/route.ts')
const status = read('app/api/clips/status/route.ts')
const server = read('lib/clips/clipServer.ts')
ok(route.includes('submitClip(submitDepsFor(') && status.includes('settleClip(settleDepsFor('), 'rotas chamam o fluxo executado acima')
ok(/export const fetchCache = 'force-no-store'/.test(route) && /export const fetchCache = 'force-no-store'/.test(status), 'rotas sem Data Cache')
ok(server.includes("moderateContent({ surface: 'clip', stage: 'input'"), 'moderação real = superfície clip (régua do /images e /animate)')
ok(server.includes('debitVideoCredits(userSupabase') && server.includes('refundRenderCredits(ref)'), 'débito e estorno pelos helpers únicos da casa')
ok(server.includes("storage.from(CLIPS_BUCKET).upload(path, buf, { contentType: 'video/mp4', upsert: true })") && server.includes("CLIPS_BUCKET = 'renders'"), 'MP4 no bucket renders (nenhum bucket novo)')
ok(server.includes("video_url: row.status === 'done' ? row.video_url : null"), 'resposta pública nunca expõe URL antes de pronto')
// REANCORADO KINEO-S25-ABRE-2026-10-06: o filme do Seedance 2.5 abriu (só plano pago) e o CLIPE dele não — a régua do clipe
// virou s25ClipVisible (só a casa, como antes com S25_PUBLIC=false). Sem isso, S25_PUBLIC=true abriria o clipe para toda conta.
// REANCORADO KINEO-S25-CLIPES-2026-10-06: a trava "só da casa" virou o interruptor ÚNICO do clipe do 2.5 (lib/clips/clipLaunch.ts
// CLIP_S25_PUBLIC → clipS25Visible) + o portão de pagante do filme do 2.5 (clipS25Paying → lib/s25Access.ts). Mais estrito: exige
// também o portão e proíbe a 2ª régua. A prova EXECUTADA (recusa antes do débito, card trancado) é scripts/test-s25-clipes-2026-10-06.mjs.
ok(server.includes('decideEngineGate(') && server.includes('enginePaused(engine)') && server.includes("launchVisible: engine !== 's25' || clipS25Visible(account.email),")
  && server.includes("...(engine === 's25' ? { paidAllowed: clipS25Paying(account) } : {}),") && !server.includes('s25ClipVisible('), 'visibilidade lê os interruptores da casa (clipe do 2.5: interruptor único + portão de pagante)')
// REANCORADO 29/09 (KINEO-ESTORNO-INDEVIDO-2026-09-29): as exclusões da varredura genérica saíram dos .not() soltos de
// refund.ts para a lista GENERIC_SWEEP_EXCLUDED_PATTERNS (lib/credits/sweepScope.ts), que refund.ts aplica em laço. A
// intenção é a mesma: clips-% fora, clip-% dentro. O comportamento executado está em scripts/test-estorno-indevido-2026-09-29.mjs.
const refund = read('lib/credits/refund.ts')
const sweepScope = read('lib/credits/sweepScope.ts')
ok(/^\s*'clips-%',/m.test(sweepScope) && /for \(const pattern of GENERIC_SWEEP_EXCLUDED_PATTERNS\) query = query\.not\('render_id', 'like', pattern\)/.test(refund), 'varredura genérica pula clips-% (clipe entregue não tem linha em videos)')
ok(!/^\s*'clip-%',/m.test(sweepScope) && !refund.includes(".not('render_id', 'like', 'clip-%')"), 'Modo Clipe do Studio (clip-%) continua na varredura genérica')
const cron = read('app/api/cron/refund-sweep/route.ts')
ok(cron.includes("import { sweepClipJobs } from '@/lib/clips/clipServer'") && cron.includes('await sweepClipJobs()'), 'cron horário roda a rede do clipe')
const events = read('app/api/events/route.ts')
for (const name of ['clip_requested', 'clip_delivered', 'clip_failed']) ok(events.includes(`'${name}',`), `${name} é só do servidor`)
ok(existsSync(join(root, 'supabase/migrations/20260929190000_clips.sql')), 'migration da tabela clips escrita')
const mig = read('supabase/migrations/20260929190000_clips.sql')
ok(/unique \(user_id, idempotency_key\)/.test(mig) && /billing_reference text not null unique/.test(mig), 'trava de idempotência no banco')

// Nenhuma rota nova sob generate-video-* nem mexida na trava 8.2.
let changed = []
try {
  // Reancorado 29/09 (CEO): o diff contra a base pegava a trava 8.2 ALHEIA assim que a entrega das durações curtas
  // (vai nominal do fundador) entrou na mesma fila. A prova passa a ser dos COMMITS DO CLIPE: os que tocam lib/clips/,
  // sem merges, cada um contra o próprio pai.
  // reancorado KINEO-MODERACAO-1410 — a régua completa do texto (trava 8.2 com o vai NOMINAL do fundador de 14/10) tocou lib/clips E as rotas do
  // roteirista/análise no MESMO commit; ele sai desta conta (scripts/test-moderacao-1410.mjs prova que ele só acrescenta linhas marcadas).
  const moderacao1410 = new Set(execSync('git log --no-merges --format=%H --grep=KINEO-MODERACAO-1410 -- lib/clips', { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)) // reancorado KINEO-MODERACAO-1410
  const shas = execSync('git log --no-merges --format=%H -- lib/clips', { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean).filter((h) => !moderacao1410.has(h)) // reancorado KINEO-MODERACAO-1410
  // reancorado KINEO-CLIPE-SEM-LETRAS-0111 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]: o Modo Clipe do Studio
  // (lib/cinematic/shotSpec.ts buildClipPrompt) leva a mesma régua contra letras inventadas do /clips, então os commits dessa camada
  // tocam lib/clips E shotSpec.ts. Só o shotSpec.ts desses commits sai da conta, e só se o recibo provar que o arquivo de hoje é
  // exatamente base + esta camada (scripts/test-support/desfaz-clipe-sem-letras-0111-fontes.json); qualquer outro arquivo da trava conta.
  const semLetras0111 = semLetras0111Exato(root, 'lib/cinematic/shotSpec.ts') ? new Set(execSync('git log --no-merges --format=%H --grep=KINEO-CLIPE-SEM-LETRAS-0111 -- lib/clips', { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)) : new Set() // reancorado KINEO-CLIPE-SEM-LETRAS-0111
  // Later shared commits carried explicit founder authorization for these exact
  // protected paths. Pin both immutable commits AND their paths; unknown new
  // commits/files remain forbidden. This is no permission inferred from a title.
  const approvedShared = new Map([
    ['79c489120fac052138a804777622e1ad37ab3709', new Set(['app/api/generate-video-cinematic/route.ts'])], // fundador 05/11: "3 sim"
    ['9b22a10e611c973720ed3f8953283a415a6edbd1', new Set(['lib/cinematic/cenarioDoFilme.ts','lib/cinematic/elencoEpoca.ts'])], // fundador 03/11: "quero consertar tudo agora… inclusive daqueles que baixaram"
  ])
  changed = shas.flatMap((h) => execSync(`git diff-tree --no-commit-id --name-only -r ${h}`, { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => !(semLetras0111.has(h) && f.trim() === 'lib/cinematic/shotSpec.ts') && !approvedShared.get(h)?.has(f.trim())))
    .concat(execSync('git ls-files --others --exclude-standard', { cwd: root, encoding: 'utf8' }).split('\n'))
    .map((s) => s.trim()).filter(Boolean)
} catch (error) { throw new Error('Não foi possível conferir os commits do clipe; gate fechado', {cause:error}) }
const TRAVA = [/^app\/api\/generate-video-/, /^lib\/compose/, /^lib\/hollywood\//, /^lib\/cinematic\//, /^lib\/broll\//, /^lib\/lyriaMusic/, /^lib\/narrationFit/, /^app\/api\/analyze-idea\//, /^app\/api\/generate-script\//]
equal(changed.filter((f) => TRAVA.some((r) => r.test(f))), [], 'nada na trava 8.2 (inclui app/api/generate-video-*)')
ok(existsSync(join(root, 'app/api/clips/route.ts')) && !existsSync(join(root, 'app/api/generate-video-clips')), 'rota nova mora em app/api/clips')

// ─── 9. Tela, pares de navegação e 16 línguas ────────────────────────────────
const client = read('app/(dashboard)/clips/ClipsClient.tsx')
ok(client.includes('{clipSecondsLabel(e.seconds)}') /* KINEO-CLIPES-CARTAO-MOTOR-2026-10-09: faixa das durações reais ("5–12 s") */, 'card do motor mostra as durações reais antes do clique')
ok(client.includes("t('notLength', { engine: engine.label, s: seconds })") && client.includes('onClick={() => setEngineKey(alt.key)}'), 'duração que o motor não faz: mostra quem faz e troca com 1 clique')
const sidebar = read('components/Sidebar.tsx')
ok(read('lib/ui/workspaceNavigation.ts').includes("{ href: '/clips', label: 'Clips', icon: 'clips' }") && sidebar.includes('  clips: ('), 'Sidebar tem Clipes')
// Reancorado 13/10 (KINEO-DUAS-PORTAS-2026-10-13, fundador "tudo sim", ação B): Clipes saiu do topo da lateral e da barra
// do celular para o grupo "More tools" (MORE_TOOLS_NAV) — continua a 1 clique na lateral e no "More" do celular, atrás do
// MESMO interruptor.
// Reancorado 30/10 (KINEO-MENU-LATERAL-3110, fundador): a lateral virou uma lista só (sidebarNavItems); o Clipes continua atrás do
// MESMO interruptor — a lateral passa clipsVisible(userEmail) e a lista só inclui /clips quando ele é verdadeiro.
const navCfg3110 = read('lib/ui/workspaceNavigation.ts')
ok(sidebar.includes('sidebarNavItems(clipsVisible(userEmail))') && navCfg3110.includes("item.href !== '/clips' || clipsOn"), 'Sidebar respeita o interruptor do clipe')
const mobile = read('components/MobileNav.tsx')
ok(mobile.includes("href: '/clips'") && mobile.includes("...MORE_TOOLS_NAV.filter(item => item.href !== '/clips' || CLIPS_PUBLIC)"), 'MobileNav tem Clipes (par) atrás do interruptor')
const landing = read('app/KineoLanding.tsx')
// Reancorado 05/10 (KINEO-HOME-CLIPES-EM-CIMA-2026-10-05) — fundador: "os clips em cima, os filmes narrados embaixo". O Clips
// saiu da coluna Create e virou o grupo do topo da 1ª coluna do mega-menu ("Photo to clip" / "Text to clip"), e abre o
// menu do celular; os dois atrás do MESMO interruptor (showClips = clipsVisible(initialEmail)).
// 05/10 noite: o checkout do Windows traz CRLF (autocrlf) e as regex abaixo usam \n — normalizar antes (no Linux já passava).
const landingLF = landing.replace(/\r\n/g, '\n')
ok(/\n  const showClips = clipsVisible\(initialEmail\)\n/.test(landingLF)
  // Reancorado 13/10 (KINEO-DUAS-PORTAS-2026-10-13): o grupo Clips mudou do mega-menu "Video" para o "More tools" do topo
  // (2ª coluna), e no celular desceu para o bloco "More tools" — mesmos 2 links, mesmo interruptor.
  && /\{(?:!HOME_MOSAIC_LIVE && )?showClips && <HomeClipsStrip signedIn=\{isSignedIn\} \/>\}/.test(landingLF) /* reancorado KINEO-HOME-MOSAICO-2910 (fundador 29/10 "sem separações"): com a vitrine contínua ligada os clipes entram nela; a faixa antiga segue atrás do MESMO interruptor */ // KINEO-HOME-REMODELA-2010 — reancorado 20/10 (fundador 20/10: "esses vão ser os quatro principais, e ao lado vai ser o MCP do Claude e do GPT… more tools a gente vai cancelar"): os 2 links de Clipes saíram do topo e do celular; Clipes segue atrás do MESMO interruptor na faixa de 8 clipes da home
  && /\{ href: '\/clips', label: '[^']+' \}/.test(readFileSync(join(root, 'components/Footer.tsx'), 'utf8')) // KINEO-HOME-REMODELA-2010 — e a 1 clique no rodapé
  && (landingLF.match(/href="\/clips"/g) ?? []).length === 0, 'Clipes atrás do interruptor na faixa da home e no rodapé (o "More tools" do topo saiu)') // KINEO-HOME-REMODELA-2010

// ─── 10. Interruptor de lançamento: preço é PROPOSTA até o "vai" do fundador ─
const launch = read('lib/clips/clipLaunch.ts')
ok(/export const CLIPS_PUBLIC = true\b/.test(launch) && launch.includes('return CLIPS_PUBLIC || isInternalEmail(email)'), 'CLIPS_PUBLIC=true desde 29/09 (vai do fundador: tabela aprovada e canário real entregue)')
const routeNow = read('app/api/clips/route.ts')
ok((routeNow.match(/if \(!clipsVisible\(user\.email\)\) return NextResponse\.json\(\{ error: 'Not found\.'/g) ?? []).length === 2 && routeNow.includes('if (!clipsVisible(null)) return NextResponse.json({ error: \'Not found.\''), 'GET e POST recusam conta de fora antes de qualquer custo')
ok(read('app/api/clips/status/route.ts').includes("if (!clipsVisible(user.email)) return NextResponse.json({ error: 'Not found.' }"), 'status recusa conta de fora')
ok(read('app/(dashboard)/clips/page.tsx').includes('if (!clipsVisible(user?.email ?? null)) notFound()'), 'página 404 para conta de fora')
ok(routeNow.indexOf('clipsVisible(user.email)') < routeNow.indexOf('submitClip('), 'interruptor antes do fluxo pago')
const EN = Object.keys(copy.CLIP_COPY_EN)
const LANGS = ['pt', 'es', 'fr', 'de', 'it', 'nl', 'pl', 'tr', 'ru', 'uk', 'ar', 'ur', 'hi', 'id', 'vi']
equal(Object.keys(copy.CLIP_COPY).sort(), [...LANGS].sort(), '15 línguas + inglês')
const marks = (s) => (s.match(/\{(engine|s|n)\}/g) ?? []).sort().join(',')
for (const lang of LANGS) {
  equal(Object.keys(copy.CLIP_COPY[lang]).sort(), [...EN].sort(), `${lang}: todas as chaves`)
  for (const k of EN) {
    ok(copy.CLIP_COPY[lang][k].trim().length > 0, `${lang}.${k} não vazio`)
    equal(marks(copy.CLIP_COPY[lang][k]), marks(copy.CLIP_COPY_EN[k]), `${lang}.${k}: mesmos marcadores`)
  }
}
equal(copy.clipCopy('pt', 'notLength', { engine: 'Kling 2.5', s: 7 }), 'O Kling 2.5 não faz clipes de 7 s. Estes motores fazem:', 'pt preenche marcadores')
const refine = JSON.parse(read('lib/ui/refinementCopy.json'))
for (const lang of ['en', ...LANGS]) ok(typeof refine[lang]?.['Clips'] === 'string', `menu "Clips" traduzido em ${lang}`)

console.log(`OK test-clipes-2026-09-29: ${checks} verificações`)
