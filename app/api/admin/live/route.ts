import { readAll } from '@/lib/supabase/readAll'
// KINEO-ADMIN-LIVE-2026-08-19 — pedido do fundador: "quero ver quantas pessoas
// passaram no site em 7 dias, nas últimas 24h, e QUEM está online AGORA, com
// e-mail e nome do lado e se testou algo — pra eu mandar e-mail e fechar a
// compra".
//
// Nasceu de um caso real de hoje: wongzeehern (SG, veio do ChatGPT) cadastrou,
// foi ao checkout em 2 minutos, hesitou e ficou testando — e só descobrimos
// consultando o banco na mão. Com esta tela, esse cara aparece piscando em
// verde no /admin no minuto em que acontece.
//
// FONTE DA VERDADE: a tabela `events`. Todo evento carrega user_id (quando
// logado) e session_id (sempre) — então:
//   · VISITANTES  = sessões distintas com evento na janela (inclui anônimo)
//   · ONLINE AGORA = user_id distinto com evento nos últimos 5 minutos
// A janela de 5 min é o padrão de "usuários ativos" do GA e evita o falso
// positivo de quem só deixou a aba aberta.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { INTERNAL_EXACT_EMAILS, INTERNAL_LIKE_PATTERNS, isInternalEmail } from '@/lib/internalAccounts'
import { isPayingPlan, isTrialPlan } from '../_shared/mrr'
import { TIER_CREDITS, type CheckoutPlanTier } from '@/lib/checkoutPricing' // KINEO-RAZAO-ASSINATURA-2026-09-16
import { carregarCheckoutHonesto, type CheckoutHonestoComCartao } from '@/lib/admin/checkoutHonesto' // KINEO-CHECKOUT-HONESTO-2026-10-07
import { LEDGER_GRANT_EVENTS, summarizeLedgerGrants, type LedgerGrantEvent } from '@/lib/admin/ledgerGrants' // KINEO-PAINEL-ORIGEM-2026-10-13
import { rotuloCredito } from '@/lib/admin/rotuloCredito' // KINEO-ROTULO-CREDITO-1510
import { isNarrationCompletionEvent } from '@/lib/admin/narrationCompletion' // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
import { createLiveCache } from '@/lib/admin/liveCache'
import { liveArrivalFor, liveSessionStarts, type LiveArrival } from '@/lib/admin/livePresence'
import { visitJourney, type VisitJourney } from '@/lib/admin/visitJourney'
import { requestedFilmModeLabel } from '@/lib/engineLabel'
import { motorEntregueDe, rotuloMotorGrupo, type MotorEntregue } from '@/lib/admin/motorEntregue' // KINEO-PAINEL-MOTOR-ENTREGUE-0211
import { filmeEmVoo, type EventoDoFilme } from '@/lib/admin/filmeEmVoo' // KINEO-PAINEL-FILME-EM-VOO-0311
import { KLING4_PAID_LIVE } from '@/lib/kling4PaidPolicy' // KINEO-PAINEL-MOTOR-ENTREGUE-0211 — Kling 4 pago é vendido como "Kling 4.0"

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
export const runtime = 'nodejs'

const ONLINE_WINDOW_MIN = 5
// KINEO-PAINEL-30MIN-0311 — fundador 03/11: "não só quem está online, mas também quem entrou na última meia hora". Mesma regra de presença, janela maior; o contador "online" segue em 5 min.
const RECENTES_WINDOW_MIN = 30

export interface LiveVisitor {
  user_id: string
  email: string
  name: string | null
  country: string | null
  minutes_ago: number
  arrival?: LiveArrival | null
  last_page: string | null
  journey?: VisitJourney | null
  credits: number | null
  plan: string | null
  is_paid: boolean
  is_trial: boolean
  /** KINEO-SELO-AFILIADO-2026-10-08 — parceiro do programa: tem código em `affiliates` ou cortesia ativa de parceiro. */
  is_affiliate: boolean
  /** Cortesia ativa em `courtesy_grants`: o plano *_trial desta conta NÃO é o trial de $1. */
  is_courtesy: boolean
  videos: number
  /** Sinais do que a pessoa fez NESTA sessão de hoje — o "testou algo". */
  did: string[]
  /** Quão perto de comprar: 3 = abriu checkout · 2 = gerou vídeo · 1 = só olhou */
  heat: number
  source: string | null
  // ═══ KINEO-LIVE-V2-2026-08-19 ═══════════════════════════════════════════
  // Pedido do fundador: "deixa esse LIVE mais completo pra eu entender melhor
  // as situações". Ele olhou a tela e não conseguiu explicar por que alguém
  // aparecia com 30 créditos e 0 vídeos. A resposta é que a coluna 'vídeos'
  // conta VÍDEO PRONTO, e o crédito já sai da conta quando a geração COMEÇA —
  // então, no meio de um render, a pessoa aparece com o crédito gasto e nenhum
  // vídeo. Não era bug, era leitura impossível. Os campos abaixo tornam a
  // situação legível sem precisar consultar o banco na mão.
  /** true = tem geração EM VOO agora (explica crédito gasto sem vídeo). */
  rendering: boolean
  /** KINEO-PAINEL-FILME-EM-VOO-0311 — qual filme: "Kling 4.0, filme grátis · 15 s · “tema”". Só com filme em voo. */
  renderingFilm: string | null
  /** Quanto do trial já foi gasto: "20 of 50" — do contador oficial. */
  creditsUsedLabel: string | null
  /** Em QUÊ foi: "Seedance×2 (40cr) · Kineo 1×1 (2cr)". Só débitos efetivos. */
  spentOn: string | null
  /** Horas desde o cadastro — separa quem chegou agora de quem voltou. */
  hoursOld: number
  /** Falhas de geração desta pessoa: um número alto aqui é dor, não uso. */
  failed: number
  /** Motor da última tentativa, para saber o que ela está testando. */
  lastEngine: string | null
  // ═══ KINEO-LEDGER-2026-08-25 (fundador: "eu nao entendo se eu dou 40
  // creditos como o cara pode ter 46 — quero melhorar a qualidade dos dados").
  // O caso concreto: pedrohscordeiro apareceu com 46cr e a tela só contava a
  // história do trial (25). Os outros 21+ vinham de bônus de admin e de
  // estornos de débito — invisíveis. A resposta não é esconder: é mostrar a
  // EQUAÇÃO inteira, de fontes reais (nunca inferência):
  //   trial (profiles.trial_credits_granted)
  //   + bônus (events admin_credits_granted, soma por user_id)
  //   + compras (bulk_purchase_completed.credits_granted)
  //   + estornos (credit_debits com refunded_at)
  //   − gastos (credit_debits, todos)
  //   = saldo esperado
  // Se não bater com profiles.video_credits, a diferença aparece com ⚠ em vez
  // de fingir que a conta fecha — é assim que se acha o próximo furo de dados.
  /** "= 25 trial + 24 bônus + 24 estorno − 27 gastos", pronto pra ler. */
  ledger: string | null
  /** saldo real − saldo esperado. 0 = livros fecham. ≠0 = furo visível. */
  ledgerGap: number
  // KINEO-RAZAO-ASSINANTE-2026-09-17 — quando a equação NÃO PODE fechar (compra antiga sem registro de
  // crédito), o motivo vem aqui em vez de um ⚠ vermelho que acusa furo onde há falta de registro.
  ledgerNote: string | null
}

export interface LiveData {
  visitors_7d: number
  visitors_24h: number
  signups_7d: number
  signups_24h: number
  videos_24h: number
  /** TODO checkout_started das últimas 24h (RPC). Não é mais o número da tela: a tela mostra checkout_honesto. */
  checkouts_24h: number
  /** KINEO-CHECKOUT-HONESTO-2026-10-07 — o mesmo período em três linhas (pessoa · robô/rajada · pagou) + o texto da
   *  tela; null = a leitura falhou e o card diz isso, nunca um número inventado. */
  checkout_honesto: CheckoutHonestoComCartao | null
  online_now: number
  online: LiveVisitor[]
  /** KINEO-PAINEL-30MIN-0311 — logados vistos entre 5 e 30 min atrás, o mais recente primeiro. */
  recentes: LiveVisitor[]
  generated_at: string
}

// KINEO-ADMIN-LEVE-2310 — cache the whole snapshot, including events/ledgers,
// for 60s per warm instance. Multiple authorized tabs share one refresh.
const liveCache = createLiveCache<LiveData>()

export async function GET() {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !isAdminEmail(user.email)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const admin = serviceClient()
    if (!admin) return NextResponse.json({ error: 'Service unavailable' }, { status: 503 })

    return NextResponse.json(await liveCache.get(() => loadLiveData(admin)), {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (e) {
    console.error('[admin/live] failed:', e instanceof Error ? e.message : String(e))
    return NextResponse.json({ error: 'Failed to load live data.' }, { status: 500 })
  }
}

async function loadLiveData(admin: NonNullable<ReturnType<typeof serviceClient>>): Promise<LiveData> {
    const now = Date.now()
    const iso = (msAgo: number) => new Date(now - msAgo).toISOString()
    const H24 = 24 * 60 * 60 * 1000
    const D7 = 7 * H24
    const ONLINE = ONLINE_WINDOW_MIN * 60 * 1000

    // ── KINEO-PAINEL-VERDADE-2026-08-27 — as contagens saíram do Node ───────
    //
    // O QUE ESTAVA ERRADO. Este bloco lia `events` com `.limit(60000)` e
    // contava session_id distintos com `new Set()` em JavaScript. Mas o
    // PostgREST deste projeto tem `db.max_rows = 1000` (documentado em
    // _shared/db.ts): ele CORTA a resposta em 1000 linhas e NÃO devolve erro.
    // O `.limit(60000)` nunca teve efeito nenhum.
    // Consequência medida em 27/08: VISITORS 7D e VISITORS 24H mostravam
    // 435 OS DOIS — porque as duas janelas liam as MESMAS 1000 linhas mais
    // recentes. O real era 1.820 e 574. O painel errava por 4x e parecia
    // saudável, que é o pior tipo de erro de número.
    //
    // Segundo defeito, na mesma linha: NENHUMA das cinco contagens excluía
    // conta interna. VIDEOS 24H mostrava 13 quando o cliente tinha feito 9 —
    // os outros 4 eram render de teste do fundador. E a MESMA tela, no card
    // do CEO, mostrava 9 (compute.ts exclui). Dois números da mesma coisa,
    // brigando na mesma página.
    //
    // A CURA. Não trazer linha nenhuma para o Node: contar no banco, com uma
    // chamada só. A lista de contas internas continua morando SÓ em
    // lib/internalAccounts.ts e viaja por parâmetro — duplicá-la em SQL seria
    // criar o segundo 150 que a casa já caçou uma vez.
    // KINEO-CHECKOUT-HONESTO-2026-10-07 — o "Checkouts 24h" da RPC conta TODO checkout_started: desde a compra sem
    // login (06/10) isso inclui robô seguindo link e teste da casa como convidado ("9 checkouts" no admin, 1–2 na
    // Stripe). A tela passa a mostrar três linhas — pagamento aberto por pessoa · aberto por robô ou rajada · pagou —
    // de lib/admin/checkoutHonesto.ts. Corre junto com a RPC; se a leitura falhar, o card diz que não leu.
    const checkoutHonestoPromise = carregarCheckoutHonesto(admin, readAll, now).catch((e: unknown) => {
      console.warn('[admin/live] checkout honesto falhou:', e instanceof Error ? e.message : String(e))
      return null
    })
    const [counters, evOnline] = await Promise.all([
      admin.rpc('admin_live_counters', {
        p_exact_emails: INTERNAL_EXACT_EMAILS,
        p_like_patterns: INTERNAL_LIKE_PATTERNS,
      }),
      readAll(() => admin.from('events').select('user_id, session_id, name, path, created_at, metadata, is_bot:metadata->>is_bot').gte('created_at', iso(RECENTES_WINDOW_MIN * 60 * 1000)).order('created_at', { ascending: false }), { route: '/api/admin/live', table: 'events' }), // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
    ])

    type Counters = {
      visitors_7d: number; visitors_24h: number
      signups_7d: number; signups_24h: number
      videos_24h: number; checkouts_24h: number
    }
    // KINEO-ADMIN-LEVE-2310 — failures must not become cached zero counters.
    if (counters.error) throw new Error('admin_live_counters failed: ' + counters.error.message)
    if (!counters.data?.[0]) throw new Error('admin_live_counters returned no row')
    const c = counters.data[0] as Counters
    const num = (v: unknown) => {
      if ((typeof v !== 'number' && typeof v !== 'string') || v === '') throw new Error('Invalid live counter')
      const n = Number(v)
      if (!Number.isFinite(n) || n < 0) throw new Error('Invalid live counter')
      return n
    }

    // ── Quem está online: último evento por usuário logado ─────────────────
    type OnlineRow = { user_id: string | null; session_id: string | null; name: string; path: string | null; created_at: string; is_bot?: string | null; metadata?: Record<string, unknown> | null } // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
    // KINEO-ONLINE-FANTASMA-2026-09-01 — 'online' e PRESENCA, nao atividade de
    // servidor. Em 01/09 o winback-25 gravou 60 eventos (credito concedido +
    // e-mail enviado) em 1 minuto e o painel mostrou "65 online · navegando"
    // para gente que nem abriu o e-mail. Evento de pessoa REAL vem do
    // rastreador do navegador e sempre carrega session_id; evento gravado pelo
    // servidor (crons, campanhas, grants) nao tem. So o primeiro conta.
    // KINEO-ONLINE-E-NAVEGADOR-2026-09-21 — a regra de 01/09 ("evento do servidor não tem session_id") envelheceu:
    // fast_coherence (juiz/radar), stranded_outcome, credits_refunded, render_job_*, fast_scene_plan… carregam
    // user_id + session_id (= generation_id). Cada rodada do radar (12 filmes/15 min) fazia 12 pessoas "aparecerem
    // online" por 5 min e sumirem — fundador (21/09): "do nada aparecem 20 pessoas, depois 2". Medido 24 h: real
    // (só navegador) média 0,4 / máx 3 por 5 min; o painel mostrava média 2,3 / máx 78. Regra POSITIVA: presença é
    // evento que o rastreador do navegador emite (metadata.is_bot presente e falso) ou a batida da aba de render
    // (cinematic_client_poll); nada vindo de /api/cron ou /admin conta.
    const recentEvents = (evOnline.data ?? []) as OnlineRow[]
    const sessionStarts = liveSessionStarts(recentEvents, now)
    const onlineRows = recentEvents.filter((r) => {
      if (!r.user_id || !r.session_id) return false
      const p = r.path ?? ''
      if (p.startsWith('/api/cron') || p.startsWith('/admin')) return false
      if (r.name === 'cinematic_client_poll') return true
      return r.is_bot != null && r.is_bot !== 'true'
    })
    const byUser = new Map<string, { last: OnlineRow; events: string[]; details: OnlineRow[] }>() // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
    for (const row of onlineRows) {
      const uid = row.user_id as string
      const cur = byUser.get(uid)
      if (!cur) byUser.set(uid, { last: row, events: [row.name], details: [row] }) // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
      else { cur.events.push(row.name); cur.details.push(row) } // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
    }
    const ids = [...byUser.keys()]

    let online: LiveVisitor[] = []
    let recentes: LiveVisitor[] = [] // KINEO-PAINEL-30MIN-0311
    if (ids.length > 0) {
      // KINEO-LIVE-V3-2026-08-19 — o consumo REAL, por motor, das últimas 24h.
      // O fundador viu '80 créditos, 0 usados' e '48, usou 2' e não conseguiu
      // explicar nenhum dos dois. Os dois eram o MESMO defeito de leitura: a
      // tela INFERIA o uso a partir do saldo ('50 − saldo'), e o saldo não é
      // um contador — ele sobe (extensão de trial devolve créditos, estorno
      // devolve) e desce por coisas diferentes (Kineo 1 custa 1-2cr pra conta
      // trial). A verdade sobre USO mora em dois lugares que a tela agora lê:
      // profiles.trial_credits_used (o contador oficial do trial) e os claims
      // de consumo (o que cada débito realmente comprou, por motor).
      // KINEO-EXTRATO-VERDADE-2026-08-25 — os claims SAÍRAM do extrato (caso
      // Pedro: tentativa barrada+estornada aparecia como "vídeo comprado").
      // A fonte agora é credit_debits+render_jobs, mais abaixo.
      // KINEO-SPEND-FULL-2026-08-20 (fundador: "quero saber onde os créditos
      // foram gastos, se foi em fotos, vídeos ou áudios"). Vídeo vem dos
      // claims acima; FOTO e ÁUDIO vêm das próprias tabelas — cada linha é
      // uma geração cobrada, com o motor no campo `model`.
      const dayIso = new Date(now - 24 * 60 * 60 * 1000).toISOString()
      const imagesPromise = readAll(() => admin
        .from('images').select('user_id, model').in('user_id', ids).gte('created_at', dayIso), { route: '/api/admin/live', table: 'images' })
      const audiosPromise = readAll(() => admin
        .from('audios').select('user_id, model').in('user_id', ids).gte('created_at', dayIso), { route: '/api/admin/live', table: 'audios' })
      // KINEO-LEDGER-2026-08-25 — as três fontes do razão, TODAS all-time
      // (o saldo é acumulado desde o cadastro; janela de 24h aqui mentiria).
      const grantsPromise = readAll(() => admin
        .from('events').select('user_id, metadata').eq('name', 'admin_credits_granted').in('user_id', ids), { route: '/api/admin/live', table: 'events' })
      // KINEO-LEDGER-V2-2026-08-25 (auditoria das últimas 10 pessoas ativas):
      // 5 de 10 contas apareciam com "furo" — saldo 0 com gastos mínimos. O
      // destino era o REVERSE TRIAL: trial_downgraded zera o saldo e grava
      // credits_revoked no metadata (clajohnson −21, moe −39, pkaze −20...).
      // Não é dinheiro sumido, é design — mas sem este termo a equação acusava
      // "sem origem" em metade das linhas e o painel gritava furo onde havia
      // expiração. O termo "expirado" fecha os livros.
      const revokesPromise = readAll(() => admin
        .from('events').select('user_id, metadata').eq('name', 'trial_downgraded').in('user_id', ids), { route: '/api/admin/live', table: 'events' })
      const purchasesPromise = readAll(() => admin
        .from('events').select('user_id, metadata').eq('name', 'bulk_purchase_completed').in('user_id', ids), { route: '/api/admin/live', table: 'events' })
      // KINEO-RAZAO-ASSINATURA-2026-09-16 (fundador: "os pagantes estão com crédito sem origem… quero que mostre que
      // compraram e qual plano"). A ASSINATURA nunca entrou no razão: só o pacote avulso. sassygoodsell (Starter,
      // 16/09) aparecia "+60 sem origem". Fonte: payment_success (tier → TIER_CREDITS) e subscription_invoice_paid
      // (credits_granted, renovação). Termo próprio: "+ 60 Starter assinou 16/09".
      const subsPromise = readAll(() => admin
        .from('events').select('user_id, name, created_at, metadata').in('name', ['payment_success', 'subscription_invoice_paid', 'checkout_payment_failed']).in('user_id', ids), { route: '/api/admin/live', table: 'events' }) // KINEO-RAZAO-ASSINANTE: + renovação recusada
      // KINEO-PAINEL-ORIGEM-2026-10-13 — os presentes que o código concede (clipe e filme grátis de região, recarga semanal,
      // cortesia, prêmio de post, subida p/ Business…) e que a equação não lia: sem eles toda conta de região acusava
      // "+14 sem origem". Regra e rótulos em lib/admin/ledgerGrants.ts (só entra o que o evento prova que somou).
      const giftsPromise = readAll(() => admin
        .from('events').select('user_id, name, created_at, metadata').in('name', [...LEDGER_GRANT_EVENTS]).in('user_id', ids), { route: '/api/admin/live', table: 'events' })
      const debitsPromise = readAll(() => admin
        .from('credit_debits').select('user_id, amount, refunded_at, render_id, created_at').in('user_id', ids), { route: '/api/admin/live', table: 'credit_debits' })
      // KINEO-ENTREGAS-TOTAIS-2026-08-28 — a coluna "VIDEOS (TOTAL)" só
      // contava a tabela `videos`. Animate, Images e Audio NÃO criam linha
      // lá, então quem usou esses produtos aparecia como "entrou e não fez
      // nada". Medido hoje: 12 pessoas com entregas reais (9 Animate,
      // 2 Images, 1 Audio) lidas como zero — a versão em miniatura do ponto
      // cego que o #295 já tinha consertado no "Got back" (1.801 entregas de
      // animação invisíveis). Agora a coluna soma as quatro fontes; o rótulo
      // na tela vira "entregas", não "vídeos".
      // KINEO-124-FANTASMAS-2026-08-28 — contar EVENTO cru aqui era mentira:
      // o sweep do Animate re-liquidou jobs entregues 1×/hora até o guarda-
      // corpo de 26/08 (erdemtr: 1 animação real virou "124 vídeos" na tela).
      // O histórico segue poluído (jobs com até 139 duplicatas), então a
      // contagem precisa do metadata para deduplicar por billing_reference e
      // ignorar estorno — igual ao /admin/people (#295), que já fazia isso.
      const animateDelivPromise = readAll(() => admin
        .from('events').select('user_id, metadata').eq('name', 'animate_job_settled').in('user_id', ids), { route: '/api/admin/live', table: 'events' })
      // KINEO-SELO-AFILIADO-2026-10-08 (fundador: "tira esse 1 e coloca afiliado pra eu saber") — parceiro em
      // cortesia tem plano creator_trial/studio_trial e aparecia como "trial $1", igual a quem pagou o teste de $1.
      const affiliatesPromise = readAll(() => admin
        .from('affiliates').select('user_id').in('user_id', ids), { route: '/api/admin/live', table: 'affiliates' })
      // Cortesia ativa nem sempre é parceiro (cliente B2B e o revisor da OpenAI também têm): o motivo da
      // concessão separa — as de parceiro nascem com "Kineo Partners" / afiliado / parceiro no texto.
      const courtesyPromise = readAll(() => admin
        .from('courtesy_grants').select('user_id, reason').eq('status', 'active').in('user_id', ids), { route: '/api/admin/live', table: 'courtesy_grants' })
      const [profRes, vidRes, animateDelivRes, imagesRes, audiosRes, grantsRes, purchasesRes, debitsRes, revokesRes, subsRes, affiliatesRes, courtesyRes, giftsRes] = await Promise.all([
        readAll(() => admin.from('profiles')
          .select('id, email, name, plan, has_paid, video_credits, trial_credits_used, trial_credits_granted, signup_country, last_country, signup_utm_source, created_at')
          .in('id', ids), { route: '/api/admin/live', table: 'profiles' }),
        readAll(() => admin.from('videos').select('user_id').in('user_id', ids), { route: '/api/admin/live', table: 'videos' }),
        animateDelivPromise,
        imagesPromise, audiosPromise, grantsPromise, purchasesPromise, debitsPromise, revokesPromise, subsPromise,
        affiliatesPromise, courtesyPromise, giftsPromise,
      ])
      const giftsBy = summarizeLedgerGrants((giftsRes.data ?? []) as LedgerGrantEvent[]) // KINEO-PAINEL-ORIGEM-2026-10-13
      const userIdsOf = (rows: unknown[] | null | undefined) =>
        new Set((rows ?? []).map((r) => (r as { user_id?: string | null }).user_id).filter((u): u is string => Boolean(u)))
      const affiliateIds = userIdsOf(affiliatesRes.data)
      const courtesyIds = userIdsOf(courtesyRes.data)
      const partnerCourtesyIds = userIdsOf((courtesyRes.data ?? []).filter((r) =>
        /partner|afiliad|parceir/i.test((r as { reason?: string | null }).reason ?? '')))
      // KINEO-PAINEL-MONTANDO-2026-09-19 — entregues nas 24 h por pessoa+motor: a linha de gasto passa a dizer
      // "2 pedidos (1 pronto · 1 montando)" em vez de "2 vídeos", que contradizia o total=1 enquanto o resgate montava.
      const { data: vids24 } = await readAll(() => admin.from('videos').select('user_id, quality_mode, render_id, engine_used').in('user_id', ids).gte('created_at', new Date(now - 24 * 60 * 60 * 1000).toISOString()), { route: '/api/admin/live', table: 'videos' })
      const delivered24 = new Map<string, number>()
      for (const v of vids24 ?? []) { const k = `${(v as { user_id?: string }).user_id}|${(v as { quality_mode?: string }).quality_mode ?? '?'}`; delivered24.set(k, (delivered24.get(k) ?? 0) + 1) }
      // Razão por pessoa: bônus, compras, gastos, estornos e expirado — crus.
      const ledgerBy = new Map<string, { bonus: number; bought: number; spent: number; refunded: number; revoked: number }>()
      const led = (uid: string) => {
        const cur = ledgerBy.get(uid) ?? { bonus: 0, bought: 0, spent: 0, refunded: 0, revoked: 0 }
        ledgerBy.set(uid, cur)
        return cur
      }
      for (const r of revokesRes.data ?? []) {
        const uid = (r as { user_id: string | null }).user_id
        const amt = Number((r as { metadata?: { credits_revoked?: unknown } }).metadata?.credits_revoked ?? 0)
        if (uid && Number.isFinite(amt)) led(uid).revoked += amt
      }
      for (const g of grantsRes.data ?? []) {
        const uid = (g as { user_id: string | null }).user_id
        const amt = Number((g as { metadata?: { amount?: unknown } }).metadata?.amount ?? 0)
        if (uid && Number.isFinite(amt)) led(uid).bonus += amt
      }
      for (const b of purchasesRes.data ?? []) {
        const uid = (b as { user_id: string | null }).user_id
        const amt = Number((b as { metadata?: { credits_granted?: unknown } }).metadata?.credits_granted ?? 0)
        if (uid && Number.isFinite(amt)) led(uid).bought += amt
      }
      // KINEO-RAZAO-ASSINATURA — assinatura (1ª compra) e renovação, com nome do plano e data; soma à parte.
      const PLAN_NAME: Record<string, string> = { starter: 'Starter', basic: 'Creator', pro: 'Studio', autopilot: 'Autopilot', autopilot_lite: 'Autopilot Lite', business: 'Business' } // KINEO-BUSINESS-84-2026-10-09
      // KINEO-RAZAO-ASSINANTE-2026-09-17 (fundador: "73 cr = +150 Creator assinou 29/07 − 2 gastos ⚠ −75 sem
      // origem — está muito confuso"). O −75 era o painel ADIVINHANDO: somava o TIER_CREDITS de hoje (150) a uma
      // compra de 29/07 cujo mês de intro concedeu 50. Regra nova: o valor de uma compra só entra na equação
      // quando o próprio evento diz quanto concedeu (`credits_granted`, gravado pelo webhook desde 17/09).
      // Compra antiga sem registro NÃO vira "sem origem": vira uma nota ("1º mês de 29/07 sem registro de
      // crédito") e a equação não acusa furo. E o assinante ganha uma frase de dono: plano, desde quando,
      // quanto pagou, renovações recusadas (com motivo), filmes e gastos.
      type SubLedger = {
        total: number; labels: string[]; unknown: string[]
        plan: string | null; since: string | null; paid: string | null
        refused: number; refusedLast: string | null; refusedWhy: string | null
      }
      const subsBy = new Map<string, SubLedger>()
      const sub = (uid: string): SubLedger => {
        const cur = subsBy.get(uid) ?? { total: 0, labels: [], unknown: [], plan: null, since: null, paid: null, refused: 0, refusedLast: null, refusedWhy: null }
        subsBy.set(uid, cur)
        return cur
      }
      const dinheiro = (md: Record<string, unknown>): string | null => {
        const n = Number(md.amount_total ?? md.amount_minor ?? NaN)
        if (!Number.isFinite(n) || n <= 0) return null
        const cur = typeof md.currency === 'string' ? md.currency.toLowerCase() : 'usd'
        const v = (n / 100).toFixed(2).replace('.', ',')
        return cur === 'usd' ? `US$ ${v}` : cur === 'brl' ? `R$ ${v}` : `${cur.toUpperCase()} ${v}`
      }
      const MOTIVO_RECUSA: Record<string, string> = {
        insufficient_funds: 'saldo insuficiente', card_declined: 'cartão recusado', generic_decline: 'cartão recusado',
        expired_card: 'cartão vencido', do_not_honor: 'banco recusou', lost_card: 'cartão perdido', stolen_card: 'cartão roubado',
        card_restricted: 'cartão restrito', currency_not_supported: 'moeda não aceita',
      }
      const ordenados = [...(subsRes.data ?? [])].sort((a, b) =>
        Date.parse((a as { created_at?: string }).created_at ?? '') - Date.parse((b as { created_at?: string }).created_at ?? ''))
      for (const e of ordenados) {
        const uid = (e as { user_id: string | null }).user_id
        const md = ((e as { metadata?: Record<string, unknown> }).metadata ?? {}) as Record<string, unknown>
        const name = (e as { name: string }).name
        if (!uid) continue
        const tierRaw = typeof md.tier === 'string' ? md.tier.toLowerCase() : ''
        const planName = PLAN_NAME[tierRaw] ?? (tierRaw || 'plano')
        const quando = (e as { created_at?: string }).created_at
        const d = quando ? new Date(quando) : null
        const dia = d ? `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}` : ''
        const cur = sub(uid)
        if (name === 'checkout_payment_failed') {
          if (md.is_renewal !== true) continue
          cur.refused += 1
          cur.refusedLast = dia || cur.refusedLast
          const why = typeof md.reason_category === 'string' ? md.reason_category : null
          if (why) cur.refusedWhy = MOTIVO_RECUSA[why] ?? why
          continue
        }
        if (name === 'subscription_invoice_paid') {
          const amt = Number(md.credits_granted ?? 0)
          if (!Number.isFinite(amt) || amt <= 0) continue
          cur.total += amt
          cur.labels.push(`+ ${amt} ${planName} renovou${dia ? ` ${dia}` : ''}`)
          continue
        }
        // payment_success (1ª compra)
        if (cur.plan === null && tierRaw) { cur.plan = planName; cur.since = dia || null; cur.paid = dinheiro(md) }
        if (md.card_trial === true) continue // trial de $1: o mês cheio entra pela fatura
        const registrado = typeof md.credits_granted === 'number' && Number.isFinite(md.credits_granted) ? md.credits_granted : null
        if (registrado === null) {
          // compra antiga: o painel NÃO adivinha o grant — anota a falta de registro e tira a linha da equação.
          cur.unknown.push(dia || '?')
          continue
        }
        if (registrado <= 0) continue
        cur.total += registrado
        cur.labels.push(`+ ${registrado} ${planName} assinou${dia ? ` ${dia}` : ''}`)
      }
      for (const d of debitsRes.data ?? []) {
        const uid = (d as { user_id: string | null }).user_id
        const amt = Number((d as { amount?: unknown }).amount ?? 0)
        if (!uid || !Number.isFinite(amt)) continue
        const entry = led(uid)
        entry.spent += amt
        if ((d as { refunded_at?: string | null }).refunded_at) entry.refunded += amt
      }
      // "🖼 3 fotos (schnell×2, seedream×1)" — o modelo diz o motor; contamos
      // por pessoa. Custo exato por foto/áudio varia por motor (1-5cr) e mora
      // no biller; aqui o objetivo é LEITURA — o que a pessoa fez, de relance.
      const mediaBy = new Map<string, { img: Map<string, number>; aud: Map<string, number> }>()
      const bump = (uid: string, kind: 'img' | 'aud', model: string) => {
        const entry = mediaBy.get(uid) ?? { img: new Map(), aud: new Map() }
        const m = entry[kind]
        m.set(model, (m.get(model) ?? 0) + 1)
        mediaBy.set(uid, entry)
      }
      for (const r of imagesRes.data ?? []) {
        const uid = (r as { user_id: string }).user_id
        if (uid) bump(uid, 'img', ((r as { model?: string }).model ?? '?').split('/').pop() ?? '?')
      }
      for (const r of audiosRes.data ?? []) {
        const uid = (r as { user_id: string }).user_id
        if (uid) bump(uid, 'aud', ((r as { model?: string }).model ?? '?').split('/').pop() ?? '?')
      }
      // "Seedance×2 (40cr) · Kineo 1×3 (6cr)" — o extrato de hoje, por pessoa.
      const requestedWithoutReceipt = (quality: string) => `${requestedFilmModeLabel(quality) ?? 'Modo desconhecido'} · motor sem recibo`
      // ═══ KINEO-EXTRATO-VERDADE-2026-08-25 (fundador, print do Pedro na mão:
      // "2 vídeos no Seedance · 24 créditos — as contas não estão batendo").
      // DOIS defeitos na versão antiga (que lia os CLAIMS):
      //   1. As 2 "vídeos no Seedance" do Pedro eram as 2 TENTATIVAS BARRADAS
      //      pelo guard — débito estornado depois via refunded_at, mas o claim
      //      nunca soube ('released' era o único estorno que ele enxergava).
      //      Tentativa devolvida aparecia como vídeo comprado.
      //   2. Fonte diferente da equação do saldo = números que não conversam.
      // AGORA: o extrato lê credit_debits (24h, refunded_at IS NULL — só o que
      // foi COBRADO de fato) + render_jobs para o motor. MESMA fonte do termo
      // "gastos" da equação — os dois números batem por construção. Valores
      // seguem sendo os da época (trocar reescreveria o passado); vídeo de 35s
      // custa 60% do base — por isso 12/15 e não 20/25.
      const spentBy = new Map<string, Map<string, { n: number; cr: number }>>()
      // KINEO-PAINEL-MOTOR-ENTREGUE-0211 — o motor ENTREGUE de cada débito, no MESMO grupo (pessoa + quality) do extrato; só muda o texto.
      const entregueBy = new Map<string, Map<string, Array<MotorEntregue | null>>>()
      {
        const dayDebits = (debitsRes.data ?? []).filter((d) => {
          const dd = d as { created_at?: string; refunded_at?: string | null }
          return !dd.refunded_at && dd.created_at && Date.parse(dd.created_at) >= now - 24 * 60 * 60 * 1000
        }) as Array<{ user_id: string; render_id: string; amount: number }>
        const renderIds = dayDebits.map((d) => d.render_id).filter(Boolean)
        const jobQuality = new Map<string, string>()
        const genByRef = new Map<string, string>(), freeEngineByGen = new Map<string, { engineUsed: string; motorReal?: string }>(), videoEngineByGen = new Map<string, string>() // KINEO-PAINEL-MOTOR-ENTREGUE-0211
        if (renderIds.length > 0) {
          const { data: jobs } = await readAll(() => admin
            .from('render_jobs').select('render_id, quality').in('render_id', renderIds), { route: '/api/admin/live', table: 'render_jobs', key: 'render_id' })
          for (const j of jobs ?? []) {
            const rid = (j as { render_id?: string }).render_id
            const q = (j as { quality?: string }).quality
            if (rid && q) jobQuality.set(String(rid), q)
          }
        }
        // KINEO-MOTOR-DO-DEBITO-2026-09-16 (fundador: "vídeo no ?"): o débito dos motores de IA tem render_id
        // "cinematic-<id>", que não existe em render_jobs. O motor mora no cinematic_dispatch_result
        // (billing_reference = esse mesmo id). Sem isto todo Seedance/Veo/Kling aparecia como "?".
        const cinematicRefs = renderIds.filter((r) => String(r).startsWith('cinematic-'))
        if (cinematicRefs.length > 0) {
          const { data: disp } = await readAll(() => admin
            .from('events').select('metadata').eq('name', 'cinematic_dispatch_result').in('metadata->>billing_reference', cinematicRefs), { route: '/api/admin/live', table: 'events' })
          for (const e of disp ?? []) {
            const md = ((e as { metadata?: Record<string, unknown> }).metadata ?? {}) as Record<string, unknown>
            const ref = typeof md.billing_reference === 'string' ? md.billing_reference : null
            const q = typeof md.quality === 'string' ? md.quality : null
            if (ref && q && !jobQuality.has(ref)) jobQuality.set(ref, q)
            const gen = typeof md.generation_id === 'string' ? md.generation_id : null // KINEO-PAINEL-MOTOR-ENTREGUE-0211
            if (ref && gen && !genByRef.has(ref)) genByRef.set(ref, gen)
          }
        }
        // KINEO-PAINEL-MOTOR-ENTREGUE-0211 — o motor ENTREGUE de cada geração (lib/admin/motorEntregue.ts): o filme grátis
        // grava free_film_engine_used; o resto vem de videos.engine_used (render_id → generation_id pelo compose claim).
        const gens = Array.from(new Set(genByRef.values()))
        if (gens.length > 0) {
          const { data: free } = await readAll(() => admin
            .from('events').select('metadata').eq('name', 'free_film_engine_used').in('metadata->>generation_id', gens), { route: '/api/admin/live', table: 'events' })
          for (const e of free ?? []) {
            const md = ((e as { metadata?: Record<string, unknown> }).metadata ?? {}) as Record<string, unknown>
            const gen = typeof md.generation_id === 'string' ? md.generation_id : null
            if (gen && typeof md.engine_used === 'string' && !freeEngineByGen.has(gen)) freeEngineByGen.set(gen, { engineUsed: md.engine_used, motorReal: typeof md.motor_real === 'string' ? md.motor_real : undefined })
          }
          const engineByRender = new Map<string, string>()
          for (const v of vids24 ?? []) {
            const vv = v as { render_id?: string | null; engine_used?: string | null }
            if (vv.render_id && vv.engine_used) engineByRender.set(String(vv.render_id), vv.engine_used)
          }
          if (engineByRender.size > 0) {
            const { data: claims } = await readAll(() => admin
              .from('events').select('metadata').eq('name', 'compose_submission_claim').in('metadata->>render_id', Array.from(engineByRender.keys())), { route: '/api/admin/live', table: 'events' })
            for (const c of claims ?? []) {
              const md = ((c as { metadata?: Record<string, unknown> }).metadata ?? {}) as Record<string, unknown>
              const gen = typeof md.generation_id === 'string' ? md.generation_id : null
              const eng = typeof md.render_id === 'string' ? engineByRender.get(md.render_id) : undefined
              if (gen && eng && !videoEngineByGen.has(gen)) videoEngineByGen.set(gen, eng)
            }
          }
        }
        for (const d of dayDebits) {
          if (!d.user_id || !Number.isFinite(d.amount)) continue
          const q = jobQuality.get(String(d.render_id)) ?? '?'
          const m = spentBy.get(d.user_id) ?? new Map()
          const cur = m.get(q) ?? { n: 0, cr: 0 }
          cur.n += 1; cur.cr += d.amount
          m.set(q, cur); spentBy.set(d.user_id, m)
          const gen = genByRef.get(String(d.render_id)) // KINEO-PAINEL-MOTOR-ENTREGUE-0211
          const em = entregueBy.get(d.user_id) ?? new Map<string, Array<MotorEntregue | null>>()
          const free = gen ? freeEngineByGen.get(gen) : undefined
          em.set(q, [...(em.get(q) ?? []), gen ? motorEntregueDe(free?.engineUsed, videoEngineByGen.get(gen), free?.motorReal) : null])
          entregueBy.set(d.user_id, em)
        }
      }
      const vidCount = new Map<string, number>()
      const bumpDelivery = (rows: unknown[] | null | undefined) => {
        for (const v of rows ?? []) {
          const uid = (v as { user_id: string }).user_id
          if (uid) vidCount.set(uid, (vidCount.get(uid) ?? 0) + 1)
        }
      }
      bumpDelivery(vidRes.data)
      // As três fontes que a coluna ignorava (ver KINEO-ENTREGAS-TOTAIS acima).
      // imagesRes/audiosRes já são lidos logo acima para o extrato de gasto —
      // reusar as MESMAS respostas não custa uma query nova.
      bumpDelivery(imagesRes.data as unknown[] | null)
      bumpDelivery(audiosRes.data as unknown[] | null)
      // Animate NÃO passa por bumpDelivery (ver KINEO-124-FANTASMAS acima):
      // um job = um billing_reference entregue, nunca um evento.
      {
        const animateJobs = new Map<string, Set<string>>()
        for (const e of (animateDelivRes.data ?? []) as { user_id: string | null; metadata?: { outcome?: string; billing_reference?: string; request_id?: string } | null }[]) {
          if (!e.user_id) continue
          if (e.metadata?.outcome && e.metadata.outcome !== 'delivered') continue
          const ref = e.metadata?.billing_reference ?? e.metadata?.request_id ?? 'sem-ref'
          const set = animateJobs.get(e.user_id) ?? new Set<string>()
          set.add(ref)
          animateJobs.set(e.user_id, set)
        }
        for (const [uid, refs] of animateJobs) vidCount.set(uid, (vidCount.get(uid) ?? 0) + refs.size)
      }
      // KINEO-PAINEL-VERDADE-2026-08-27 — duas cópias locais morreram aqui.
      //
      // `PAID_PLANS` era uma lista escrita à mão que NÃO tinha os planos
      // `*_trial`, `creator`, `studio` nem `autopilot_pilot`. Quem estava em
      // trial pago aparecia como grátis na lista de quem está online — a tela
      // que serve justamente para decidir com quem falar.
      //
      // `internal()` era um filtro à mão que só pegava 3 padrões dos 14 reais:
      // não cobria victoriaskaf96@, joseph+teste01@, %@theresanaiforthat.com,
      // test%, %mailinator%, smoketest%. A irmã do fundador e a conta do
      // TAAFT apareciam como cliente.
      //
      // Agora os dois vêm da fonte canônica: isPaidPlan() de _shared/mrr.ts e
      // isInternalEmail() de lib/internalAccounts.ts. Regra da casa: nenhuma
      // definição de "quem paga" ou "quem é interno" nasce dentro de uma rota.
      const internal = (e: string) => isInternalEmail(e)

      // KINEO-PAINEL-FILME-EM-VOO-0311 — janela de 2 h: um filme leva mais que os 5 min do "online", e o despacho precisa continuar à vista até ele sair.
      const { data: filmeRows } = await readAll(() => admin
        .from('events').select('user_id, name, metadata').in('name', ['video_generation_started', 'generate_started', 'generation_attempt_opened', 'free_film_engine_used', 'cinematic_dispatch_result']).in('user_id', ids).gte('created_at', iso(2 * 60 * 60 * 1000)).order('created_at', { ascending: false }), { route: '/api/admin/live', table: 'events' })
      const filmeEventos = new Map<string, EventoDoFilme[]>()
      for (const e of (filmeRows ?? []) as Array<EventoDoFilme & { user_id: string }>) filmeEventos.set(e.user_id, [...(filmeEventos.get(e.user_id) ?? []), e])

      online = (profRes.data ?? [])
        .map((p) => {
          const row = byUser.get(p.id as string)!
          // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22 — filtrar por evento, nunca apagar falha real da mesma pessoa.
          const names = new Set(row.details.filter((event) => !isNarrationCompletionEvent(event)).map((event) => event.name))
          const iCompletion = row.details.findIndex(isNarrationCompletionEvent)
          const iAttempt = row.events.findIndex((name) => name === 'video_generation_started' || name === 'generate_started')
          const aguardandoRoteiro = iCompletion >= 0 && (iAttempt < 0 || iCompletion < iAttempt)
          // "Testou algo": traduz eventos crus em sinais que o fundador lê de
          // relance — e ordena por proximidade da compra.
          const did: string[] = []
          let heat = 1
          // KINEO-FALSO-QUENTE-2026-08-25 (fundador: "0 vídeos e está no
          // checkout, como?") — o caso Joscha 22:10: a SESSÃO Stripe aberta às
          // 20:11 expirou sozinha 2h depois, o evento automático
          // checkout_session_expired começava com "checkout" e acendia o 🚨
          // como se a pessoa estivesse comprando AGORA. Eco de sessão morta
          // não é intenção: expired sai do gatilho (cancelled FICA — cancelar
          // exige estar lá, é sinal quente de verdade).
          if ([...names].some((n) => n.startsWith('checkout') && n !== 'checkout_session_expired')) { did.push('🚨 no checkout'); heat = 3 }
          // KINEO-PAINEL-GERANDO-2026-09-19 — "gerando" só quando a tentativa da janela NÃO terminou em falha; senão o
          // fundador lê "gerando vídeo · 1 FAILED" e acha que há render em curso (caso Axel, 18/09 23:28).
          const tentouGerar = !aguardandoRoteiro && (names.has('video_generation_started') || names.has('generate_started')) // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
          const falhouNaJanela = names.has('video_generation_failed') || names.has('generate_failed')
          const terminouNaJanela = names.has('video_generation_completed')
          if (tentouGerar && !falhouNaJanela) { did.push('🎬 gerando vídeo'); heat = Math.max(heat, 2) }
          if (tentouGerar && falhouNaJanela && !terminouNaJanela) { did.push('✋ tentou gerar e falhou'); heat = Math.max(heat, 2) }
          // KINEO-PAINEL-MONTANDO-2026-09-19 — claim fechado (crédito cobrado) sem filme pronto na janela: o filme está
          // sendo montado (pela aba ou pelo resgate). Antes aparecia "navegando" (caso Axel, 01:19 BRT).
          if (names.has('cinematic_submission_claim') && !terminouNaJanela && !falhouNaJanela) { did.push('⏳ montando (crédito cobrado, filme a caminho)'); heat = Math.max(heat, 2) }
          if (names.has('video_generation_completed')) { did.push('✅ vídeo pronto'); heat = Math.max(heat, 2) }
          if (names.has('video_downloaded')) { did.push('⬇ baixou'); heat = Math.max(heat, 2) }
          if (names.has('pricing_view') || names.has('inline_pricing_currency_resolved')) did.push('💰 viu preço')
          // KINEO-ROTULO-CREDITO-1510 — o rótulo ⚡ de modal só com modal de compra ABERTO; chip de créditos só visto na barra
          // (topup_eligibility_handoff_viewed) vira a linha fraca '👀 viu oferta de créditos'. Regra e nomes: lib/admin/rotuloCredito.ts.
          const credito = rotuloCredito(names)
          if (credito) did.push(credito)
          if ([...names].some((n) => n.startsWith('images_') || n === 'image_generated')) did.push('🖼 imagens')
          // KINEO-GUARD-VISIVEL-2026-08-25 (caso Pedro) — o bloqueio educativo
          // de roteiro-curto agora tem nome próprio e vira um chip legível em
          // vez de FAILED genérico. "crédito devolvido" é verdade desde o #325.
          if (aguardandoRoteiro || names.has('narration_guard_blocked')) did.push('✍️ completando roteiro ou aguardando revisão') // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
          if (did.length === 0) did.push('👀 navegando')

          // KINEO-LIVE-V2-2026-08-19 — o estado que faltava para a tela ser
          // legível. 'rendering' é o que explica "crédito gasto, zero vídeo".
          // KINEO-RENDERING-HONESTO-2026-08-25 (caso Pedro): started sem
          // completed ficava 'RENDERING' PARA SEMPRE mesmo depois do FAILED —
          // o fundador olhou a tela e não conseguiu saber se o render estava
          // vivo. Agora a ORDEM decide: só é rendering se o último started
          // veio DEPOIS do último completed/failed.
          // row.events vem em ordem DESC (query newest-first): indexOf = a
          // ocorrência MAIS RECENTE; índice menor = mais novo.
          const newestIdx = (name: string) => row.events.indexOf(name)
          const iStart = newestIdx('video_generation_started')
          const iDoneCandidates = [newestIdx('video_generation_completed'), newestIdx('video_generation_failed'), iCompletion].filter((i) => i >= 0) // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
          const iDone = iDoneCandidates.length > 0 ? Math.min(...iDoneCandidates) : -1
          const rendering = iStart >= 0 && (iDone === -1 || iStart < iDone)
          // KINEO-PAINEL-FILME-EM-VOO-0311 — o filme em voo, com motor e tema, ao lado do selo (lib/admin/filmeEmVoo.ts).
          const renderingFilm = rendering || did.some((d) => d.startsWith('⏳ montando')) ? filmeEmVoo(filmeEventos.get(p.id as string) ?? []) : null
          const failed = row.details.filter((event) => event.name === 'video_generation_failed' && !isNarrationCompletionEvent(event)).length // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
          const lastEngine =
            [...names].find((n) => n.startsWith('engine_')) ?? null
          const createdAt = (p as { created_at?: string }).created_at
          const hoursOld = createdAt
            ? Math.max(0, Math.round((now - Date.parse(createdAt)) / 3_600_000))
            : 0
          // KINEO-LIVE-V3-2026-08-19 — usa o CONTADOR oficial, nunca a
          // inferência '50 − saldo'. A inferência quebrava dos dois lados:
          // saldo 80 (extensão de trial devolveu créditos) virava '0 usados',
          // e um Kineo 1 debitado (1-2cr pra conta trial) virava mistério.
          const tcu = (p as { trial_credits_used?: unknown }).trial_credits_used
          const tcg = (p as { trial_credits_granted?: unknown }).trial_credits_granted
          // "4 of 50 used" ao lado de um saldo de 46 obriga quem lê a fazer
          // a conta de cabeça. Agora a linha diz as duas coisas em português:
          // quanto GASTOU e quanto SOBRA do trial.
          // KINEO-LIVE-SALDO-2026-08-20 (fundador: "gastou 36 dos 40 tambem
          // nao da pra entender") — o defeito era repetição: a célula já mostra
          // o SALDO em número grande, e o rótulo repetia esse mesmo número no
          // fim ("sobram 4"), então o 4 aparecia duas vezes e o cabeçalho ainda
          // dizia "Credits used". Agora cada coisa aparece UMA vez: o número
          // grande é o saldo (com "cr"), e este rótulo conta só a história do
          // trial — quanto foi concedido e quanto já queimou.
          const creditsUsedLabel =
            typeof tcu === 'number' && typeof tcg === 'number' && tcg > 0
              ? `trial: ${tcg} concedidos, ${tcu} queimados`
              : null
          // O extrato de hoje: em QUÊ os créditos foram (só débitos efetivos;
          // estorno não conta). É a resposta direta do pedido do fundador —
          // "diz com o quê a pessoa usou".
          const spent = spentBy.get(p.id as string)
          const media = mediaBy.get(p.id as string)
          const parts: string[] = []
          if (spent) {
            for (const [q, v] of [...spent.entries()].sort((a, b) => b[1].cr - a[1].cr)) {
              // KINEO-LIVE-LEGIVEL-2026-08-20 (fundador: "1x3 nao da pra
              // entender") — o nome do motor TERMINA em número ("Kineo 1"),
              // então "Kineo 1×3" lia como parte do nome. A quantidade vai
              // para a FRENTE e o crédito ganha rótulo: "3 vídeos no Kineo 1
              // · 4 créditos". Ninguém precisa decifrar.
              const plural = v.n === 1 ? 'vídeo' : 'vídeos'
              // KINEO-LIVE-24H-2026-08-20 (2ª leitura do fundador: "2 vídeos no
              // Kineo 1 seriam 10 créditos, está escrito 7"). A conta dele está
              // certa; o rótulo é que mentia por omissão, em duas frentes:
              //   1. O extrato soma o `cost` gravado em CADA claim, ou seja, o
              //      preço VIGENTE no dia do render. Dois vídeos feitos durante
              //      a troca de preço de hoje (2cr → 5cr) somam 7, não 10. Está
              //      historicamente correto e é assim que tem de ser — trocar
              //      pelo preço de hoje reescreveria o passado e faria o extrato
              //      divergir do que foi realmente debitado.
              //   2. A coluna VIDEOS ao lado é o total HISTÓRICO da pessoa (12),
              //      enquanto isto aqui é só das últimas 24h. Duas janelas de
              //      tempo na mesma linha, sem dizer qual é qual.
              // O conserto é falar: o período entra no texto e o crédito ganha
              // "no preço da época" quando os vídeos custaram preços diferentes.
              const mistoDePrecos = v.n > 1 && v.cr % v.n !== 0
              // KINEO-PAINEL-MONTANDO-2026-09-19 — pedidos (cobranças) × prontos (linhas em videos); o resto está montando.
              const prontos = Math.min(v.n, delivered24.get(`${p.id as string}|${q}`) ?? 0)
              const montando = v.n - prontos
              const entrega = montando === 0 ? (v.n === 1 ? 'pronto' : 'todos prontos') : `${prontos} pronto${prontos === 1 ? '' : 's'} · ${montando} montando`
              void plural
              parts.push(
                `🎬 24h: ${v.n} ${v.n === 1 ? 'pedido' : 'pedidos'} no ${rotuloMotorGrupo(q, entregueBy.get(p.id as string)?.get(q) ?? [], requestedWithoutReceipt(q), KLING4_PAID_LIVE)} (${entrega}) · ${v.cr} ${v.cr === 1 ? 'crédito' : 'créditos'}` +
                (mistoDePrecos ? ' (preço da época)' : ''),
              )
            }
          }
          if (media && media.img.size > 0) {
            const total = [...media.img.values()].reduce((a, b) => a + b, 0)
            const det = [...media.img.entries()].map(([m, n]) => `${n} no ${m}`).join(', ')
            parts.push(`🖼 24h: ${total} foto${total > 1 ? 's' : ''} (${det})`)
          }
          if (media && media.aud.size > 0) {
            const total = [...media.aud.values()].reduce((a, b) => a + b, 0)
            const det = [...media.aud.entries()].map(([m, n]) => `${n} no ${m}`).join(', ')
            parts.push(`🎙 24h: ${total} áudio${total > 1 ? 's' : ''} (${det})`)
          }
          const spentOn = parts.length > 0 ? parts.join(' · ') : null

          // KINEO-LEDGER-2026-08-25 — a equação do saldo, termo a termo.
          // Só entra termo ≠ 0: a linha comum fica "= 25 trial − 3 gastos".
          const lg = ledgerBy.get(p.id as string) ?? { bonus: 0, bought: 0, spent: 0, refunded: 0, revoked: 0 }
          const trialGranted = typeof tcg === 'number' ? tcg : 0
          const saldoReal = typeof p.video_credits === 'number' ? p.video_credits : null
          const terms: string[] = []
          if (trialGranted > 0) terms.push(`${trialGranted} trial`)
          if (lg.bonus > 0) terms.push(`+ ${lg.bonus} bônus`)
          const gifts = giftsBy.get(p.id as string) ?? { total: 0, terms: [] } // KINEO-PAINEL-ORIGEM-2026-10-13
          for (const t of gifts.terms) terms.push(t)
          const subs = subsBy.get(p.id as string) ?? { total: 0, labels: [], unknown: [], plan: null, since: null, paid: null, refused: 0, refusedLast: null, refusedWhy: null }
          for (const t of subs.labels) terms.push(t) // KINEO-RAZAO-ASSINATURA
          if (lg.bought > 0) terms.push(`+ ${lg.bought} compras`)
          if (lg.refunded > 0) terms.push(`+ ${lg.refunded} estorno`)
          if (lg.spent > 0) terms.push(`− ${lg.spent} gastos`)
          // KINEO-LEDGER-V2 — o termo que explicava 5 dos 10 "furos" da
          // auditoria: reverse trial expira e revoga o que sobrou.
          if (lg.revoked > 0) terms.push(`− ${lg.revoked} expirado`)
          const expected = trialGranted + lg.bonus + gifts.total + lg.bought + subs.total + lg.refunded - lg.spent - lg.revoked // KINEO-PAINEL-ORIGEM-2026-10-13: + presentes
          // KINEO-RAZAO-ASSINANTE-2026-09-17 — com compra sem registro de crédito a equação não tem como
          // fechar; o painel diz isso em vez de acusar "sem origem".
          const ledgerNote = subs.unknown.length > 0
            ? `compra de ${subs.unknown.join(', ')} sem registro de crédito (antes de 17/09) — a conta não fecha por isso`
            : null
          const ledgerGap = saldoReal === null || ledgerNote ? 0 : saldoReal - expected
          const filmes = vidCount.get(p.id as string) ?? 0
          // A frase de dono do assinante: plano · desde · pagou · renovações recusadas · filmes · gastos.
          const assinante = isPayingPlan((p.plan as string) ?? null) && (subs.plan || PLAN_NAME[(p.plan as string) ?? ''])
            ? [
                `${subs.plan ?? PLAN_NAME[(p.plan as string) ?? '']}${subs.since ? ` desde ${subs.since}` : ''}${subs.paid ? ` (${subs.paid})` : ''}`,
                ...subs.labels.filter((t) => t.includes('renovou')).map((t) => t.replace(/^\+ (\d+) \S+ renovou/, 'renovou +$1')),
                subs.refused > 0 ? `renovação recusada ${subs.refused}×${subs.refusedWhy ? ` (${subs.refusedWhy}${subs.refusedLast ? `, última ${subs.refusedLast}` : ''})` : ''}` : null,
                `${filmes} filme${filmes === 1 ? '' : 's'}`,
                `${lg.spent} cr gastos`,
              ].filter((x): x is string => Boolean(x)).join(' · ')
            : null
          const ledger = assinante ?? (terms.length > 0 ? `= ${terms.join(' ')}` : null)

          return {
            user_id: p.id as string,
            email: (p.email as string) ?? '',
            name: (p.name as string | null) ?? null,
            country: ((p.signup_country ?? p.last_country) as string | null) ?? null,
            minutes_ago: Math.max(0, Math.round((now - Date.parse(row.last.created_at)) / 60000)),
            last_page: row.last.path ?? null,
            arrival: liveArrivalFor(row.details, sessionStarts, p.id as string, createdAt, now),
            journey: visitJourney(row.details, p.id as string),
            credits: typeof p.video_credits === 'number' ? p.video_credits : null,
            plan: (p.plan as string | null) ?? null,
            is_paid: isPayingPlan((p.plan as string) ?? null), // KINEO-ADMIN-FONTE-UNICA: trial de $1 não é 'sub'
            is_trial: isTrialPlan((p.plan as string) ?? null),
            is_affiliate: affiliateIds.has(p.id as string) || partnerCourtesyIds.has(p.id as string),
            is_courtesy: courtesyIds.has(p.id as string),
            videos: vidCount.get(p.id as string) ?? 0,
            did,
            heat,
            source: (p.signup_utm_source as string | null) ?? null,
            rendering,
            renderingFilm,
            creditsUsedLabel,
            spentOn,
            hoursOld,
            failed,
            lastEngine,
            ledger,
            ledgerGap,
            ledgerNote,
          }
        })
        .filter((v) => v.email && !internal(v.email))
        .sort((a, b) => b.heat - a.heat || a.minutes_ago - b.minutes_ago)
      // KINEO-PAINEL-30MIN-0311 — quem não teve evento nos últimos 5 min sai do "online" e vai para a lista da meia hora.
      const estaOnline = (v: LiveVisitor) => { const r = byUser.get(v.user_id); return !!r && now - Date.parse(r.last.created_at) <= ONLINE }
      recentes = online.filter((v) => !estaOnline(v)).sort((a, b) => a.minutes_ago - b.minutes_ago)
      online = online.filter(estaOnline).sort((a, b) => Number(Boolean(b.arrival)) - Number(Boolean(a.arrival)))
    }

    const data: LiveData = {
      visitors_7d: num(c.visitors_7d),
      visitors_24h: num(c.visitors_24h),
      signups_7d: num(c.signups_7d),
      signups_24h: num(c.signups_24h),
      videos_24h: num(c.videos_24h),
      checkouts_24h: num(c.checkouts_24h),
      checkout_honesto: await checkoutHonestoPromise, // KINEO-CHECKOUT-HONESTO-2026-10-07
      online_now: online.length,
      online,
      recentes,
      generated_at: new Date().toISOString(),
    }
    return data
}
