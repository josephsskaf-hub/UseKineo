'use client'

import ReportFilm from '@/components/ReportFilm'
import { useMensagem } from '@/components/Maestro2912'

import { OfertaBuscada } from '@/components/temporada/Oferta'
import { useUiCopy, useInterfaceLanguage } from '@/components/InterfaceLanguage'

// KINEO-DUELO-LIBRARY-0912 — Screening Room ("Luz de set") com estratégia do 2º vídeo no topo.
// KINEO-LIBRARY-B-2312 — três partes: o palco (o filme mais recente em movimento), a parede com todos os filmes e a sala, que abre um filme por cima
// da parede com tudo o que se faz com ele. O convite para continuar a história mora dentro da parede, depois das primeiras fileiras, e na sala.
// Os dados, os cliques e os eventos são os de antes; o desenho mora em libraryA.css.
// Regras: zero preço literal, selo honesto (engineLabelFor), nada gera sozinho (clique leva ao editor),
// eventos de impressão e clique (film_next_step_* + library_ep2_hero_*), escuro e claro iguais, 1920 e 390 px.

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { flushSync } from 'react-dom'
import { chapterVersions, relatedFilms, shelfStyle, type ShelfStyle } from '@/lib/library/libraryShelf'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useSyncExternalStore } from 'react'
import { libraryReadyStore, needsLibraryRefresh } from '@/lib/library/libraryReady1312'
import { trackEvent } from '@/lib/analytics'
import { readyFilmId, rememberReadyView } from '@/lib/growth/firstFilmReadyGate1012'
import { parseConsentCookie } from '@/lib/consent'
import { EMAIL_FILME_LANDED_EVENT, EMAIL_FILME_UTM_SOURCE, EMAIL_FILME_VERSION } from '@/lib/growth/emailFilmePronto'
import { engineLabelFor } from '@/lib/engineLabel'
import { comPrimeiroQuadro } from '@/lib/videoPrimeiroQuadro'
import { downloadVideoFile } from '@/lib/videoDownload'
import { abrirProximoEpisodio, proximoEpisodioOcupado, useProximoEpisodioEmVoo } from '@/lib/proximoEpisodioCliente'
import { LIBRARY_NEXT_STEPS_0412, NEXT_STEP_CLICKED, NEXT_STEP_SHOWN } from '@/lib/growth/filmNextSteps'
import { EPISODIO_DA_ABERTURA_3112 } from '@/lib/growth/episodioRelease3112'
import { editorPlansHref } from '@/lib/create/editorAttemptClient'
import { validEditorFilmDraft } from '@/lib/create/validEditorFilmDraft'
import { leaveFilmForLibrary, openFilmWithText } from '@/lib/create/libraryFilmDraft'
import { useAccountActor } from '@/components/AccountActorContext'
import QualityRefundNotice2712 from '@/components/billing/QualityRefundNotice2712'
import { useLibraryFavorites } from './useLibraryFavorites'
import { episodeSetup, type EpisodeSettings } from '@/lib/growth/episodeGuide'
import { EPISODE_REVIEW_1212, episodeReviewHref, readEpisodeReview, saveEpisodeReview } from '@/lib/growth/episodeReview1212'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import {
  buildEpisode2CardModel, episode2Editor,
  LIBRARY_CINEMA_ACTION_EVENT,
  LIBRARY_EP2_HERO_CLICKED_EVENT,
  LIBRARY_EP2_HERO_SHOWN_EVENT,
  type CinemaFilm,
  type LibraryEpisode2Draft,
} from '@/lib/library/libraryCinema0912'
import ShareMenu0912 from './ShareMenu0912'
import { episodeLinks, nextEpisodeLine } from '@/lib/kidsCartoon/seriesPlan'
import { seasonGuide } from '@/lib/library/seasonGuide'
import { useRegraDaConta } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import CartoonSequel from '@/components/kidsCartoon/CartoonSequel'
import { nextCartoonDraft, type CartoonMemory, type NextCartoon } from '@/lib/kidsCartoon/cartoonSequel'
import { saveCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'
import FilmNextSteps from './FilmNextSteps'
import CinemaHero from './CinemaHero'
import FilmDirections from './FilmDirections'
import ProximosEpisodios, { type Episodio } from '@/components/growth/ProximosEpisodios2512'
import { Topo } from '@/components/fluxoA/Palco'
import { useLuzDoFilme } from '@/components/fluxoA/luz'
import { CartaMidia, useCartaViva, useFormato } from './cartaViva'
import { useEmCena, useMovimento } from '@/components/homeZero/emCena'
import { useFluxoCopy } from '@/components/fluxoA/useFluxoCopy'
import { nomeDoFilme } from '@/lib/library/filmName2312'
import Baralho from './Baralho'
import SalaDoFilme from './SalaDoFilme'
import { Icone, Tocar } from './icones'
import FilmesEmAndamento, { useFilmesEmAndamento } from './FilmesEmAndamento'
import FilmeSemFala from './FilmeSemFala' // KINEO-DIALOGO-VIRA-FALA-2412
import LibraryVazia from './LibraryVazia'
import FilmReadyFullVersionUpsell from '@/components/FilmReadyFullVersionUpsell'
import '@/components/growth/continuacao.css'
import './libraryShelf.css'
import './libraryCinema0912.css'
import './libraryA.css'

type Continuation = { cartoon: CartoonMemory | null; settings?: EpisodeSettings }
type FilterKind = 'all' | ShelfStyle | 'favorites'
type SortKind = 'newest' | 'title'

/** KINEO-LIBRARY-LEVE-0912 — cartões montados por vez na grade. */
const LIBRARY_LOTE = 24
/** Quantos filmes recentes esperam atrás do que está no palco. */
const NO_BARALHO = 5
/** Com menos filmes que isto, buscar e ordenar só ocupam lugar. */
const POUCOS = 6

function formatRelativeDate(iso: string, localDates: boolean, locale: string): string {
  try {
    const d = new Date(iso)
    if (!Number.isFinite(d.getTime())) return ''
    return d.toLocaleDateString(locale, { month: 'short', day: 'numeric', timeZone: localDates ? undefined : 'UTC' })
  } catch {
    return ''
  }
}

function filmPlayableUrl(f: CinemaFilm): string | null {
  return f.enhanced_url || f.video_url || null
}

function filmStateLabel(f: CinemaFilm): string {
  if (f.status === 'completed' && filmPlayableUrl(f)) return 'Ready'
  if (f.status === 'failed') return 'Failed'
  return 'Rendering…'
}

/** Todo filme cai num grupo: o que não é cartoon nem anime é filme. */
const grupoDe = (f: CinemaFilm): ShelfStyle => shelfStyle(f) ?? 'Film'
const estaPronto = (f: CinemaFilm) => f.status === 'completed' && Boolean(filmPlayableUrl(f))

// The same document can remount the library. Never carry these plays into another tab.
const playedInLibrary = new Set<string>()

export default function LibraryCinema0912({
  films,
  episode2: proposedEpisode,
  ownerId,
  fullVersionFor = null,
  loadError = false,
  temporada = false,
}: {
  films: CinemaFilm[]
  ownerId?: string
  /** The film whose full version this account can still buy; null for subscribers. */
  fullVersionFor?: string | null
  episode2: LibraryEpisode2Draft | null
  loadError?: boolean
  /** TEMPORADA-2612 — a porta da Library está aberta para esta conta. */
  temporada?: boolean
}) {
  const t = useUiCopy()
  const regra = useRegraDaConta() // KINEO-CREDITO-POR-SEGUNDO-2612
  const tf = useFluxoCopy()
  const locale = useInterfaceLanguage()
  const datas = useInterfaceLanguage('avisos')
  const router = useRouter()
  const finishedId = useSyncExternalStore(libraryReadyStore.subscribe, libraryReadyStore.read, () => null)
  const refreshed = useRef<string | null>(null)
  useEffect(() => {
    if (!finishedId || !needsLibraryRefresh(films, finishedId, refreshed.current)) return
    refreshed.current = finishedId
    router.refresh()
  }, [films, finishedId, router])

  // Only an explicit pick or starting playback pins the player across a server refresh.
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const player = useRef<() => void>(null)
  const [aberta, setAberta] = useState(false)
  const playedInRoom = useRef<{ owner: string; id: string } | null>(null)
  const topoDaSala = useRef<() => void>(null)
  const volta = useRef<{ id: string | null; foco: Element | null }>({ id: null, foco: null })
  // Keep playback in the original tap (including mobile Safari). Never autoplay on arrival or refresh.
  function watchDelivered(id: string) {
    openFilm(id)
    player.current?.()
    void trackEvent(LIBRARY_CINEMA_ACTION_EVENT, { action: 'select', video_id: id })
  }
  const [unavailable, setUnavailable] = useState(false)
  function updateFilmLink(id?: string) {
    const url = new URL(window.location.href)
    if (!url.searchParams.has('v') && !url.hash.startsWith('#v-')) return
    if (id) url.searchParams.set('v', id)
    else url.searchParams.delete('v')
    if (url.hash.startsWith('#v-')) url.hash = ''
    window.history.replaceState(window.history.state, '', url)
    setUnavailable(false)
  }
  function openFilm(id: string) {
    if (!aberta) volta.current = { id: selectedId, foco: document.activeElement }
    flushSync(() => { setSelectedId(id); setAberta(true); setMenuId(null) })
    updateFilmLink(id)
    topoDaSala.current?.()
  }
  function fecharSala() {
    setAberta(false)
    setTocando(false)
    setSelectedId(volta.current.id)
    const played = playedInRoom.current
    playedInRoom.current = null
    // As in History, allow the trial notice only after the player closes.
    if (played && played.owner === actor && played.owner === ownerId) rememberReadyView(played.owner, played.id)
    updateFilmLink()
    const { foco } = volta.current
    if (foco instanceof HTMLElement) requestAnimationFrame(() => foco.focus({ preventScroll: true }))
  }
  // Use the same calendar day for SSR and hydration, then show the viewer’s local day.
  const [localDates, setLocalDates] = useState(false)
  useEffect(() => setLocalDates(true), [])
  // The address may ask for one film (?v= in emails and the ready pill, #v- in older links). It opens still, never playing on arrival.
  useEffect(() => {
    const url = new URL(window.location.href)
    const id = url.searchParams.get('v') ?? /^#v-(.+)$/.exec(url.hash)?.[1]
    if (!id) return
    const film = films.find((f) => f.id === id)
    if (film) { setSelectedId(id); setAberta(true) }
    else setUnavailable(true)
    // The same record the old list kept of who arrived from the ready email.
    if (url.searchParams.get('utm_source') === EMAIL_FILME_UTM_SOURCE) {
      void trackEvent(EMAIL_FILME_LANDED_EVENT, { video_id: id, found: Boolean(film), opened: Boolean(film && filmPlayableUrl(film)), status: film?.status ?? null, version: EMAIL_FILME_VERSION })
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once, on arrival
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterKind>('all')
  const [sort, setSort] = useState<SortKind>('newest')
  const [scriptExpanded, setScriptExpanded] = useState(false)
  const [buscando, setBuscando] = useState(false)
  // KINEO-SHARE-LIBRARY-0912 — o Share abre o menu (postar o vídeo + link público), não mais a folha com /history.
  const [shareId, setShareId] = useState<string | null>(null)
  const [publishedMap, setPublishedMap] = useState<Record<string, boolean>>({})
  const stars = useLibraryFavorites(films,ownerId)
  const {favorites,toggle:toggleFavorite} = stars
  const busyVideoId = useProximoEpisodioEmVoo()
  const [menuId, setMenuId] = useState<string | null>(null)
  const [tocando, setTocando] = useState(false)

  const actor = useAccountActor()
  const [continuations, setContinuations] = useState<Record<string, Continuation | 'failed'>>({})
  const [draftError, setDraftError] = useState<string | null>(null)
  const own = !!ownerId && actor === ownerId
  const atualiza = useCallback(() => router.refresh(), [router])
  const { filmes: emAndamento, falhou: falhaAndamento, lido } = useFilmesEmAndamento(own, atualiza)
  const andamento = useMensagem('andamento', own && !aberta && !loadError && (!lido ? 'aguarde' : emAndamento.length > 0))
  const episode2 = proposedEpisode && films.some(f => f.id === proposedEpisode.parentVideoId && f.cartoon)
    ? null : proposedEpisode
  const ep2Model = useMemo(() => (episode2 ? buildEpisode2CardModel(episode2) : null), [episode2])
  const episodio = useMensagem('episodio', own && !loadError && (aberta || (filter === 'all' && !query.trim())) && films.some(estaPronto))
  const [episodeReviewError, setEpisodeReviewError] = useState(false)
  const reviewScript = EPISODE_REVIEW_1212 && actor && episode2?.source === 'next_episode_written'
    ? episode2.fullScript : null

  function reviewSavedEpisode() {
    if (!actor || !episode2 || !reviewScript) return
    const parent = episode2.parentVideoId
    const saved = readEpisodeReview(actor, parent)
    if (!saveEpisodeReview(saved ?? {
      owner: actor, parent, script: reviewScript, choice: null,
      setup: episodeSetup(episode2.parentSettings), previousMode: episode2.parentSettings?.engine,
      previousEngine: episode2.parentEngineLabel, previousSeconds: episode2.parentDuration,
    })) {
      setEpisodeReviewError(true)
      return
    }
    void trackEvent(NEXT_STEP_CLICKED, { video_id: parent, surface: 'library', suggestion: 'continue' })
    void trackEvent(LIBRARY_EP2_HERO_CLICKED_EVENT, {
      video_id: parent, episode_number: episode2.episodeNumber, source: episode2.source,
      needs_plan: ep2Model?.needsPlan ?? false, target: 'saved_editor',
    })
    window.location.assign(episodeReviewHref(parent))
  }

  // Impressão 1× do cartão estratégico do 2º vídeo (IntersectionObserver)
  const heroSeenRef = useRef<string | null>(null)
  useEffect(() => {
    const cartoes = document.querySelectorAll('.la [data-ep2-hero]')
    if (!episode2 || !ep2Model || !cartoes.length) return
    const key = `${episode2.parentVideoId}:${ep2Model.source}:${ep2Model.needsPlan ? 'plan' : 'editor'}`
    if (heroSeenRef.current === key) return

    const emit = () => {
      if (heroSeenRef.current === key) return
      heroSeenRef.current = key
      void trackEvent(NEXT_STEP_SHOWN, {
        video_id: episode2.parentVideoId,
        surface: 'library',
        suggestion: 'continue',
      })
      void trackEvent(LIBRARY_EP2_HERO_SHOWN_EVENT, {
        video_id: episode2.parentVideoId,
        episode_number: episode2.episodeNumber,
        source: ep2Model.source,
        needs_plan: ep2Model.needsPlan,
        completed_films: films.filter((f) => f.status === 'completed').length,
      })
    }

    if (typeof IntersectionObserver === 'undefined') {
      emit()
      return
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.4)) {
          emit()
          obs.disconnect()
        }
      },
      { threshold: 0.4 },
    )
    cartoes.forEach((c) => obs.observe(c))
    return () => obs.disconnect()
  }, [episode2, ep2Model, films, aberta, filter, query, episodio])

  const grupos = useMemo(() => {
    const quantos: Record<ShelfStyle, number> = { Film: 0, Cartoon: 0, Anime: 0 }
    for (const film of films) quantos[grupoDe(film)]++
    return quantos
  }, [films])
  // Só existe filtro para o que a pessoa tem; um grupo sozinho é o mesmo que "All".
  const comGrupos = (Object.keys(grupos) as ShelfStyle[]).filter((g) => grupos[g] > 0)
  const temFavoritos = filter === 'favorites' || films.some((f) => favorites.has(f.id))
  const filtros: FilterKind[] = ['all', ...(comGrupos.length > 1 ? comGrupos : []), ...(temFavoritos ? ['favorites' as const] : [])]
  const filteredFilms = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = films.filter((f) => {
      if (filter === 'favorites' ? !favorites.has(f.id) : filter !== 'all' && grupoDe(f) !== filter) return false
      if (!q) return true
      const engine = engineLabelFor(f.quality_mode, f.engine_used) ?? ''
      return (
        f.title.toLowerCase().includes(q) ||
        (f.topic ?? '').toLowerCase().includes(q) ||
        engine.toLowerCase().includes(q)
      )
    })
    if (sort === 'title') {
      return [...base].sort((a, b) => a.title.localeCompare(b.title))
    }
    return base
  }, [films, filter, favorites, query, sort])

  // KINEO-LIBRARY-LEVE-0912 [dono 09/12: "library está demorando muito para carregar" + "a pagina dos videos ta pesada precisa deixar
  // ela mais leve, sem perder qualidade"]: a grade monta 24 cartões por vez (não os 745 de uma conta grande); o resto entra ao rolar.
  // Cada cartão mostra a capa (img preguiçosa) e só cria o <video> quando o mouse passa: o mesmo arquivo, mesma qualidade.
  const [visiveis, setVisiveis] = useState(LIBRARY_LOTE)
  useEffect(() => setVisiveis(LIBRARY_LOTE), [filter, query, sort])
  const filmesNaTela = useMemo(() => filteredFilms.slice(0, visiveis), [filteredFilms, visiveis])
  const sentinela = useRef<HTMLDivElement | null>(null)
  const temMais = filteredFilms.length > visiveis
  useEffect(() => {
    const alvo = sentinela.current
    if (!alvo || !temMais || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) setVisiveis((v) => v + LIBRARY_LOTE)
    }, { rootMargin: '600px 0px' })
    obs.observe(alvo)
    return () => obs.disconnect()
  }, [temMais, visiveis])

  const activeFilm = useMemo(() => {
    if (selectedId) {
      const found = films.find((f) => f.id === selectedId)
      if (found) return found
    }
    return films.find(f => f.status === 'completed' && filmPlayableUrl(f)) ?? filteredFilms[0] ?? films[0] ?? null
  }, [films, filteredFilms, selectedId])

  const lookupId = own && activeFilm?.canCheckCartoon && activeFilm.cartoon === undefined &&
    activeFilm.status === 'completed' ? activeFilm.id : null
  const cacheKey = lookupId ? JSON.stringify([ownerId, lookupId]) : ''
  const selected = continuations[cacheKey]
  const failed = selected === 'failed'
  const loaded = failed ? undefined : selected
  const checking = Boolean(lookupId && selected === undefined)
  const hideFilmActions = checking || failed || Boolean(!own && (activeFilm?.cartoon || activeFilm?.canCheckCartoon))
  const cartoon = own ? activeFilm?.cartoon ?? loaded?.cartoon : null
  const activeSettings = own && activeFilm && episode2?.parentVideoId === activeFilm.id
    ? episode2.parentSettings ?? loaded?.settings : loaded?.settings
  function knownFilm(id: string) {
    const entry = continuations[JSON.stringify([ownerId, id])]
    return entry !== 'failed' && entry?.cartoon === null
  }
  const lead = cartoon?.character
  const [localGroup, setLocalGroup] = useState<{ actor: string; lead: NonNullable<typeof lead>; links: ReturnType<typeof episodeLinks> }>()
  useEffect(() => {
    if (!actor || !lead) return
    const refresh = () => setLocalGroup({ actor, lead, links: episodeLinks(actor, lead) })
    refresh()
    window.addEventListener('storage', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [actor, lead])
  const links = useMemo(() => {
    const merged = new Map<string, NonNullable<typeof activeFilm>['episodeLine']>()
    if (!own || !lead) return merged
    if (localGroup && localGroup.actor === actor && localGroup.lead === lead)
      localGroup.links.forEach((line,id) => merged.set(id,line))
    for (const f of films) {
      if (f.episodeLine?.character === lead) merged.set(f.id,f.episodeLine)
    }
    return merged
  }, [films, actor, lead, localGroup, own])
  const rootId = activeFilm && (links?.get(activeFilm.id)?.root ?? activeFilm.id)
  const chapters = useMemo(() => own && lead && rootId ? chapterVersions(films.filter(f => f.status === 'completed' &&
    (f.id === rootId || links.get(f.id)?.root === rootId) && (!f.cartoon || f.cartoon.character === lead))
    .map(f => ({ id: f.id, title: f.title, created_at: f.created_at, playable: Boolean(filmPlayableUrl(f)), part: links.get(f.id)?.part ?? 1 }))) : [],
    [films, links, lead, own, rootId])
  const related = useMemo(() => own && activeFilm && activeFilm.status === 'completed'
    ? relatedFilms(activeFilm,films,new Set(chapters.map(ch => ch.id))) : [],[activeFilm,chapters,films,own])
  useEffect(() => {
    if (!lookupId || !checking) return
    const controller = new AbortController()
    fetch('/api/library/cartoon-sequel?video=' + encodeURIComponent(lookupId) + '&include=setup', {
      signal: controller.signal, cache: 'no-store', credentials: 'same-origin',
    }).then(async res => {
      if (!res.ok) throw new Error('Episode unavailable')
      const value = await res.json()
      if (!value || !Object.prototype.hasOwnProperty.call(value, 'cartoon')) throw new Error('Incomplete episode')
      return value as Continuation
    }).catch(() => 'failed' as const).then(result => {
      if (!controller.signal.aborted) setContinuations(previous => ({ ...previous, [cacheKey]: result }))
    })
    return () => controller.abort()
  }, [lookupId, cacheKey, checking])

  const luz = useLuzDoFilme(activeFilm?.thumbnail_url)
  const { formato, medir } = useFormato(activeFilm?.id, activeFilm?.thumbnail_url)
  // O palco só se mexe quando está à vista e nada está por cima dele.
  const palco = useRef<HTMLElement>(null)
  const palcoNaTela = useEmCena(palco, '-20% 0px'), move = useMovimento()
  const palcoVivo = palcoNaTela && move && !aberta && !shareId
  // Um filme por vez: com o grande tocando, o menu aberto ou o Share na tela, nenhuma carta toca.
  useEffect(() => setTocando(false), [activeFilm?.id])
  const grade = useRef<HTMLDivElement>(null)
  const { viva, acende, apaga } = useCartaViva(grade, filmesNaTela.map(f => f.id).join(), !aberta && !tocando && !menuId && !shareId)

  function openCartoon(filme: CinemaFilm, memoria: CartoonMemory, choice: NextCartoon) {
    if (!own) return
    const ref = crypto.randomUUID()
    const line = nextEpisodeLine(filme.id, memoria.character, links.get(filme.id) ?? episodeLinks(actor, memoria.character).get(filme.id))
    const draft = nextCartoonDraft(memoria, choice, ref, line)
    if (!saveCartoonReturn(ref, actor, draft)) {
      setDraftError(filme.id)
      return
    }
    window.location.assign('/create/cartoon?resume=1&draft=' + ref)
  }

  async function handleDownload(f: CinemaFilm) {
    const src = filmPlayableUrl(f)
    if (!src) return
    void trackEvent(LIBRARY_CINEMA_ACTION_EVENT, { action: 'download', video_id: f.id })
    await downloadVideoFile({
      url: src,
      filename: `kineo-film-${f.id.slice(0, 6)}.mp4`,
      exportType: 'current_asset',
      surface: 'library',
      videoId: own && estaPronto(f) ? f.id : undefined,
    })
  }

  function handleShare(f: CinemaFilm) {
    void trackEvent(LIBRARY_CINEMA_ACTION_EVENT, { action: 'share', video_id: f.id })
    setShareId(f.id)
  }
  const isPublished = (f: CinemaFilm): boolean => publishedMap[f.id] ?? Boolean(f.published_at)
  const shareFilm = shareId ? films.find((f) => f.id === shareId) ?? null : null

  function handleEpisode2Click(
    ev: React.MouseEvent<HTMLAnchorElement>,
    draft: LibraryEpisode2Draft,
    model: ReturnType<typeof buildEpisode2CardModel>,
  ) {
    // KINEO-FLUXO-10X-0912-3 — checa ocupado ANTES de gravar o clique (evita inflar telemetria em duplo clique)
    if (!model.needsPlan && proximoEpisodioOcupado()) {
      ev.preventDefault()
      return
    }

    void trackEvent(NEXT_STEP_CLICKED, {
      video_id: draft.parentVideoId,
      surface: 'library',
      suggestion: 'continue',
    })
    void trackEvent(LIBRARY_EP2_HERO_CLICKED_EVENT, {
      video_id: draft.parentVideoId,
      episode_number: draft.episodeNumber,
      source: model.source,
      needs_plan: model.needsPlan,
    })

    // Sem saldo: segue o link direto para /pricing (caminho existente, zero preço literal)
    if (model.needsPlan) {
      if (EPISODIO_DA_ABERTURA_3112 !== 'public' || !own || !actor || ev.defaultPrevented ||
          ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return
      const { studioEngine, studioDuration, fallbackPrompt } = episode2Editor(draft)
      const settings = draft.parentSettings
      if (studioDuration !== '15' || settings?.voiceMode === 'characters') return
      try {
        const pedido = { text: fallbackPrompt, engine: studioEngine || 'seedance', duration: 15,
          language: settings?.language || 'auto', aspect: settings?.aspect || '9:16', look: settings?.look,
          verbatim: Boolean(draft.fullScript), dialogue: null, origem: { episodioDe: draft.parentVideoId } }
        const id = crypto.randomUUID()
        if (!validEditorFilmDraft(pedido) || !leaveFilmForLibrary(actor, pedido, id)) return
        const destino = editorPlansHref(model.ctaHref, actor, 'film', id)
        if (destino !== model.ctaHref) {
          ev.preventDefault()
          window.location.assign(destino)
        }
      } catch { /* Keep the original plans link available. */ }
      return
    }

    // Com saldo: abre o editor preenchido via abrirProximoEpisodio (nunca gera sozinho;
    // omite language para o servidor herdar o idioma real do filme 1 em vez de forçar inglês)
    void abrirProximoEpisodio(
      {
        surface: 'library_card',
        videoId: draft.parentVideoId,
        fallbackHref: model.ctaHref,
        engine: draft.parentQualityMode,
        durationSeconds: draft.parentDuration,
        episodio:
          draft.episodeTitle && draft.fullScript
            ? { title: draft.episodeTitle, script: draft.fullScript }
            : null,
      },
      ev,
    )
  }

  const activePart = activeFilm && links.get(activeFilm.id)?.part || (chapters.length > 1 ? 1 : undefined)
  const activeVersion = chapters.find(ch => ch.id === activeFilm?.id)?.version
  const versionLabel = (version?: number | null) => version ? ' · ' + t('Version') + ' ' + version : ''
  const nomeDe = (f: Pick<CinemaFilm, 'title' | 'topic'>) => nomeDoFilme(f) || t('Untitled film')
  const nome = activeFilm ? nomeDe(activeFilm) : ''
  const originalTitle = activeFilm?.title.trim() ?? ''
  const sourceLanguage = cartoon?.language ?? activeSettings?.language
  const activeSrc = activeFilm ? filmPlayableUrl(activeFilm) : null
  const activeHasEpisodeHero = Boolean(activeFilm && episode2?.parentVideoId === activeFilm.id && ep2Model)
  const concluido = Boolean(activeSrc && activeFilm?.status === 'completed')
  function playingInRoom(film: CinemaFilm) {
    setTocando(true)
    if (!own || !ownerId || !estaPronto(film) || film.platform === 'Studio Ads' ||
        !readyFilmId(film.id) || document.visibilityState !== 'visible') return
    playedInRoom.current = { owner: ownerId, id: film.id }
    const key = ownerId + ':' + film.id
    if (playedInLibrary.has(key)) return
    try {
      if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl || parseConsentCookie(document.cookie) === 'denied') return
    } catch { return }
    playedInLibrary.add(key)
    void trackEvent('video_ready_viewed', { video_id: film.id, surface: 'library' })
  }
  /** Motor, duração, data e língua: só no menu da carta e nos detalhes do filme aberto. */
  const detalhesDe = (f: CinemaFilm, lingua?: string) => [engineLabelFor(f.quality_mode, f.engine_used), f.duration ? `${f.duration}s` : '', f.enhanced_url ? 'HD' : '',
    formatRelativeDate(f.created_at, localDates, datas), lingua ? t('Audio') + ' ' + lingua.toUpperCase() : ''].filter(Boolean).join('\u00a0· ')

  // O convite fala sempre do filme mais novo, mesmo com outro aberto na sala.
  const recente = films.find(estaPronto) ?? null
  const recenteLido = recente ? continuations[JSON.stringify([ownerId, recente.id])] : undefined
  const recenteCartoon = own && recente ? recente.cartoon ?? (recenteLido && recenteLido !== 'failed' ? recenteLido.cartoon : undefined) : null
  const recenteParte = (recente && activeFilm?.id === recente.id ? activePart : recente?.episodeLine?.part) ?? 1
  const recenteRaiz = recente?.episodeLine?.root ?? recente?.id
  const noBaralho = films.filter(estaPronto).slice(0, NO_BARALHO)
  const baralho = activeFilm && !noBaralho.some((f) => f.id === activeFilm.id) ? [activeFilm, ...noBaralho.slice(0, NO_BARALHO - 1)] : noBaralho

  const poucos = films.length <= POUCOS
  const criar = <Link key="criar"
    href="/create/film"
    className={poucos && films.length > 1 ? 'la-novo' : 'la-vidro'}
    onClick={() =>
      void trackEvent('library_create_clicked', {
        tab: 'videos',
        video_count: films.length,
        placement: 'header',
      })
    }
  >
    <span aria-hidden="true">+</span> {t('Create')}
  </Link>

  const refazer = (f: CinemaFilm, classe?: string) => <>
    <button type="button" className={classe} disabled={!own} onClick={() => {
      if (!own) return
      void trackEvent(LIBRARY_CINEMA_ACTION_EVENT, { action: 'remake', video_id: f.id })
      if (!openFilmWithText(ownerId, f.topic?.trim() ? f.topic : f.title, '?intent_campaign=library_remake')) setDraftError(f.id)
    }}>{t(f.status === 'failed' ? 'Try again' : 'Remake')}</button>
    {draftError === f.id && <small role="alert">{t('Could not open or save this draft.')}</small>}
  </>

  /** O próximo episódio, já escrito ou só começado. */
  function proximo(onde: 'convite' | 'sala') {
    if (!episode2 || !ep2Model) return null
    const escrito = ep2Model.episodeHeading && !/^Episode \d+$/i.test(ep2Model.episodeHeading) ? ep2Model.episodeHeading : ''
    const Titulo = onde === 'convite' ? 'h2' : 'h3'
    const dePai = nomeDe({ title: episode2.parentTitle, topic: films.find((f) => f.id === episode2.parentVideoId)?.topic ?? null })
    return (
      <section
        className="la-ep2"
        aria-label={t('Next video ready to film')}
        data-ep2-hero="1"
        data-ep2-source={ep2Model.source}
        data-ep2-needs-plan={ep2Model.needsPlan ? '1' : '0'}
      >
        {escrito && <p className="la-luz">{t(ep2Model.headline)}</p>}
        <Titulo dir="auto" translate={escrito ? 'no' : undefined}>{escrito || t(ep2Model.headline)}</Titulo>
        {onde === 'convite' && <p className="la-suave">{t('Previous film')} · <bdi translate="no">{dePai}</bdi></p>}
        {ep2Model.scriptExcerpt ? (
          <div className="la-roteiro">
            <p id={'la-roteiro-' + onde} dir="auto" translate="no" data-aberto={scriptExpanded || undefined}>
              {scriptExpanded && ep2Model.fullScript ? ep2Model.fullScript : ep2Model.scriptExcerpt + (ep2Model.fullScript && ep2Model.fullScript.length > ep2Model.scriptExcerpt.length && !/[.!?…]$/.test(ep2Model.scriptExcerpt) ? '…' : '')}
            </p>
            {ep2Model.fullScript && ep2Model.fullScript.length > 160 && (
              <button type="button" className="la-texto" aria-expanded={scriptExpanded} aria-controls={'la-roteiro-' + onde} onClick={() => setScriptExpanded((v) => !v)}>
                {t(scriptExpanded ? 'Show less' : 'Read script')}
              </button>
            )}
          </div>
        ) : <p className="la-suave">{t(ep2Model.truthLine)}</p>}
        <div className="la-acoes">
          {reviewScript && <button className="la-claro" type="button" onClick={reviewSavedEpisode}>{t('Continue this story')}</button>}
          {(!reviewScript || ep2Model.needsPlan) && (
            <a
              href={ep2Model.ctaHref}
              className={reviewScript ? 'la-vidro' : 'la-claro'}
              aria-disabled={!ep2Model.needsPlan && busyVideoId === episode2.parentVideoId ? true : undefined}
              onClick={(ev) => handleEpisode2Click(ev, episode2, ep2Model)}
            >
              {t(!ep2Model.needsPlan && busyVideoId === episode2.parentVideoId ? 'Opening…' : ep2Model.ctaLabel)}
            </a>
          )}
          <span className="la-suave">{t(reviewScript ? 'Review your script first.' : ep2Model.helperNote)}</span>
        </div>
        {reviewScript && episodeReviewError && <p role="alert">{t('Could not open or save this draft.')}</p>}
      </section>
    )
  }

  const [serieLida, setSerieLida] = useState<{ videoId: string; episodios: Episodio[] }>()
  /** What happens next?: o que vem depois de um filme pronto, cartoon ou não. */
  function eAgora(f: CinemaFilm, memoria: CartoonMemory | null | undefined, parte: number, temDepois: boolean, settings?: EpisodeSettings) {
    const src = filmPlayableUrl(f)
    if (!src || f.status !== 'completed') return null
    if (memoria) return <>
      <CartoonSequel key={f.id} nextPart={parte + 1}
        watchCurrent={() => watchDelivered(f.id)}
        source={src} surface="library" videoId={f.id} memory={memoria} onChoose={(choice) => openCartoon(f, memoria, choice)}
        ui={locale === 'pt' || locale === 'es' ? locale : 'en'} translate={t}
        guide={seasonGuide(actor, memoria, parte, temDepois, regra)} />
      {draftError === f.id && <p role="alert">{t('Allow storage to edit this idea.')}</p>}
    </>
    if (LIBRARY_NEXT_STEPS_0412) return <FilmNextSteps videoId={f.id} title={f.title} surface="library"
      engine={f.quality_mode} duration={f.duration}
      showContinue={!activeHasEpisodeHero || ep2Model?.needsPlan === true}
      showPlans={!activeHasEpisodeHero || ep2Model?.needsPlan !== true} />
    return own ? <>
      {aberta && activeFilm?.id === f.id && <ProximosEpisodios key={f.id} videoId={f.id} engine={f.quality_mode ?? 'seedance'} duration={f.duration ?? 0}
        soBusca placement="library" aoChegar={setSerieLida} />}
      <FilmDirections episodios={serieLida?.videoId === f.id ? serieLida.episodios : undefined} settings={settings} source={src} poster={f.thumbnail_url} key={`serie-${f.id}`} videoId={f.id} title={f.title} surface="library"
        engine={f.quality_mode} duration={f.duration} />
    </> : null
  }

  /** The same card as the finished-film screen, always after the film and its download. */
  const disponivel = own && ownerId && activeFilm && concluido && activeFilm.id === fullVersionFor
  const completo = useMensagem('completo', !!disponivel && !loadError)
  const filmeCompleto = completo && ownerId && activeFilm
    ? <div className="la-completo"><FilmReadyFullVersionUpsell videoId={activeFilm.id} actor={ownerId} umaOferta freeFilmSeconds={activeFilm.duration} /></div>
    : null

  const semFiltro = filter === 'all' && !query.trim()
  const recenteSabido = recente && (recenteCartoon || recente.cartoon === null || !recente.canCheckCartoon || knownFilm(recente.id))
  const sugestao = episodio && !aberta && recente && semFiltro ? <div className="la-convite" key="convite" data-la-convite="" data-poucos={poucos || undefined}>
    {proximo('convite')}
    {!ep2Model && recenteSabido && eAgora(recente, recenteCartoon, recenteParte, films.some((f) => f.episodeLine?.root === recenteRaiz && f.episodeLine!.part > recenteParte),
      episode2?.parentVideoId === recente.id ? episode2.parentSettings : recenteLido && recenteLido !== 'failed' ? recenteLido.settings : undefined)}
  </div> : null

  // Sem episódio escrito ou continuação do desenho, a temporada pode ocupar
  // o mesmo espaço das ideias. Se não houver oferta ou ela for fechada, as ideias voltam.
  const convite = temporada && ownerId && own && sugestao && !completo && !ep2Model && !recenteCartoon
    ? <OfertaBuscada conta={ownerId} lugar="library" senao={sugestao} />
    : sugestao

  const carta = (film: CinemaFilm) => {
    const src = filmPlayableUrl(film)
    const isFav = favorites.has(film.id)
    const pronto = estaPronto(film)
    const aberto = menuId === film.id
    const nomeDela = nomeDe(film)
    return (
      <article key={film.id} className="la-carta" data-carta={film.id} data-menu={aberto || undefined}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') acende(film.id) }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') apaga(film.id) }}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' || !aberto) return
          setMenuId(null)
          e.currentTarget.querySelector<HTMLButtonElement>('.la-mais')?.focus()
        }}>
        <button
          type="button"
          className="la-abrir"
          onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) acende(film.id) }}
          onBlur={() => apaga(film.id)}
          onClick={(e) => {
            if (e.detail > 1) return
            if (pronto) watchDelivered(film.id)
            else openFilm(film.id)
          }}
          aria-label={pronto ? t('Play') + ' ' + nomeDela : nomeDela + ' · ' + t(filmStateLabel(film))}
        >
          <CartaMidia src={src} capa={film.thumbnail_url} viva={viva === film.id} />
          {!pronto && <span className="la-estado" data-falhou={film.status === 'failed' || undefined}>{t(filmStateLabel(film))}</span>}
        </button>

        <div className="la-pe">
          <strong dir="auto" translate="no">{nomeDela}</strong>
          {isFav && <Icone nome="estrela" />}
          <button type="button" className="la-mais" aria-label={t('More') + ': ' + nomeDela} aria-expanded={aberto}
            onClick={() => setMenuId(aberto ? null : film.id)}>
            <Icone nome={aberto ? 'fecha' : 'mais'} />
          </button>
        </div>

        {aberto && <div className="la-menu">
          {src && <button type="button" onClick={() => { setMenuId(null); void handleDownload(film) }}>{t('Download')}</button>}
          <button type="button" onClick={() => { setMenuId(null); handleShare(film) }}>{t('Share')}</button>
          <button type="button" aria-pressed={isFav} disabled={!stars.enabled} onClick={() => { setMenuId(null); toggleFavorite(film.id) }}>
            {t(isFav ? 'Remove from favorites' : 'Add to favorites')}
          </button>
          {!film.cartoon && (!film.canCheckCartoon || film.cartoon === null || (own && knownFilm(film.id))) && refazer(film)}
          <small>{detalhesDe(film)}</small>
        </div>}
      </article>
    )
  }

  return (
    <>
    <div className="fa fa-so-topo la-topo">
      <style>{`[data-dashboard-moldura]:has(.la),.la-topo{--luz:${luz}}`}</style>
      <Topo produto="library" semConta />
    </div>
    <div className="klib0912 la edition-palette" data-library-cinema-0912="1" data-library-a="" style={{ '--luz': luz } as CSSProperties}>
      <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE }} />
      <h1 className="la-leitor">{t('Library')}</h1>

      {/* Erro de leitura nunca se confunde com Library vazia. */}
      {loadError && (
        <div role="alert" className="la-erro la-erro-tela">
          <p>{t('Could not load your library. Try again.')}</p>
          <div className="la-acoes">
            <button type="button" className="la-claro" onClick={() => window.location.reload()}>{t('Reload')}</button>
            {criar}
          </div>
        </div>
      )}

      {!loadError && unavailable && <div role="alert" className="la-erro">
        {t('Video unavailable')} <button type="button" className="la-texto" onClick={() => window.location.reload()}>{t('Reload')}</button>
      </div>}
      {!loadError && falhaAndamento && <p role="status" className="la-erro">
        {tf('Film in progress')} · {t('We couldn’t load part of your library right now.')}
      </p>}
      <FilmeSemFala owner={own ? actor : null} sinal={emAndamento.length} />

      {!loadError && films.length === 0 && <LibraryVazia andando={andamento ? emAndamento : []} />}

      {/* O palco: o filme mais recente, em movimento. */}
      {!loadError && activeFilm && (
        <section ref={palco} id="mrr-library-films" className="la-palco" aria-label={nome}>
          <div className="la-ambiente" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {activeFilm.thumbnail_url && <img key={activeFilm.id} src={activeFilm.thumbnail_url} alt="" />}
          </div>
          {andamento && <FilmesEmAndamento filmes={emAndamento} />}
          <div className="la-fala">
            {!concluido && <p className="la-suave" role="status">{t(filmStateLabel(activeFilm))}</p>}
            <h2 dir="auto" translate="no">{nome}</h2>
            <div className="la-acoes">
              {activeSrc && <button type="button" className="la-vai" onClick={() => watchDelivered(activeFilm.id)}><Tocar />{t('Watch')}</button>}
              {!activeSrc && activeFilm.status === 'failed' && !cartoon && !hideFilmActions && refazer(activeFilm, 'la-vai')}
              {activeSrc && <button type="button" className="la-redondo" aria-label={t('Download')} title={t('Download')} onClick={() => void handleDownload(activeFilm)}><Icone nome="baixar" /></button>}
              {activeSrc && <button type="button" className="la-redondo" aria-label={t('Share')} title={t('Share')} onClick={() => handleShare(activeFilm)}><Icone nome="partilhar" /></button>}
              <button type="button" className="la-redondo" aria-label={t(favorites.has(activeFilm.id) ? 'Remove from favorites' : 'Add to favorites')} title={t('Favorites')}
                aria-pressed={favorites.has(activeFilm.id)} disabled={!stars.enabled} onClick={() => toggleFavorite(activeFilm.id)}><Icone nome="estrela" /></button>
              {films.length === 1 && criar}
            </div>
          </div>
          <Baralho rotulo={t('Your films')} cartas={baralho.map((f) => ({ id: f.id, nome: nomeDe(f), capa: f.thumbnail_url, src: filmPlayableUrl(f) }))}
            frente={activeFilm.id} vivo={palcoVivo} rotuloDaFrente={(n) => t('Play') + ' ' + n}
            abrir={(id) => (concluido ? watchDelivered(id) : openFilm(id))} escolher={setSelectedId}
            aviso={!activeSrc && <span className="la-estado" data-falhou={activeFilm.status === 'failed' || undefined}>{t(filmStateLabel(activeFilm))}</span>} />
        </section>
      )}

      {!aberta && filmeCompleto}

      {!loadError && films.length === 1 && convite}

      {/* A parede: todos os filmes. */}
      {!loadError && films.length > 1 && (
        <section className="la-todos" aria-label={t('Your films')}>
          <div className="la-parede-topo">
            <h2>{t('Your films')} <span>{films.length}</span></h2>
            {(filtros.length > 1 || films.length > POUCOS) && <div className="la-filtros" data-buscando={buscando || undefined}>
            {filtros.length > 1 && <div className="la-grupos" role="group" aria-label={t('Filter films')}>
              {filtros.map((kind) => (
                <button key={kind} type="button" aria-pressed={filter === kind} onClick={() => setFilter(kind)}>
                  {tf(kind === 'all' ? 'All' : kind === 'Film' ? 'Films' : kind === 'Cartoon' ? 'Cartoons' : kind === 'favorites' ? 'Favorites' : kind)}
                </button>
              ))}
            </div>}
            {films.length > POUCOS && <div className="la-ferramentas">
              <button type="button" className="la-ordem" onClick={() => setSort((s) => (s === 'newest' ? 'title' : 'newest'))}>
                <Icone nome="ordem" />{sort === 'newest' ? t('Newest') : 'A–Z'}
              </button>
              {buscando ? <div className="la-busca" role="search">
                <Icone nome="busca" />
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Escape') { setQuery(''); setBuscando(false) } }}
                  placeholder={t('Search your films')}
                  aria-label={t('Search your films')}
                />
                <button type="button" aria-label={t('Close')} onClick={() => { setQuery(''); setBuscando(false) }}><Icone nome="fecha" /></button>
              </div> : <button type="button" className="la-redondo" aria-label={t('Search your films')} title={t('Search your films')} onClick={() => setBuscando(true)}><Icone nome="busca" /></button>}
            </div>}
          </div>}
            {!poucos && criar}
            {stars.failed && <button type="button" className="la-texto" onClick={stars.retry}>
              {t('Favorites not synced. Retry')}
            </button>}
          </div>

          {filteredFilms.length === 0 ? (
            <div className="la-nada">
              <p>{t('No matching films.')}</p>
              <button
                type="button"
                className="la-vidro"
                onClick={() => {
                  setQuery('')
                  setBuscando(false)
                  setFilter('all')
                }}
              >
                {t('Reset filters')}
              </button>
            </div>
          ) : (
            <div className="la-grade" ref={grade}>
              {filmesNaTela.slice(0, LIBRARY_LOTE / 2).map(carta)}
              {poucos && semFiltro && criar}
              {convite}
              {filmesNaTela.slice(LIBRARY_LOTE / 2).map(carta)}
              {temMais && (
                <div ref={sentinela} className="la-resto">
                  <button type="button" className="la-vidro" onClick={() => setVisiveis((v) => v + LIBRARY_LOTE)}>
                    {t('Show more')} ({filteredFilms.length - visiveis})
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* A sala: um filme aberto e tudo o que se faz com ele. */}
      {aberta && activeFilm && (
        <SalaDoFilme rotulo={nome} fechar={t('Close player')} aoFechar={fecharSala} preso={Boolean(shareId)} topo={topoDaSala}>
          <div className="la-sessao" data-formato={formato}>
            <CinemaHero playRef={player} key={activeFilm.id} title={nome} failed={!activeSrc}
              watch={t('Watch film')} closeLabel={t('Close player')}
              label={!concluido ? t(filmStateLabel(activeFilm)) : activePart ? t('Chapter') + ' ' + activePart + versionLabel(activeVersion) : ''}
              actions={<>
                {activeSrc && <button type="button" onClick={() => void handleDownload(activeFilm)}>{t('Download')}</button>}
                <button type="button" onClick={() => handleShare(activeFilm)}>{t('Share')}</button>
                {!cartoon && !hideFilmActions && refazer(activeFilm)}
                <button type="button" className="la-redondo" aria-label={t(favorites.has(activeFilm.id) ? 'Remove from favorites' : 'Add to favorites')}
                  aria-pressed={favorites.has(activeFilm.id)} disabled={!stars.enabled} onClick={() => toggleFavorite(activeFilm.id)}><Icone nome="estrela" /></button>
              </>}>
              <div className="klib0912-stage-screen">
                {activeSrc ? (
                  <video
                    key={activeFilm.id}
                    onPlay={() => setSelectedId(activeFilm.id)}
                    onPlaying={() => playingInRoom(activeFilm)}
                    onPause={() => setTocando(false)}
                    onLoadedMetadata={e => medir(e.currentTarget)}
                    className="klib0912-stage-video"
                    src={comPrimeiroQuadro(activeSrc)}
                    poster={activeFilm.thumbnail_url ?? undefined}
                    controls
                    playsInline
                    preload={activeFilm.thumbnail_url ? 'none' : 'metadata'}
                  />
                ) : <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {activeFilm.thumbnail_url && <img src={activeFilm.thumbnail_url} alt="" />}
                  <strong>{t(filmStateLabel(activeFilm))}</strong>
                </>}
              </div>
            </CinemaHero>
            {own && ownerId && concluido && (
              <QualityRefundNotice2712 ownerId={ownerId} videoId={activeFilm.id} />
            )}

            {concluido && <ReportFilm key={activeFilm.id} filmId={activeFilm.id} />}
            <details className="la-ficha">
              <summary>{t('Details')}</summary>
              <p>{detalhesDe(activeFilm, sourceLanguage)}</p>
              {originalTitle && originalTitle !== nome && <><b>{t('Original title')}</b><p translate="no" dir="auto">{originalTitle}</p></>}
              {activeFilm.topic && !(cartoon && activeFilm.topic.includes(cartoon.ending)) && activeFilm.topic.trim() !== originalTitle && (
                <><b>{t('Original idea')}</b><p translate="no" dir="auto">{activeFilm.topic}</p></>
              )}
              {own && activeSrc && <a className="la-texto" style={{ display: 'inline-flex', alignItems: 'center' }} href={`/history?tools=1#v-${activeFilm.id}`}>{t('More tools')} · HD · 4K</a>}
            </details>

            {cartoon && chapters.length > 1 && (
              <nav className="la-fila" aria-label={t('Episodes in this series')}>
                <h3>{t('Episodes in this series')}</h3>
                <div>
                  {chapters.map(ch => <button type="button" key={ch.id}
                    disabled={!ch.playable}
                    aria-current={ch.id === activeFilm.id ? 'step' : undefined}
                    onClick={() => watchDelivered(ch.id)}>
                    <CartaMidia src={null} capa={films.find(f => f.id === ch.id)?.thumbnail_url ?? null} viva={false} />
                    <span><b>{t('Chapter')} {ch.part}{versionLabel(ch.version)}</b><bdi translate="no">{nomeDe({ title: ch.title, topic: null })}</bdi></span>
                  </button>)}
                </div>
              </nav>
            )}

            {filmeCompleto}

            {episodio && activeHasEpisodeHero && proximo('sala')}

            <div className="la-depois">
              {failed && (
                <div role="alert" className="la-erro" data-continuation-retry="">
                  <p>{t('Could not load the episode settings.')}</p>
                  <button className="la-vidro" type="button" onClick={() => setContinuations(previous => {
                    const next = { ...previous }
                    delete next[cacheKey]
                    return next
                  })}>{t('Try again')}</button>
                </div>
              )}
              {episodio && !activeHasEpisodeHero && !hideFilmActions && eAgora(activeFilm, cartoon, activePart ?? 1, chapters.some(ch => ch.part > (activePart ?? 1)), activeSettings)}
            </div>

            {related.length > 0 && <section className="la-fila" aria-label={t('Similar stories')}>
              <h3>{t('Similar stories')}</h3>
              <div>
                {related.map(f => <button type="button" key={f.id} onClick={() => watchDelivered(f.id)}>
                  <CartaMidia src={filmPlayableUrl(f)} capa={f.thumbnail_url} viva={false} />
                  <span><bdi translate="no">{nomeDe(f)}</bdi></span></button>)}
              </div>
            </section>}
          </div>
        </SalaDoFilme>
      )}

      {shareFilm && (
        <ShareMenu0912
          film={shareFilm}
          videoSrc={filmPlayableUrl(shareFilm)}
          published={isPublished(shareFilm)}
          onPublishedChange={(p) => setPublishedMap((m) => ({ ...m, [shareFilm.id]: p }))}
          onDownload={() => handleDownload(shareFilm)}
          onClose={() => setShareId(null)}
        />
      )}
    </div>
    </>
  )
}
