'use client'

import { useUiCopy, useInterfaceLanguage } from '@/components/InterfaceLanguage'

// KINEO-DUELO-LIBRARY-0912 — Screening Room ("Luz de set") com estratégia do 2º vídeo no topo.
// KINEO-LIBRARY-A-2312 — a tela no modelo A: a barra do fluxo, o último filme grande com o próximo episódio ao lado e o resto em cartas.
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
import { engineLabelFor } from '@/lib/engineLabel'
import { comPrimeiroQuadro } from '@/lib/videoPrimeiroQuadro'
import { downloadVideoFile } from '@/lib/videoDownload'
import { abrirProximoEpisodio, proximoEpisodioOcupado, useProximoEpisodioEmVoo } from '@/lib/proximoEpisodioCliente'
import { LIBRARY_NEXT_STEPS_0412, NEXT_STEP_CLICKED, NEXT_STEP_SHOWN } from '@/lib/growth/filmNextSteps'
import { useAccountActor } from '@/components/AccountActorContext'
import { useLibraryFavorites } from './useLibraryFavorites'
import { episodeSetup, type EpisodeSettings } from '@/lib/growth/episodeGuide'
import { EPISODE_REVIEW_1212, episodeReviewHref, readEpisodeReview, saveEpisodeReview } from '@/lib/growth/episodeReview1212'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import {
  buildEpisode2CardModel,
  buildRemakeHref,
  LIBRARY_CINEMA_ACTION_EVENT,
  LIBRARY_EP2_HERO_CLICKED_EVENT,
  LIBRARY_EP2_HERO_SHOWN_EVENT,
  type CinemaFilm,
  type LibraryEpisode2Draft,
} from '@/lib/library/libraryCinema0912'
import ShareMenu0912 from './ShareMenu0912'
import { episodeLinks, nextEpisodeLine } from '@/lib/kidsCartoon/seriesPlan'
import { seasonGuide } from '@/lib/library/seasonGuide'
import CartoonSequel from '@/components/kidsCartoon/CartoonSequel'
import { nextCartoonDraft, type CartoonMemory, type NextCartoon } from '@/lib/kidsCartoon/cartoonSequel'
import { saveCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'
import FilmNextSteps from './FilmNextSteps'
import CinemaHero from './CinemaHero'
import FilmDirections from './FilmDirections'
import { Topo } from '@/components/fluxoA/Palco'
import { useLuzDoFilme } from '@/components/fluxoA/luz'
import { CartaMidia, useCartaViva, useFormato } from './cartaViva'
import FilmesEmAndamento, { useFilmesEmAndamento } from './FilmesEmAndamento'
import LibraryVazia from './LibraryVazia'
import './libraryShelf.css'
import './libraryCinema0912.css'
import './libraryA.css'

type Continuation = { cartoon: CartoonMemory | null; settings?: EpisodeSettings }
type FilterKind = 'all' | 'ready' | 'favorites'
type SortKind = 'newest' | 'title'

/** KINEO-LIBRARY-LEVE-0912 — cartões montados por vez na grade. */
const LIBRARY_LOTE = 24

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

export default function LibraryCinema0912({
  films,
  episode2: proposedEpisode,
  ownerId,
  loadError = false,
}: {
  films: CinemaFilm[]
  ownerId?: string
  episode2: LibraryEpisode2Draft | null
  loadError?: boolean
}) {
  const t = useUiCopy()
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
  const palco = useRef<HTMLElement>(null)
  // Keep playback in the original tap (including mobile Safari). Never autoplay on arrival or refresh.
  function watchDelivered(id: string) {
    flushSync(() => setSelectedId(id))
    player.current?.()
    void trackEvent(LIBRARY_CINEMA_ACTION_EVENT, { action: 'select', video_id: id })
    palco.current?.scrollIntoView({ block: 'start' })
  }
  function openFilm(id: string) {
    setSelectedId(id)
    palco.current?.scrollIntoView({ block: 'start' })
  }
  // Use the same calendar day for SSR and hydration, then show the viewer’s local day.
  const [localDates, setLocalDates] = useState(false)
  useEffect(() => setLocalDates(true), [])
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterKind>('all')
  const [style, setStyle] = useState<ShelfStyle | 'all' | 'unknown'>('all')
  const [sort, setSort] = useState<SortKind>('newest')
  const [scriptExpanded, setScriptExpanded] = useState(false)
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
  const emAndamento = useFilmesEmAndamento(own, atualiza)
  const episode2 = proposedEpisode && films.some(f => f.id === proposedEpisode.parentVideoId && f.cartoon)
    ? null : proposedEpisode
  const ep2Model = useMemo(() => (episode2 ? buildEpisode2CardModel(episode2) : null), [episode2])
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
  const heroRef = useRef<HTMLElement>(null)
  const heroSeenRef = useRef<string | null>(null)
  useEffect(() => {
    if (!episode2 || !ep2Model || !heroRef.current) return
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
    obs.observe(heroRef.current)
    return () => obs.disconnect()
  }, [episode2, ep2Model, films])

  const readyCount = useMemo(
    () => films.filter((f) => f.status === 'completed' && Boolean(filmPlayableUrl(f))).length,
    [films],
  )

  const styles = useMemo(() => {
    const counts = { Film: 0, Cartoon: 0, Anime: 0, unknown: 0 }
    for (const film of films) counts[shelfStyle(film) ?? 'unknown']++
    return counts
  }, [films])
  const filteredFilms = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = films.filter((f) => {
      if (style !== 'all' && (shelfStyle(f) ?? 'unknown') !== style) return false
      if (filter === 'ready' && !(f.status === 'completed' && Boolean(filmPlayableUrl(f)))) return false
      if (filter === 'favorites' && !favorites.has(f.id)) return false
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
  }, [films, filter, style, favorites, query, sort])

  // KINEO-LIBRARY-LEVE-0912 [dono 09/12: "library está demorando muito para carregar" + "a pagina dos videos ta pesada precisa deixar
  // ela mais leve, sem perder qualidade"]: a grade monta 24 cartões por vez (não os 745 de uma conta grande); o resto entra ao rolar.
  // Cada cartão mostra a capa (img preguiçosa) e só cria o <video> quando o mouse passa: o mesmo arquivo, mesma qualidade.
  const [visiveis, setVisiveis] = useState(LIBRARY_LOTE)
  useEffect(() => setVisiveis(LIBRARY_LOTE), [filter, style, query, sort])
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
  // Um filme por vez: com o grande tocando, o menu aberto ou o Share na tela, nenhuma carta toca.
  useEffect(() => setTocando(false), [activeFilm?.id])
  const grade = useRef<HTMLDivElement>(null)
  const { viva, acende, apaga } = useCartaViva(grade, filmesNaTela.map(f => f.id).join(), !tocando && !menuId && !shareId)

  function openCartoon(choice: NextCartoon) {
    if (!own || !cartoon || !activeFilm) return
    const ref = crypto.randomUUID()
    const line = nextEpisodeLine(activeFilm.id, cartoon.character, links.get(activeFilm.id) ?? episodeLinks(actor, cartoon.character).get(activeFilm.id))
    const draft = nextCartoonDraft(cartoon, choice, ref, line)
    if (!saveCartoonReturn(ref, actor, draft)) {
      setDraftError(activeFilm.id)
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
    if (model.needsPlan) return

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
  const originalTitle = activeFilm?.title.trim() ?? ''
  const longTitle = originalTitle.length > 54
  const sourceLanguage = cartoon?.language ?? activeSettings?.language
  const activeSrc = activeFilm ? filmPlayableUrl(activeFilm) : null
  const activeHasEpisodeHero = Boolean(activeFilm && episode2?.parentVideoId === activeFilm.id && ep2Model)
  const activeEngine = activeFilm ? engineLabelFor(activeFilm.quality_mode, activeFilm.engine_used) : null

  const concluido = Boolean(activeSrc && activeFilm?.status === 'completed')
  const detalhes = activeFilm ? [t(filmStateLabel(activeFilm)), activeEngine, activeFilm.duration ? `${activeFilm.duration}s` : '', activeFilm.enhanced_url ? 'HD' : '',
    formatRelativeDate(activeFilm.created_at, localDates, datas), sourceLanguage ? t('Audio') + ' ' + sourceLanguage.toUpperCase() : ''].filter(Boolean) : []

  return (
    <>
    <div className="fa fa-so-topo la-topo">
      <style>{`[data-dashboard-moldura]:has(.la),.la-topo{--luz:${luz}}`}</style>
      <Topo produto="library" semConta />
    </div>
    <div className="klib0912 la edition-palette" data-library-cinema-0912="1" data-library-a="" style={{ '--luz': luz } as CSSProperties}>
      <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE }} />

      <header className="la-cabeca">
        <h1>{t('Library')}</h1>
        {!loadError && films.length > 0 && (
          <span className="la-conta">
            {films.length === 1 ? t('1 film') : `${films.length} ${t('films')} · ${readyCount} ${t('ready')}`}
          </span>
        )}
        {/* Um botão aceso por tela: quando há próximo episódio pronto, é ele; senão, é Create. */}
        {(loadError || films.length > 0) && <Link
          href="/create/film"
          className={episode2 && ep2Model ? 'la-vidro' : 'la-vai'}
          onClick={() =>
            void trackEvent('library_create_clicked', {
              tab: 'videos',
              video_count: films.length,
              placement: 'header',
            })
          }
        >
          <span aria-hidden="true">+</span> {t('Create')}
        </Link>}
      </header>

      {/* Erro de leitura nunca se confunde com Library vazia. */}
      {loadError && (
        <div role="alert" className="la-erro">
          <p>{t('Could not load your library. Try again.')}</p>
          <button type="button" className="la-vidro" onClick={() => window.location.reload()}>{t('Reload')}</button>
        </div>
      )}

      <FilmesEmAndamento filmes={emAndamento} />

      {!loadError && films.length === 0 && <LibraryVazia />}

      {/* O filme aberto e, ao lado dele, o que vem depois. */}
      {!loadError && activeFilm && (
        <section ref={palco} id="mrr-library-films" className="la-palco" aria-label={t('Screening player')} data-formato={formato} data-com-ep2={episode2 && ep2Model ? '' : undefined}>
          <CinemaHero playRef={player} key={activeFilm.id} title={longTitle ? t('Your film') : originalTitle || t('Untitled film')} failed={!activeSrc}
            watch={t('Watch film')} closeLabel={t('Close player')}
            label={[cartoon ? t('Cartoon') : longTitle ? t('Original film') : t('Your film'), activePart ? t('Chapter') + ' ' + activePart + versionLabel(activeVersion) : ''].filter(Boolean).join(' · ')}
            actions={<>
              {activeSrc && <button type="button" onClick={() => void handleDownload(activeFilm)}>{t('Download')}</button>}
              <button type="button" onClick={() => handleShare(activeFilm)}>{t('Share')}</button>
              {!cartoon && !hideFilmActions && <Link
                href={buildRemakeHref(activeFilm)}
                onClick={() =>
                  void trackEvent(LIBRARY_CINEMA_ACTION_EVENT, { action: 'remake', video_id: activeFilm.id })
                }
              >
                {t(activeFilm.status === 'failed' ? 'Try again' : 'Remake')}
              </Link>}
            </>}>
          <div className="klib0912-stage-screen">
            {activeSrc ? (
              <video
                key={activeFilm.id}
                onPlay={() => setSelectedId(activeFilm.id)}
                onPlaying={() => setTocando(true)}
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

          <div className="la-sobre">
            <p className="la-detalhes">{detalhes.map((d, i) => <span key={i}>{d}</span>)}</p>
            {longTitle && <details><summary>{t('Original title')}</summary><p translate="no" dir="auto">{originalTitle}</p></details>}
            {activeFilm.topic && !(cartoon && activeFilm.topic.includes(cartoon.ending)) && activeFilm.topic.trim() !== activeFilm.title.trim() && (
              <details><summary>{t('Original idea')}</summary><p translate="no" dir="auto">{activeFilm.topic}</p></details>
            )}
            {related.length > 0 && <details className="la-parecidas">
              <summary>{t('Similar stories')} · {related.length}</summary>
              {related.map(f => <button type="button" key={f.id} onClick={() => watchDelivered(f.id)}>
                <bdi translate="no">{f.title}</bdi></button>)}
            </details>}
          </div>

          {cartoon && chapters.length > 1 && (
            <nav className="la-capitulos" aria-label={t('Episodes in this series')}>
              <h3>{t('Episodes in this series')}</h3>
              <div>
                {chapters.map(ch => <button type="button" key={ch.id}
                  disabled={!ch.playable} title={ch.title}
                  aria-current={ch.id === activeFilm.id ? 'step' : undefined}
                  onClick={() => watchDelivered(ch.id)}>
                  <b>{t('Chapter')} {ch.part}{versionLabel(ch.version)}</b><bdi translate="no">{ch.title}</bdi>
                </button>)}
              </div>
            </nav>
          )}

          {/* O próximo episódio já escrito. */}
          {episode2 && ep2Model && (
            <section
              ref={heroRef}
              className="la-ep2"
              aria-label={t('Next video ready to film')}
              data-ep2-hero="1"
              data-ep2-source={ep2Model.source}
              data-ep2-needs-plan={ep2Model.needsPlan ? '1' : '0'}
            >
              <p className="la-ep2-selo">{t(ep2Model.eyebrow)}</p>
              <h2>{t(ep2Model.headline)}</h2>
              {ep2Model.episodeHeading && !/^Episode \d+$/i.test(ep2Model.episodeHeading) && <p className="la-ep2-nome" dir="auto" translate="no">{ep2Model.episodeHeading}</p>}
              <p>{t(ep2Model.truthLine)}</p>
              {/* De qual filme é a continuação. Quando ele é o filme aberto ao lado, a capa não se repete. */}
              <div className="la-ep2-origem" aria-label={t('Continuation from previous film')} role="group">
                {activeFilm.id !== episode2.parentVideoId && (episode2.parentThumbnailUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={episode2.parentThumbnailUrl} alt="" />
                ) : episode2.parentVideoUrl ? (
                  <video src={comPrimeiroQuadro(episode2.parentVideoUrl)} muted playsInline preload="metadata" aria-hidden="true" />
                ) : null)}
                <span>
                  {t('Previous film')}{activeFilm.id !== episode2.parentVideoId && episode2.parentTitle.length <= 54 && <> · <bdi translate="no">{episode2.parentTitle}</bdi></>}
                  {ep2Model.parentEngineLabel && ' · ' + ep2Model.parentEngineLabel}{episode2.parentDuration ? ` · ${episode2.parentDuration}s` : ''}
                </span>
              </div>

              {ep2Model.scriptExcerpt && (
                <div className="la-roteiro">
                  <b>{t(ep2Model.source === 'next_episode_written' ? 'Saved script' : 'Story outline')}</b>
                  <p id="la-roteiro" dir="auto" translate="no" data-aberto={scriptExpanded || undefined}>
                    {scriptExpanded && ep2Model.fullScript ? ep2Model.fullScript : ep2Model.scriptExcerpt}
                  </p>
                  {ep2Model.fullScript && ep2Model.fullScript.length > 160 && (
                    <button type="button" className="la-texto" aria-expanded={scriptExpanded} aria-controls="la-roteiro" onClick={() => setScriptExpanded((v) => !v)}>
                      {t(scriptExpanded ? 'Show less' : 'Read script')}
                    </button>
                  )}
                </div>
              )}

              <div className="la-acoes">
                {reviewScript && <button className="la-vai" type="button" onClick={reviewSavedEpisode}>{t('Continue this story')}</button>}
                {(!reviewScript || ep2Model.needsPlan) && (
                <a
                  href={ep2Model.ctaHref}
                  className={reviewScript ? 'la-vidro' : 'la-vai'}
                  aria-disabled={!ep2Model.needsPlan && busyVideoId === episode2.parentVideoId ? true : undefined}
                  onClick={(ev) => handleEpisode2Click(ev, episode2, ep2Model)}
                >
                  {t(!ep2Model.needsPlan && busyVideoId === episode2.parentVideoId ? 'Opening…' : ep2Model.ctaLabel)}
                </a>
                )}
                <span>{t(reviewScript ? 'Review your script first.' : ep2Model.helperNote)}</span>
              </div>
              {reviewScript && episodeReviewError && <p role="alert">{t('Could not open or save this draft.')}</p>}
            </section>
          )}

          <div className="la-depois">
            {cartoon && activeSrc && activeFilm.status === 'completed' && (
              <CartoonSequel key={activeFilm.id} nextPart={(activePart ?? 1) + 1}
                watchCurrent={() => watchDelivered(activeFilm.id)}
                source={activeSrc} surface="library" videoId={activeFilm.id} memory={cartoon} onChoose={openCartoon}
                ui={locale === 'pt' || locale === 'es' ? locale : 'en'} translate={t}
                guide={seasonGuide(actor, cartoon, activePart ?? 1, chapters.some(ch => ch.part > (activePart ?? 1)))} />
            )}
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
            {cartoon && draftError === activeFilm.id && <p role="alert">{t('Allow storage to edit this idea.')}</p>}
            {own && !cartoon && !hideFilmActions && !LIBRARY_NEXT_STEPS_0412 && concluido && activeSrc && (
              <FilmDirections settings={activeSettings} source={activeSrc} poster={activeFilm.thumbnail_url} key={activeFilm.id} videoId={activeFilm.id} title={activeFilm.title} surface="library"
                engine={activeFilm.quality_mode} duration={activeFilm.duration} />
            )}
            {!cartoon && !hideFilmActions && LIBRARY_NEXT_STEPS_0412 && concluido && (
              <FilmNextSteps videoId={activeFilm.id} title={activeFilm.title} surface="library"
                engine={activeFilm.quality_mode} duration={activeFilm.duration}
                showContinue={!activeHasEpisodeHero || ep2Model?.needsPlan === true}
                showPlans={!activeHasEpisodeHero || ep2Model?.needsPlan !== true} />
            )}
          </div>
        </section>
      )}

      {/* Todos os filmes, em cartas. */}
      {!loadError && films.length > 1 && (
        <section className="la-todos" aria-label={t('Your films')}>
          <div className="la-todos-topo">
            <h2>{t('Your films')}</h2>
            <span>{filteredFilms.length} / {films.length}</span>
            {stars.failed && <button type="button" className="la-texto" onClick={stars.retry}>
              {t('Favorites not synced. Retry')}
            </button>}
          </div>

          <div className="la-filtros">
            <div role="group" aria-label={t('Filter films')}>
              {(['all', 'ready', 'favorites'] as const).map((kind) => (
                <button key={kind} type="button" aria-pressed={filter === kind} onClick={() => setFilter(kind)}>
                  {kind === 'all'
                    ? `${t('All')} (${films.length})`
                    : kind === 'ready'
                      ? `${t('Ready')} (${readyCount})`
                      : `${t('Favorites')} (${films.filter(f => favorites.has(f.id)).length})`}
                </button>
              ))}
            </div>
            {(styles.Film || styles.Anime || styles.Cartoon) > 0 && <div role="group" aria-label={t('Film style')}>
              {(['all','Film','Cartoon','Anime','unknown'] as const).map(kind =>
                kind !== 'all' && !styles[kind] ? null : <button key={kind} type="button"
                  aria-pressed={style === kind} onClick={() => setStyle(kind)}>
                  {t(kind === 'all' ? 'All styles' : kind === 'unknown' ? 'Other' : kind)}
                  {kind !== 'all' && ` (${styles[kind]})`}
                </button>)}
            </div>}
            <button type="button" className="la-ordem" onClick={() => setSort((s) => (s === 'newest' ? 'title' : 'newest'))}>
              {sort === 'newest' ? t('Newest') : 'A–Z'}
            </button>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('Search by title or engine…')}
              aria-label={t('Search your films')}
            />
          </div>

          {filteredFilms.length === 0 ? (
            <div className="la-nada">
              <p>{t('No matching films.')}</p>
              <button
                type="button"
                className="la-vidro"
                onClick={() => {
                  setQuery('')
                  setFilter('all')
                  setStyle('all')
                }}
              >
                {t('Reset filters')}
              </button>
            </div>
          ) : (
            <div className="la-grade" ref={grade}>
              {filmesNaTela.map((film) => {
                const src = filmPlayableUrl(film)
                const engine = engineLabelFor(film.quality_mode, film.engine_used)
                const isFav = favorites.has(film.id)
                const pronto = Boolean(src) && film.status === 'completed'
                const aberto = menuId === film.id
                return (
                  <article key={film.id} className="la-carta" data-carta={film.id} data-aberta={activeFilm?.id === film.id || undefined}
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
                      aria-current={activeFilm?.id === film.id ? 'true' : undefined}
                      aria-label={pronto ? t('Play') + ' ' + film.title : film.title + ' · ' + t(filmStateLabel(film))}
                    >
                      <CartaMidia src={src} capa={film.thumbnail_url} viva={viva === film.id} />
                      <span className="la-legenda">
                        <strong dir="auto" translate="no">{film.title.trim() || t('Untitled film')}</strong>
                        <small>{[t(filmStateLabel(film)), film.duration ? `${film.duration}s` : '', formatRelativeDate(film.created_at, localDates, datas)].filter(Boolean).join(' · ')}</small>
                        {engine && <small>{engine}</small>}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="la-estrela"
                      aria-label={t(isFav ? 'Remove from favorites' : 'Add to favorites')}
                      aria-pressed={isFav}
                      disabled={!stars.enabled}
                      onClick={() => toggleFavorite(film.id)}
                    >
                      <span aria-hidden="true">{isFav ? '★' : '☆'}</span>
                    </button>
                    <button type="button" className="la-mais" aria-label={t('More') + ': ' + film.title} aria-expanded={aberto}
                      onClick={() => setMenuId(aberto ? null : film.id)}>
                      <span aria-hidden="true">{aberto ? '×' : '•••'}</span>
                    </button>

                    {aberto && <div className="la-menu">
                      {src && <button type="button" onClick={() => { setMenuId(null); void handleDownload(film) }}>{t('Download')}</button>}
                      <button type="button" onClick={() => { setMenuId(null); handleShare(film) }}>{t('Share')}</button>
                      {!film.cartoon && (!film.canCheckCartoon || film.cartoon === null || (own && knownFilm(film.id))) && <Link
                        href={buildRemakeHref(film)}
                        onClick={() =>
                          void trackEvent(LIBRARY_CINEMA_ACTION_EVENT, { action: 'remake', video_id: film.id })
                        }
                      >
                        {t(film.status === 'failed' ? 'Try again' : 'Remake')}
                      </Link>}
                    </div>}
                  </article>
                )
              })}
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
