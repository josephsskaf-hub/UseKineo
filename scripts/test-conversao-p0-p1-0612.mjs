// KINEO-CONVERSAO-P0-P1-0612 — guardião offline dos 2 consertos de conversão (AUDITORIA-CONVERSAO-0512):
//   P0: com FILM_PASS_LIVE = false, nenhum botão vivo em GenerateClient.tsx ou TopupUnavailableNote.tsx oferece
//       compra avulsa (?pack=starter -> 303 /pricing?from=no_one_time), nem exibe "No subscription" sob o plano
//       mensal, nem anuncia "from {packPriceLabel()}" no gatilho pré-download, nem grava `film_pass_offer_shown`.
//   P1: no ramo PGRST116 de app/api/credits/route.ts (conta recém-criada sem linha em profiles), o JSON devolve
//       `trialActive: false` e `trialEndsAt: null`, passando em `readConfirmedFreeOfferAccount` para não silenciar
//       `download_upsell_clean_0112`.
// Executa módulos reais offline + renderToStaticMarkup + varredura de becos sem saída + 8 mutantes de produção.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'
import { root, offlineModules, React, renderToStaticMarkup } from './gpt24h-offline-support.mjs'

const GC = 'app/(dashboard)/generate/GenerateClient.tsx'
const NOTE = 'components/TopupUnavailableNote.tsx'
const CREDITS = 'app/api/credits/route.ts'
const UPSELL = 'lib/growth/downloadUpsell.ts'
const AVULSO = 'lib/offers/avulsoUnico3110.ts'

const read = (rel) => readFileSync(resolve(root, rel), 'utf8').replace(/\r\n/g, '\n')
const SRC = Object.fromEntries([GC, NOTE, CREDITS, UPSELL, AVULSO].map((rel) => [rel, read(rel)]))

function extractPgrst116Payload(creditsSrc) {
  const m = creditsSrc.match(/if \(error\.code === 'PGRST116'\) \{\s*return NextResponse\.json\((\{[\s\S]*?\})\)\s*\}/)
  assert.ok(m, 'PGRST116 branch not found in app/api/credits/route.ts')
  const js = ts.transpileModule(`(${m[1]})`, { compilerOptions: { module: 1, target: 9 } }).outputText
  return vm.runInNewContext(js, { trialUiState: () => ({ phase: 'none', active: false }) })
}

function runChecks(over = {}) {
  const src = (rel) => over[rel] ?? SRC[rel]
  const load = offlineModules({
    replacements: over,
    mocks: {
      'lib/analytics.ts': { trackEvent: async () => true },
    },
  })

  // ── 0. Loja sem avulso ──────────────────────────────────────────────────────────────────────
  const avulso = load(AVULSO)
  assert.equal(avulso.FILM_PASS_LIVE, false, 'FILM_PASS_LIVE must remain false')

  // ── 1. P0 em TopupUnavailableNote (execução real com React SSR) ─────────────────────────────
  const noteSrc = src(NOTE)
  assert.match(noteSrc, /import\s*\{\s*FILM_PASS_LIVE\s*\}\s*from\s*'@\/lib\/offers\/avulsoUnico3110'/, 'TopupUnavailableNote imports FILM_PASS_LIVE')
  assert.match(noteSrc, /const activeFilmPass = FILM_PASS_LIVE \? filmPass : null/, 'TopupUnavailableNote derives activeFilmPass from FILM_PASS_LIVE')
  assert.match(noteSrc, /if \(!activeFilmPass \|\| filmPassTrackedRef\.current\) return/, 'film_pass_offer_shown effect is gated by activeFilmPass')

  const noteModOff = load(NOTE)
  const fit = { balance: 1, requiredCredits: 10, fittingPlanIds: ['starter'], topupPurchasable: false, fittingTopupIds: [] }
  const htmlOff = renderToStaticMarkup(
    React.createElement(noteModOff.default, {
      fit,
      filmPass: { onBuy: () => {}, disabled: false, reason: 'trial_spent' },
    }),
  )
  assert.ok(!htmlOff.includes('data-kineo="film-pass"'), 'TopupUnavailableNote must NOT render film-pass button while FILM_PASS_LIVE=false')
  assert.ok(!htmlOff.includes('Just one film?'), 'TopupUnavailableNote must NOT render one-time film copy while FILM_PASS_LIVE=false')

  // Quando FILM_PASS_LIVE=true em memória, o botão volta normalmente (sem regressão)
  const loadOn = offlineModules({
    replacements: {
      ...over,
      [AVULSO]: src(AVULSO).replace('export const FILM_PASS_LIVE = false as boolean', 'export const FILM_PASS_LIVE = true as boolean'),
    },
    mocks: { 'lib/analytics.ts': { trackEvent: async () => true } },
  })
  const noteModOn = loadOn(NOTE)
  const htmlOn = renderToStaticMarkup(
    React.createElement(noteModOn.default, {
      fit,
      filmPass: { onBuy: () => {}, disabled: false, reason: 'trial_spent' },
    }),
  )
  assert.ok(htmlOn.includes('data-kineo="film-pass"'), 'TopupUnavailableNote still renders film-pass when FILM_PASS_LIVE=true')

  // ── 2. P0 nas 4 superfícies vivas de GenerateClient.tsx ─────────────────────────────────────
  const gc = src(GC)
  assert.match(gc, /import\s*\{\s*FILM_PASS_LIVE\s*\}\s*from\s*'@\/lib\/offers\/avulsoUnico3110'/, 'GenerateClient imports FILM_PASS_LIVE')

  // Superfície 1: export pós-vídeo direto + legenda "No subscription · no monthly renewal"
  assert.match(
    gc,
    /\{FILM_PASS_LIVE && \(\s*<>\s*<button\s+type="button"\s+onClick=\{handleBuyThisVideoOnly\}[\s\S]{0,1400}No subscription · no monthly renewal[\s\S]{0,160}<\/>\s*\)\}/,
    'Surface 1 (direct post-video one-time button + No subscription caption) must be gated by FILM_PASS_LIVE',
  )

  // Superfície 1b: gatilho pré-download não anuncia preço do pack avulso desligado
  assert.match(
    gc,
    /See clean export options →<\/span>\s*<span[^>]*>\s*\{FILM_PASS_LIVE\s*\?\s*`This exact video, clean — from \$\{packPriceLabel\(\)\}`/,
    'Surface 1b (pre-download trigger subtitle) must gate packPriceLabel() by FILM_PASS_LIVE',
  )

  // Superfície 2: modal showCleanPaywall
  assert.match(
    gc,
    /\{FILM_PASS_LIVE && \(\s*<button\s+type="button"\s+onClick=\{handleBuyThisVideoOnly\}[\s\S]{0,900}Just this one video — \{packPriceLabel\(\)\}, one-time · \{PACK_CREDITS\.starter\} credits\s*<\/button>\s*\)\}/,
    'Surface 2 (clean paywall modal one-time button) must be gated by FILM_PASS_LIVE',
  )

  // Superfície 3: accordion "Other options" + botão avulso interno
  assert.match(
    gc,
    /\{\(FILM_PASS_LIVE \|\| Boolean\(ladderSecondaryLabel\)\) && \(\s*<details className="mt-3 group">[\s\S]{0,1200}\{FILM_PASS_LIVE && \(\s*<button\s+type="button"\s+onClick=\{\(\) => \{\s*if \(trialPrimaryUnlocksCurrentFilm\)[\s\S]{0,800}handleBuyCreditsOnly\(\)/,
    'Surface 3 (Other options details + internal one-time button) must be gated by FILM_PASS_LIVE',
  )

  // Superfície 4: prop filmPass passada a TopupUnavailableNote
  assert.match(
    gc,
    /<TopupUnavailableNote\s+fit=\{purchaseFit\}\s+filmPass=\{onFilmPass && !isSubscriber \? \(FILM_PASS_LIVE \? \{ onBuy: onFilmPass, disabled: loading, reason \} : null\) : null\}\s*\/>/,
    'Surface 4 (TopupUnavailableNote filmPass prop) must be gated by FILM_PASS_LIVE',
  )

  // ── 3. P1 em app/api/credits/route.ts (PGRST116 -> readConfirmedFreeOfferAccount) ───────────
  const pgrst116Payload = extractPgrst116Payload(src(CREDITS))
  assert.equal(pgrst116Payload.trialActive, false, 'PGRST116 payload must explicitly return trialActive: false')
  assert.equal(pgrst116Payload.trialEndsAt, null, 'PGRST116 payload must explicitly return trialEndsAt: null')

  const upsell = load(UPSELL)
  const confirmed = upsell.readConfirmedFreeOfferAccount(pgrst116Payload)
  assert.ok(confirmed !== null, 'readConfirmedFreeOfferAccount must accept PGRST116 payload')
  assert.equal(confirmed.balance, 0, 'PGRST116 confirmed balance must be 0')
  assert.equal(confirmed.trialActive, false, 'PGRST116 confirmed trialActive must be false')

  for (const trigger of ['zero_click_ready', 'download_click', 'library']) {
    const decision = upsell.decideCleanDownloadUpsell({
      trigger,
      deliveredThisFilm: true,
      downloadClicked: trigger === 'download_click',
      hasWatermark: false,
      confirmedFree: confirmed !== null,
      hasPaid: pgrst116Payload.hasPaid,
      trialActive: confirmed.trialActive,
      trialCanAffordAnother: false,
      fullVersionOffer: false,
      dismissed: false,
    })
    assert.equal(decision.visible, true, `Clean download upsell must be visible for PGRST116 account on trigger=${trigger}`)
  }
}

console.log('1) Executando contrato P0 + P1 na ponta atual...')
runChecks()
console.log('   OK — P0 (4 superfícies + TopupUnavailableNote SSR OFF/ON) e P1 (PGRST116 -> readConfirmedFreeOfferAccount) verdes.')

console.log('2) Executando 8 mutantes de produção (todos devem FALHAR)...')
const mutants = [
  [
    'M1: remover guarda FILM_PASS_LIVE na superfície 1 (export direto)',
    GC,
    "{FILM_PASS_LIVE && (\n                        <>\n                          <button\n                            type=\"button\"\n                            onClick={handleBuyThisVideoOnly}",
    "{true && (\n                        <>\n                          <button\n                            type=\"button\"\n                            onClick={handleBuyThisVideoOnly}",
  ],
  [
    'M2: remover guarda FILM_PASS_LIVE no subtítulo packPriceLabel pré-download',
    GC,
    '{FILM_PASS_LIVE\n                          ? `This exact video, clean — from ${packPriceLabel()}`',
    '{true\n                          ? `This exact video, clean — from ${packPriceLabel()}`',
  ],
  [
    'M3: remover guarda FILM_PASS_LIVE na superfície 2 (modal showCleanPaywall)',
    GC,
    "{FILM_PASS_LIVE && (\n                            <button\n                              type=\"button\"\n                              onClick={handleBuyThisVideoOnly}",
    "{true && (\n                            <button\n                              type=\"button\"\n                              onClick={handleBuyThisVideoOnly}",
  ],
  [
    'M4: remover guarda FILM_PASS_LIVE no accordion Other options (superfície 3)',
    GC,
    '{(FILM_PASS_LIVE || Boolean(ladderSecondaryLabel)) && (',
    '{true && (',
  ],
  [
    'M5: remover guarda FILM_PASS_LIVE no botão avulso dentro de Other options',
    GC,
    '{FILM_PASS_LIVE && (\n                            <button\n                              type="button"\n                              onClick={() => {\n                                if (trialPrimaryUnlocksCurrentFilm) {',
    '{true && (\n                            <button\n                              type="button"\n                              onClick={() => {\n                                if (trialPrimaryUnlocksCurrentFilm) {',
  ],
  [
    'M6: remover guarda FILM_PASS_LIVE na prop filmPass em GenerateClient (superfície 4)',
    GC,
    'filmPass={onFilmPass && !isSubscriber ? (FILM_PASS_LIVE ? { onBuy: onFilmPass, disabled: loading, reason } : null) : null}',
    'filmPass={onFilmPass && !isSubscriber ? { onBuy: onFilmPass, disabled: loading, reason } : null}',
  ],
  [
    'M7: remover defesa em profundidade FILM_PASS_LIVE em TopupUnavailableNote',
    NOTE,
    'const activeFilmPass = FILM_PASS_LIVE ? filmPass : null',
    'const activeFilmPass = filmPass',
  ],
  [
    'M8: omitir trialActive: false no ramo PGRST116 de app/api/credits/route.ts',
    CREDITS,
    '          trialActive: false,\n',
    '',
  ],
]

let killed = 0
for (const [label, file, before, after] of mutants) {
  const original = SRC[file]
  const mutated = original.replace(before, after)
  assert.notEqual(mutated, original, `Mutante não aplicou: ${label}`)
  let failedAsExpected = false
  try {
    runChecks({ [file]: mutated })
  } catch {
    failedAsExpected = true
  }
  assert.equal(failedAsExpected, true, `MUTANTE SOBREVIVEU: ${label}`)
  killed += 1
  console.log(`   ✓ matou ${label}`)
}

console.log(`\nPASS — P0 + P1 validados e ${killed}/${mutants.length} mutantes mortos.`)
