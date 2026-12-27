// KINEO-PLACAR-TRIAL-2026-09-08 — guardião: o $1 e o dia 8 existem no placar e no admin,
// e o trial nunca é contado como pagante/MRR antes de virar.
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const rd = (p) => readFileSync(join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')
let ok = 0
const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }

const wh = rd('app/api/stripe/webhook/route.ts')
const page = rd('app/admin/overview/page.tsx')
const route = rd('app/api/admin/overview/route.ts')

console.log('== o dinheiro ==')
checa('payment_success carrega card_trial (o $1 fica distinguível)', /card_trial: session\.metadata\?\.card_trial === '1',/.test(wh))
checa('fatura paga vira evento subscription_invoice_paid', /name: 'subscription_invoice_paid',/.test(wh))
checa('o evento diz se foi conversão de trial (plano anterior *_trial)', /trial_conversion: previousPlanNormalized\.endsWith\('_trial'\),/.test(wh))
checa('o evento carrega valor, moeda e créditos concedidos', /amount_paid: invoice\.amount_paid \?\? 0,/.test(wh) && /credits_granted: cotaNaConta,/.test(wh) && /cotaNaConta = creditosNaRegra\(renewalCredits, regraDaAssinatura, regraNaConta\)/.test(wh)) // KINEO-CREDITO-POR-SEGUNDO-2612 — a cota da assinatura, na unidade da conta
checa('o plano anterior é lido do perfil (select com plan)', /\.select\('id, stripe_customer_id, stripe_subscription_id, plan(, video_credits)?(, credit_rule)?'\)/.test(wh)) // KINEO-RENOVACAO-PRESERVA-CREDITO-COMPRADO-2026-09-25: o select passou a trazer o saldo
const iUpdate = wh.indexOf("            plan: renewalTier,")
const iEvent = wh.indexOf("name: 'subscription_invoice_paid'")
checa('o evento sai DEPOIS do perfil atualizado (nunca antes do dinheiro virar acesso)', iUpdate > 0 && iEvent > iUpdate)

console.log('== o admin ==')
checa('página: trial NÃO conta como pagante', /if \(isTrialPlan\(plan\)\) \{[\s\S]{0,400}trialsActive \+= 1[\s\S]{0,200}continue/.test(page))
// KINEO-MRR-PRECO-PAGO-2026-09-28 — reancorado: o número passou a ser a última fatura paga por assinante
// (régua única _shared/mrr); a Stripe continua lida na mesma rodada, como conferência no rótulo, e a tabela
// nunca é o valor do card. A intenção original ("MRR real, tabela é fallback rotulado") fica mais estrita.
checa('página: MRR real (última fatura paga), Stripe conferida na mesma rodada, tabela só no rótulo', /const \[stripeMrr, revenue\] = await Promise\.all\(\[stripeMrrUsd\(payingSubscriptionIds\), stripeNetRevenue\(\)\]\)/.test(page) /* KINEO-RECEITA-LIQUIDA-2026-09-21: MRR e receita líquida lidos da Stripe na mesma rodada */ && /value=\{fmtMoney\(m\.mrrPaidUsd\)\}/.test(page) && !/value=\{fmtMoney\(m\.mrrStripeUsd \?\? m\.mrrUsd\)\}/.test(page) && /const external = profiles\.filter\(\(p\) => !isInternalEmail\(p\.email\)\)/.test(page) &&
  /for \(const p of external\) \{[\s\S]{0,240}p\.plan_expires_at && !\(Date\.parse\(p\.plan_expires_at\) > now\)\)\) continue[\s\S]{0,450}continue\s*\}\s*activePaid\.push\(p\)/.test(page) &&
  /const paidMrr = paidMrrForProfiles\(activePaid, paidByUser\)/.test(page))
checa('página: KPI "Trials $1" separado', /label="Trials \$1"/.test(page))
checa('página: perfis trazem stripe_subscription_id', /'id, email, plan, plan_expires_at, created_at, utm_source, stripe_subscription_id, video_credits'/.test(page))
checa('rota JSON: trial separado do pagante', /if \(isTrialPlan\(plan\)\) \{ trialsActive \+= 1; trialPotentialMrrUsd \+= PLAN_PRICE_USD\[plan\] \?\? 0; continue \}/.test(route))
checa('rota JSON: devolve trialsActive', /trialsActive,/.test(route))

console.log('== tarefas 3 e 4 ==')
const gcl = rd('app/(dashboard)/generate/GenerateClient.tsx')
checa('a porta de $1 vira paywall_hit no cliente, não generation_stage_error', /if \(data\?\.cardEntry === true\) void trackEvent\('paywall_hit'/.test(gcl))
checa('painel Versão B no /admin/overview (por pessoa, hoje e 7 dias)', /title="Versão B — porta de \$1"/.test(page) && /export function funilVersaoB\(/.test(rd('lib/admin/versaoBFunnel.ts')))
checa('painel conta o $1 como pago só com card_trial (função da lib, importada pelo painel)', /case 'payment_success': if \(metaTrue\(m, 'card_trial'\)\) sets\.paid1\.add/.test(rd('lib/admin/versaoBFunnel.ts')) && /from '@\/lib\/admin\/versaoBFunnel'/.test(page))
checa('compra avulsa exclui o $1', /!metaTrue\(e\.metadata, 'card_trial'\)/.test(page))
checa('ao vivo: selo sub só para quem paga agora; trial tem selo próprio', /is_paid: isPayingPlan\(/.test(rd('app/api/admin/live/route.ts')) && /trial \$1<\/span>/.test(rd('components/LiveNowPanel.tsx')))

console.log(`\n  verificacoes: ${ok + falhas.length} · falhas: ${falhas.length}`)
if (falhas.length) { for (const f of falhas) console.log('  ✗ ' + f); process.exit(1) }
console.log('OK — o $1 e o dia 8 existem no placar; trial nunca é pagante antes de virar')
