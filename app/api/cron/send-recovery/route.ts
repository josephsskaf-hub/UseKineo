import { checkoutReminderAuthority } from '@/lib/lifecycle/checkoutReminderCutover2611'
import { CHECKOUT_REMINDER_24H_ENABLED } from '@/lib/lifecycle/checkoutReminder2611'
import { readAll } from '@/lib/supabase/readAll'
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js'
import { freshFetch } from '@/lib/lifecycle/freshFetch'
import { emailFooterHtml, emailFooterText, unsubscribeHeaders } from '@/lib/emailSuppression'
import { loadLifecycleSuppression, HOT_LEAD_SUPPRESSION_HOURS } from '@/lib/lifecycle/suppression'
import { recordEmailSend, recordResendResponse } from '@/lib/email/quota'
import { LIFECYCLE_SKIP_STAMP } from '@/lib/lifecycle/skipStamp'
import { PLANS } from '@/lib/pricing'
// sprint-assinaturas #3 (05/09) — o piso de crédito que compra UM filme na
// casa (Kineo 1 = 5cr). Importado, nunca digitado: se o preço do motor mais
// barato mudar, esta rota muda junto. Ver lib/lifecycle/videoReadyFooter.ts.
import { NEXT_VIDEO_MIN_CREDITS } from '@/lib/lifecycle/videoReadyFooter'
import { filmeNaCompra, menorFilme, type VendaDoFilme } from '@/lib/credits/filmeNaCompra2612' // KINEO-CREDITO-VITRINE-2612
import { regrasDoEmail } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-VITRINE-2612
import { regraDeQuemChega } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
// sprint-assinaturas #8 (05/09) — plano medido em FILMES COMO AQUELE e a porta
// do episodio 2. Os mesmos helpers do rodape de video pronto: nenhum numero e
// digitado nesta rota, e mudanca de preco/credito chega aqui sozinha.
import { filmNoun, filmPlanLine, filmsPerPlan, sanitizeFilmCost } from '@/lib/lifecycle/trialFilmPlans'
import { buildSeriesContinuationEmailUrl } from '@/lib/seriesContinuation'
// sprint-assinaturas #8-checkpoint (05/09) — O RELÓGIO DESTE JOB NÃO É DELE.
// Quando a linha de `checkout_abandoned` nasce é decidido inteiramente pelo
// `expires_at` da sessão Stripe, que mora em lib/growth/checkoutSessionWindow
// e JÁ MUDOU DUAS VEZES sem que ninguém revisse a copy daqui (ver o bloco
// KINEO-RECOVERY-RELOGIO-MEDIDO-2026-09-05 abaixo). Importado, nunca digitado:
// se a janela mudar de novo, o número que este arquivo reporta muda junto e o
// guardião scripts/test-recovery-clock-premise-2026-09-05.mjs fica VERMELHO
// para forçar a releitura das duas decisões de copy que dependem dele.
import { RECURRING_CHECKOUT_WINDOW_HOURS } from '@/lib/growth/checkoutSessionWindow'
// ═══ KINEO-ABANDONO-RAPIDO-1610 — este e-mail vira o SEGUNDO toque ═══════════════════════════════════════════════════
// O primeiro toque agora é a carta rápida (app/api/admin/send-checkout-hot-nudge, 30 min–6 h depois do clique, com o filme ou
// o filme grátis e a garantia). Este, que sai ~24 h depois (quando a sessão expira), continua para quem NÃO levou a
// rápida; para quem levou, só sai se a pessoa NÃO voltou ao site depois dela (nenhum evento de navegador com
// session_id). Quem voltou já reagiu ao primeiro toque: pula, com o sentinela de pulo. Leitura que falha = adia (sem
// carimbo). Não desliguei este e-mail porque ele é o ÚNICO da história com pagamento atribuído (1 em 121, auditoria de
// 08/10) e, medido em 16/10, 36 das 37 pessoas que o receberam depois da rápida não tinham voltado — é o 2º toque de
// quem não reagiu, não uma duplicata. Decisão pura em lib/lifecycle/abandonoRapido.ts (decidirSegundoToque24h).
import { CARTA_RAPIDA_EVENT, decidirSegundoToque24h, inicioDaBuscaDaCartaRapida, type SegundoToque } from '@/lib/lifecycle/abandonoRapido'

// send-recovery — Push #425
//
// Automated hot-lead recovery. checkout_abandoned rows appear when a Stripe
// session EXPIRES (~24h after the user walked away). Until now Joseph had to
// spot the lead in /admin and ask for a manual email — leads that abandoned
// overnight went cold. This cron runs every 2 hours and sends ONE personal
// founder-style email per lead (the EMAIL-HOT-LEAD.md template), from
// hello@usekineo.com, asking what got in the way.
//
// Guard rails:
//   - max 1 recovery email per user, ever (recovery_sent_at). Pagante e opt-out
//     sao REVERSIVEIS: pulam sem carimbar. Teste/sem e-mail levam o sentinela.
//   - skips users who already converted to a paid plan
//   - skips founder/test accounts (same rules as /admin's isTestEmail)
//   - only looks at sessions expired in the last 48h, so a fresh deploy
//     never blasts the historical backlog

export const dynamic = 'force-dynamic'
// ═══ KINEO-DATA-CACHE-2026-09-02 (sprint-assinaturas #17) ═══════════════════
// Rota SO-GET no Next 14.2: sem POST no modulo, o store nasce com
// revalidate=false, e `dynamic='force-dynamic'` NAO muda isso (so pula o proxy
// que marcaria a rota como dinamica). Resultado: todo GET do supabase-js (e da
// fal/Creatomate) com URL estavel ia para o Data Cache da Vercel PARA SEMPRE —
// a rota lia o banco como ele estava na PRIMEIRA vez que aquela URL foi pedida.
// Provado em producao 02/09: cron de resgate contando 1 tentativa com 3 no
// banco, marcador stranded_composed invisivel 13 min depois de gravado,
// "claim row missing" logo apos 23505 no MESMO id, e-mail de video pronto
// repetido 15 min depois (be9c6314). Esta linha e o unico interruptor que
// zera o revalidate ANTES do primeiro fetch. Nao remover.
export const fetchCache = 'force-no-store'
export const maxDuration = 60

const RESEND_API_KEY = process.env.RESEND_API_KEY ?? ''
const LIFECYCLE_EMAILS_ENABLED = process.env.KINEO_LIFECYCLE_EMAILS_ENABLED === 'true'
// Push #431 — Joseph's rule: lead-recovery/outreach goes out as the TEAM from
// hello@ (friendlier, commercial); support@ stays for support-only matters.
const FROM_EMAIL = 'Kineo Team <hello@usekineo.com>'
const PAID_PLANS = new Set(['starter', 'starter_trial', 'basic', 'basic_trial', 'pro', 'pro_trial', 'creator', 'creator_trial', 'studio', 'studio_trial', 'business']) // KINEO-BUSINESS-84-2026-10-09

// ═══ KINEO-RECOVERY-STARVATION-2026-08-13 — O LEAD MAIS QUENTE DA CASA ═══
// ═══ MORRIA DE FOME, CALADO, E O SILÊNCIO ERA O SINTOMA                 ═══
//
// MEDIDO hoje em produção (contas internas fora), 9 de 9 casos explicados e
// ZERO resíduo — toda linha presa tem colisão, e nenhuma colisão faltou:
//
//   7 pessoas · 9 linhas de `checkout_abandoned` com `recovery_sent_at IS NULL`
//   paradas de 29h a 137h. Todas: plan='free', email_opted_out=false,
//   has_paid=false, e-mail válido, não-teste. Ou seja: NENHUM dos desvios
//   legítimos deste arquivo se aplica a elas. São destinatários perfeitos que
//   simplesmente nunca receberam nada.
//
// A taxa de envio conta a história sozinha:
//   31/07 → 09/08 ....... ~97% das linhas recuperadas (13/13, 7/7, 5/5, 3/3…)
//   10/08 ............... 3 de 4
//   11/08 ............... 1 de 4
//   12/08 ............... 2 de 4
//   13/08 ............... 0 de 4
// O corte é 10/08 — exatamente quando os e-mails do trial entraram em volume
// (`d0_welcome` desde 08/08, `ending_soon` 09/08, `downgraded_loss` 11/08).
//
// A MECÂNICA, e por que ela DESTRÓI em vez de atrasar:
//   1. a linha só NASCE quando a sessão Stripe expira (~24h depois do clique);
//   2. a janela de elegibilidade era de 48h a partir daí;
//   3. qualquer um dos 9 jobs de ciclo de vida que mande e-mail nesse intervalo
//      cala este job por 24h (a supressão NÃO carimba — a linha "continua
//      elegível na próxima execução", que é verdade e é justamente a armadilha);
//   4. DUAS colisões cobrem as 48h, a janela fecha, e a linha nunca mais é
//      lida. Sem erro, sem carimbo, sem log. O lead morre em silêncio.
//
// E A COLISÃO É ANTICORRELAÇÃO DE DESENHO, NÃO AZAR — é isto que faz o defeito
// piorar conforme o produto melhora. Quem abandona checkout é, por definição,
// alguém ATIVO: acabou de receber um vídeo (`video_ready`), bateu no teto
// (`cap_hit`), está no meio do trial (`d0_welcome`/`ending_soon`) ou baixou sem
// postar (`post_nudge`). **A mesma atividade que leva a pessoa até o checkout é
// a que dispara o e-mail que cala a recuperação dela.** Foram exatamente esses
// seis os vencedores das 9 colisões medidas.
//
// DUAS MUDANÇAS, e nenhuma delas toca preço, oferta ou o texto do e-mail:
//
//  1. JANELA DE ELEGIBILIDADE 48h → 7 DIAS. Colisão passa a ADIAR em vez de
//     DESCARTAR. Esta sozinha resolve os 9 casos e é a que importa: a janela de
//     48h era estreita demais para um job que pode ser calado por 24h de cada
//     vez. O comentário original justificava as 48h com "a fresh deploy never
//     blasts the historical backlog" — a proteção real contra isso é o teto por
//     execução abaixo, não a janela, porque o carimbo aqui é VITALÍCIO.
//
//  2. SUPRESSÃO DE 24h → 4h **SÓ PARA ESTE JOB**. Este é o único e-mail da casa
//     endereçado a quem abriu um checkout da Stripe com o cartão na mão; ele não
//     pode perder a vez para um "your video is ready". Encurtar é seguro AQUI e
//     em quase nenhum outro lugar, porque o carimbo deste job é vitalício (1 por
//     pessoa, para sempre): janela curta não gera repetição, no máximo dois
//     e-mails nossos no mesmo dia para alguém tentando comprar. As 4h preservam
//     inteira a razão de existir da supressão — não mandar dois e-mails com
//     minutos de diferença. Os outros 11 chamadores continuam em 24h: o
//     parâmetro é opcional e o default não mudou.
//
// TETO POR EXECUÇÃO: a janela de 7 dias faz a PRIMEIRA execução após o deploy
// encontrar o represamento inteiro de uma vez (hoje: 7 pessoas). São todos leads
// legítimos e o carimbo é vitalício, então não há repetição possível — mas um
// job que pode mandar N e-mails de uma vez precisa de um N máximo escrito, e não
// de uma janela estreita fazendo esse papel por acidente. As linhas que sobram
// do teto ficam para a execução seguinte (2h depois), na ordem em que estão.
const RECOVERY_WINDOW_HOURS = 7 * 24
const MAX_EMAILS_PER_RUN = 25

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-RECOVERY-RELOGIO-MEDIDO-2026-09-05 — O "~24h" DESTE ARQUIVO ESTÁ
// CERTO HOJE, JÁ ESTEVE ERRADO, E A MEDIANA HISTÓRICA "PROVA" O CONTRÁRIO
// ═══════════════════════════════════════════════════════════════════════════
//
// A #8 abriu um pedido para corrigir o "~24h" porque o banco devolve mediana de
// 1,98h entre o `checkout_started` e o `expired_at`. A correção teria QUEBRADO
// uma decisão de copy correta. O intervalo é BIMODAL, e a mediana de todo o
// histórico é a média de dois regimes que nunca coexistiram (198 linhas com
// clique rastreável, medidas em produção em 05/09):
//
//   semana      n    mediana    modo ~2h   modo ~24h
//   20/07      13     24,00h        2         11
//   27/07      13     24,00h        0         13
//   03/08      29      1,97h       24          5
//   10/08      36      1,95h       35          1
//   17/08      52      1,95h       51          1
//   24/08      24      1,97h       21          3
//   31/08      31     23,95h        0         29
//
// O regime de ~2h começou em 03/08 e MORREU em 29/08. Quem mediu foi o
// commit KINEO-CHECKOUT-24H-2026-08-30 (app/api/stripe/checkout/route.ts): o
// timer de duas horas estava matando a página de pagamento de comprador VIVO
// no boundary exato, e a janela voltou para 24h de propósito — aceitando
// explicitamente ATRASAR este e-mail em vez de matar o checkout de quem estava
// pagando. Ou seja: o atraso é uma decisão tomada, não um defeito por achar.
//
// REGRA QUE FICA: o relógio deste job é propriedade de
// lib/growth/checkoutSessionWindow.ts, não deste arquivo. Nunca reescrever a
// copy do relógio a partir de uma mediana de janela longa — ela mistura
// regimes. Medir SEMPRE com corte na data da última mudança da janela, ou
// simplesmente ler RECURRING_CHECKOUT_WINDOW_HOURS, que é a verdade viva.

// ═══════════════════════════════════════════════════════════════════════════
// sprint-assinaturas #3 (05/09/2026) — O E-MAIL DE LEAD QUENTE TRATAVA
// "DESISTIU DE PAGAR" E "NUNCA VIU O PRODUTO" COMO A MESMA PESSOA
// ═══════════════════════════════════════════════════════════════════════════
//
// MEDIDO EM PRODUÇÃO (05/09, `checkout_abandoned` das últimas 48h, 15 linhas):
// SEIS delas — 40% — são de gente com ZERO filme concluído e os 25 créditos do
// trial INTACTOS. Não são compradores que travaram no cartão: são pessoas que
// nunca viram o produto funcionar uma única vez.
//
// A MECÂNICA, rastreada evento a evento (conta `garrrrrgamel…`, 04/09):
//   15:16:53.0  auth_callback_completed  destination_path=/api/stripe/checkout
//   15:16:53.4  trial_credits_granted    25 créditos
//   15:16:54.5  checkout_attempted       tier=pro
//   15:16:55.6  checkout_started         videos_ok=0, credits_intact=true
//   (24h depois) checkout_session_expired, unpaid
// A vida inteira dessa pessoa dentro da Kineo dura 2,6 SEGUNDOS. Ela clicou um
// plano deslogada, o callback a empurrou direto para uma página da Stripe de
// $23,20 e ela nunca soube que tinha acabado de ganhar 25 créditos. Três contas
// pós-marco entraram por esse caminho: 3 de 3 com 0 filmes, 0 pagamentos e
// nenhuma volta. É a coorte de MAIOR intenção de compra do funil inteiro —
// a única que apertou um plano — e converte 0%.
//
// O QUE O E-MAIL DIZIA A ELAS. A abertura é "did something get in the way? A
// payment issue, a question about the plans?" e a primeira bala é "We accept
// card, Link, Google Pay and Apple Pay". Para quem nunca fez um filme, isso
// responde uma pergunta que a pessoa não fez. O saldo real aparecia — mas como
// TERCEIRA bala de quatro, depois do PayPal, e sem um único link para criar.
//
// O QUE MUDA. Um segundo ramo, e só para quem a rota PROVA estar nesse caso
// (0 filmes concluídos E saldo que compra um filme): o e-mail lidera com o que
// é verdade — o crédito já está na conta, não precisa de cartão — e leva UM
// link para o primeiro filme. A porta do plano continua no e-mail (regra K1 do
// ciclo: ninguém precisa de filme para comprar), só deixa de ser a manchete.
//
// FALHA ABERTA POR DESENHO: saldo desconhecido, contagem de filmes desconhecida
// (erro de query) ou qualquer filme concluído = a copy de hoje, byte a byte.
// Nada de preço, plano, oferta ou promessa nova; nenhum crédito é concedido.
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.usekineo.com'
/** Assunto histórico deste job. Continua sendo o de TODO mundo que já fez filme. */
const RECOVERY_SUBJECT = 'Quick question about your Kineo checkout'
/** utm_campaign do ramo novo — para o placar separar os dois textos. */
const FIRST_FILM_CAMPAIGN = 'checkout_recovery_first_film'
/** utm_campaign do ramo de quem JA fez filme (#8) — o placar separa os tres. */
const MADE_FILM_CAMPAIGN = 'checkout_recovery_made_film'

// ═══ KINEO-RECOVERY-WRONG-PLAN-2026-08-11 — O E-MAIL NOMEAVA UM PLANO QUE NÃO EXISTE ═══
//
// O DEFEITO (medido em produção, não deduzido). A tabela local acima mapeava
// `basic → 'Basic'` e `pro → 'Pro'`. Esses nomes NÃO existem no produto: a
// fonte canônica é `lib/pricing.PLANS`, e ela diz `basic → 'Creator'` e
// `pro → 'Studio'` — que é o que `/pricing`, `AccountClient` e `AutopilotClient`
// mostram. Uma quarta cópia à mão do mapa de planos divergiu das outras três.
//
// A COORTE ATINGIDA, contada em `checkout_abandoned` por tier
// (`recovery_sent_at > 2020-01-01`, que exclui o sentinela de pulo de 1970):
//
//     tier=starter   99 envios  → 'Starter'  ✅
//     tier=basic     71 envios  → 'Basic'    ❌ o produto chama Creator
//     tier=pro       35 envios  → 'Pro'      ❌ o produto chama Studio
//     tier=null      36 envios  → 'Pro'      ❌ inventava um plano do nada
//     tier=autopilot  3 envios  → 'Pro'      ❌ (não estava no mapa)
//     ─────────────────────────────────────────
//     145 de 244 = 59% nomeavam um plano que a pessoa nunca viu na tela.
//
// (⚠️ o agregado sem `group by` devolve 245 e a soma por tier devolve 244. Uma
// linha não aparece em nenhum balde. As duas revisões pegaram a divergência;
// **244 é o número usado aqui** porque é o que a decomposição sustenta. A linha
// órfã não muda a conclusão e não foi caçada — fica registrada em vez de
// arredondada, que é a regra desta casa sobre número em comentário.)
//
// POR QUE ISSO É CARO E NÃO COSMÉTICO: esta é a coorte mais quente do funil —
// gente que chegou até a página da Stripe. O e-mail chega dizendo "you got all
// the way to the Basic checkout" para quem clicou num botão escrito **Creator**
// a $24,90. No melhor caso é confuso; no pior lê como phishing ou como e-mail
// de outra empresa, no exato instante em que a pessoa decide se confia em nós
// com o cartão. 24 pessoas receberam este e-mail nos últimos 30 dias e
// **nenhuma comprou**.
//
// O `?? 'Pro'` era a parte pior: um tier ausente virava uma AFIRMAÇÃO sobre
// qual plano a pessoa tentou comprar. 36 envios. Agora tier desconhecido não
// nomeia plano nenhum — o e-mail fala de "your Kineo checkout" e manda para
// /pricing. Não saber é um estado legítimo; inventar não é.
//
// A CORREÇÃO É NÃO TER MAPA NOVO: `planNameFor()` deriva de `PLANS`, a mesma
// constante que a UI usa. Um mapa à mão consertaria hoje e divergiria de novo
// no próximo repricing. (Honestidade sobre o alcance: a revisão adversarial
// mostrou que há OUTRAS cópias à mão de nome de plano no repo —
// `checkout/resume`, `checkout/cancelled`, `_shared/mrr`, `PricingClient`,
// `StructuredData`. Este commit conserta ESTE arquivo; a consolidação das
// demais não foi feita e não deve ser lida como feita.)
//
// Dois detalhes que a revisão adversarial cobrou e que não são paranoia:
//   · `hasOwnProperty` — sem ele, `tier='constructor'` acha `Object` na cadeia
//     de protótipo e o e-mail diria "the **Object** checkout". Hoje inalcançável
//     (o tier vem da nossa própria metadata), mas o repo já usa esse guarda em
//     `checkoutPricing.isBulkPackId` e ele custa uma linha.
//   · aliases — o mapa removido também entendia `creator` e `studio`. `PLANS` é
//     chaveado por `basic`/`pro`, então sem a normalização uma linha legada com
//     `tier='creator'` PERDERIA o nome que hoje acerta. Hoje não existe nenhuma
//     (`select distinct tier` → starter, basic, pro, autopilot, null), mas a
//     regressão silenciosa custaria mais que o `Record` abaixo.
const TIER_ALIASES: Record<string, string> = { creator: 'basic', studio: 'pro' }

function planNameFor(tier: string | null | undefined): string | null {
  const input = (tier ?? '').trim().toLowerCase()
  const raw = TIER_ALIASES[input] ?? input
  if (!raw || raw === 'free') return null
  if (!Object.prototype.hasOwnProperty.call(PLANS, raw)) return null
  return (PLANS as Record<string, { name?: string } | undefined>)[raw]?.name ?? null
}

function isTestEmail(email: string): boolean {
  const e = email.toLowerCase()
  return (
    e.startsWith('josephsskaf') ||
    e.startsWith('josephskaf') ||
    e.endsWith('@shortsforgeai.com') ||
    e.startsWith('test') ||
    e.includes('mailinator') ||
    e.startsWith('smoketest')
  )
}

// KINEO-CRON-FAILCLOSED-2026-07-27 — era `if (!cronSecret) return true`.
// Endpoint que dispara e-mail não fica público porque uma env sumiu. Padrão de
// referência: app/api/cron/autopilot-generate/route.ts:78.
function isAuthorized(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) return false
  const auth = req.headers.get('authorization')
  return auth === `Bearer ${cronSecret}`
}

// KINEO-UNSUBSCRIBE-2026-07-26 — recebe userId para o rodapé de descadastro.
// KINEO-ORDEM-2-2026-08-02 — PayPal no momento do decline: ~40% dos pagamentos
// da história são "malsucedido" (decline de banco, Índia/Paquistão fortes).
// PayPal JÁ existe (rotas /api/paypal/*); o e-mail só precisava oferecer.
// O link exige login: usuário deslogado cai em /login?reason=checkout levando
// tier/billing até a mesma rota PayPal. O fluxo não depende de a pessoa achar o
// plano novamente em /pricing e usa o guard `resumed=1` contra loop de cookie.
const PAYPAL_TIERS = new Set(['starter', 'basic', 'pro'])
function paypalLink(tier: string): string {
  // KINEO-CREDITO-POR-SEGUNDO-2612 — o link diz a conta de créditos que esta carta mostra: o caixa do PayPal não tem página de confirmação e pede essa prova.
  const conta = regraDeQuemChega(Date.now()) === 'segundo' ? '&cr=segundo' : ''
  return PAYPAL_TIERS.has(tier)
    ? `https://www.usekineo.com/api/paypal/checkout?tier=${tier}${conta}&from=card_recovery`
    : 'https://www.usekineo.com/pricing'
}
// ═══ KINEO-RECOVERY-NO-MINT-LINK-2026-08-11 — O LINK DE CHECKOUT FOI CORTADO ═══
//
// ESTA SEÇÃO REGISTRA UMA MUDANÇA QUE EU ESCREVI E DEPOIS REMOVI. Fica escrita
// porque o próximo a olhar este arquivo vai ter a mesma ideia, e ela tem uma
// armadilha de PREÇO que não é visível daqui.
//
// A ideia: o e-mail vai para quem chegou na página da Stripe e não terminou, e
// o único link clicável dele é o do PayPal. Um link de "retomar seu checkout"
// parece a melhoria mais óbvia do arquivo inteiro.
//
// A ARMADILHA, medida nas duas revisões adversariais desta sprint:
// `https://…/api/stripe/checkout?tier=X` **não reproduz o preço do botão**. O
// primeiro mês com desconto é decidido pelo QUERY PARAM `intro=1`
// (`app/api/stripe/checkout/route.ts` → `searchParams.get('intro') === '1'`), e
// TODO botão real do produto anexa `&intro=1` (PricingClient, PricingCards,
// KineoLanding, ExitIntentOffer, TrialActiveBanner, TrialDowngradeModal,
// HistoryClient, MyVideosClient). Sem o param:
//
//     starter  → botão $4,90 no 1º mês   ·  link do e-mail $9,90   (2,0×)
//     basic    → botão $9,90 no 1º mês   ·  link do e-mail $24,90  (2,5×)
//
// São 170 dos 244 envios da história. Um e-mail que diz "pick up where you left
// off" e cobra 2,5× o que a pessoa viu é pior que não mandar link nenhum — e é
// exatamente o erro que `app/api/stripe/checkout/resume/route.ts` já se recusa a
// cometer ("hide recovery rather than ever substituting a full-price Creator
// checkout").
//
// POR QUE NEM COM `&intro=1` EU LIGUEI ISSO AGORA — a segunda razão, que é a que
// decide: **`KINEO-CHECKOUT-TRIAGE-2026-07-25` já tirou os links diretos de
// `/api/stripe/checkout` deste exato tipo de e-mail**
// (`app/api/admin/send-abandon-recovery/route.ts`), porque scanners corporativos
// (Outlook Safe Links, Proofpoint, Mimecast) fazem GET em todo link de e-mail e
// `isSpeculativeRequest()` não os detecta — cada varredura MINTA uma sessão
// Stripe e suja `checkout_attempted`, que é justamente o funil usado como prova
// aqui. Reverter uma decisão datada dentro do fluxo de pagamento, sem QA do
// fluxo de pagamento, viola o guardrail explícito do fundador.
//
// O CAMINHO CERTO, quando houver QA: `/api/stripe/checkout/resume?go=1`, que
// resolve a sessão original por `latestAbandonedSessionId(userId)` e propaga
// `intro` e promo da sessão abandonada — não é rota de mint e não tem a
// armadilha de preço. Fica como decisão do fundador no relatório desta sprint,
// não como commit meu.

/**
 * ═══ KINEO-RECOVERY-FALSE-CREDITS-2026-08-11 — "30 free credits" ERA MENTIRA ═══
 *
 * A linha removida daqui afirmava, para TODA a coorte: *"Your account comes
 * with 30 free credits - so you can test the engine before paying anything."*
 *
 * Nenhuma conta tem 30 créditos. `PLANS.free.credits` é 3 e a concessão do
 * reverse trial é `TRIAL_GRANT_CREDITS = 40`. Os 30 são uma promessa aposentada
 * — o próprio comentário do arquivo já sabia disso ("its copy still references
 * a retired 30-credit promise") e concluía que o job estava "paused by
 * default". **Não estava.** O único guarda era `KINEO_LIFECYCLE_EMAILS_ENABLED`,
 * que é a flag do sistema INTEIRO de ciclo de vida e está ligada em produção
 * desde 23/07 (`trial_emails_log` prova: envios reais em 11/08). A pausa que
 * justificava conviver com a copy errada nunca existiu: 245 e-mails saíram.
 *
 * Custo específico deste número: a pessoa está decidindo se confia em nós com
 * o cartão. Ela clica, loga, e o saldo não é 30. O e-mail que existe para
 * recuperar a compra é o que dá a ela o primeiro motivo documentado para não
 * comprar.
 *
 * A CORREÇÃO NÃO É TROCAR 30 POR OUTRO LITERAL — seria o mesmo defeito com
 * outro número, e envelheceria no próximo repricing. Passa a afirmar o SALDO
 * REAL daquela pessoa, lido no mesmo SELECT que já busca o perfil, e **só
 * quando ele é maior que zero**. Saldo 0 (trial rebaixado, créditos revogados)
 * → a linha some. O e-mail se cala em vez de mentir, que é a regra desta casa.
 *
 * ⚠️ MINHA 1ª VERSÃO DESTA FUNÇÃO FOI REPROVADA NAS DUAS REVISÕES, e a frase
 * derrubada fica citada porque o erro é sutil e convidativo. Ela era:
 * *"…nothing expires because you didn't finish checkout"*.
 *
 * **A causalidade está exatamente invertida.** `maybeActivateReverseTrial`
 * escreve `video_credits = saldo + TRIAL_GRANT_CREDITS`, ou seja, os 40
 * créditos do trial MORAM nesta mesma coluna; e um trial ativo tem
 * `plan='free'`, então ele NÃO cai no filtro de pagante e recebe este e-mail.
 * `downgradeExpiredTrial` revoga `min(saldo, granted − used)` no cron horário —
 * isto é, os créditos são revogados **porque** a pessoa não assinou, e
 * sobrevivem **se** ela assina (o webhook carimba `converted`, que é terminal e
 * sai da coorte do downgrade). A frase afirmava o oposto literal da regra do
 * sistema, e ainda por cima dizia "sem pressa" ao lead mais quente do funil.
 *
 * A versão que ficou não afirma NADA sobre expiração — nem que expira, nem que
 * não. Afirmar que expira exigiria ler `trial_ends_at` e acertar o fuso e a
 * borda do cron para não prometer um prazo errado; afirmar que não expira é
 * falso. Entre as duas, o silêncio é a única frase verdadeira para as duas
 * coortes (trial e free) com o dado que este SELECT já tem.
 */
function creditsLine(balance: number | null): string | null {
  if (balance === null || !Number.isFinite(balance) || balance <= 0) return null
  const n = Math.floor(balance)
  return `- You still have ${n} credit${n === 1 ? '' : 's'} sitting in your account right now`
}

function buildEmail(plan: string | null, tier: string | null, userId: string, balance: number | null) {
  // Plano desconhecido não vira "Pro": vira ausência de plano na frase.
  const opening = plan
    ? `We noticed you got all the way to the ${plan} checkout but didn't finish signing up.`
    : `We noticed you got all the way to the checkout but didn't finish signing up.`
  const bullets = [
    '- We accept card, Link, Google Pay and Apple Pay',
    `- Card didn't go through? You can pay with PayPal instead: ${paypalLink((tier ?? '').trim().toLowerCase())}`,
    creditsLine(balance),
    // KINEO-RECOVERY-NO-DISCOUNT-2026-08-11 — a linha anterior era *"If the
    // price was the issue, reply and tell us. We'd rather make you a deal than
    // lose you"*: uma PROMESSA de desconto, feita por um job que não tem
    // desconto nenhum para dar. Convidar o MOTIVO não queima o preço; prometer
    // o abatimento ensina a coorte inteira a esperar por ele.
    //
    // ⚠️ E A POLÍTICA AQUI NÃO É TÃO LIMPA QUANTO EU ESCREVI NA 1ª VERSÃO — a
    // revisão adversarial derrubou a frase "esta pessoa está em D0/D1 e não
    // recebe desconto". Duas correções, ambas medidas:
    //   · O RELÓGIO: a linha de `checkout_abandoned` só nasce quando a sessão
    //     Stripe EXPIRA (hoje ~24h — RECURRING_CHECKOUT_WINDOW_HOURS) e a
    //     janela deste job é de 7 dias. O e-mail chega em D1–D3, não em D0/D1.
    //     ⚠️ Esta frase é VERDADE HOJE e JÁ FOI MENTIRA — ver o bloco
    //     KINEO-RECOVERY-RELOGIO-MEDIDO-2026-09-05 no topo do arquivo antes de
    //     reescrevê-la a partir de uma mediana histórica.
    //   · A COLISÃO, que importa mais: a MESMA coorte recebe todo dia às 10:00Z
    //     o `/api/admin/send-abandon-recovery` (via cron `send-reminders`), com
    //     o assunto **"Still thinking it over? First month $4.90"** — um
    //     desconto real de 50% no Starter. Ou seja, esta linha pede à pessoa
    //     que proponha um número no mesmo dia em que o e-mail vizinho já lhe
    //     ofereceu $4,90. Quem responder "$5" está negociando um preço que já
    //     ganhou. NÃO é violação da regra do COMEBACK50 (que é do D5/D10
    //     pós-trial, outro funil), mas é uma sobreposição de ofertas que
    //     ninguém desenhou. Vai como decisão do fundador no relatório — mexer
    //     em qual e-mail carrega qual oferta é mudança de política de preço, e
    //     política de preço é gate dele, não meu.
    '- If the price was the issue, reply and tell us which number would have worked',
  ].filter((l): l is string => l !== null)

  const text = `Hey,

This is the Kineo team.

${opening} No pressure at all - we just wanted to ask: did something get in the way? A payment issue, a question about the plans, a feature you were looking for?

Whatever it was, we'd like to fix it. A few things that might help:

${bullets.join('\n')}

Just hit reply and tell us what would make Kineo a yes for you. A real person reads and answers every message.

Kineo Team
usekineo.com`

  return { subject: RECOVERY_SUBJECT, text: `${text}${emailFooterText(userId)}`, html: plainHtml(text, userId) }
}

/**
 * Deliberately plain HTML — it must read like a person, not a campaign.
 * URLs viram <a> porque clientes de e-mail NÃO auto-linkam texto em HTML —
 * e o link do PayPal só cumpre a Ordem 2 se for clicável.
 *
 * sprint-assinaturas #3 (05/09) — extraído de `buildEmail` sem uma vírgula de
 * mudança, para o ramo do primeiro filme herdar exatamente a mesma aparência.
 */
function plainHtml(text: string, userId: string): string {
  const linkify = (line: string) =>
    line.replace(/https?:\/\/[^\s]+/g, (u) => `<a href="${u}" style="color:#111;">${u}</a>`)
  return (
    text
      .split('\n')
      .map((line) => (line.trim() === '' ? '<br/>' : `<p style="margin:0 0 2px;font-family:Arial,sans-serif;font-size:14px;color:#111;line-height:1.55;">${linkify(line)}</p>`))
      .join('') + emailFooterHtml(userId)
  )
}

// O default preserva os dois chamadores do #3 sem tocar num caractere deles.
function campaignUrl(path: string, campaign: string = FIRST_FILM_CAMPAIGN): string {
  return `${APP_URL.replace(/\/+$/, '')}${path}?utm_source=lifecycle&utm_medium=email&utm_campaign=${campaign}`
}

/**
 * sprint-assinaturas #3 (05/09) — o ramo de quem chegou ao checkout ANTES do
 * primeiro filme, com o crédito do trial intacto. Ver o bloco no topo.
 *
 * Regras que este texto cumpre, e que uma revisão futura não deve afrouxar:
 *  · não inventa número: `balance` é o saldo lido em `profiles.video_credits`;
 *  · não promete desconto, cupom nem crédito novo (nada é concedido aqui);
 *  · não bloqueia a compra — a porta do plano e o PayPal continuam no corpo,
 *    só deixam de ser a manchete (regra K1 do ciclo de 05/09);
 *  · a promessa dos 3 minutos é a copy aprovada da casa (CLAUDE.md, modelo do
 *    pacote de publicação), não uma invenção deste arquivo.
 */
function buildFirstFilmEmail(plan: string | null, tier: string | null, userId: string, balance: number) {
  const n = Math.floor(balance)
  const credits = `${n} credit${n === 1 ? '' : 's'}`
  const checkoutPhrase = plan ? `the ${plan} checkout` : 'the checkout'
  const text = `Hey,

This is the Kineo team.

You got as far as ${checkoutPhrase}, but your account hasn't made a video yet - so you'd be paying for something you have never seen. Let's do that in the right order.

You already have ${credits} in your account, and that is enough for your first film. No card needed:

${campaignUrl('/studio/create')}

It takes about 3 minutes: you type an idea, Kineo directs it, narrates it and edits a vertical Short, and the MP4 is yours to download.

If you would rather just finish what you started, the plan is still waiting:

- ${campaignUrl('/pricing')}
- Card didn't go through? You can pay with PayPal instead: ${paypalLink((tier ?? '').trim().toLowerCase())}

Either way, hit reply and tell us what you were hoping Kineo would do for you. A real person reads and answers every message.

Kineo Team
usekineo.com`

  return {
    subject: `Your ${credits} are still here - make the film first`,
    text: `${text}${emailFooterText(userId)}`,
    html: plainHtml(text, userId),
  }
}

/**
 * sprint-assinaturas #8 (05/09) — O FILME QUE A PESSOA JÁ FEZ NUNCA APARECIA
 * NO ÚNICO E-MAIL QUE O LEAD MAIS QUENTE DA CASA RECEBE.
 *
 * MEDIDO (05/09, contas externas, 21 dias): 84 pessoas abriram o checkout, 5
 * pagaram. Das 79 que não pagaram, 78 viraram linha de `checkout_abandoned` e
 * 78 receberam este e-mail — mediana de 6,6h depois do clique, a mais rápida
 * em 2,0h. Ou seja: o alcance NÃO é o problema deste job, e a hipótese de
 * "chegar em 30 min" do cardápio foi derrubada pelo dado antes de virar código.
 *
 * O que 51 dessas 79 pessoas têm e o e-mail nunca mencionou: **um filme
 * concluído, com título, feito por elas**. 49 das 51 têm `videos.title`
 * preenchido. O texto que elas recebiam perguntava sobre atrito de PAGAMENTO
 * ("did something get in the way? A payment issue…") — a pergunta certa para
 * quem travou no cartão, e a pergunta errada para quem já viu o produto
 * funcionar e está pesando o VALOR.
 *
 * E isso contraria a regra que o fundador fixou em 02/09, depois do winback-25
 * (25 créditos para 95 pessoas, ZERO cliques em 24h): **a isca é o FILME
 * PRONTO sobre o tema que a pessoa já fez**, não crédito e não desconto.
 *
 * O QUE ESTE RAMO FAZ, e o que ele deliberadamente NÃO faz:
 *  · nomeia o filme que a pessoa fez (título saneado, ver `safeFilmTitle`) e
 *    quantos ela já tem — dado lido, nunca afirmado de cabeça;
 *  · oferece o episódio 2 do MESMO tema em um clique
 *    (`buildSeriesContinuationEmailUrl`), a peça mais eficiente da casa;
 *  · mede o plano em FILMES COMO AQUELE (`filmsPerPlan`, o mesmo helper do
 *    rodapé de vídeo pronto) — zero número digitado aqui;
 *  · NÃO promete desconto, cupom nem crédito novo; nada é concedido;
 *  · NÃO bloqueia a compra: a porta do plano e o PayPal seguem no corpo
 *    (regra K1 do ciclo de 05/09 — o 2º episódio não é pré-requisito de compra);
 *  · NÃO linka `/v/<id>`: `CUSTOMER_VIDEO_PUBLIC_SURFACE_ENABLED` é `false`
 *    desde a contenção de privacidade de 27/08, então TODA página pública de
 *    vídeo é 404 hoje. Mandar o lead mais quente da casa para um 404 seria pior
 *    que o e-mail de hoje. O filme é NOMEADO, não linkado.
 *
 * FALHA ABERTA em todos os eixos: sem título utilizável, sem contagem, ou erro
 * de consulta → a copy histórica, intacta.
 */

/** O que a rota precisa saber do último filme concluído da pessoa. */
interface LatestFilm {
  /** Total de filmes concluídos da conta (não só o último). */
  count: number
  title: string | null
  topic: string | null
  /** Créditos gastos no último filme — base de `filmsPerPlan`. */
  cost: number | null
  durationSeconds: number | null
  /** KINEO-CREDITO-VITRINE-2612 — o motor, e o mesmo filme no plano à venda. */
  quality?: string | null
  venda?: VendaDoFilme
}

/**
 * Título do filme pronto para entrar no corpo do e-mail.
 *
 * POR QUE SANEAR EM VEZ DE CONFIAR: `plainHtml()` NÃO escapa nada — ele
 * interpola o texto direto no `<p>`. Isso sempre foi seguro porque todo texto
 * deste arquivo é escrito pela casa. Este é o primeiro pedaço de conteúdo do
 * CLIENTE a entrar naquele HTML, e um título com `<` abriria uma tag dentro do
 * e-mail. Removemos os caracteres que abrem marcação em vez de entidificar,
 * porque a MESMA string vai para a versão texto puro — entidade viraria
 * `&lt;` na frente da pessoa.
 *
 * Também corta em 80 caracteres: o título vira assunto e corpo, e assunto longo
 * é truncado pelo cliente de e-mail no meio da frase.
 */
function safeFilmTitle(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>"`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) return null
  return cleaned.length > 80 ? `${cleaned.slice(0, 79).trimEnd()}…` : cleaned
}

/**
 * O e-mail de quem JÁ FEZ FILME. Ver o bloco acima para as regras que ele
 * cumpre e que uma revisão futura não deve afrouxar.
 */
function buildMadeFilmEmail(
  plan: string | null,
  tier: string | null,
  userId: string,
  balance: number | null,
  film: LatestFilm,
  title: string,
  // Sem anotacao de retorno: o tipo e inferido, como em buildFirstFilmEmail. A
  // anotacao tambem enganava o extrator de corpo do guardiao (a chave do tipo
  // de retorno vinha antes da chave da funcao).
) {
  const checkoutPhrase = plan ? `the ${plan} checkout` : 'the checkout'
  const noun = filmNoun(film.durationSeconds)

  // A semente do episódio 2 é o TEMA quando existe (é o que o compositor
  // entende), e o título como segunda opção. Nunca uma frase inventada aqui.
  const seed = (film.topic ?? '').trim() || title
  const episodeUrl = buildSeriesContinuationEmailUrl(APP_URL, seed, 'lifecycle_checkout_recovery_email', {
    utm_source: 'lifecycle',
    utm_medium: 'email',
    utm_campaign: MADE_FILM_CAMPAIGN,
  })

  const planRows = filmsPerPlan(sanitizeFilmCost(film.cost), film.venda)
  const planBlock =
    planRows && planRows.length > 0
      ? `Measured in films like that one, this is what the plans are:

${planRows.map((r) => `- ${filmPlanLine(r)}`).join('\n')}

${campaignUrl('/pricing', MADE_FILM_CAMPAIGN)}`
      : `The plans are here whenever you want them: ${campaignUrl('/pricing', MADE_FILM_CAMPAIGN)}`

  const made =
    film.count === 1
      ? `You already made a ${noun} with Kineo: "${title}".`
      : `You already made ${film.count} films with Kineo — the last one was "${title}".`

  const bullets = [
    '- We accept card, Link, Google Pay and Apple Pay',
    `- Card didn't go through? You can pay with PayPal instead: ${paypalLink((tier ?? '').trim().toLowerCase())}`,
    creditsLine(balance),
    '- If the price was the issue, reply and tell us which number would have worked',
  ].filter((l): l is string => l !== null)

  const text = `Hey,

This is the Kineo team.

You got as far as ${checkoutPhrase} but didn't finish. ${made}

So this isn't you deciding whether Kineo works — you have already watched it work, on your own idea.

If you want that story to keep going, episode 2 of the same one is already written and loaded. One click:

${episodeUrl}

${planBlock}

${bullets.join('\n')}

Hit reply and tell us what would make Kineo a yes for you. A real person reads and answers every message.

Kineo Team
usekineo.com`

  // O assunto carrega o título curto: é o que prova, na caixa de entrada, que
  // o e-mail é sobre O FILME DELA e não mais uma campanha.
  const subjectTitle = title.length > 42 ? `${title.slice(0, 41).trimEnd()}…` : title
  return {
    subject: `"${subjectTitle}" — about the checkout you didn't finish`,
    text: `${text}${emailFooterText(userId)}`,
    html: plainHtml(text, userId),
  }
}

/**
 * sprint-assinaturas #3 (05/09), ampliado no #8 (05/09) — o último filme
 * CONCLUÍDO da pessoa, mais a contagem total.
 *
 * UMA consulta faz os dois trabalhos: `count: 'exact'` devolve o total da
 * coorte inteira e `limit(1)` traz a linha mais nova. Continua sendo por
 * pessoa, e não um `.in(...)` sobre a coorte, pelo motivo do #3: o truncamento
 * silencioso de 1000 linhas do PostgREST derrubaria linhas, e derrubar linha
 * aqui transformaria "tem filme" em "não tem filme" — a direção que manda a
 * copy errada. Erro de query devolve `null` (desconhecido), e desconhecido cai
 * na copy de hoje.
 */
async function latestCompletedFilm(
  admin: SupabaseClient,
  userId: string,
): Promise<LatestFilm | null> {
  try {
    const { data, count, error } = await admin
      .from('videos')
      .select('title, topic, credits_used, duration_seconds, quality_mode', { count: 'exact' })
      .eq('user_id', userId)
      .eq('status', 'completed')
      .order('created_at', { ascending: false })
      .limit(1)
    if (error) {
      console.error(`[send-recovery] film lookup error for ${userId}:`, error.message)
      return null
    }
    if (typeof count !== 'number' || !Number.isFinite(count)) return null
    const row = (data ?? [])[0] as Record<string, unknown> | undefined
    const num = (v: unknown): number | null =>
      typeof v === 'number' && Number.isFinite(v) ? v : null
    return {
      count,
      title: typeof row?.title === 'string' ? row.title : null,
      topic: typeof row?.topic === 'string' ? row.topic : null,
      cost: num(row?.credits_used),
      durationSeconds: num(row?.duration_seconds),
      quality: typeof row?.quality_mode === 'string' ? row.quality_mode : null, // KINEO-CREDITO-VITRINE-2612
    }
  } catch (err) {
    console.error(`[send-recovery] film lookup threw for ${userId}:`, err)
    return null
  }
}

/**
 * KINEO-ABANDONO-RAPIDO-1610 — este e-mail é o segundo toque desta pessoa, ou ela já reagiu ao primeiro?
 * Duas leituras POR PESSOA (coorte de ~2/dia), ambas de existência (limit 1): a carta rápida deste abandono (desde
 * inicioDaBuscaDaCartaRapida) e, se houver, qualquer evento de navegador (session_id) depois dela. Erro = undefined =
 * 'adiar' (a decisão pura fecha a porta; a linha fica elegível para a próxima rodada).
 */
async function segundoToque(admin: SupabaseClient, userId: string, expiredAt: string | null): Promise<SegundoToque> {
  try {
    const desde = inicioDaBuscaDaCartaRapida(expiredAt, RECURRING_CHECKOUT_WINDOW_HOURS)
    if (!desde) return decidirSegundoToque24h({ cartaRapidaEm: undefined, voltou: undefined })
    const { data: cartas, error: cartaErr } = await admin
      .from('events').select('created_at')
      .eq('name', CARTA_RAPIDA_EVENT).eq('user_id', userId).gte('created_at', desde)
      .order('created_at', { ascending: false }).limit(1)
    if (cartaErr || !Array.isArray(cartas)) return decidirSegundoToque24h({ cartaRapidaEm: undefined, voltou: undefined })
    const cartaEm = typeof cartas[0]?.created_at === 'string' ? (cartas[0].created_at as string) : null
    if (!cartaEm) return decidirSegundoToque24h({ cartaRapidaEm: null, voltou: null })
    const { data: voltas, error: voltaErr } = await admin
      .from('events').select('id')
      .eq('user_id', userId).gt('created_at', cartaEm).not('session_id', 'is', null)
      .limit(1)
    if (voltaErr || !Array.isArray(voltas)) return decidirSegundoToque24h({ cartaRapidaEm: cartaEm, voltou: undefined })
    return decidirSegundoToque24h({ cartaRapidaEm: cartaEm, voltou: voltas.length > 0 })
  } catch {
    return decidirSegundoToque24h({ cartaRapidaEm: undefined, voltou: undefined })
  }
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  // ⚠️ KINEO-FALSE-PAUSE-2026-08-11 — O COMENTÁRIO ANTERIOR AFIRMAVA UMA PAUSA
  // QUE NUNCA EXISTIU, e por isso vai citado aqui em vez de apagado em
  // silêncio. Ele dizia: *"Paused by default: this sequence overlaps the
  // abandonment batch and its copy still references a retired 30-credit
  // promise. Re-enable only after … founder approval."*
  //
  // As duas metades eram verdadeiras e a conclusão era falsa. A copy REALMENTE
  // trazia a promessa aposentada de 30 créditos (corrigida agora, ver
  // KINEO-RECOVERY-FALSE-CREDITS). Mas "paused by default" descrevia um guarda
  // que não é deste job: `KINEO_LIFECYCLE_EMAILS_ENABLED` é a flag do sistema
  // INTEIRO de ciclo de vida, ligada em produção desde 23/07 — desligá-la para
  // pausar ESTE cron calaria também o welcome, o ending_soon e o aviso de
  // perda. Ou seja: a pausa nunca podia ser acionada sem derrubar o resto, e
  // não foi. **245 e-mails com a copy errada saíram enquanto o arquivo dizia
  // que estava pausado.**
  //
  // A LIÇÃO, que vale além deste arquivo: comentário não pausa nada. Um job que
  // precisa de pausa própria precisa de FLAG PRÓPRIA. Este aqui não precisa
  // mais — a copy foi corrigida —, então a flag compartilhada volta a ser
  // apenas o que sempre foi: o corta-tudo do ciclo de vida.
  if (!LIFECYCLE_EMAILS_ENABLED) {
    return NextResponse.json({ paused: true, sent: 0, reason: 'lifecycle_email_gate' })
  }
  if (!RESEND_API_KEY) {
    console.error('[send-recovery] RESEND_API_KEY not set')
    return NextResponse.json({ error: 'Email service not configured' }, { status: 500 })
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: 'Supabase service env missing' }, { status: 500 })
  }
  const admin = createAdminClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    // KINEO-LIFECYCLE-FRESH-READ-2026-08-05 — leitura de cron nunca vem de
    // cache. O reenvio triplo do send-cap-hit nasceu disso; este job lia pelo
    // mesmo caminho. Ver lib/lifecycle/freshFetch.ts.
    global: { fetch: freshFetch },
  })

  if (CHECKOUT_REMINDER_24H_ENABLED) {
    const { runCheckoutReminderBatch } = await import('@/lib/lifecycle/checkoutReminder2611Server')
    return NextResponse.json(await runCheckoutReminderBatch(admin, RESEND_API_KEY))
  }

  if (await checkoutReminderAuthority(admin) !== 'legacy') {
    return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })
  }

  // Sessions expired in the last RECOVERY_WINDOW_HOURS, never recovered.
  const since = new Date(Date.now() - RECOVERY_WINDOW_HOURS * 60 * 60 * 1000).toISOString()
  const { data: rows, error } = await readAll(() => admin
    .from('checkout_abandoned')
    .select('id, user_id, tier, expired_at')
    .is('recovery_sent_at', null)
    .gte('expired_at', since)
    .order('expired_at', { ascending: false }), { route: '/api/cron/send-recovery', table: 'checkout_abandoned' })

  if (error) {
    console.error('[send-recovery] query error:', error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // One candidate row per user (most recent abandonment wins).
  const byUser = new Map<string, { id: string; tier: string | null; expiredAt: string | null }>()
  for (const r of rows ?? []) {
    if (r.user_id && !byUser.has(r.user_id)) {
      byUser.set(r.user_id, { id: r.id, tier: r.tier, expiredAt: typeof r.expired_at === 'string' ? r.expired_at : null }) // KINEO-ABANDONO-RAPIDO-1610
    }
  }
  if (byUser.size === 0) {
    return NextResponse.json({ sent: 0, skipped: 0, total: 0 })
  }

  // Profiles: email + current plan (skip already-converted users).
  const userIds = [...byUser.keys()]
  const { data: profiles, error: profErr } = await readAll(() => admin
    .from('profiles')
    // KINEO-UNSUBSCRIBE-2026-07-26 — a coorte aqui nasce de checkout_abandoned,
    // não de uma query em profiles, então o opt-out entra no SELECT e é
    // filtrado no laço abaixo (junto com pagos/teste) para que a linha de
    // checkout_abandoned também seja marcada e nunca mais reconsiderada.
    // KINEO-RECOVERY-FALSE-CREDITS-2026-08-11 — `video_credits` entra aqui para
    // que a frase de crédito seja o saldo REAL da pessoa e não um literal.
    // Mesma leitura, mesma linha: zero query nova.
    .select('id, email, plan, email_opted_out, video_credits')
    .in('id', userIds), { route: '/api/cron/send-recovery', table: 'profiles' })
  if (profErr) {
    console.error('[send-recovery] profiles error:', profErr.message)
    return NextResponse.json({ error: profErr.message }, { status: 500 })
  }
  const profById = new Map((profiles ?? []).map((p) => [p.id, p]))

  // KINEO-LIFECYCLE-SUPPRESSION-2026-07-27 — trava cruzada de 24h entre os 4
  // jobs de ciclo de vida. Este é o job mais agressivo da casa (a cada 2h), e
  // era o único cujo carimbo mora fora de `profiles` — logo, o mais provável de
  // atropelar os outros. Falha FECHADA (ver lib/lifecycle/suppression.ts).
  // KINEO-RECOVERY-STARVATION-2026-08-13 — 4h em vez de 24h, SÓ aqui. Ver o
  // bloco no topo deste arquivo: carimbo vitalício + coorte que é sinal de
  // compra = o único job da casa que pode encurtar a janela sem risco de
  // repetição. Os outros 11 chamadores usam o default e não mudam.
  const suppression = await loadLifecycleSuppression(admin, userIds, HOT_LEAD_SUPPRESSION_HOURS)

  let sent = 0
  let skipped = 0
  let suppressed = 0
  // sprint-assinaturas #3 (05/09) — quantos dos enviados foram pelo ramo do
  // PRIMEIRO FILME. Sem este contador, a unica prova do ramo seria o log da
  // Vercel, que expira; o payload do cron e o que o placar consegue ler.
  let sentFirstFilm = 0
  // sprint-assinaturas #8 (05/09) — o mesmo motivo do contador acima, para o
  // ramo de quem JA fez filme. Sem ele, a unica prova de qual das TRES cartas
  // saiu seria o log da Vercel, que expira em dias.
  let sentMadeFilm = 0
  // Linhas elegíveis que ficaram para a próxima execução por causa do teto —
  // reportado para que "sent" menor que "total" nunca precise ser adivinhado.
  let deferredByCap = 0
  // KINEO-ABANDONO-RAPIDO-1610 — quem já reagiu à carta rápida (pula) e quem ficou para a próxima rodada por leitura falha.
  let skippedReturnedAfterFastLetter = 0
  let deferredSecondTouch = 0

  for (const [userId, cand] of byUser) {
    // Teto por execução. Vem ANTES de qualquer desvio para que um lote grande
    // não seja consumido por `continue`s e o teto vire letra morta: o que
    // interessa limitar é E-MAIL ENVIADO, e é `sent` que ele compara.
    if (sent >= MAX_EMAILS_PER_RUN) {
      deferredByCap++
      continue
    }
    // Suprimido = recebeu outro e-mail de ciclo de vida nas últimas 24h.
    // NÃO carimba `recovery_sent_at`: a linha continua elegível na próxima
    // execução, depois que a janela passar. Carimbar aqui seria descartar o
    // lead para sempre por causa de uma colisão de agenda.
    if (suppression.isSuppressed(userId)) {
      suppressed++
      continue
    }

    const prof = profById.get(userId)
    const email = prof?.email?.trim()
    const plan = (prof?.plan ?? 'free').toLowerCase()

    const optedOut = (prof as { email_opted_out?: boolean | null } | undefined)?.email_opted_out === true

    // Plano pago e opt-out são REVERSÍVEIS e o carimbo é VITALÍCIO: quem volta
    // ao free, ou quem se reinscreve, nasceria queimado para sempre. Só pula.
    if (email && !isTestEmail(email) && (PAID_PLANS.has(plan) || optedOut)) {
      skipped++
      continue
    }

    // Sem e-mail / conta de teste: irreversível → carimba para não reconsiderar
    // a linha, com o SENTINELA DE PULO, que a supressão de 24h ignora.
    // KINEO-SKIP-STAMP-2026-08-05.
    if (!email || isTestEmail(email)) {
      skipped++
      await admin
        .from('checkout_abandoned')
        .update({ recovery_sent_at: LIFECYCLE_SKIP_STAMP })
        .eq('user_id', userId)
        .is('recovery_sent_at', null)
      continue
    }

    // KINEO-ABANDONO-RAPIDO-1610 — segundo toque só para quem não reagiu à carta rápida. Ver o bloco no topo.
    const toque = await segundoToque(admin, userId, cand.expiredAt)
    if (toque === 'adiar') {
      deferredSecondTouch++
      continue
    }
    if (toque === 'pular_voltou') {
      skipped++
      skippedReturnedAfterFastLetter++
      await admin
        .from('checkout_abandoned')
        .update({ recovery_sent_at: LIFECYCLE_SKIP_STAMP })
        .eq('user_id', userId)
        .is('recovery_sent_at', null)
      continue
    }

    // Plano nomeado só quando ele É conhecido — ver KINEO-RECOVERY-WRONG-PLAN.
    const planName = planNameFor(cand.tier)
    const rawBalance = (prof as { video_credits?: number | null } | undefined)?.video_credits
    const balance =
      typeof rawBalance === 'number' && Number.isFinite(rawBalance) ? Math.max(0, rawBalance) : null

    // sprint-assinaturas #3 (05/09) — só perguntamos "tem filme?" quando a
    // resposta pode MUDAR o e-mail, isto é, quando o saldo já compra um filme.
    // Sem saldo conhecido que cubra o Kineo 1, o ramo novo não se aplica e a
    // consulta seria um round-trip gasto no caminho quente.
    const regras = await regrasDoEmail(admin, userId, false) // KINEO-CREDITO-VITRINE-2612 — quem já assina saiu lá em cima
    const canAffordFilm = balance !== null && balance >= (regras.conta === 'segundo' ? menorFilme(regras.conta) : NEXT_VIDEO_MIN_CREDITS)
    // sprint-assinaturas #8 (05/09) — a consulta deixou de ser condicionada a
    // `canAffordFilm`. No #3 ela so mudava o e-mail de quem tinha saldo; agora
    // ela decide TAMBEM a carta de quem ja fez filme, e essa pessoa e
    // tipicamente quem NAO tem mais saldo (medido: 51 com filme, media 6,1cr).
    // Condicionar a consulta ao saldo calaria justamente a coorte nova. Custo:
    // um round-trip por candidato, numa coorte de ~4 pessoas por dia.
    const film = await latestCompletedFilm(admin, userId)
    if (film) film.venda = filmeNaCompra({ custo: film.cost, qualidade: film.quality, segundos: film.durationSeconds }, regras) // KINEO-CREDITO-VITRINE-2612
    const films = film?.count ?? null
    const firstFilmBranch = canAffordFilm && films === 0
    // Ramo do filme feito: exige contagem > 0 E titulo utilizavel. Sem titulo
    // (2 das 51 medidas) a carta perderia a unica frase que a torna pessoal —
    // entao a pessoa cai na copy historica, que continua correta.
    const madeTitle = film && film.count > 0 ? safeFilmTitle(film.title) : null
    const madeFilmBranch = !firstFilmBranch && madeTitle !== null && film !== null
    const branch = firstFilmBranch ? 'first_film' : madeFilmBranch ? 'made_film' : 'checkout'
    const { subject, text, html } = firstFilmBranch
      ? buildFirstFilmEmail(planName, cand.tier, userId, balance as number)
      : madeFilmBranch
        ? buildMadeFilmEmail(planName, cand.tier, userId, balance, film as LatestFilm, madeTitle as string)
        : buildEmail(planName, cand.tier, userId, balance)

    try {
      if (await checkoutReminderAuthority(admin) !== 'legacy') {
        return NextResponse.json({ paused: true, sent: 0, reason: 'checkout_reminder_cutover' })
      }
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [email],
          reply_to: 'support@usekineo.com',
          subject,
          text,
          html,
          headers: unsubscribeHeaders(userId),
        }),
      })

      // KINEO-EMAIL-QUOTA-WIRED-2026-08-17 — este é o remetente de MAIOR valor
      // da casa (a pessoa já chegou na página de pagamento) e era um dos que
      // enviavam sem registrar NADA. Prioridade `revenue`: `claimEmailSlot`
      // nunca barra esta linha, então NÃO há chamada de claim aqui de
      // propósito — chamar um gate cujo veredito é sempre "pode" só gastaria um
      // round-trip por e-mail no caminho quente. O que faltava era o
      // DENOMINADOR, e é ele que entra: uma linha por desfecho, com o
      // http_status cru. Um 429 aqui é o único número que prova que a cota do
      // Resend matou uma recuperação de checkout — hoje isso morre num
      // console.error que ninguém lê.
      await recordResendResponse({
        kind: 'checkout_recovery',
        priority: 'revenue',
        userId,
        res,
        admin,
      })

      if (res.ok) {
        sent++
        if (firstFilmBranch) sentFirstFilm++
        if (madeFilmBranch) sentMadeFilm++
        await admin
          .from('checkout_abandoned')
          .update({ recovery_sent_at: new Date().toISOString() })
          .eq('user_id', userId)
          .is('recovery_sent_at', null)
        // O log diz o que o e-mail DIZ. `planName ?? 'no-plan-named'` — nunca
        // um rótulo inventado, senão o log vira a próxima fonte de verdade
        // errada sobre qual plano a pessoa tentou comprar.
        console.log(
          `[send-recovery] sent to ${email} (tier=${cand.tier ?? 'null'} plan=${planName ?? 'no-plan-named'} credits=${balance ?? 'unknown'} films=${films ?? 'unknown'} branch=${branch})`,
        )
      } else {
        console.error(`[send-recovery] resend failed for ${email}:`, await res.text())
        // do NOT mark — retried on the next run
      }
    } catch (err) {
      console.error(`[send-recovery] error for ${email}:`, err)
      // `ok: null` é EXATAMENTE o caso que a coluna nullable existe para
      // registrar: o fetch estourou, então não sabemos se o Resend aceitou.
      // Contar como sucesso inventaria cota gasta; contar como falha liberaria
      // cota que talvez não exista. Fica explícito no ledger.
      await recordEmailSend({
        kind: 'checkout_recovery',
        priority: 'revenue',
        userId,
        ok: null,
        detail: err instanceof Error ? err.message.slice(0, 300) : 'fetch threw',
        admin,
      })
    }
  }

  return NextResponse.json({
    sent,
    skipped,
    total: byUser.size,
    suppressed_recent_lifecycle: suppressed,
    suppression_degraded: suppression.degraded,
    sent_first_film: sentFirstFilm,
    sent_made_film: sentMadeFilm,
    // KINEO-RECOVERY-STARVATION-2026-08-13 — os dois campos que tornam a
    // inanição VISÍVEL na próxima vez. `suppressed` já existia e não bastava:
    // ele conta quem foi calado NESTA execução, sem dizer com que janela nem
    // por quanto tempo a linha já vinha esperando.
    window_hours: RECOVERY_WINDOW_HOURS,
    suppression_window_hours: HOT_LEAD_SUPPRESSION_HOURS,
    // KINEO-RECOVERY-RELOGIO-MEDIDO-2026-09-05 — a janela da sessão Stripe é
    // quem decide QUANDO a linha nasce, e ela já mudou duas vezes em silêncio.
    // No payload, a mudança aparece na primeira execução seguinte em vez de
    // precisar ser arqueologada em `expired_at` semanas depois.
    checkout_session_expiry_hours: RECURRING_CHECKOUT_WINDOW_HOURS,
    deferred_by_cap: deferredByCap,
    skipped_returned_after_fast_letter: skippedReturnedAfterFastLetter,
    deferred_second_touch_check: deferredSecondTouch,
  })
}
