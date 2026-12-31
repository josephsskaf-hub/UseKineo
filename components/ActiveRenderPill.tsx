'use client'

import { useMensagem, useTelaCoordenada } from '@/components/Maestro2912'
import { useEntrega3112 } from '@/components/video/Entrega3112'
import WaitingFilm from '@/components/video/WaitingFilm3112'

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-GLOBAL-RENDER-PILL-2026-08-05 — "take me back to my render", anywhere.
//
// THE INCIDENT (05/08, the founder himself): he started a render, navigated
// away from /generate (viral-now, history, pricing — anywhere), and the video
// was simply GONE from the UI. It kept rendering server-side and it landed in
// `videos`, but nothing on screen said so and nothing offered a way back.
//
// The server truth already exists: /api/compose/active (KINEO-RESUME-RENDER-
// 2026-08-04) answers rendering | completed | none for the signed-in user.
// GenerateClient already consumes it — but ONLY on /generate. This component
// carries that same answer to every other dashboard page as a small floating
// pill.
//
// DELIBERATELY NOT A SECOND RENDER POLLER. The pill never talks to
// /api/compose/status and never touches Creatomate; the "Check progress"
// action just NAVIGATES to /generate, where the existing card + its
// resumeServerActiveRender() path take over the real polling. One render
// state machine, still, exactly where it already lives.
//
// Cost control (this thing is mounted on every authenticated page):
//   • one probe on mount and on route change (throttled to 1 per 10s)
//   • while a render is live: one probe every 15s
//   • state 'none' → NO interval at all (the common case costs nothing)
//   • tab hidden → interval torn down; a fresh probe fires on return
//     (visibilitychange), so a render that finished in the background shows
//     up the moment the user comes back.
//
// Suppressed on /generate: that page already renders the same two cards, and
// two copies of the same sentence on one screen is noise, not reassurance.
// ═══════════════════════════════════════════════════════════════════════════

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { trackEvent } from '@/lib/analytics'
import { buildStudioSeriesReviewHref } from '@/lib/navigation/studioSeriesReview'
import { useSeriesDoorSeen } from '@/lib/seriesDoorImpressions'
// KINEO-SPRINT-V1V4-2026-08-31 (#15) — a fila da espera (#14) so existia numa
// tela. O proprio "Watch" desta pilula manda a pessoa para /history, onde a
// ideia guardada NAO aparece: a promessa "it'll be waiting" morria no primeiro
// clique. A pilula e a unica superficie global do produto autenticado — e
// portanto o unico lugar onde a fila pode cumprir a promessa em qualquer pagina.
import {
  lerIdeiaDaFila,
  limparFila,
  type IdeiaNaFila,
} from '@/lib/proximoEpisodioFila'
// KINEO-PILULA-FANTASMA-2026-09-03 (#9) — 54 dos 95 cliques em 'rendering'
// (14 dias) apontavam para um render SEM id, que /studio/create nao sabe
// religar: o clique nao mudava nada e a pessoa clicava de novo (16 vezes no
// pior caso, 03/09 23:00 BRT). A decisao de destino agora e funcao pura.
// KINEO-HISTORICO-RENDER-VIVO-2026-09-04 (#10) — o #9 mandou o render sem id
// para /history, e a pilula e montada em TODA pagina autenticada: clicar
// "My Videos" ESTANDO em /history era router.push da rota atual — nada muda
// na tela, que e literalmente o loop de 16 cliques que o #9 mediu, mudado de
// lugar. `mesmaTela` e a trava.
import { alvoDaPilula, FRASE_RENDER_NO_MOTOR, mesmaTela } from '@/lib/renderPillTarget'
import { FIRST_FILM_READY_VIEWED, firstFilmReadyKey, readyFilmId } from '@/lib/growth/firstFilmReadyGate1012'

import { announceLibraryReady } from '@/lib/library/libraryReady1312'
import { listenForFilmReady } from '@/lib/filmReadySignal1312'
import { useAccountActor } from '@/components/AccountActorContext'
import { parseVideoQualityFailure, type VideoQualityFailure } from '@/lib/cinematic/qualityFailureUi'
import { jaViu2812 } from '@/lib/create/filmeEmAndamento2812' // FILME-EM-ANDAMENTO-2812

const POLL_MS = 15000
const MIN_PROBE_GAP_MS = 10000
// Remembers the LAST video the user waved away, so a dismissed "ready" pill
// never comes back for that video — but the next render still gets one.
const DISMISS_KEY = 'kineo_render_pill_dismissed'

type Probe =
  | { state: 'rendering'; renderId: string | null; resumable: boolean; startedAtMs: number; segundos?: number; motor?: string }
  | { state: 'completed'; videoId: string | null; title: string | null; seriesSeed: string | null } & { url?: string; capa?: string; esperando?: { actor: string; pronto: number } }
  // KINEO-RENDER-MORTO-2026-09-01: estado terminal e honesto — o render morreu antes de virar video.
  | { state: 'failed'; message: string; startedAtMs: number } & { failure: VideoQualityFailure | null }
  | null

function formatElapsedShort(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return minutes > 0 ? `${minutes}m ${String(seconds).padStart(2, '0')}s` : `${seconds}s`
}

function probeIdentity(probe: Probe): string {
  if (!probe) return ''
  return probe.state === 'rendering'
    ? `r:${probe.renderId ?? 'pending'}`
    : probe.state === 'failed'
      ? `f:${probe.startedAtMs}`
      : `v:${probe.videoId ?? 'unknown'}`
}

/** FILME-EM-ANDAMENTO-2812 — o que a sonda leu, para a tela de criar desenhar a linha dela. `filme` só troca quando chega outra leitura; `tocar` mede o toque, que nunca sai da página; `visto` = a pessoa viu o filme ali, e o aviso dele não repete. */
export type FilmeNaCriacao = { filme: Extract<Probe, { state: 'rendering' | 'completed' }>; agora: number; tocar: () => void; visto: () => void; episodio?: () => void }

/** `naCriacao`: em /create/film e /create/cartoon a mesma sonda desenha uma linha dentro da tela, no lugar da pílula flutuante. null = nada a dizer. */
export default function ActiveRenderPill({ naCriacao }: { naCriacao?: (f: FilmeNaCriacao | null, failure?: VideoQualityFailure | null) => ReactNode }) {
  // sprint-retencao #15 — a pilula somou 7 cliques de `render_pill` em 30d e
  // zero impressao. So telemetria: a pilula continua identica.
  const { registrarPorta } = useSeriesDoorSeen()
  const pathname = usePathname()
  const router = useRouter()
  const actor = useAccountActor(), naTelaDeCriar = naCriacao !== undefined // FILME-EM-ANDAMENTO-2812
  const entrega = useEntrega3112()
  const home = pathname === '/' && !!entrega
  const aguardaConta = !!entrega && actor !== entrega
  // /generate owns this information already (server-truth resume cards).
  // KINEO-STUDIO-PORTA-UNICA-2026-08-25: o GenerateClient mora agora em
  // /studio/create (o /generate virou porteiro) — a supressão acompanha a
  // mudança, senão o card de resume e a pílula aparecem JUNTOS na mesma tela.
  // KINEO-ADS-CONSERTOS-1410 — QA 14/10: no /ads a pílula "Your video is ready / Next episode →" cobria os cartões e o
  // KINEO-ADS-CONSERTOS-1410 — player do anúncio. O Studio Ads tem a própria tela de progresso e entrega: lá ela não aparece.
  const suppressed = naTelaDeCriar ? false :
    (pathname ?? '').startsWith('/generate') || (pathname ?? '').startsWith('/studio/create') ||
    (pathname ?? '').startsWith('/ads') || (pathname ?? '').startsWith('/account') // KINEO-ADS-CONSERTOS-1410 · KINEO-SITE-NOVO-0812: não cobre a zona de perigo em /account

  const coordenada = useTelaCoordenada()
  const [consultou, concluir] = useState(false)
  const [visto, anotar] = useState<string | null>(null)
  useEffect(() => {
    anotar(null)
    if (!actor || !coordenada) return
    const chave = firstFilmReadyKey(actor)
    const ler = (e: Event) => {
      const d = (e as CustomEvent).detail
      if (d?.actor === actor) anotar(d.film)
      else if ((e as StorageEvent).key === chave) anotar((e as StorageEvent).newValue)
    }
    window.addEventListener(FIRST_FILM_READY_VIEWED, ler)
    window.addEventListener('storage', ler)
    return () => {
      window.removeEventListener(FIRST_FILM_READY_VIEWED, ler)
      window.removeEventListener('storage', ler)
    }
  }, [actor, coordenada])
  const [probe, setProbe] = useState<Probe>(null)
  const acompanhando = useRef(false)
  // FILME-PRONTO-NA-FRENTE-3112 — a janela do filme está aberta: nenhuma releitura troca nem tira o cartão até a pessoa fechar.
  const assistindo = useRef(false)
  const [aberta, abrir] = useState(false)
  const finishedId = probe?.state === 'completed' ? readyFilmId(probe.videoId) : null
  useEffect(() => {
    if (pathname === '/library' && finishedId) return announceLibraryReady(finishedId)
  }, [pathname, finishedId])

  const [tick, setTick] = useState(() => Date.now())
  const [dismissedId, setDismissedId] = useState<string | null>(null)
  const [visible, setVisible] = useState(true)
  const inFlightRef = useRef(false)
  const lastProbeAtRef = useRef(0)
  const shownRef = useRef<string>('')
  // #15 — a ideia guardada na espera, lida do localStorage. Relida a cada
  // troca de rota e a cada volta de aba: a fila pode ter sido escrita (ou
  // usada) em OUTRA aba, e uma pilula que promete uma ideia que ja foi gasta
  // seria pior do que nenhuma pilula.
  const [fila, setFila] = useState<IdeiaNaFila | null>(null)
  const filaShownRef = useRef<string>('')

  useEffect(() => {
    try {
      setDismissedId(localStorage.getItem(DISMISS_KEY))
    } catch {
      /* private mode — the pill just stays dismissible per session */
    }
  }, [])

  useEffect(() => {
    if (home) return
    if (naTelaDeCriar) return // a ideia guardada é a que está na caixa
    if (suppressed) {
      // Em /studio/create o cartao da propria tela e o dono da fila; duas
      // vozes falando da mesma ideia na mesma tela e ruido.
      setFila(null)
      return
    }
    setFila(lerIdeiaDaFila())
    const onVisible = () => {
      if (document.visibilityState === 'visible') setFila(lerIdeiaDaFila())
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [suppressed, naTelaDeCriar, pathname, home])

  const runProbe = useCallback(
    async (force: boolean) => {
      if (aguardaConta) return
      if (suppressed || assistindo.current) return
      if (inFlightRef.current) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      const now = Date.now()
      if (!force && now - lastProbeAtRef.current < MIN_PROBE_GAP_MS) return
      inFlightRef.current = true
      lastProbeAtRef.current = now
      try {
        const res = entrega ? await fetch('/api/compose/active?nao_visto=1', { cache: 'no-store' })
          : await fetch('/api/compose/active', { cache: 'no-store' })
        if (!res.ok) {
          if (naTelaDeCriar && res.status >= 500) return // um soluço do servidor não apaga a linha nem fecha a espera: a próxima leitura diz
          // 401 (signed out) or a degraded probe: show nothing, never a wrong
          // claim about someone's video.
          setProbe(null)
          return
        }
        const data = (await res.json().catch(() => null)) as Record<string, unknown> | null
        if (assistindo.current) return // abriu enquanto a resposta vinha
        if (naTelaDeCriar && data?.degraded === true) return
        let next: Probe = null
        if (data && data.state === 'rendering') {
          const startedAtMs = Date.parse(typeof data.started_at === 'string' ? data.started_at : '')
          const renderIdLido =
            typeof data.render_id === 'string' && data.render_id.trim() ? data.render_id.trim() : null
          next = {
            state: 'rendering',
            renderId: renderIdLido,
            // A sonda ja separava os dois mundos (o cinematografico responde
            // resumable:false); a pilula so precisava parar de ignorar o aviso.
            // Sem id nao ha o que religar — a fonte mais restritiva vence,
            // entao um resumable:true com id nulo tambem cai no caminho novo.
            resumable: data.resumable !== false && Boolean(renderIdLido),
            startedAtMs: Number.isFinite(startedAtMs) ? startedAtMs : Date.now(),
            ...(typeof data.duration === 'number' ? { segundos: data.duration } : {}),
            ...(typeof data.quality === 'string' ? { motor: data.slow === true ? 'kling4' : data.quality } : {}),
          }
        } else if (data && data.state === 'failed') {
          const failedStartedAtMs = Date.parse(typeof data.started_at === 'string' ? data.started_at : '')
          const rawMessage = typeof data.message === 'string' ? data.message.trim() : ''
          next = {
            state: 'failed',
            message: rawMessage.slice(0, 240),
            failure: data.qualityCheckFailed === true ? parseVideoQualityFailure(data) : null,
            startedAtMs: Number.isFinite(failedStartedAtMs) ? failedStartedAtMs : Date.now(),
          }
        } else if (data && data.state === 'completed' && (!entrega || (data.nao_visto === true && data.owner_id === entrega))) {
          next = {
            state: 'completed',
            ...(entrega ? { esperando: { actor: entrega, pronto: Date.parse(String(data.completed_at)) } } : {}),
            videoId: typeof data.video_id === 'string' && data.video_id ? data.video_id : null,
            title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : null,
            seriesSeed:
              typeof data.series_seed === 'string' && data.series_seed.trim()
                ? data.series_seed.trim()
                : typeof data.title === 'string' && data.title.trim()
                  ? data.title.trim()
                  : null,
            ...(typeof data.video_url === 'string' && data.video_url ? { url: data.video_url } : {}),
            ...(typeof data.thumbnail_url === 'string' && data.thumbnail_url ? { capa: data.thumbnail_url } : {}),
          }
        }
        // PAREDE-NASCENDO-2512 — o pedido entrou e o servidor ainda prepara o filme: para quem olha, ele já está sendo feito. Sem id: leva à Library, como todo filme no motor.
        const comecouEmMs = data && data.state !== 'rendering' && data.state !== 'failed' && typeof data.starting_at === 'string' ? Date.parse(data.starting_at) : NaN
        if (Number.isFinite(comecouEmMs) && !(data?.state === 'completed' && Date.parse(String(data.completed_at)) > comecouEmMs)) next = { state: 'rendering', renderId: null, resumable: false, startedAtMs: comecouEmMs }
        if (next?.state !== 'completed') acompanhando.current = next?.state === 'rendering'
        setProbe(next)
        setTick(Date.now())
      } catch {
        // silent — a floating hint must never break the page it floats over
      } finally {
        concluir(true)
        inFlightRef.current = false
      }
    },
    [suppressed, naTelaDeCriar, entrega, aguardaConta],
  )

  const nadaAnda = naTelaDeCriar && probe?.state !== 'rendering' // na tela de criar, sem filme em andamento não há o que escutar
  useEffect(() => {
    if (home) return
    if (suppressed || nadaAnda) return
    return listenForFilmReady(() => { void runProbe(true) })
  }, [suppressed, nadaAnda, runProbe, home])

  // Mount + every route change. A render started on /generate is picked up the
  // moment the user navigates away — which is exactly when they need the pill.
  useEffect(() => {
    void runProbe(false)
  }, [pathname, runProbe])

  useEffect(() => {
    if (typeof document === 'undefined') return
    const onVisibility = () => {
      const isVisible = document.visibilityState === 'visible'
      setVisible(isVisible)
      if (isVisible) void runProbe(true)
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [runProbe])

  // Poll ONLY while something is actually happening and the tab is in front.
  // Keyed on a boolean, not on the probe object, so a probe that confirms the
  // same state does not tear down and rebuild the interval every 15s.
  // KINEO-RENDER-MORTO-2026-09-01: 'completed' e 'failed' sao terminais — nao ha o que sondar.
  const hasActiveRender = probe?.state === 'rendering'
  useEffect(() => {
    if (suppressed || !visible || !hasActiveRender) return
    const id = setInterval(() => void runProbe(true), POLL_MS)
    return () => clearInterval(id)
  }, [suppressed, visible, hasActiveRender, runProbe])

  // Local 1s clock for the elapsed label — no network involved.
  useEffect(() => {
    if (suppressed || !visible || probe?.state !== 'rendering') return
    const id = setInterval(() => setTick(Date.now()), 1000)
    return () => clearInterval(id)
  }, [suppressed, visible, probe?.state])

  const identity = probeIdentity(probe)
  // #10 — a pilula de RENDER nao aparece na tela que ja mostra o render. A
  // condicao mora no `hidden` (e nao so no JSX) de proposito: senao o efeito
  // de impressao gravaria `active_render_pill_shown` para uma pilula que
  // ninguem viu, e a medicao do #9 mentiria na primeira tela consertada.
  const renderNaPropriaTela = !naTelaDeCriar &&
    probe?.state === 'rendering' &&
    mesmaTela(
      alvoDaPilula({ state: 'rendering', renderId: probe.renderId, resumable: probe.resumable }).href,
      pathname,
    )
  const espera = probe?.state === 'completed' ? probe.esperando : undefined
  const cartao = !!espera && espera.actor === entrega && actor === entrega && !!finishedId &&
    !!probe && probe.state === 'completed' && !!probe.url && Number.isFinite(espera.pronto) &&
    (aberta || (visto !== finishedId && !jaViu2812(actor, finishedId)))
  const oculto = home || !!espera || (!!entrega && probe?.state === 'completed') ||
    // O retorno consulta também reproduções e downloads em outro aparelho.
    // Na Library o aviso de pronto é dele. A sonda continua atualizando a coleção.
    (coordenada && probe?.state === 'completed' && ((pathname === '/library' && !acompanhando.current) || pathname === '/studio/film-ready' ||
      !!finishedId && visto === finishedId || jaViu2812(actor, probe.videoId))) ||
    suppressed ||
    !probe ||
    renderNaPropriaTela ||
    (probe.state !== 'rendering' && dismissedId != null && dismissedId === identity) ||
    // FILME-EM-ANDAMENTO-2812 — a linha só fala do filme que anda e do que ficou pronto sem a pessoa ver.
    (naTelaDeCriar && (probe.state === 'failed' || (probe.state === 'completed' && (!probe.url || jaViu2812(actor, probe.videoId)))))

  const entregar = useMensagem('entrega', cartao)
  const mostrar = useMensagem(probe?.state === 'failed' && probe.failure ? 'dinheiro' : probe?.state === 'rendering' ? 'render' : 'pilula',
    !suppressed && !consultou ? 'aguarde' : !oculto)
  const hidden = !mostrar
  useEffect(() => {
    if (hidden || !probe) return
    if (shownRef.current === identity) return
    shownRef.current = identity
    void trackEvent('active_render_pill_shown', {
      state: probe.state,
      // #9 — sem este campo a classe fantasma so era visivel por deducao
      // (render_id nulo). Agora ela tem nome no proprio evento.
      resumable: probe.state === 'rendering' ? probe.resumable : null,
      render_id: probe.state === 'rendering' ? probe.renderId : null,
      video_id: probe.state === 'completed' ? probe.videoId : null,
      path: pathname ?? null,
    })
  }, [hidden, probe, identity, pathname])

  // Impressao da pilula de fila. Chave = a propria semente, para uma troca de
  // rota nao recontar a mesma ideia.
  const filaPillVisible = useMensagem('ideia', !suppressed && fila !== null && probe?.state !== 'rendering')
  useEffect(() => {
    if (!filaPillVisible || !fila) return
    if (filaShownRef.current === fila.seed) return
    filaShownRef.current = fila.seed
    void trackEvent('next_idea_pill_shown', {
      chars: fila.seed.length,
      queued_at_stage: fila.stage ?? null,
      with_ready_video: probe?.state === 'completed',
      path: pathname ?? null,
    })
  }, [filaPillVisible, fila, probe?.state, pathname])

  // #15 — a fila so pode virar botao quando NAO ha render em voo. Com um render
  // rodando, o gate de render ativo recusaria o segundo, e o botao seria mentira
  // (a mesma trava que a #14 respeitou na tela de espera).

  function handleFilaGo(ideia: IdeiaNaFila) {
    void trackEvent('next_idea_started', {
      source: 'render_pill',
      waited_s: Math.max(0, Math.floor((Date.now() - ideia.savedAt) / 1000)),
      queued_at_stage: ideia.stage ?? null,
      path: pathname ?? null,
    })
    limparFila()
    setFila(null)
    // Mesmo endereco que a tela de video pronto usa (idea_source distingue de
    // onde partiu), para existir UM caminho de "2o video pela fila" no produto.
    router.push(
      `/studio/create?${new URLSearchParams({
        prompt: ideia.seed,
        autoanalyze: '1',
        idea_source: 'wait_queue_pill',
      }).toString()}`,
    )
  }

  function handleFilaDismiss() {
    void trackEvent('next_idea_cleared', { source: 'render_pill', path: pathname ?? null })
    limparFila()
    setFila(null)
  }

  if ((entregar || aberta) && espera && finishedId && probe?.state === 'completed' && probe.url) {
    return <WaitingFilm key={espera.actor + finishedId} actor={espera.actor} id={finishedId}
      src={probe.url} title={probe.title} poster={probe.capa} readyAt={espera.pronto} onde={pathname}
      onOpen={sim => { assistindo.current = sim; abrir(sim) }} onSeen={() => anotar(finishedId)} />
  }
  if (hidden || !probe) {
    if (naCriacao) return <>{naCriacao(null, probe?.state === 'failed' ? probe.failure : null)}</>
    // Sem render e sem aviso de pronto — mas com uma ideia guardada. Este e o
    // caminho de volta que os 31 medidos (presentes no site depois do 1o video,
    // zero cliques em gerar) nao tinham em pagina nenhuma.
    if (!filaPillVisible || !fila) return null
    return <FilaLinedUpPill ideia={fila} onGo={handleFilaGo} onDismiss={handleFilaDismiss} />
  }

  const isRendering = probe.state === 'rendering'
  const isFailed = probe.state === 'failed'
  // #9 — UMA decisao de destino para o clique, o rotulo e a medicao. Enquanto
  // eram tres decisoes soltas, o botao podia prometer uma porta que a tela de
  // destino nao sabia abrir.
  const alvo = alvoDaPilula({
    state: probe.state,
    renderId: probe.state === 'rendering' ? probe.renderId : null,
    resumable: probe.state === 'rendering' ? probe.resumable : false,
    videoId: probe.state === 'completed' ? readyFilmId(probe.videoId) : null,
    telaDeCriar: naTelaDeCriar ? pathname : null,
  })
  const renderNoMotor = isRendering && !alvo.religavel
  // #10 — o clique mudaria de tela? Se nao, a pilula NAO se oferece: em
  // /history quem conta o estado do render agora e o cartao da propria
  // pagina (components/HistoryActiveRenderCard), que le a MESMA sonda. Duas
  // vozes dizendo a mesma coisa na mesma tela, uma delas com um botao que
  // nao faz nada, e pior do que uma.
  const cliqueMudaDeTela = !mesmaTela(alvo.href, pathname)
  if (naCriacao && probe.state !== 'failed') return <>{naCriacao({ filme: probe, agora: tick, tocar: handleAction, visto: naoRepete, episodio: !coordenada && probe.state === 'completed' && probe.title ? () => handleNextEpisode(probe.title!, 'returning_ready_banner') : undefined })}</>
  if (isRendering && !cliqueMudaDeTela) return null

  function handleAction() {
    if (!probe) return
    void trackEvent('active_render_pill_clicked', {
      state: probe.state,
      action: alvo.acao,
      resumable: alvo.religavel,
      href: alvo.href,
      same_screen: !cliqueMudaDeTela,
      render_id: probe.state === 'rendering' ? probe.renderId : null,
      video_id: probe.state === 'completed' ? probe.videoId : null,
      path: pathname ?? null,
    })
    // O card de resume (dono do polling real) mora em /studio/create desde a
    // porta única — mandar para /generate sem query cairia no SELETOR do
    // /studio e o resume sumiria da tela. /history é onde o vídeo pronto vive.
    // #9 — e um render SEM id tambem vai para /history: /studio/create nao
    // sabe religa-lo (resumeServerActiveRender() sai no !probe.renderId), e
    // era exatamente ali que o clique morria sem mudar nada na tela.
    // #10 — cinto e suspensorio: o ramo acima ja nao renderiza a pilula de
    // render na propria tela de destino, mas um push para a rota atual nunca
    // pode sair daqui em nenhum estado.
    if (naTelaDeCriar || !cliqueMudaDeTela) return
    router.push(alvo.href)
  }

  function handleDismiss() {
    if (!probe) return
    void trackEvent('active_render_pill_clicked', {
      state: probe.state,
      action: 'dismiss',
      video_id: probe.state === 'completed' ? probe.videoId : null,
      path: pathname ?? null,
    })
    naoRepete()
  }

  function naoRepete() {
    if (!probe) return
    try {
      localStorage.setItem(DISMISS_KEY, probeIdentity(probe))
    } catch {
      /* private mode — it reappears next session, which is the safe side */
    }
    setDismissedId(probeIdentity(probe))
  }

  // KINEO-SPRINT-V1V4-2026-08-31 (#3) — a terceira saida. "Watch" leva ao que
  // ja acabou; esta leva ao proximo, com o tema ja escrito. Mesmo helper do
  // /history, do /studio e da Library: uma unica definicao de "episodio 2".
  function handleNextEpisode(seed: string, source: 'render_pill' | 'returning_ready_banner' = 'render_pill') {
    void trackEvent('series_continue_clicked', {
      source,
      seed_length: seed.length,
      video_id: probe && probe.state === 'completed' ? probe.videoId : null,
      path: pathname ?? null,
    })
    // Some junto com o "Watch": quem escolheu o proximo episodio nao precisa
    // do aviso do anterior perseguindo ele pela proxima tela.
    try {
      localStorage.setItem(DISMISS_KEY, probeIdentity(probe))
    } catch {
      /* private mode */
    }
    setDismissedId(probeIdentity(probe))
    router.push(buildStudioSeriesReviewHref(seed, source))
  }

  const filaVisivel = !coordenada && probe?.state !== 'rendering' && filaPillVisible
  const nextSeed = !coordenada && probe.state === 'completed' ? probe.seriesSeed : null

  // Vertical quando ha duas acoes: a pilula horizontal nao cabe em telefone
  // com "Watch" + "Next episode" lado a lado sem truncar os dois.
  // #15 — o cartao vertical passa a valer tambem quando NAO ha semente de serie
  // mas HA ideia guardada: a fila e um motivo de cartao por si so.
  if (probe.state === 'completed' && (nextSeed || (filaVisivel && fila))) {
    return (
      <div role="status" aria-live="polite" className="kineo-render-notice render-film render-card">
        <div className="flex items-center gap-2">
          <FilmStatus />
          <div className="min-w-0 flex-1">
            <div className="render-heading">
              Your film is ready
            </div>
            <div
              className="render-detail truncate"
              title={filaVisivel && fila ? fila.seed : (nextSeed ?? undefined)}
            >
              {filaVisivel && fila ? `Next: ${fila.seed}` : nextSeed}
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss video ready notification"
            className="render-close"
          >
            ×
          </button>
        </div>

        <div className="render-actions">
          <button
            type="button"
            onClick={handleAction}
            className="render-option"
          >
            Watch
          </button>
          {/* #15 — quando ha ideia guardada ela e a acao PRIMARIA, na mesma
              ordem da tela de video pronto: a ideia que ELA escreveu ganha do
              "mesmo tema, novo gancho" que o produto sugeriu. */}
          {nextSeed && !(filaVisivel && fila) ? (
            <button
              type="button"
              ref={registrarPorta({
                source: 'render_pill',
                video_id: probe && probe.state === 'completed' ? probe.videoId : null,
              })}
              onClick={() => handleNextEpisode(nextSeed)}
              className="render-primary flex-1"
            >
              Next episode →
            </button>
          ) : null}
          {nextSeed && filaVisivel && fila ? (
            <button
              type="button"
              ref={registrarPorta({
                source: 'render_pill',
                video_id: probe && probe.state === 'completed' ? probe.videoId : null,
              })}
              onClick={() => handleNextEpisode(nextSeed)}
              className="render-option"
            >
              Series
            </button>
          ) : null}
          {filaVisivel && fila ? (
            <button
              type="button"
              onClick={() => handleFilaGo(fila)}
              className="render-primary flex-1"
            >
              Make it now →
            </button>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <div role="status" aria-live="polite" className="kineo-render-notice render-film" style={coordenada ? { position: 'static', margin: '8px auto' } : undefined}>
      <button
        type="button"
        onClick={handleAction}
        title={
          probe.state === 'failed' && probe.message
            ? probe.message
            : renderNoMotor
              ? FRASE_RENDER_NO_MOTOR
              : undefined
        }
        className="render-open"
      >
        {isRendering ? <span aria-hidden="true" className="render-spinner" /> : <FilmStatus failed={isFailed} />}
        <span className="render-heading">
          {probe.state === 'rendering'
            ? `Rendering… ${formatElapsedShort(tick - probe.startedAtMs)}`
            : probe.state === 'failed'
              ? "Render didn't finish"
              : 'Your film is ready'}
        </span>
        <span className="render-primary">{alvo.badge}</span>
      </button>
      {!isRendering && (
        <button type="button" onClick={handleDismiss} aria-label="Dismiss video ready notification" className="render-close">
          ×
        </button>
      )}
    </div>
  )
}

function FilmStatus({ failed = false }: { failed?: boolean }) {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={failed ? '#ffad99' : '#f2b98a'}
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="12" r="10" />
      <path d={failed ? 'M12 7v6m0 4h.01' : 'm7.5 12 3 3 6-6'} />
    </svg>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// #15 — A PILULA DA IDEIA GUARDADA (sem render, sem aviso de pronto).
//
// Ela existe para UM caso medido em 31/08: 60 pessoas externas fizeram
// exatamente 1 video em 7 dias; 31 delas estiveram no site DEPOIS desse video
// e nao clicaram em gerar uma unica vez. Nao sumiram — ficaram sem porta.
//
// Nao promete nada que nao cumpre: nao fala em creditos, plano, preco nem
// upgrade (fronteira do Codex), nao dispara render nenhum e nao escreve no
// banco. Um clique = ir para o compositor com o tema JA escrito.
// ═══════════════════════════════════════════════════════════════════════════
function FilaLinedUpPill({
  ideia,
  onGo,
  onDismiss,
}: {
  ideia: IdeiaNaFila
  onGo: (ideia: IdeiaNaFila) => void
  onDismiss: () => void
}) {
  const coordenada = useTelaCoordenada()
  return (
    <div
      role="status"
      aria-live="polite"
      className="kineo-render-notice fixed z-40 right-3 md:right-6 bottom-20 md:bottom-6 flex flex-col gap-2"
      style={{
        ...(coordenada ? { position: 'static' as const, margin: '8px auto' } : {}),
        width: 'min(300px, calc(100vw - 24px))',
        padding: 14,
        borderRadius: 18,
        background: 'var(--card)',
        border: '1px solid var(--border2)',
        boxShadow: 'var(--sh-card-h)',
        backdropFilter: 'blur(10px)',
      }}
    >
      <div className="flex items-start gap-2">
        <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1.2 }}>
          📌
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold" style={{ color: 'var(--text)' }}>
            Video #2 is lined up
          </div>
          <div
            className="text-xs truncate"
            style={{ color: 'var(--muted)', marginTop: 2 }}
            title={ideia.seed}
          >
            {ideia.seed}
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Discard saved idea"
          className="flex items-center justify-center flex-shrink-0 rounded-full"
          style={{
            width: 32,
            height: 32,
            marginTop: -4,
            marginRight: -4,
            background: 'transparent',
            border: 'none',
            color: 'var(--muted)',
            fontSize: 18,
            lineHeight: 1,
            cursor: 'pointer',
          }}
        >
          ×
        </button>
      </div>

      <button
        type="button"
        onClick={() => onGo(ideia)}
        className="text-xs font-bold rounded-full w-full"
        style={{
          minHeight: 40,
          padding: '0 12px',
          background: 'var(--indigo)',
          border: 'none',
          color: 'var(--on-accent)',
          cursor: 'pointer',
        }}
      >
        Make it now →
      </button>
    </div>
  )
}
