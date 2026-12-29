import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// KINEO-CAMINHO-COMPRA-E2E-0612 (Missão 10x · Item 4 · Faixa 1, offline, sem rede/login/banco):
// Garante que NENHUM botão vivo ou e-mail automático aponte para destino de checkout desligado no servidor
// (FILM_PASS_LIVE, TOPUPS_LIVE, CARD_TRIAL_LIVE, BULK_PACKS_PUBLIC, OFFER_290_ENABLED, CARD_ENTRY_ONLY).
// Fica vermelho na hora se qualquer superfície perder a guarda da chave correspondente.

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const readOrig = (rel) => readFileSync(join(root, rel), 'utf8').replace(/\r\n/g, '\n')

function lerFlagBool(src, nome) {
  const m = src.match(new RegExp(`export\\s+const\\s+${nome}(?:\\s*:\\s*boolean)?\\s*=\\s*(true|false)`))
  assert(m, `flag booleana não encontrada: ${nome}`)
  return m[1] === 'true'
}

function auditar(overrides = {}) {
  const rd = (rel) => (rel in overrides ? overrides[rel] : readOrig(rel))
  const erros = []
  const exigir = (cond, msg) => { if (!cond) erros.push(msg) }

  // 1. Ler todas as chaves canônicas de oferta
  const filmPassLive = lerFlagBool(rd('lib/offers/avulsoUnico3110.ts'), 'FILM_PASS_LIVE')
  const topupsLive = lerFlagBool(rd('lib/checkoutPricing.ts'), 'TOPUPS_LIVE')
  const cardTrialLive = lerFlagBool(rd('lib/checkoutPricing.ts'), 'CARD_TRIAL_LIVE')
  const bulkPacksPublic = lerFlagBool(rd('lib/bulkPacksPublic.ts'), 'BULK_PACKS_PUBLIC')
  const offer290Enabled = lerFlagBool(rd('lib/flags.ts'), 'OFFER_290_ENABLED')
  const cardEntryOnly = lerFlagBool(rd('lib/entryPolicy.ts'), 'CARD_ENTRY_ONLY')

  // 2. Servidor de checkout: se FILM_PASS_LIVE/TOPUPS_LIVE estão OFF, Stripe/Dodo/PayPal bloqueiam pack/topup
  const stripeCheckout = rd('app/api/stripe/checkout/route.ts')
  const dodoCheckout = rd('app/api/dodo/checkout/route.ts')
  const paypalCheckout = rd('app/api/paypal/checkout/route.ts')
  exigir(/!FILM_PASS_LIVE[\s\S]{0,260}no_one_time/.test(stripeCheckout), 'Stripe checkout perdeu guarda !FILM_PASS_LIVE')
  exigir(/!TOPUPS_LIVE[\s\S]{0,260}no_one_time/.test(stripeCheckout), 'Stripe checkout perdeu guarda !TOPUPS_LIVE')
  exigir(/!FILM_PASS_LIVE[\s\S]{0,120}no_one_time/.test(dodoCheckout), 'Dodo checkout perdeu guarda !FILM_PASS_LIVE')
  exigir(/!FILM_PASS_LIVE[\s\S]{0,120}no_one_time/.test(paypalCheckout), 'PayPal checkout perdeu guarda !FILM_PASS_LIVE')

  // 3. Superfícies de botão ?pack=starter (FILM_PASS_LIVE)
  const gen = rd('app/(dashboard)/generate/GenerateClient.tsx')
  const topupNote = rd('components/TopupUnavailableNote.tsx')
  const dlUpsell = rd('components/growth/DownloadUpsell.tsx')
  const regPack = rd('components/RegionalFirstPack.tsx')
  const cardDeclinedMail = rd('app/api/admin/send-card-declined/route.ts')

  if (!filmPassLive) {
    exigir(gen.includes("import { FILM_PASS_LIVE } from '@/lib/offers/avulsoUnico3110'"), 'GenerateClient não importa FILM_PASS_LIVE')
    exigir((gen.match(/FILM_PASS_LIVE/g) ?? []).length >= 6, 'GenerateClient perdeu guarda FILM_PASS_LIVE em uma das superfícies de avulso')
    exigir(/const\s+activeFilmPass\s*=\s*FILM_PASS_LIVE\s*\?\s*filmPass\s*:\s*null/.test(topupNote), 'TopupUnavailableNote perdeu defesa em profundidade FILM_PASS_LIVE')
    const avulsoComGuarda = /\{legacy\s*&&\s*FILM_PASS_LIVE\s*&&\s*\(\s*<button\s+type="button"\s+onClick=\{(?:legacy\.onBuyOneTime|\(\) => planStep\.open\('one_time', legacy\.copy\.oneTimeSub, legacy\.onBuyOneTime\))\}/
    exigir(avulsoComGuarda.test(dlUpsell), 'DownloadUpsell expõe botão onBuyOneTime com FILM_PASS_LIVE=false')
    exigir(/if\s*\(\s*!mostrar\s*\|\|\s*!FILM_PASS_LIVE\s*\)\s*return\s+null/.test(regPack), 'RegionalFirstPack expõe ?pack=starter com FILM_PASS_LIVE=false')
    exigir(/\$\{FILM_PASS_LIVE\s*\?/.test(cardDeclinedMail), 'send-card-declined envia link ?pack=starter com FILM_PASS_LIVE=false')
  }

  // 4. Superfícies de top-up (TOPUPS_LIVE / TOPUP_SALES_OPEN)
  const pricing = rd('app/pricing/PricingClient.tsx')
  const topupElig = rd('lib/growth/topupEligibility.ts')
  if (!topupsLive) {
    exigir(/\{TOPUPS_LIVE\s*\?\s*<PricingCreditsBlock\s*\/>\s*:\s*null\}/.test(pricing), 'PricingClient expõe PricingCreditsBlock com TOPUPS_LIVE=false')
    exigir(/if\s*\(\s*!TOPUP_SALES_OPEN\s*\)\s*return\s+false/.test(topupElig), 'canPurchaseCreditTopup não trava quando TOPUP_SALES_OPEN=false')
    exigir(!/<UpgradeModal\b|topup\d+|[?&]topup=|TOPUP_PACKS\.map/i.test(gen), 'GenerateClient voltou a vender recarga na parede antiga')
  }

  // 5. Superfícies de $1 card trial (?trial=1 / CARD_TRIAL_LIVE)
  const secondTryMail = rd('app/api/admin/send-second-try-1usd/route.ts')
  const cardEntryMail = rd('app/api/admin/send-card-entry-d1/route.ts')
  if (!cardTrialLive) {
    exigir(/const\s+CARD_TRIAL_LINK_ENABLED\s*=\s*CARD_TRIAL_LIVE/.test(pricing), 'PricingClient desacoplou CARD_TRIAL_LINK_ENABLED de CARD_TRIAL_LIVE')
    exigir(/if\s*\(\s*!CARD_TRIAL_LIVE\s*\)\s*\{[\s\S]{0,160}DISABLED/.test(secondTryMail), 'send-second-try-1usd dispara ?trial=1 com CARD_TRIAL_LIVE=false')
  }
  if (!cardEntryOnly) {
    exigir(/if\s*\(\s*!CARD_ENTRY_ONLY\s*\)\s*return\s+NextResponse\.json\([^)]*card_entry_off/.test(cardEntryMail), 'send-card-entry-d1 dispara ?trial=1 com CARD_ENTRY_ONLY=false')
  }

  // 6. Pacotes de agência (BULK_PACKS_PUBLIC) e Offer290 (OFFER_290_ENABLED)
  const agencyPage = rd('app/ai-shorts-for-agencies/page.tsx')
  const offer290 = rd('app/(dashboard)/generate/Offer290Banner.tsx')
  if (!bulkPacksPublic) {
    exigir(/if\s*\(\s*!BULK_PACKS_PUBLIC\s*\)\s*redirect\(/.test(agencyPage), '/ai-shorts-for-agencies expõe bulk packs (HTTP 410) com BULK_PACKS_PUBLIC=false')
    exigir(/refuseClosedBulkPackCheckout/.test(stripeCheckout), 'Stripe checkout perdeu refuseClosedBulkPackCheckout')
  }
  if (!offer290Enabled) {
    exigir(/const\s+enabled\s*=\s*OFFER_290_ENABLED/.test(offer290) && /if\s*\(\s*!enabled\s*\)\s*return/.test(offer290), 'Offer290Banner não respeita OFFER_290_ENABLED=false')
  }

  // 7. Invariante de segurança: se OFFER_290_ENABLED fosse ligado sem FILM_PASS_LIVE, o servidor rejeitaria starter290 com 303
  exigir(!(offer290Enabled && !filmPassLive), 'INVARIANT: OFFER_290_ENABLED=true com FILM_PASS_LIVE=false gera beco sem saída 303 em starter290')

  return erros
}

const base = auditar({})
assert.deepEqual(base, [], `FAIL caminho-compra-e2e:\n  ${base.join('\n  ')}`)
console.log('ok · caminho-compra-e2e estado atual limpo (todas as superfícies e e-mails alinhados às chaves do cobrador)')

const MUTANTES = [
  ['M7 recarga antiga no formulário', 'app/(dashboard)/generate/GenerateClient.tsx', 'function openOutOfCreditsModal(', '<a href="?topup=topup40" />; function openOutOfCreditsModal('],
  [
    'M1 DownloadUpsell remove guarda FILM_PASS_LIVE',
    'components/growth/DownloadUpsell.tsx',
    '{legacy && FILM_PASS_LIVE && (',
    '{legacy && (',
  ],
  [
    'M2 TopupUnavailableNote remove activeFilmPass',
    'components/TopupUnavailableNote.tsx',
    'const activeFilmPass = FILM_PASS_LIVE ? filmPass : null',
    'const activeFilmPass = filmPass',
  ],
  [
    'M3 RegionalFirstPack remove guarda FILM_PASS_LIVE',
    'components/RegionalFirstPack.tsx',
    'if (!mostrar || !FILM_PASS_LIVE) return null',
    'if (!mostrar) return null',
  ],
  [
    'M4 PricingClient expõe PricingCreditsBlock com TOPUPS_LIVE=false',
    'app/pricing/PricingClient.tsx',
    '{TOPUPS_LIVE ? <PricingCreditsBlock /> : null}',
    '<PricingCreditsBlock />',
  ],
  [
    'M5 /ai-shorts-for-agencies remove redirect com BULK_PACKS_PUBLIC=false',
    'app/ai-shorts-for-agencies/page.tsx',
    'if (!BULK_PACKS_PUBLIC) redirect(',
    'if (false && !BULK_PACKS_PUBLIC) redirect(',
  ],
  [
    'M6 send-second-try-1usd ignora CARD_TRIAL_LIVE=false',
    'app/api/admin/send-second-try-1usd/route.ts',
    'if (!CARD_TRIAL_LIVE) {',
    'if (false && !CARD_TRIAL_LIVE) {',
  ],
]

let falhas = 0
for (const [nome, rel, de, para] of MUTANTES) {
  const orig = readOrig(rel)
  const mut = orig.replace(de, para)
  if (mut === orig) { console.error(`MUTANTE NÃO APLICOU: ${nome}`); falhas++; continue }
  const r = auditar({ [rel]: mut })
  if (!r.length) { console.error(`MUTANTE VIVO: ${nome}`); falhas++ } else console.log(`morto · ${nome}: ${r[0]}`)
}
if (falhas) process.exit(1)
console.log(`PASS · caminho-compra-e2e (${MUTANTES.length}/${MUTANTES.length} mutantes mortos)`)
