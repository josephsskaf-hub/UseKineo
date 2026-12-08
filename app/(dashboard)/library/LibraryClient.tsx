'use client'
import { ADS_VISIVEL, CLIP_VISIVEL, RECREATE_VISIVEL } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-CLIP-RECREATE-3011
import { FavoriteButton, LibraryOrganization, organizeAssets, useLibraryOrganization } from '@/components/LibraryOrganization'
import ControlIcon from '@/components/ControlIcon'
import { comPrimeiroQuadro } from '@/lib/videoPrimeiroQuadro' // KINEO-VIDEO-COM-PRIMEIRO-QUADRO-1311

// KINEO-LIBRARY-2026-08-17 — a estante do usuario (fundador: "a pessoa clicar
// e ver os projetos que ela tem: videos, imagens, audios"). Padrao InVideo
// (aba Library) vestido no Studio Kit: contadores no topo (primeiro passo do
// medidor de storage do pricing V4), abas Videos/Images/Audio, grades com
// play/download, links pros ambientes de criacao quando a aba esta vazia.
import { UiLabel, useUiCopy } from '@/components/InterfaceLanguage'
import LibraryRecentProjectCard from '@/components/LibraryRecentProject'
import { selectRecentLibraryProject, type RecentLibraryProject } from '@/lib/ui/recentLibraryProject'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { engineLabelFor } from '@/lib/engineLabel'
import Link from 'next/link'
import { libraryVideoState } from '@/lib/ui/libraryListing'
import { readLibraryResource, isReadyLibraryClip } from '@/lib/ui/libraryMedia'
import { useAccountActor } from '@/components/AccountActorContext'
import { STUDIO_KIT_CSS } from '@/components/studioKit'
import { trackEvent } from '@/lib/analytics'
import { buildStudioSeriesReviewHref } from '@/lib/navigation/studioSeriesReview'
import { useSeriesDoorSeen } from '@/lib/seriesDoorImpressions'
import { downloadHref } from '@/lib/downloadNosso' // KINEO-DOWNLOAD-NOSSO-1311 — baixar pelo nosso domínio, nunca o endereço do Supabase
import { downloadVideoFile } from '@/lib/videoDownload' // KINEO-DOWNLOAD-CELULAR-1911 — só para clipe e anúncio
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import { comPrimeiroQuadro } from '@/lib/videoPrimeiroQuadro'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { LIBRARY_EDITION_CSS } from '@/components/siteNovo/libraryShellStyle'

type Tab = 'all' | 'videos' | 'ads' | 'clips' | 'images' | 'audio' // KINEO-LIBRARY-TUDO-3110 — anúncios e clipes ganham aba própria

type Vid = { id: string; status?: string; title: string | null; video_url: string | null; thumbnail_url: string | null; enhanced_url?: string | null; quality_mode?: string | null; engine_used?: string | null; platform?: string | null }
// KINEO-LIBRARY-TUDO-3110 — fundador 30/10: "tem que colocar ali os ads também, os clips, tem que colocar tudo em library". O anúncio
// já é uma linha de `videos` com platform 'Studio Ads' (113 de 113 pedidos do /ads conferidos no banco em 30/10).
const AD_PLATFORM = 'Studio Ads'
const isAdVideo = (v: Vid) => v.platform === AD_PLATFORM
type Img = { id: string; url: string; upscaled_url?: string | null; model?: string }
type Aud = { id: string; url: string; model?: string; voice?: string | null; text?: string | null }
// KINEO-CLIPES-2026-09-29 — clipe avulso do /clips (tabela `clips`, MP4 no nosso bucket). Só os prontos aparecem aqui.
type Clp = { id: string; label: string; seconds: number; status: string; video_url: string | null }

export default function LibraryClient({ videoCollection }: { videoCollection?: ReactNode } = {}) {
  const owner = useAccountActor()
  const unifiedGallery = videoCollection != null
  const t = useUiCopy()
  const [recentVideo, setRecentVideo] = useState<RecentLibraryProject | null>(null)
  // sprint-retencao #15 — `library_video_card` tinha clique e zero impressao.
  const { registrarPorta } = useSeriesDoorSeen()
  const [tab, setTab] = useState<Tab>(unifiedGallery ? 'videos' : 'all')
  const [vids, setVids] = useState<Vid[]>([])
  const [imgs, setImgs] = useState<Img[]>([])
  const [auds, setAuds] = useState<Aud[]>([])
  const [clps, setClps] = useState<Clp[]>([])
  const [loaded, setLoaded] = useState(false)
  // KINEO-SPRINT-UI3-2026-08-29 — licao do incidente JWT-skew (28/08): a
  // Library mostrava "No videos yet" quando a LEITURA falhava, com os videos
  // intactos no banco. Erro de leitura agora tem cara de erro, nao de vazio.
  const [loadFailed, setLoadFailed] = useState(false)
  // KINEO-NOITE2-2026-08-17 (#2) — o medidor de storage tambem na estante.
  const [usage, setUsage] = useState<{ total: number; limit: number | null; retention: string } | null>(null)
  useEffect(() => {
    fetch('/api/storage-usage', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d && typeof d.total === 'number') setUsage(d) })
      .catch(() => {})
  }, [])
  // KINEO-NOITE2-2026-08-17 (#1) — download de verdade (blob) na estante.
  // KINEO-DOWNLOAD-CELULAR-1911 (volta do revisor 19/11): imagem e áudio seguem neste caminho, SEM evento de vídeo (video_downloaded decide e-mail e funil).
  async function dl(url: string, filename: string) {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error('fetch failed')
      const blob = await res.blob()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    } catch { window.open(downloadHref(url, filename, 'library'), '_blank', 'noopener') }
  }
  // KINEO-DOWNLOAD-CELULAR-1911 — só o VÍDEO (clipe e anúncio, .mp4) passa pelo módulo único: eventos, folha do iPhone e o link de resgate.
  async function dlVideo(url: string, filename: string) {
    await downloadVideoFile({ url, filename, exportType: 'current_asset', surface: 'library' })
  }

  const loadVersion = useRef(0)
  const loadAll = useCallback(() => {
    const version = ++loadVersion.current
    setLoaded(false)
    setLoadFailed(false)
    // KINEO-CLIPES-2026-09-29 — fora do Promise.all de propósito: a estante de clipes é nova (tabela depende de migration);
    // se ela falhar, some só a seção de clipes — os filmes, imagens e áudios não ganham o aviso de leitura falha.
    readLibraryResource(owner, 'clips')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (version === loadVersion.current && Array.isArray(d?.clips)) setClps((d.clips as Clp[]).filter(isReadyLibraryClip)) })
      .catch(() => {})
    Promise.all([
      readLibraryResource(owner, 'videos') /* KINEO-LIBRARY-TUDO-3110 — o teto de 300 escondia o acervo de quem mais produz */.then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/images', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/audio', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([v, i, a]) => {
      if (version !== loadVersion.current) return
      if (v === null || i === null || a === null) setLoadFailed(true)
      // /api/videos can return HTTP 200 with an explicit unreliable-history flag.
      if (v?.historyReliable === false) setLoadFailed(true)
      if (Array.isArray(v?.videos)) {
        setVids(v.videos)
        setRecentVideo(selectRecentLibraryProject(v.videos))
      }
      if (Array.isArray(i?.images)) setImgs(i.images)
      if (Array.isArray(a?.audios)) setAuds(a.audios)
      setLoaded(true)
    })
  }, [owner])
  useEffect(() => {
    setClps([]); setVids([]); setImgs([]); setAuds([]); setRecentVideo(null); setLoaded(false)
    loadAll()
    return () => { ++loadVersion.current }
  }, [loadAll])

  const completedCount = vids.filter((video) => libraryVideoState(video) === 'Ready').length
  const TODAS_AS_ABAS: { key: Tab; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: vids.length + imgs.length + auds.length },
    { key: 'videos', label: 'Videos', count: vids.length },
    { key: 'ads', label: 'Ads', count: vids.filter(isAdVideo).length }, // KINEO-LIBRARY-TUDO-3110
    { key: 'clips', label: 'Clips', count: clps.length }, // KINEO-LIBRARY-TUDO-3110
    { key: 'images', label: 'Images', count: imgs.length },
    { key: 'audio', label: 'Audio', count: auds.length },
  ]
  const TABS = TODAS_AS_ABAS.filter((t) => t.key !== 'clips' || CLIP_VISIVEL || RECREATE_VISIVEL || clps.length > 0).filter((t) => t.key !== 'ads' || ADS_VISIVEL || t.count > 0) /* KINEO-ESCONDE-ADS-3011 — a aba Ads só fica para quem já tem anúncio */ // KINEO-ESCONDE-CLIP-RECREATE-3011 — com o interruptor fechado, a aba Clips só fica para quem já tem clipe (os dele)

  // KINEO-SPRINT-UI10-2026-08-30 — busca na estante (continuacao do sprint
  // #9): /history e /my-videos ganharam busca; a Library — a UNICA tela que
  // junta videos, imagens e audio — ficou de fora. Filtro instantaneo em
  // memoria (zero rede), por aba: video=titulo, imagem=motor, audio=texto/
  // voz/motor. Contadores das abas seguem contando o acervo TOTAL.
  const [q, setQ] = useState('')
  const organization = useLibraryOrganization()
  const needle = q.trim().toLowerCase()
  const fVids = organizeAssets(needle ? vids.filter((v) => (v.title ?? '').toLowerCase().includes(needle)) : vids, organization.favorites, organization.favoritesOnly, organization.sort, v => v.title ?? '')
  const fImgs = organizeAssets(needle ? imgs.filter((im) => (im.model ?? '').toLowerCase().includes(needle)) : imgs, organization.favorites, organization.favoritesOnly, organization.sort, im => im.model ?? '')
  const fAuds = organizeAssets(needle ? auds.filter((a) => [a.text, a.voice, a.model].filter(Boolean).join(' ').toLowerCase().includes(needle)) : auds, organization.favorites, organization.favoritesOnly, organization.sort, a => a.text ?? a.model ?? '')
  const activeCount = tab === 'all' ? vids.length + imgs.length + auds.length : tab === 'videos' ? vids.length : tab === 'ads' ? vids.filter(isAdVideo).length : tab === 'clips' ? clps.length : tab === 'images' ? imgs.length : auds.length
  const clearBtn = (
    <button type="button" className="pill" onClick={() => { setQ(''); organization.setFavoritesOnly(false) }} style={{ color: 'var(--accent)', borderColor: 'var(--border)' }}><UiLabel>
      Reset filters
    </UiLabel></button>
  )

  // KINEO-LIBRARY-RECREATE-NA-FRENTE-1311 [dono 13/11 05:30, testando o Recreate pelo celular: "o meu vídeo não apareceu em lugar nenhum… Não estão em library. Isso é
  // gravíssimo"] — Recreate e clipe são linhas da tabela `clips` e só apareciam na aba "Clips"; "My videos" abre a aba "Videos", que lê só a
  // tabela `videos`. Agora os prontos mais novos aparecem TAMBÉM no topo da aba que abre, com o atalho para ver todos.
  const estanteDeClipes = (lista: Clp[], titulo: string) => (
        <div className="library-asset-section"><h2><UiLabel>{titulo}</UiLabel></h2><div className="library-collection">
          {lista.map((c) => (
            <div key={c.id} className="card library-organized-card" style={{ padding: 8 }}>
              <video src={comPrimeiroQuadro(c.video_url)} controls playsInline preload="metadata" style={{ width: '100%', borderRadius: 10, display: 'block', background: '#000' }} />
              <p className="library-asset-model">{c.label} · {c.seconds} s</p>
              <div className="row library-asset-actions" style={{ marginTop: 8 }}>
                <button type="button" className="pill" onClick={() => dlVideo(c.video_url!, `kineo-clip-${c.id.slice(0, 6)}.mp4`)}><ControlIcon name="download" /> <UiLabel>Download</UiLabel></button>
                {CLIP_VISIVEL && <Link className="pill" style={{ textDecoration: 'none' }} href="/clips"><UiLabel>Clips</UiLabel> ↗</Link>}{/* KINEO-ESCONDE-CLIP-RECREATE-3011 */}
              </div>
            </div>
          ))}
        </div></div>
  )
  const siteNovoActive = useSiteNovoActive()
  const clipesNaFrente = clps.slice(0, 6)
  return (
    <div className={siteNovoActive ? 'stu library-page edition-palette edition-library' : 'stu library-page'}>
      <style dangerouslySetInnerHTML={{ __html: STUDIO_KIT_CSS }} />
      {siteNovoActive && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + LIBRARY_EDITION_CSS }} />}

      <h1><UiLabel>Library</UiLabel></h1>
      <p className="sub"><UiLabel>
        Everything you’ve created, in one place.
        </UiLabel>{usage && (
          <span style={{ marginLeft: 10, fontSize: 12, color: 'var(--accent)', fontWeight: 700 }}>
            {usage.limit ? (t(`${usage.total} of ${usage.limit} projects`, `${usage.total} de ${usage.limit} proyectos`)) : (t(`${usage.total} projects · unlimited`, `${usage.total} proyectos · sin límite`))} · {usage.retention}
          </span>
        )}
      </p>

      {!unifiedGallery && loaded && !loadFailed && (tab === 'all' || tab === 'videos') && !q.trim() && recentVideo && <LibraryRecentProjectCard video={recentVideo} />}

      {/* KINEO-SPRINT-V1V4-2026-08-31 (#1) — CAMINHO DE VOLTA PARA CRIAR.
          A Library e a unica tela do acervo que so oferecia link de criacao
          no ESTADO VAZIO (o link em prosa logo abaixo, na aba de videos):
          aparecia quando nao servia para retencao e sumia no instante em que
          passaria a servir — logo depois do 1o video. Agora o botao de criar
          e fixo no topo, e vem com a contagem honesta do proprio acervo. */}


      {!unifiedGallery && <div className="library-history-link"><Link href="/history"><UiLabel>Video history and downloads</UiLabel> ↗</Link></div>}
      {loaded && !loadFailed && activeCount === 0 && tab === 'all' && <p className="sub"><UiLabel>No projects yet.</UiLabel> <Link href="/studio"><UiLabel>Create a video</UiLabel> →</Link></p>}
      <div className="library-toolbar">
      {(unifiedGallery || (loaded && !loadFailed)) && (
        <div
          className="row library-create-actions"
          style={{ marginBottom: 0, alignItems: 'center', gap: 12, flexWrap: 'wrap' }}
        >
          <Link
            href="/studio"
            className="pill"
            style={{ textDecoration: 'none', fontWeight: 800 }}
            onClick={() => {
              void trackEvent('library_create_clicked', {
                tab,
                video_count: vids.length,
                placement: 'header',
              })
            }}
          ><UiLabel>
            Create new video
          </UiLabel></Link>
          {!unifiedGallery && completedCount > 0 && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span aria-hidden="true" style={{ display: 'inline-flex', gap: 4 }}>
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 99,
                      background: i < Math.min(completedCount, 4) ? '#2997ff' : 'rgba(255,255,255,.16)',
                    }}
                  />
                ))}
              </span>
              <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 700 }}>
                {completedCount >= 4
                  ? (t(`${completedCount} Shorts made`, `${completedCount} Shorts creados`))
                  : (t(`${completedCount} of your first 4 Shorts`, `${completedCount} de tus primeros 4 Shorts`))}
              </span>
            </span>
          )}
        </div>
      )}
      <div className="row" role="group" aria-label="Asset type">
        {TABS.filter((t) => !unifiedGallery || t.key !== 'all').map((t) => (
          <button key={t.key} type="button" aria-pressed={tab === t.key} className={`pill${tab === t.key ? ' on' : ''}`} onClick={() => { setTab(t.key); setQ('') }}>
            <UiLabel>{t.label}</UiLabel>{loaded && !loadFailed ? ` · ${t.count}` : ''}
          </button>
        ))}
      </div>

      {!(unifiedGallery && tab === 'videos') && tab !== 'ads' && tab !== 'clips' && loaded && activeCount > 0 && (
        <div className="library-search">
          <span aria-hidden="true" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 14, opacity: 0.55 }}><ControlIcon name="search" /></span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t((tab === 'all' ? 'Search all projects…' : tab === 'videos' ? 'Search your videos…' : tab === 'images' ? 'Search your images…' : 'Search your audio…'), (tab === 'videos' ? 'Busca tus vídeos…' : tab === 'images' ? 'Busca tus imágenes…' : 'Busca tus audios…'))}
            aria-label={t((tab === 'all' ? 'Search all projects' : tab === 'videos' ? 'Search your videos by title' : tab === 'images' ? 'Search your images by engine' : 'Search your audio by text or voice'), 'Buscar en tu biblioteca')}
            style={{ width: '100%', borderRadius: 12, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.1)', color: '#f5f5f7', fontSize: 16, padding: '11px 14px 11px 38px', outline: 'none', boxSizing: 'border-box' }}
          />
        </div>
      )}

      </div>

      {(tab === 'videos' || tab === 'all') && loaded && clipesNaFrente.length > 0 && ( /* KINEO-LIBRARY-RECREATE-NA-FRENTE-1311 — na aba que abre, na galeria nova (videos) e na antiga (all) */
        <div data-library-recreate-na-frente="1">
          {estanteDeClipes(clipesNaFrente, RECREATE_VISIVEL ? 'Recreate and clips' : 'Your clips')}{/* KINEO-ESCONDE-CLIP-RECREATE-3011 */}
          {clps.length > clipesNaFrente.length && <p className="sub" style={{ marginTop: 8 }}><button type="button" className="pill" onClick={() => { setTab('clips'); setQ('') }}><UiLabel>See all</UiLabel> ({clps.length})</button></p>}
        </div>
      )}
      {unifiedGallery && tab === 'videos' && videoCollection}
      {tab === 'ads' && (() => { /* KINEO-LIBRARY-TUDO-3110 — aba Anúncios: os vídeos do /ads (platform 'Studio Ads'), mais novos primeiro */
        const ads = vids.filter(isAdVideo).filter((v) => !!(v.enhanced_url || v.video_url))
        if (loaded && ads.length === 0) return <p className="sub"><UiLabel>No ads yet.</UiLabel> {ADS_VISIVEL && <Link href="/ads/new"><UiLabel>Make a product ad</UiLabel> →</Link>}</p>
        return (
          <div className="library-asset-section"><div className="library-collection">
            {ads.map((v) => {
              const src = v.enhanced_url || v.video_url
              return (
                <div key={v.id} className="card library-organized-card" style={{ padding: 8 }}>
                  <video src={src ?? undefined} poster={v.thumbnail_url ?? undefined} controls playsInline preload="metadata" style={{ width: '100%', borderRadius: 10, display: 'block', background: '#000' }} />
                  <p className="library-asset-model">{v.title ?? 'Product ad'}</p>
                  <div className="row library-asset-actions" style={{ marginTop: 8 }}>
                    <button type="button" className="pill" onClick={() => dlVideo(src!, `kineo-ad-${v.id.slice(0, 6)}.mp4`)}><ControlIcon name="download" /> <UiLabel>Download</UiLabel></button>
                    {ADS_VISIVEL && <Link className="pill" style={{ textDecoration: 'none' }} href="/ads/new"><UiLabel>Product ads</UiLabel> ↗</Link>}{/* KINEO-ESCONDE-ADS-3011 — o anúncio feito fica com o download */}
                  </div>
                </div>
              )
            })}
          </div></div>
        )
      })()}
      {tab === 'clips' && loaded && clps.length === 0 && <p className="sub"><UiLabel>No clips yet.</UiLabel> {CLIP_VISIVEL && <Link href="/clips"><UiLabel>Make a clip</UiLabel> →</Link>}</p>}
      {tab === 'clips' && clps.length > 0 && estanteDeClipes(clps, 'Clips')}{/* KINEO-LIBRARY-TUDO-3110 · KINEO-LIBRARY-RECREATE-NA-FRENTE-1311 */}
      {!(unifiedGallery && tab === 'videos') && tab !== 'ads' && tab !== 'clips' && <LibraryOrganization state={organization} />}

      {!(unifiedGallery && tab === 'videos') && !loaded && (
        <div className="library-loading" aria-label="Loading your library" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 12 }}>
          <style>{'@keyframes libsk{0%{background-position:200% 0}100%{background-position:-200% 0}}'}</style>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} style={{ aspectRatio: '9/16', borderRadius: 12, border: '1px solid rgba(255,255,255,.06)', background: 'linear-gradient(100deg, rgba(255,255,255,.035) 40%, rgba(255,255,255,.09) 50%, rgba(255,255,255,.035) 60%)', backgroundSize: '200% 100%', animation: 'libsk 1.4s linear infinite', animationDelay: `${(i % 3) * 120}ms` }} />
          ))}
        </div>
      )}

      {!(unifiedGallery && tab === 'videos') && loaded && loadFailed && (
        <div role="alert" className="card" style={{ padding: '14px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', border: '1px solid rgba(251,191,36,.35)', background: 'rgba(251,191,36,.06)' }}>
          <span style={{ fontSize: 13, color: 'var(--warning)', fontWeight: 700 }}><UiLabel>We couldn’t load part of your library right now.</UiLabel></span>
          <span style={{ fontSize: 12.5, color: 'var(--txt2,#9aa0a6)' }}><UiLabel>Your videos and credits are safe — this is just a temporary read hiccup.</UiLabel></span>
          <button type="button" className="pill" onClick={loadAll}><UiLabel>↻ Try again</UiLabel></button>
        </div>
      )}

      {!unifiedGallery && loaded && (tab === 'videos' || (tab === 'all' && vids.length > 0)) && (
        vids.length === 0 ? (
          loadFailed ? null : recentVideo ? <p className="sub">{t('No playable videos in your library yet. Check your latest project above.', 'Todavía no hay vídeos reproducibles en tu biblioteca. Consulta el estado de tu último proyecto arriba.')}</p> : <p className="sub"><UiLabel>No videos yet — </UiLabel><Link href="/studio" style={{ color: '#2997ff' }}><UiLabel>open the Studio</UiLabel></Link><UiLabel> and make your first film.</UiLabel></p>
        ) : fVids.length === 0 ? (
          <div className="card" style={{ padding: 24, textAlign: 'center' }}>
            <p className="sub" style={{ marginBottom: 14 }}><UiLabel>No projects match these filters.</UiLabel></p>
            {clearBtn}
          </div>
        ) : (
          <div className="library-asset-section"><h2><UiLabel>Videos</UiLabel></h2><div className="library-collection">
            {fVids.map((v) => (
              <div key={v.id} className="card library-organized-card" style={{ padding: 8 }}><FavoriteButton id={v.id} state={organization} />
                <Link href={`/history#v-${v.id}`} style={{ display: 'block', textDecoration: 'none' }}>
                <div style={{ position: 'relative', aspectRatio: '9/16', borderRadius: 10, overflow: 'hidden', background: '#000' }}>
                  {v.enhanced_url && (
                    <span style={{ position: 'absolute', top: 6, right: 6, zIndex: 2, fontSize: 12, fontWeight: 800, letterSpacing: '0.06em', padding: '2px 6px', borderRadius: 99, background: 'rgba(52,211,153,0.15)', border: '1px solid rgba(52,211,153,0.45)', color: '#34d399' }}>✨ HD</span>
                  )}
                  {/* KINEO-SELO-MOTOR-2026-08-28 — o motor real do vídeo,
                      mapa único em lib/engineLabel.ts (pedido do fundador). */}
                  {engineLabelFor(v.quality_mode, v.engine_used) && (
                    <span style={{ position: 'absolute', top: 6, left: 6, zIndex: 2, fontSize: 12, fontWeight: 800, letterSpacing: '0.06em', padding: '2px 6px', borderRadius: 99, background: 'rgba(41,151,255,0.2)', border: '1px solid rgba(41,151,255,0.5)', color: '#7cc0ff' }}>{engineLabelFor(v.quality_mode, v.engine_used)}</span>
                  )}
                  {v.video_url ? <video
                    src={comPrimeiroQuadro(v.enhanced_url ?? v.video_url)}
                    poster={v.thumbnail_url ?? undefined}
                    muted
                    playsInline
                    preload={v.thumbnail_url ? 'none' : 'metadata'}
                    onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                    onMouseLeave={(e) => { e.currentTarget.pause(); e.currentTarget.currentTime = 0 }}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  /> : <div className="library-status-placeholder"><span aria-hidden="true">◇</span><UiLabel>{libraryVideoState(v)}</UiLabel></div>}
                </div>
                <div className="library-project-state"><UiLabel>{libraryVideoState(v)}</UiLabel></div>
                {v.title && (
                  <div title={v.title} style={{ marginTop: 10, fontSize: 13, lineHeight: 1.5, color: '#d4ddec', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                    {v.title}
                  </div>
                )}
                </Link>
                <Link className="library-details" href={`/history#v-${v.id}`}><UiLabel>View details</UiLabel> ↗</Link>
                {/* KINEO-SPRINT-V1V4-2026-08-31 (#1) — cada card era um beco:
                    levava para /history e acabava ali. Agora o card devolve o
                    TEMA para o Studio (mesmo motor do /history e da tela de
                    "video pronto": buildSeriesContinuationHref), para o 2o
                    video nao exigir escrever tudo de novo. */}
                {v.title && libraryVideoState(v) === 'Ready' && (
                  <Link
                    href={buildStudioSeriesReviewHref(v.title, 'library_video_card')}
                    prefetch={false}
                    ref={registrarPorta({
                      source: 'library_video_card',
                      video_id: v.id,
                      completed_video_count: completedCount,
                    })}
                    className="pill"
                    style={{ marginTop: 8, display: 'block', textAlign: 'center', textDecoration: 'none', fontSize: 12, fontWeight: 700, color: '#7cc0ff', borderColor: 'rgba(41,151,255,.35)' }}
                    onClick={() => {
                      void trackEvent('series_continue_clicked', {
                        source: 'library_video_card',
                        video_id: v.id,
                        completed_video_count: completedCount,
                      })
                    }}
                  ><UiLabel>
                    Next episode →
                  </UiLabel></Link>
                )}
              </div>
            ))}
          </div></div>
        )
      )}

      {loaded && (tab === 'images' || (tab === 'all' && imgs.length > 0)) && (
        imgs.length === 0 ? (
          loadFailed ? null : <p className="sub"><UiLabel>No images yet — </UiLabel><Link href="/create/image" style={{ color: '#2997ff' }}><UiLabel>create your first image</UiLabel></Link>.</p>
        ) : fImgs.length === 0 ? (
          <div className="card" style={{ padding: 24, textAlign: 'center' }}>
            <p className="sub" style={{ marginBottom: 14 }}><UiLabel>No projects match these filters.</UiLabel></p>
            {clearBtn}
          </div>
        ) : (
          <div className="library-asset-section"><h2><UiLabel>Images</UiLabel></h2><div className="library-collection">
            {fImgs.map((im) => (
              <div key={im.id} className="card library-organized-card" style={{ padding: 8 }}>
                <FavoriteButton id={im.id} state={organization} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.upscaled_url ?? im.url} alt="" loading="lazy" decoding="async" style={{ width: '100%', aspectRatio: '1', objectFit: 'contain', background: 'var(--card2)', borderRadius: 10, display: 'block' }} />
                {im.model && <p className="library-asset-model">{im.model}</p>}
                <div className="row library-asset-actions" style={{ marginTop: 8 }}>
                  <button type="button" className="pill" onClick={() => dl(im.upscaled_url ?? im.url, `kineo-image-${im.id.slice(0, 6)}.png`)}><ControlIcon name="download" /> <UiLabel>Download</UiLabel></button>
                  <a className="pill" style={{ textDecoration: 'none' }} href="/animate"><ControlIcon name="film" /> <UiLabel>Animate</UiLabel></a>
                </div>
              </div>
            ))}
          </div></div>
        )
      )}

      {loaded && (tab === 'audio' || (tab === 'all' && auds.length > 0)) && (
        auds.length === 0 ? (
          loadFailed ? null : <p className="sub"><UiLabel>No audio yet — </UiLabel><Link href="/audio" style={{ color: '#2997ff' }}><UiLabel>generate your first voiceover</UiLabel></Link>.</p>
        ) : fAuds.length === 0 ? (
          <div className="card" style={{ padding: 24, textAlign: 'center' }}>
            <p className="sub" style={{ marginBottom: 14 }}><UiLabel>No projects match these filters.</UiLabel></p>
            {clearBtn}
          </div>
        ) : (
          <div className="library-audio-section"><h2><UiLabel>Audio</UiLabel></h2><div className="library-collection library-audio-grid">
            {fAuds.map((a) => (
              <div key={a.id} className="card library-audio-card library-organized-card"><FavoriteButton id={a.id} state={organization} />
                <div className="library-audio-cover" aria-hidden="true">♫</div>
                <p className="library-asset-model">{a.model}{a.voice ? ` · ${a.voice}` : ''}</p>
                {a.text && <p className="library-audio-text">{a.text}</p>}
                <audio controls preload="none" src={a.url} style={{ width: '100%', height: 36 }} aria-label={a.voice || a.model || 'Audio'} />
                <button type="button" aria-label="Download audio" className="pill" onClick={() => dl(a.url, `kineo-audio-${a.id.slice(0, 6)}.mp3`)}><ControlIcon name="download" /> <UiLabel>Download</UiLabel></button>
              </div>
            ))}
          </div></div>
        )
      )}
      <style dangerouslySetInnerHTML={{__html: `
.stu.library-page{max-width:none}.library-page .library-collection{max-width:none;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}.library-page .library-collection>.card{padding:12px!important;min-width:0;background:#121923;border-color:#27303e;border-radius:18px}.library-asset-section,.library-audio-section{margin:24px 0 32px}.library-page h2{font-size:17px;font-weight:600;margin:0 0 16px}.library-project-state{font-size:12px;color:#8fc8ff;margin-top:12px}.library-details{display:inline-flex;min-height:40px;align-items:center;color:#9fb1c7;font-size:12px}.library-status-placeholder{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;color:#9fb1c7;background:linear-gradient(145deg,#172231,#10151c);font-size:13px}.library-status-placeholder>span{font-size:38px;color:#2997ff}.library-history-link{text-align:end;font-size:12px;color:#8fc8ff}.library-recent{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 20px;align-items:center;padding:18px 20px!important}.library-recent h2{font-size:17px!important;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;margin:0!important}.library-recent>p{margin:0!important}.library-recent>div{grid-column:2;grid-row:1 / 4}.library-page .library-search input:focus-visible{outline:2px solid #2997ff!important;outline-offset:2px}.library-page audio{max-width:100%;min-width:0}
.library-asset-model{font-size:12px;color:#8fc8ff;margin:12px 0;overflow-wrap:anywhere}.library-asset-actions{display:grid!important;grid-template-columns:1fr 1fr;gap:8px!important}.library-asset-actions .pill{justify-content:center;text-align:center}.library-page .library-audio-grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr))}.library-audio-card{display:flex;flex-direction:column;gap:12px}.library-audio-cover{display:grid;place-items:center;aspect-ratio:16/9;border-radius:10px;font-size:52px;color:#2997ff;background:radial-gradient(circle at center,rgba(41,151,255,.14),transparent 70%),#0b1018}.library-audio-card .library-asset-model{margin:0}.library-audio-text{font-size:13px;line-height:1.6;color:#a5afc0;margin:0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.library-audio-card audio{margin-top:auto}.library-audio-card>.pill{justify-content:center;background:linear-gradient(135deg,#2997ff,#1870d6);color:white;border-color:#438fe2}.library-video-gallery input[type=search]:focus-visible{outline:2px solid #96baff!important;outline-offset:3px}
@media(max-width:600px){.library-page .library-collection{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.library-recent{grid-template-columns:1fr}.library-recent>div{grid-column:1;grid-row:auto;margin-top:8px}.library-page .library-collection>.card{padding:8px!important}.library-toolbar>.row{gap:6px}.library-toolbar .pill{padding-inline:12px!important}.library-history-link{text-align:start}.library-page .library-collection .pill{white-space:normal}}
@media(max-width:600px){.library-page .library-collection.library-audio-grid{grid-template-columns:1fr}}
`}} />
    </div>
  )
}
