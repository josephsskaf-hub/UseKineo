// KINEO-SISTEMA-DE-COMPRA-2026-09-08 — guardião do caminho de compra, elo por elo:
// entrada → carimbo → faixa → Generate → caixa ($1) → Stripe → webhook → créditos
// → filme → dia 8 → admin. "Cada falha é um cliente que a gente perde" (fundador).
import { semFilmeGratisComeca0211 } from './test-support/desfaz-filme-gratis-comeca-0211.mjs' // KINEO-FILME-GRATIS-COMECA-0211 — [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]: a camada mais nova (GenerateClient: o clique do filme grátis começa o filme) sai primeiro, pelo recibo exato
import { semK4NarracaoCabe0111 } from './test-support/desfaz-k4-narracao-cabe-0111.mjs' // KINEO-K4-NARRACAO-CABE-0111 [TRAVA 8.2 — vai do fundador 02/11 "vai 16"] — a camada mais nova (GenerateClient: selo honesto do filme grátis) sai antes da do sem-início-automático
import { semSemInicioAutomatico0211, SEM_INICIO_AUTOMATICO_0211 } from './test-support/desfaz-sem-inicio-automatico-0211.mjs' // KINEO-SEM-INICIO-AUTOMATICO-0211 — [TRAVA 8.2 — aval permanente do fundador (proteção do cliente) 02/11]: a camada mais nova (02/11: o resume não dispara mais sozinho) sai primeiro, pelo recibo exato
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
// KINEO-H3MAX-2026-10-13 — reancorado com motivo: a entrada do MiniMax H3 Max ([TRAVA 8.2 — vai do fundador 13/10 'vai H3 Max'])
// acrescentou SÓ linhas marcadas às rotas travadas e trocou de propósito linhas da base (o H3 Max ao lado do H3 em listas, ternários e
// frases). desfazH3max devolve, em memória, o arquivo sem essa entrada (pares exatos em scripts/test-support/h3max-2026-10-13-trocas.json;
// par que não casa = texto intocado = vermelho); linhasTrocadasH3max lista as linhas da base trocadas. Fora disso, o byte a byte de sempre.
import { desfazH3max } from './test-support/desfaz-h3max-2026-10-13.mjs'
import { semMuroPrimeiroFilme0311 } from './test-support/desfaz-muro-primeiro-filme-0311.mjs' // KINEO-MURO-PRIMEIRO-FILME-0311 — [TRAVA 8.2 — "vai" do fundador 03/11]: a camada mais nova (o 1º filme nunca recusa) sai primeiro, pelo recibo exato

import { semRetiradaH3DasTelas1112 } from './test-support/desfaz-sem-h3-telas-1112.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(RAIZ, p), 'utf8')
const rd = (p) => semSemInicioAutomatico0211(semK4NarracaoCabe0111(semFilmeGratisComeca0211(semMuroPrimeiroFilme0311(semRetiradaH3DasTelas1112(read(p), p), p).replace(/\r\n/g, '\n'), p), p), p)
let ok = 0
const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }

// As três provas históricas usam os arquivos das revisões exatas.
// As verificações do comportamento em uso leem o GenerateClient vigente.
const client = 'app/(dashboard)/generate/GenerateClient.tsx'
const route = 'app/api/generate-video-cinematic/route.ts'
const at = (rev, file) => execFileSync('git', ['show', rev + ':' + file], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).replace(/\r\n/g, '\n')
const gc = read(client).replace(/\r\n/g, '\n')
const retirado = semRetiradaH3DasTelas1112(at('54b175b7c89de91c2c1296f9e99300dacb96b224', client), client)
checa('o recibo de 11/12 recompõe a base usada em seu diff', retirado === at('2b441adbb33915a196936e5ffb8ff3358ecac67e', client))
const antigo = at(SEM_INICIO_AUTOMATICO_0211.base, client)
checa('a volta anterior a 02/11 confere com o recibo', createHash('sha256').update(antigo).digest('hex') === SEM_INICIO_AUTOMATICO_0211.scope[client].beforeSha256)
const oferta = read('lib/checkoutPricing.ts')
checa('porta de US$ 1 permanece desligada, grant histórico preservado', oferta.includes('export const CARD_TRIAL_LIVE = false') && oferta.includes('export const CARD_TRIAL_GRANT_CREDITS = 80'))
const comp = rd('app/api/compose/route.ts')
const ban = rd('components/CardEntryBanner.tsx')
const lay = rd('app/(dashboard)/layout.tsx')
const rt = rd('lib/reverseTrial.ts')
const co = rd('app/api/stripe/checkout/route.ts')
const wh = rd('app/api/stripe/webhook/route.ts')
const sp = rd('app/checkout/success/page.tsx')
const ent = rd('lib/growth/checkoutSuccessEntitlement.ts')

console.log('== 1. entrada e carimbo ==')
checa('sob CARD_ENTRY_ONLY, conta nova nasce card_required e o carimbo é idempotente', /update\(\{ trial_status: CARD_ENTRY_TRIAL_STATUS, \.\.\.marcaDaRegra \}\)\s*\.eq\('id', args\.userId\)\s*\.is\('trial_status', null\)/.test(rt))
checa('callback chama a ativação (todo cadastro OAuth/e-mail passa por aqui)', /maybeActivateReverseTrial\(\{/.test(rd('app/auth/callback/route.ts')))
checa('faixa aparece para card_required E para conta sem carimbo com 0 crédito', /status === CARD_ENTRY_TRIAL_STATUS \|\| semCarimboMasSemCredito/.test(ban) && /const semCarimboMasSemCredito = status === null && credits === 0/.test(ban))
checa('faixa falha fechada quando o saldo não foi lido (null)', /credits = null,/.test(ban) && /status === null && credits === 0/.test(ban))
checa('layout passa o saldo para a faixa', /<CardEntryBanner[\s\S]{0,400}credits=\{typeof \(profile as \{ video_credits\?: number \| null \} \| null\)\?\.video_credits === 'number'/.test(lay))

console.log('== 2. Generate cai no caixa, nunca numa mensagem ==')
checa('guarda de crédito conhece a versão B (fast incluído)', /if \(CARD_ENTRY_ONLY && !hasPaid && credits !== null && credits <= 0\) return true/.test(gc))
const iGuard = gc.indexOf('if (CARD_ENTRY_ONLY && !hasPaid && credits !== null && credits <= 0) return true')
const iFast = gc.indexOf("if (mode === 'fast') return false")
checa('a guarda nova vem ANTES da isenção do fast', iGuard > 0 && iFast > iGuard)
const generateGuard = gc.slice(gc.indexOf('function handleGenerateGuarded('), gc.indexOf('function handleInlineFirstVideo()'))
checa('handleGenerateGuarded abre o modal quando outOfCredits(), antes de gerar', /if \(outOfCredits\(\)\) \{\s*openOutOfCreditsModal\(\)\s*return\s*\}/.test(generateGuard) && generateGuard.indexOf('openOutOfCreditsModal()') < generateGuard.indexOf('handleGenerate()'))
checa('quem ja pagou aguarda a sincronizacao do saldo antes de outra parede', /if \(wallV1PackSyncing\) \{[\s\S]*?return\s*\}/.test(generateGuard) && generateGuard.indexOf('if (wallV1PackSyncing)') < generateGuard.indexOf('if (outOfCredits())'))
checa('402 do Fast com outOfCredits abre o caixa (backstop)', /if \(data\?\.outOfCredits === true\) openOutOfCreditsModal\('credits'\)/.test(gc))
checa('o modal NÃO oferece "primeiro filme grátis" sob a versão B', /firstFilmFree=\{!CARD_ENTRY_ONLY && firstFilmFreeAvailable\}/.test(gc))
checa('o modal carrega a porta de $1 (UpgradeModalTrialDoor)', /<UpgradeModalTrialDoor currency=\{currency\} region=\{region\} notPaidProven=\{notPaidProven\}/.test(gc))
checa('compose: a recusa é a porta (cardEntry + upgrade = checkout do $1)', /cardEntry: CARD_ENTRY_ONLY,/.test(comp) && /upgrade: CARD_ENTRY_ONLY \? CARD_ENTRY_CHECKOUT_PATH : '\/pricing',/.test(comp))
checa('compose: recusa vem com outOfCredits: true', /outOfCredits: true,\n\s*\/\/ KINEO-SISTEMA-DE-COMPRA/.test(comp))

console.log('== 3. o caixa ==')
checa('trial só com trial=1 no Creator mensal', /let wantsTrial = CARD_TRIAL_ENABLED && req\.nextUrl\.searchParams\.get\('trial'\) === '1' && tier === TRIAL_TIER/.test(co))
checa('quem já pagou não ganha o $1 (cai no preço cheio, sem erro)', /if \(wantsTrial && \(profile as \{ has_paid\?: boolean \| null \} \| null\)\?\.has_paid === true\) \{\n\s*wantsTrial = false/.test(co))
checa('$1 cobrado hoje (add_invoice_items) + 7 dias de trial', /trial_period_days: TRIAL_DAYS,/.test(co) && /unit_amount: (settlementAmountMinor\()?TRIAL_ENTRY_FEE_CENTS(, chargeCurrency\))?,/.test(co) && /const TRIAL_ENTRY_FEE_CENTS = 100/.test(co))
checa('sem cartão no fim do trial → cancela (nunca cobra às cegas)', /missing_payment_method: 'cancel'/.test(co))
checa('deslogado: checkout manda para /signup com redirect', /reason=checkout/.test(co))

console.log('== 4. o webhook ==')
checa('$1 concede 80 (CARD_TRIAL_GRANT_CREDITS)', /const creditsToGrant = isCardTrial \? CARD_TRIAL_GRANT_CREDITS : isTrial \? TRIAL_GRANT_CREDITS : firstMonthCredits/.test(wh))
// A marca de pagamento passou para a mesma transação que concede o plano e os créditos.
const sql = read('migrations_pending/2026-12-26_credito_por_segundo_2612.sql')
const grant = sql.slice(sql.indexOf('create or replace function public.grant_purchase_2612('), sql.indexOf('revoke all on function public.grant_purchase_2612('))
function compraConfirmada(webhook, corpo) {
  const i = webhook.indexOf("await supabase.rpc('grant_purchase_2612', {")
  const chamada = webhook.slice(i, webhook.indexOf('const feita = concessao', i))
  return i > 0 && webhook.includes('const expectedPlan = isTrial ? `${tier}_trial` : tier') &&
    chamada.includes('p_user: userId,') && chamada.includes('p_session: session.id,') &&
    chamada.includes('p_plan: expectedPlan,') && chamada.includes('p_credits: creditosNaRegra(creditsToGrant,') &&
    /update public\.profiles\s+set is_pro = true, plan = p_plan, stripe_customer_id = p_customer, stripe_subscription_id = p_subscription,\s+video_credits = coalesce\(video_credits, 0\) \+ p_credits, cinematic_tokens = p_tokens, has_paid = true\s+where id = p_user/.test(corpo)
}
checa('plano vira basic_trial e has_paid true na própria concessão', compraConfirmada(wh, grant))
checa('mutante: sem marcar pagamento a prova falha', !compraConfirmada(wh, grant.replace('has_paid = true', 'has_paid = false')))
checa('mutante: perder o sufixo _trial na chamada falha', !compraConfirmada(wh.replace('p_plan: expectedPlan,', 'p_plan: tier,'), grant))
checa('trial_status card_required vira converted', /\.in\('trial_status', \['active', 'expired', CARD_ENTRY_TRIAL_STATUS\]\)/.test(wh))
checa('payment_success marca card_trial', /card_trial: session\.metadata\?\.card_trial === '1',/.test(wh))
checa('dia 8: fatura concede o grant pela régua (renewalCreditsFor) e vira evento com trial_conversion', /const renewalCredits = cotaDaAssinatura\(renewalTier, subscription\.metadata, renewalCreditsFor(Invoice)?\(renewalTier, invoice\.amount_paid(, invoice\.currency)?\)/.test(wh) && /trial_conversion: previousPlanNormalized\.endsWith\('_trial'\),/.test(wh))

console.log('== 5. a volta ==')
checa('success só libera com has_paid true e plano pago (basic_trial incluso)', /if \(input\.hasPaid !== true\) return 'payment_pending'/.test(ent) && /SELF_SERVE_PAID_PLANS/.test(ent))
checa('basic_trial está na lista de planos do success', /basic_trial/.test(ent))
checa('antes de 02/11 a volta cai no Studio com a ideia e dispara uma vez', /destination = '\/studio\/create\?resume=card_entry'/.test(sp) && /resumeFiredRef\.current = true/.test(antigo))
const voltaHoje = gc.replace(/^\s*\/\/.*$/gm, '')
const restaurar = voltaHoje.slice(voltaHoje.indexOf("if (searchParams?.get('resume') !== 'card_entry') return"), voltaHoje.indexOf('function confirmarPedidoRestaurado()'))
checa('hoje restaura a ideia e aguarda o clique sem gastar', restaurar.includes('setPrompt(draft.prompt)') && restaurar.includes('setResumeAguardandoClique(draft.fresh)') && !/handleGenerate|removeItem\(|confirmarPedidoRestaurado\(/.test(restaurar) && !voltaHoje.includes('card_entry_resume_autostart') && voltaHoje.includes('onClick={() => confirmarPedidoRestaurado()}'))
checa('gate de motor: trial usa Kineo 1 + Seedance', /'seedance'\n\s*const engineGate = decideEngineGate/.test(desfazH3max('app/api/generate-video-cinematic/route.ts', at('6ec9b8744e4679e93774bdf2e68fe647342ccb80', route)))) // KINEO-H3MAX-2026-10-13 — reancorado: a linha do gateEngineKey ganhou o H3 Max (marcada)
checa('a rota atual passa o motor solicitado ao gate, Seedance por padrão', /const gateEngineKey = wantsS25 \? 's25' : wantsOmni \? 'omni' : wantsH3 \? 'h3' : wantsH3Max \? 'h3max' : wantsHollywood \? 'hollywood' : wantsKling \? 'kling' : wantsVeo \? 'veo' : 'seedance'\s*\/\/ KINEO-H3MAX-2026-10-13\s*const engineGate = decideEngineGate\(\{\s*engine: gateEngineKey,\s*plan: planVal,/.test(read(route)))

console.log(`\n  verificacoes: ${ok + falhas.length} · falhas: ${falhas.length}`)
if (falhas.length) { for (const f of falhas) console.log('  ✗ ' + f); process.exit(1) }
console.log('OK — contrato de código do cadastro ao dia 8, porta histórica de US$ 1 desligada')
