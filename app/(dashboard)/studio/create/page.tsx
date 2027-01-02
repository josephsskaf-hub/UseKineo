// KINEO-STUDIO-UNIFICACAO-2026-08-24 — a casa de máquinas muda de endereço.
//
// ORDEM DO FUNDADOR (24/08): "cria um método pra tirar o /generate e ficar só
// com o /studio, sem problema em nenhum tipo de render, avatar nem nada".
//
// O MÉTODO, e por que ele é seguro:
// A auditoria mostrou que o Studio sempre foi o COCKPIT (escolhe motor/prompt/
// câmera) e o /generate a CASA DE MÁQUINAS (7 mil linhas: claims, compose,
// avatar, paywall, polling — o Studio já despachava para lá via router.push).
// Apagar a casa de máquinas quebraria todo render; reescrevê-la dentro do
// Studio seria meses de risco. Então ela só MUDA DE ENDEREÇO: este arquivo é
// o antigo app/(dashboard)/generate/page.tsx, com o mesmo GenerateClient,
// mesma ativação de trial, mesma telemetria — montado sob /studio/create.
// O /generate virou um porteiro fino que redireciona preservando a query
// (ver o comentário lá). Zero mudança de lógica = zero risco de render.
//
// Consequência de telemetria: eventos que gravavam path '/generate' agora
// gravam '/studio/create'. Nomes de evento (generate_arrived_server etc.) NÃO
// mudaram — funil e painéis seguem contando o mesmo funil.
import { portaDoFilme } from '@/lib/navigation/studioEntry'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { cookies, headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { voiceModeFields } from '@/lib/cinematic/filmVoice2511'
import { selectedFilmLook } from '@/lib/cinematic/filmLook2511Server'
import { maybeActivateReverseTrial } from '@/lib/reverseTrial'
import { paisDaListaConfirmado, paisDoRequest } from '@/lib/freeFilmPolicy'
import { habilitado3112 } from '@/lib/cinematic/terminaSemAba3112'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { esperaAtiva3112 } from '@/lib/espera3112'
import { isDryRunAccount } from '@/lib/cinematic/classicDryRun'
import { telaLigada2812 } from '@/lib/telaDoFim2812'
import { sameFilmReleased } from '@/lib/growth/ofertaMesmoFilme0712'
import { readKineo1Access } from '@/lib/kineo1Access'
import { bichoFalaLigado2412 } from '@/lib/cinematic/bichoFala2412' // KINEO-BICHO-FALA-2412
import { resolveKineo1Flag, seedance15sVisible } from '@/lib/engineLaunchAccess' // KINEO-ENTRADA-SEEDANCE15-2026-09-29: seedance15 = a entrada nova
import { trialFingerprintFromHeaders } from '@/lib/trialFingerprint'
import { writeServerEvent } from '@/lib/serverEvents'
import { getViralTopicById } from '@/lib/viralTopics'
import { escolherSementeDeRetorno, SEMENTE_TETO_VIDEOS } from '@/lib/returningSeed'
import { arrivouDeEmailNosso, escolherPortaDeAuth } from '@/lib/lifecycle/emailReturnDoor'
import { lerAvisoDeRecusa } from '@/lib/entrega/refusalNoticeServer'
import GenerateClient from './PedidoLocal'
import { validFilmDraftId } from '@/lib/create/homeFilmSignupReceipt'
import { routingKey, routingOptions } from '@/lib/create/pedidoNaAba2912'
import { origemDoEpisodioNaPagina } from '@/lib/proximoEpisodioLink'
import { previaPath } from '@/lib/previaDoEpisodio'
import { shouldRouteGenerateToPreview, type PreviaProfile } from '@/lib/scenePreview' // KINEO-PREVIA-CENAS-2026-10-03
import { creditCostForDuration } from '@/lib/credits/engineCost' // KINEO-PREVIA-CENAS-2026-10-03 — o saldo paga o filme pedido?
import { regraParaMostrar } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { decidirDescidaFilmeGratis, duracaoPedidaDaUrl, DESCIDA_FILME_GRATIS_EVENT, DESCIDA_FILME_GRATIS_PARAM, DESCIDA_FILME_GRATIS_VERSION } from '@/lib/growth/descidaFilmeGratis' // KINEO-PRIMEIRO-FILME-2026-10-13
import { isTrialActive } from '@/lib/reverseTrial' // KINEO-PRIMEIRO-FILME-2026-10-13
import { regionFreeFilmEligibility } from '@/lib/freeFilmPolicy' // KINEO-PRIMEIRO-FILME-2026-10-13
import { SEEDANCE_SHORT_SECONDS } from '@/lib/durationByEngine' // KINEO-PRIMEIRO-FILME-2026-10-13
import { fluxoAVisivel } from '@/lib/create/access'

// KINEO-PREVIA-CENAS-2026-10-03 — chave de motor do Studio → quality do cobrador (o mesmo mapa da rota do cinematic).
const PREVIA_STUDIO_QUALITY: Record<string, 'fast' | 'cinematic_ai' | 'cinematic_kling' | 'cinematic_veo' | 'cinematic_hollywood' | 'cinematic_h3' | 'cinematic_h3max' | 'cinematic_omni' | 'cinematic_s25'> = { // KINEO-H3MAX-2026-10-13
  fast: 'fast', seedance: 'cinematic_ai', kling: 'cinematic_kling', veo: 'cinematic_veo', hollywood: 'cinematic_hollywood', h3: 'cinematic_h3', h3max: 'cinematic_h3max', omni: 'cinematic_omni', s25: 'cinematic_s25', // KINEO-H3MAX-2026-10-13
}

// sprint-ui #11 (2026-08-30) — titulo de aba proprio. Sem isto, a aba
// mostrava o title SEO da landing ('Kineo — AI YouTube Shorts Generator
// (Official Site)') em toda tela do produto sem metadata — cliente com 3
// abas abertas nao achava a certa. Padrao das telas irmas (Library/Studio).
export const metadata = { title: 'Create a Video — Kineo' }

export const dynamic = 'force-dynamic'

type StudioCreatePageProps = {
  searchParams?: Record<string, string | string[] | undefined>
}

function createPath(searchParams: StudioCreatePageProps['searchParams']): string {
  const params = new URLSearchParams()
  for (const [rawKey, rawValue] of Object.entries(searchParams ?? {})) {
    const key = rawKey.slice(0, 64)
    const values = Array.isArray(rawValue) ? rawValue : [rawValue]
    for (const value of values) {
      if (typeof value === 'string') params.append(key, ['prompt', 'topic', 'ideia'].includes(key) ? value : value.slice(0, 2000))
    }
  }
  const query = params.toString()
  return query ? `/studio/create?${query}` : '/studio/create'
}

function firstParam(
  searchParams: StudioCreatePageProps['searchParams'],
  key: string,
): string | null {
  const value = searchParams?.[key]
  return typeof value === 'string'
    ? value
    : Array.isArray(value) && typeof value[0] === 'string'
      ? value[0]
      : null
}

export default async function StudioCreatePage({ searchParams }: StudioCreatePageProps) {
  const supabase = createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  const rawId = searchParams?.pedido
  const id = validFilmDraftId(rawId) ? rawId : undefined
  if (rawId !== undefined && !id) redirect('/create/film')
  const hints = id ? routingOptions(cookies().get(routingKey(id))?.value) : null
  const editor = '/create/film?checkout_return=' + id
  if (id && !user) redirect('/login?redirect=' + encodeURIComponent(editor))
  // Only the initial handoff can choose a shorter film or route to a preview.
  const returning = Boolean(id && (!hints || firstParam(searchParams, 'autoanalyze') !== '1'))
  if (id) searchParams = { ...hints, studio: '1', ...(!returning ? { autoanalyze: '1' } : {}), pedido: id }
  let reducedFrom: string | undefined
  const filmLook = selectedFilmLook(searchParams?.look, authError ? null : user?.email, searchParams)
  const { voice_mode: initialVoiceMode } = voiceModeFields(searchParams?.voice_mode)
  const activationEntry = firstParam(searchParams, 'signup') === '1'
    ? 'oauth_signup'
    : firstParam(searchParams, 'welcome') === '1'
      ? 'email_signup'
      : 'standard'
  const sessionId = cookies().get('kineo_event_session_id')?.value ?? null
  const path = createPath(searchParams)
  const viralTopicId = firstParam(searchParams, 'viral_topic')
  const viralTopic = getViralTopicById(viralTopicId)

  // A stale or forged id must never silently turn into an unrelated video.
  if (viralTopicId && !viralTopic) redirect('/viral-now?topic=unavailable')

  if (!user) {
    if (activationEntry !== 'standard') {
      await writeServerEvent({
        name: 'generate_activation_auth_missing',
        path: '/studio/create',
        sessionId,
        metadata: { activation_entry: activationEntry },
      })
    }
    // Resolve missing/late auth on the server and preserve the complete local
    // destination. The auth page resumes this exact activation path.
    // (Racional /signup vs /login preservado do endereço antigo: visitante
    // novo vê signup; cookie de sessão anterior manda para login.)
    //
    // KINEO-PORTA-DE-EMAIL-2026-09-06 — o cookie deixou de ser o ÚNICO sinal.
    // Clique de inbox chega sem cookie (webview do Gmail, outro aparelho) e
    // a pessoa JÁ CADASTRADA — a carta foi para a conta dela — caía em
    // /signup. Medido: /studio/create?utm_source=lifecycle&utm_medium=email
    // &utm_campaign=X → 307 /signup; 188 `d0_welcome`/7d só nessa carta. A
    // regra (exigência tripla + falha aberta) mora em
    // lib/lifecycle/emailReturnDoor.ts; aqui só se lê e se chama.
    const hasPriorSession = cookies()
      .getAll()
      .some((c) => c.name.startsWith('sb-') && c.name.includes('auth-token') && !c.name.endsWith('code-verifier')) // KINEO-COOKIE-VERIFICADOR-1511 — o verificador do OAuth abandonado não é sessão
    const veioDeEmailNosso = arrivouDeEmailNosso(searchParams)
    const authPath = escolherPortaDeAuth({
      temCookieDeSessao: hasPriorSession,
      veioDeEmailNosso,
    })
    // A CEGUEIRA: o desvio de deslogado só emitia evento fora do ramo
    // `standard` — o caso comum não emitia NADA, e por isso ninguém viu o
    // defeito acima. Agora TODO desvio conta, com a porta escolhida e os
    // dois sinais que decidiram. writeServerEvent engole erro por dentro
    // (devolve boolean): o redirect abaixo acontece sempre.
    await writeServerEvent({
      name: 'studio_create_auth_door_v1',
      path: '/studio/create',
      sessionId,
      metadata: {
        porta: authPath,
        veio_de_email: veioDeEmailNosso,
        tem_cookie: hasPriorSession,
        utm_campaign: firstParam(searchParams, 'utm_campaign'),
        utm_source: firstParam(searchParams, 'utm_source'),
        activation_entry: activationEntry,
      },
    })
    if (['prompt','topic','ideia'].some(key => firstParam(searchParams, key)?.trim()) &&
        !firstParam(searchParams, 'resume') && !firstParam(searchParams, 'create_intent')) {
      const { default: LoginComPedido } = await import('./LoginComPedido')
      return <LoginComPedido path={authPath} query={path.split('?')[1]} />
    }
    redirect(`${authPath}?redirect=${encodeURIComponent(path)}`)
  }

  const porta = id ? 'pedido' : portaDoFilme({ get: k => firstParam(searchParams, k) })

  // This return belongs to a specific Stripe receipt, even when both browser tabs share storage.
  // Never mount the legacy unlocker for a tagged return, including an unavailable or disabled receipt.
  if (firstParam(searchParams, 'wm_unlock') === '1' && searchParams?.clean_copy_video !== undefined) {
    const { default: SameFilmReceiptReturn } = await import('@/components/growth/SameFilmReceiptReturn')
    const video = typeof searchParams.clean_copy_video === 'string' ? searchParams.clean_copy_video : ''
    const session = typeof searchParams.session_id === 'string' ? searchParams.session_id : ''
    return <SameFilmReceiptReturn key={[user.id, video, session].join('/')} owner={user.id} video={video} session={session}
      enabled={!authError && sameFilmReleased(contaDaCasaExata(user.email))} />
  }

  // KINEO-TRIAL-ACTIVATION-SERVER-2026-08-07 — primeiro ponto SERVIDOR que
  // toda conta autenticada atravessa; ativação idempotente do trial (ver
  // racional completo no histórico deste arquivo em /generate).
  if (!returning) try {
    await maybeActivateReverseTrial({
      userId: user.id,
      email: user.email ?? null,
      userCreatedAt: user.created_at ?? null,
      fingerprintHash: trialFingerprintFromHeaders(headers()),
      country: paisDoRequest(headers()), // KINEO-FILME-GRATIS-POR-PAIS-2026-09-29
    })
  } catch {
    /* best-effort — a página nunca quebra por causa do trial */
  }

  // KINEO-PREVIA-CENAS-2026-10-03 — quem nasceu fora do filme grátis (region_paid_only, sem pagar, sem saldo para o filme
  // pedido) apertava Gerar e batia na recusa 402 do cinematic. Agora o Gerar do Studio desvia, no SERVIDOR e DEPOIS da
  // ativação do trial (é ela que grava o trial_status), para a prévia grátis das cenas com a mesma ideia. Só o despacho do
  // Studio (studio=1/autoanalyze=1) — link de e-mail, retomada de checkout e criação automática seguem iguais. Regra pura
  // em lib/scenePreview.ts shouldRouteGenerateToPreview; nada é gerado no desvio.
  if (!returning) try {
    const regra = await regraParaMostrar(supabase, user.id) // KINEO-CREDITO-POR-SEGUNDO-2612 — só decide a tela; quem cobra lê de novo no pedido
    const { data: prev } = await supabase.from('profiles').select('trial_status, has_paid, plan, video_credits, trial_ends_at, trial_credits_used, trial_credits_granted').eq('id', user.id).maybeSingle() // KINEO-PRIMEIRO-FILME-2026-10-13: + colunas do isTrialActive
    // [TRAVA 8.2 — vai do fundador 13/10 'tudo sim nos 3 consertos'] KINEO-PRIMEIRO-FILME-2026-10-13 (CONSERTO 1) — o pedido de
    // Seedance 1.5 de 35/60/90 s (link de SEO/ChatGPT/campanha com duration=60, ou a escolha no /studio) que o saldo do teste
    // (10 cr) ou da região (14 cr) NÃO paga, mas paga o filme grátis de 15 s, DESCE para 15 s aqui — antes da prévia de cenas
    // (que levava ao /pricing) e antes da parede de crédito do cliente. Regra pura em lib/growth/descidaFilmeGratis.ts; o
    // direito ao filme grátis é o MESMO do cinematic (isTrialActive | regionFreeFilmEligibility) e não muda. Criação
    // automática (create_intent) e retomada (resume) decidem a própria duração e não passam aqui. A URL ganha
    // free_film_from=<pedido> (a nota honesta lê daqui); o pedido local continua integral na aba.
    {
      const descidaDuracao = duracaoPedidaDaUrl(firstParam(searchParams, 'duration'), firstParam(searchParams, 'engine')) // KINEO-PRIMEIRO-FILME-2026-10-13
      const descidaPerfil = prev as (PreviaProfile & { trial_ends_at?: string | null; trial_credits_used?: number | null; trial_credits_granted?: number | null }) | null // KINEO-PRIMEIRO-FILME-2026-10-13
      const descidaPlano = typeof descidaPerfil?.plan === 'string' ? descidaPerfil.plan.trim().toLowerCase() : '' // KINEO-PRIMEIRO-FILME-2026-10-13
      const descida = porta === 'pedido' && !origemDoEpisodioNaPagina(searchParams) && !firstParam(searchParams, 'create_intent') && !firstParam(searchParams, 'resume') && (id || (firstParam(searchParams, 'prompt') ?? '').trim())
        ? decidirDescidaFilmeGratis({ // KINEO-PRIMEIRO-FILME-2026-10-13
          engine: firstParam(searchParams, 'engine'),
          requestedSeconds: descidaDuracao,
          balance: typeof descidaPerfil?.video_credits === 'number' ? descidaPerfil.video_credits : null,
          paid: descidaPerfil ? descidaPerfil.has_paid === true || !(descidaPlano === '' || descidaPlano === 'free') : null,
          freeFilmEntitled: descidaPerfil ? isTrialActive(descidaPerfil) || regionFreeFilmEligibility(descidaPerfil) === 'eligible' : null,
          shortSeconds: SEEDANCE_SHORT_SECONDS,
          shortVisible: seedance15sVisible(user.email),
          custoSeedance: (s: number) => creditCostForDuration('cinematic_ai', true, s, regra),
        })
        : null // KINEO-PRIMEIRO-FILME-2026-10-13
      if (descida?.descer) { // KINEO-PRIMEIRO-FILME-2026-10-13
        await writeServerEvent({ name: DESCIDA_FILME_GRATIS_EVENT, userId: user.id, path: '/studio/create', sessionId, metadata: { surface: 'studio_create_server', requested_seconds: descida.de, to_seconds: descida.para, balance: descidaPerfil?.video_credits ?? null, requested_cost: descida.custoPedido, short_cost: descida.custoCurto, trial_status: descidaPerfil?.trial_status ?? null, autoanalyze: firstParam(searchParams, 'autoanalyze') === '1', studio: firstParam(searchParams, 'studio') === '1', version: DESCIDA_FILME_GRATIS_VERSION } }) // KINEO-PRIMEIRO-FILME-2026-10-13
        if (id) {
          reducedFrom = String(descida.de)
          searchParams = { ...searchParams, duration: String(descida.para) }
        } else {
          const descidaQuery = new URLSearchParams() // KINEO-PRIMEIRO-FILME-2026-10-13
          for (const [k, v] of Object.entries(searchParams ?? {})) for (const x of Array.isArray(v) ? v : [v]) if (typeof x === 'string' && k !== 'duration' && k !== DESCIDA_FILME_GRATIS_PARAM) descidaQuery.append(k, x) // KINEO-PRIMEIRO-FILME-2026-10-13
          descidaQuery.set('duration', String(descida.para)) // KINEO-PRIMEIRO-FILME-2026-10-13
          descidaQuery.set(DESCIDA_FILME_GRATIS_PARAM, String(descida.de)) // KINEO-PRIMEIRO-FILME-2026-10-13
          redirect(`/studio/create?${descidaQuery.toString()}`) // KINEO-PRIMEIRO-FILME-2026-10-13
        }
      } // KINEO-PRIMEIRO-FILME-2026-10-13
    }
    const engineParam = firstParam(searchParams, 'engine')
    const quality = PREVIA_STUDIO_QUALITY[engineParam ?? ''] ?? null
    const seconds = Number(firstParam(searchParams, 'duration'))
    const filmCost = quality ? creditCostForDuration(quality, true, Number.isFinite(seconds) && seconds > 0 ? seconds : 60, regra) : null
    const params = {
      studio: firstParam(searchParams, 'studio'),
      autoanalyze: firstParam(searchParams, 'autoanalyze'),
      prompt: firstParam(searchParams, 'prompt'),
      ...(id && hints ? { localPromptLength: Number(hints.chars) } : {}),
      create_intent: firstParam(searchParams, 'create_intent'),
      resume: firstParam(searchParams, 'resume'),
    }
    // A prévia genérica escreve narração. Diálogo passa pelo saldo normal e pelo escritor que sabe perguntar.
    if (initialVoiceMode !== 'characters' && porta === 'pedido' && shouldRouteGenerateToPreview({ profile: prev as PreviaProfile | null, params, filmCost, freeShortFilmCost: engineParam === 'seedance' && seedance15sVisible(user.email) ? creditCostForDuration('cinematic_ai', true, SEEDANCE_SHORT_SECONDS, regra) : null })) { // KINEO-PRIMEIRO-FILME-2026-10-13: + freeShortFilmCost
      await writeServerEvent({ name: 'scene_preview_routed', userId: user.id, path: '/studio/create', metadata: { engine: engineParam, seconds: Number.isFinite(seconds) ? seconds : null, film_cost: filmCost } })
      if (id) redirect('/studio/previa?pedido=' + id)
      redirect(previaPath({ parentVideoId: origemDoEpisodioNaPagina(searchParams), prompt: params.prompt ?? '', engine: engineParam, duration: firstParam(searchParams, 'duration'), language: firstParam(searchParams, 'language'), look: filmLook, ...(searchParams?.look_changed === '1' && { look_changed: true }), publicLookEntry: searchParams?.look_source === 'create_film', ...(initialVoiceMode ? { voiceMode: initialVoiceMode, scriptMode: firstParam(searchParams, 'script_mode') } : {}) }))
    }
  } catch (e) {
    // redirect() do Next lança de propósito: deixa passar. Qualquer outra falha = o caminho de sempre.
    if (e && typeof e === 'object' && 'digest' in e && String((e as { digest?: unknown }).digest).startsWith('NEXT_REDIRECT')) throw e
  }

  await writeServerEvent({
    name: 'generate_arrived_server',
    userId: user.id,
    path: '/studio/create',
    sessionId,
    dedupeMinutes: 30,
    metadata: {
      activation_entry: activationEntry,
      has_prompt: Boolean(id || firstParam(searchParams, 'prompt')?.trim() || viralTopic?.prompt),
      autoanalyze: firstParam(searchParams, 'autoanalyze') === '1',
      viral_topic_id: viralTopic?.id ?? null,
    },
  })

  // sprint-v1v4 #28 (2026-09-01) — A CAIXA EM BRANCO DE QUEM JA VOLTOU.
  // 82 das 285 pessoas de 1 video voltaram a esta tela e so 36 clicaram no
  // primeiro botao: 46 abrem o Studio de novo e nao apertam nada. O
  // pre-preenchimento que existe hoje (#455, dentro do GenerateClient) e
  // explicitamente so para quem NUNCA fez video ("never touches returning
  // users"). Aqui, no servidor, quem ja fez 1 a 3 videos e chegou SEM ideia na
  // URL recebe uma linha curta da prateleira que a #16 mediu convertendo 13x
  // melhor. Uma linha, editavel, nunca o roteiro inteiro. Sem ideia na URL =
  // sem risco de atropelar texto de ninguem.
  let seedPrompt = viralTopic?.prompt ?? ''
  const jaTemIdeiaNaUrl = Boolean(id ||
    (firstParam(searchParams, 'prompt') ?? '').trim() ||
      (firstParam(searchParams, 'topic') ?? '').trim() ||
      viralTopic,
  )
  if (!jaTemIdeiaNaUrl) {
    try {
      const { data: recentes } = await supabase
        .from('videos')
        .select('topic')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(SEMENTE_TETO_VIDEOS)
      const feitos = recentes?.length ?? 0
      const semente = escolherSementeDeRetorno({
        userId: user.id,
        videosFeitos: feitos,
        topicosAnteriores: (recentes ?? []).map((r) => (r as { topic?: string | null }).topic ?? ''),
        jaTemIdeiaNaUrl: false,
      })
      if (semente) {
        seedPrompt = semente.texto
        await writeServerEvent({
          name: 'create_returning_seed_shown',
          userId: user.id,
          path: '/studio/create',
          sessionId,
          dedupeMinutes: 30,
          metadata: {
            topic_id: semente.topicId,
            vertical: semente.vertical,
            videos_feitos: feitos,
            descartados_por_repeticao: semente.descartadosPorRepeticao,
          },
        })
      }
    } catch {
      /* best-effort — a tela de criar nunca quebra por causa de uma sugestao */
    }
  }

  // ═══ KINEO-RECUSA-QUE-NINGUEM-LEU-2026-09-09 ═══════════════════════════════
  // A trava de narração recusa com um 422 exemplar (segundos de fala, palavras
  // que faltam, duração que caberia, sem cobrar) — e esse 422 tem UM leitor no
  // produto inteiro: o `GenerateClient` montado. No auto-start a pessoa já foi
  // embora quando a resposta chega, e a recusa acontece para ninguém: 15 das 30
  // pessoas medidas em 30 dias não souberam por NENHUM canal. Aqui, no
  // servidor, a recusa que ela não leu volta a existir na tela que ela de fato
  // reabre (14 das 31 da coorte, contra 2 de 31 no /api/next-action). Nada de
  // e-mail, nada de crédito, nada de render. Ver lib/entrega/refusalNotice.ts.
  const refusalNotice = await lerAvisoDeRecusa(user.id)

  // KINEO-KINEO1-FORA-2026-09-29 — a régua de quem continua vendo o Kineo 1 (lib/engineLaunch.ts kineo1Visible),
  // resolvida AQUI no servidor e entregue pronta. Nesta entrega (E1) o GenerateClient só recebe a prop; quem passa a
  // esconder o motor com ela é a E2b. Best-effort: falha de leitura = sem legado (a casa segue vendo pelo e-mail).
  // Composição única em resolveKineo1Flag (lib/engineLaunch.ts): só lê o legado para has_paid === true. O guardião
  // scripts/test-kineo1-fora-vitrine-2026-09-29.mjs EXECUTA esta instrução, do `const kineo1` ao `.catch`.
  const kineo1 = await resolveKineo1Flag(
    user.email,
    async () => ((await supabase.from('profiles').select('has_paid').eq('id', user.id).maybeSingle()).data as { has_paid?: boolean | null } | null)?.has_paid === true,
    () => readKineo1Access(user.id).then((l) => { if (l.ok === false) throw new Error('kineo1_legacy_unreadable'); return l }),
  ).catch(() => null) // KINEO-ENTRADA-SEEDANCE15-2026-09-29 (pendência 5 da E1): falha = null ('não sei'), nunca "sem legado"

  return (
    <Suspense fallback={null}>
      <GenerateClient
        key={user.id + ':' + porta + (id ?? '')} id={id} reducedFrom={reducedFrom} returning={returning}
        paisConfirmado={Boolean(paisDaListaConfirmado(paisDoRequest(headers())))}
        initialViralPrompt={seedPrompt}
        initialUserId={user.id}
        readyEmail={Boolean(user.email && process.env.RESEND_API_KEY)}
        espera3112={esperaAtiva3112(contaDaCasaExata(user.email))}
        internalWait3112={contaDaCasaExata(user.email)}
        {...(isDryRunAccount(user.email) ? { casa3112: true } : {})}
        {...(habilitado3112(user.email) ? { acompanharAba: true } : {})}
        {...(telaLigada2812(contaDaCasaExata(user.email)) ? { telaFinal2812: true } : {})}
        initialChipSeed={Math.random()}
        refusalNotice={refusalNotice}
        kineo1Visible={kineo1}
        fluxoA={fluxoAVisivel(user.email)}
        seedance15={seedance15sVisible(user.email)}
        {...(sameFilmReleased(contaDaCasaExata(user.email)) && paisDaListaConfirmado(paisDoRequest(headers())) ? { sameFilmOfferEnabled: true } : {})}
        {...(filmLook ? { filmLook, publicLookEntry: searchParams?.look_source === 'create_film' } : {})}
        {...(initialVoiceMode ? { initialVoiceMode } : {})}
        {...(bichoFalaLigado2412(user.email) ? { cartoonTalk: true } : {})}
      />
    </Suspense>
  )
}
