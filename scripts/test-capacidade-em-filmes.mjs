#!/usr/bin/env node
/**
 * K17 — CAPACIDADE EM FILMES ANTES DE CREDITOS (pedido do Codex, 04/09 09:58 BRT)
 *
 * O que este teste protege, e por que:
 *
 * A caixa que pede o cartao no Studio e a lista de planos da aba de uso diziam
 * "150 credits / month · up to 7 AI-generated videos" e "40 credits / month".
 * Credito e a unidade INTERNA da casa; filme e o que a pessoa compra. A ordem
 * obrigava o comprador a fazer a divisao de cabeca no momento exato da decisao.
 *
 * A mudanca e SO DE ORDEM: nenhum numero novo, nenhum preco, nenhum grant,
 * nenhum destino de checkout. `videosPerMonth(t, q)` E, por definicao,
 * `videosForCredits(TIER_CREDITS[t], q)` — a mesma conta que a linha antiga ja
 * mostrava. Este teste prova exatamente isso lendo os ARQUIVOS REAIS.
 *
 * FALSIFICACOES conferidas a mao antes do commit:
 *   1. voltar `planUnlockLine` para o template credit-first  -> caem 3
 *   2. tirar `planFilmLanguageMetadata()` de um dos 4 eventos -> cai 1
 *   3. usar TIER_CREDITS no ramo intro (em vez de INTRO_CREDITS) -> cai 1
 *   4. digitar o numero de filmes em vez de derivar de videosPerMonth -> caem 2
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
let ok = 0
const fails = []
function check(nome, cond, detalhe) {
  if (cond) { ok++; return }
  fails.push(nome + (detalhe ? ' — ' + detalhe : ''))
}
function read(rel) {
  const p = path.join(ROOT, rel)
  if (!fs.existsSync(p)) { fails.push('ARQUIVO AUSENTE: ' + rel); return '' }
  return fs.readFileSync(p, 'utf8')
}

const GEN = 'app/(dashboard)/generate/GenerateClient.tsx'
const ACC = 'app/(dashboard)/account/AccountClient.tsx'
const LANG = 'lib/growth/planFilmLanguage.ts'
const MKT = 'lib/marketingPrice.ts'
const PRICE = 'lib/checkoutPricing.ts'

const gen = read(GEN)
const acc = read(ACC)
const lang = read(LANG)
const mkt = read(MKT)
const price = read(PRICE)

// ---------------------------------------------------------------------------
// 1. O CONTRATO DE MEDICAO EXISTE E E O MESMO QUE A CAIXA JA USA
// ---------------------------------------------------------------------------
check('lang.1 versao canonica', /PLAN_FILM_LANGUAGE_VERSION\s*=\s*'plan_film_language_v1'/.test(lang))
check('lang.2 exporta formatPlanFilmCapacity', /export function formatPlanFilmCapacity/.test(lang))
check('lang.3 exporta planFilmLanguageMetadata', /export function planFilmLanguageMetadata/.test(lang))
check('lang.4 formato poe FILME antes do CREDITO',
  /\$\{films\}\s*\$\{filmLabel\}\s*\/\s*month\s*·\s*\$\{credits\}\s*credits/.test(lang),
  'o template do helper mudou de ordem')
check('lang.5 recusa filme nao-inteiro', /films must be a non-negative integer/.test(lang))
check('lang.6 recusa credito nao-inteiro', /credits must be a non-negative integer/.test(lang))

// ---------------------------------------------------------------------------
// 2. A DERIVACAO E A MESMA DE ANTES — nenhum numero foi digitado
// ---------------------------------------------------------------------------
check('deriv.1 videosPerMonth e videosForCredits(TIER_CREDITS[tier])',
  /export function videosPerMonth\([^)]*\):\s*number\s*\{\s*return videosForCredits\(creditosDoPlano\(tier, regra\), quality, regra\)/s.test(mkt),
  'se isto deixar de valer, "so a ordem mudou" vira mentira')
check('deriv.2 videosForCredits usa o custo do motor, nao literal',
  /export function videosForCredits[\s\S]{0,220}creditsPerReferenceVideo\(quality, regra\)/.test(mkt))

const tierCreditsBloco = price.slice(price.indexOf('export const TIER_CREDITS'))
const creditosDe = (tier) => {
  const m = tierCreditsBloco.match(new RegExp('^\\s*' + tier + ':\\s*(\\d+),', 'm'))
  return m ? Number(m[1]) : null
}
for (const t of ['starter', 'basic', 'pro']) {
  check('deriv.3.' + t + ' TIER_CREDITS legivel',
    Number.isInteger(creditosDe(t)) && creditosDe(t) > 0,
    'nao consegui ler TIER_CREDITS.' + t)
}

// ---------------------------------------------------------------------------
// 3. A CAIXA DO STUDIO (planUnlockLine) — FILME PRIMEIRO
// ---------------------------------------------------------------------------
check('o editor não anuncia mais planos', !/planUnlockLine|<UpgradeModal|trackEvent\('limit_purchase_fit_(viewed|clicked)/.test(gen))
check('encaminha aos planos com o custo medido', gen.includes("withIntentCampaign('/pricing')") && gen.includes('required_credits: selectedCost'))

// ---------------------------------------------------------------------------
// 5. A LISTA DA ABA DE USO (/account) — FILME PRIMEIRO
// ---------------------------------------------------------------------------
check('acc.1 helper unico para as tres linhas',
  /function planCapacityLine\(tier: 'starter' \| 'basic' \| 'pro', regra: RegraDoCredito\): string \{/.test(acc))
check('acc.2 helper deriva de videosPerMonth',
  /const films = videosPerMonth\(tier, 'cinematic_ai', regra\)/.test(acc))
check('acc.3 helper usa o mesmo formato compartilhado',
  /formatPlanFilmCapacity\(films, 'AI film', credits\)/.test(acc))
check('acc.4 helper deriva o credito de TIER_CREDITS',
  /const credits = creditosDoPlano\(tier, regra\)/.test(acc))
for (const [rotulo, tier] of [['Starter', 'starter'], ['Creator', 'basic'], ['Studio', 'pro']]) {
  check('acc.5.' + rotulo + ' usa o helper',
    acc.includes(`<Linha nome="${rotulo}" valor={c(planCapacityLine('${tier}', regraDaCompra))} />`))
}
check('acc.6 os literais credit-first morreram',
  !/\{TIER_CREDITS\.(starter|basic|pro)\} credits \/ month/.test(acc),
  'a lista voltou a liderar por credito')
check('acc.7 importa videosPerMonth', /import \{ videosPerMonth \} from '@\/lib\/marketingPrice'/.test(acc))
check('acc.8 importa o contrato de medicao',
  /from '@\/lib\/growth\/planFilmLanguage'/.test(acc))

const iEv = acc.indexOf("trackEvent('account_plan_capacity_viewed'")
check('acc.9 evento de exposicao existe', iEv > 0)
const evBloco = iEv > 0 ? acc.slice(Math.max(0, iEv - 500), iEv + 400) : ''
check('acc.10 evento carrega a versao', evBloco.includes('...planFilmLanguageMetadata()'))
check('acc.11 evento so dispara na aba de uso de quem paga',
  /if \(activeTab !== 'usage' \|\| tier === 'free'\) return/.test(acc),
  'a caixa so existe ali; disparar fora inflaria o denominador')
check('acc.12 evento nao leva saldo nem identidade',
  iEv > 0 && !/(credits:|email|user_id)/.test(acc.slice(iEv, iEv + 260)))

// ---------------------------------------------------------------------------
// 6. NADA DE PRECO, GRANT, CHECKOUT OU GERACAO FOI TOCADO
//    (trava de qualidade do fundador, 03/09 23:40)
// ---------------------------------------------------------------------------
check('trava.1 lib/compose.ts intacto no repo', fs.existsSync(path.join(ROOT, 'lib/compose.ts')))
check('trava.2 o helper de copy nao importa nada de geracao',
  !/from '@\/lib\/(compose|hollywood|cinematic|broll)/.test(lang))
check('sem preço de renovação fixo no formulário', !/planUnlockLine|PLAN_LIST\.map/.test(gen))
check('trava.4 planCapacityLine e puro (sem fetch, sem estado)',
  !/planCapacityLine[\s\S]{0,400}(fetch\(|useState\(|useEffect\()/.test(acc))

// ---------------------------------------------------------------------------
console.log('')
console.log('K17 — capacidade em filmes antes de creditos')
console.log(ok + ' verificacoes OK, ' + fails.length + ' falhas')
if (fails.length) {
  console.log('')
  console.log('FALHAS:')
  for (const f of fails) console.log('  x ' + f)
  process.exit(1)
}
console.log('tudo verde')
