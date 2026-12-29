'use client'

// KINEO-SHARE-LIBRARY-0912 — menu de compartilhar da Library (dono 09/12: "melhora o botao share, deixa ele mais
// atualizados aos lugares que podemos mandar hoje"). Regras em lib/library/shareDestinos0912.ts.
// Nada é postado sozinho: "Post the video" baixa o MP4 e abre a página de envio da rede; o link público só nasce com o
// clique "Create public link" (POST /api/video/visibility, dono logado), e pode ser removido no mesmo lugar.

import { useEffect, useRef, useState } from 'react'
import { trackEvent } from '@/lib/analytics'
import { aparelhoIOS, avisoDireto, prepararFotos, salvarNoMenuIOS, textosFotos, type PreparoFotos } from '@/lib/videoDownload'
import { caminhoDoArquivo } from '@/lib/downloadNosso'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { hashtagsDoPost, legendaDaRede, lerTextoDoPost, rotulosDoPost, type TextoDoPost } from '@/lib/library/textosDoPost2712'
import { buildPublishedVideoSharePath } from '@/lib/videoShare'
import { LIBRARY_CINEMA_ACTION_EVENT, type CinemaFilm } from '@/lib/library/libraryCinema0912'
import {
  buildLinkShareHref,
  isShareableFilmUrl,
  LINK_DESTINOS,
  POST_DESTINOS,
  shareText,
} from '@/lib/library/shareDestinos0912'

type Props = {
  film: CinemaFilm
  videoSrc: string | null
  published: boolean
  onPublishedChange: (published: boolean) => void
  onDownload: () => Promise<void> | void
  onClose: () => void
}

function track(action: string, videoId: string) {
  void trackEvent(LIBRARY_CINEMA_ACTION_EVENT, { action, video_id: videoId, version: 'share_0912' })
}

export default function ShareMenu0912({ film, videoSrc, published, onPublishedChange, onDownload, onClose }: Props) {
  const [busy, setBusy] = useState<'publish' | 'unpublish' | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [canShareFile, setCanShareFile] = useState(false)
  const [canShareLink, setCanShareLink] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)

  const path = published ? buildPublishedVideoSharePath(film.id) : null
  const url = path && typeof window !== 'undefined' ? `${window.location.origin}${path}` : ''
  const linkOk = !!url && isShareableFilmUrl(url)
  const text = shareText(film.title)
  const language = useInterfaceLanguage('avisos')
  const labels = rotulosDoPost(language)
  const ios = aparelhoIOS()
  const filename = `kineo-film-${film.id.slice(0, 6)}.mp4`
  const [preparation, setPreparation] = useState<{ src: string; id: string; state: PreparoFotos } | null>(null)
  const photos: PreparoFotos = preparation && preparation.src === videoSrc && preparation.id === film.id
    ? preparation.state : { status: 'loading', percent: 0 }
  const labelsIOS = textosFotos(language, photos)
  const sharing = useRef(false)
  const [summary, title, caption, description, tags, copy, done, pasted, manual, hint] = labels
  const [loaded, setLoaded] = useState<{ id: string; pack: TextoDoPost } | null>(null)
  const [feedback, setFeedback] = useState<{ id: string; field: string; ok: boolean } | null>(null)
  const attempt = useRef(0)
  const details = useRef<HTMLDetailsElement>(null)
  const pack = loaded?.id === film.id ? loaded.pack : null
  const notice = feedback?.id === film.id ? feedback : null

  useEffect(() => {
    setLoaded(null)
    setFeedback(null)
    if (!videoSrc || !film.id) return
    const ctrl = new AbortController()
    const path = '/api/publish-pack?videoId=' + encodeURIComponent(film.id) + '&draft=title'
    void fetch(path, { cache: 'no-store', signal: ctrl.signal })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const next = lerTextoDoPost(data, film.id)
        if (next && !ctrl.signal.aborted) setLoaded({ id: film.id, pack: next })
      }).catch(() => { /* o MP4 e o link continuam disponíveis */ })
    return () => { ctrl.abort(); attempt.current++ }
  }, [film.id, videoSrc])

  useEffect(() => {
    if (!feedback?.ok) return
    const timer = window.setTimeout(() => setFeedback(null), 4000)
    return () => window.clearTimeout(timer)
  }, [feedback])

  async function copyPost(content: string, field: string) {
    const token = ++attempt.current
    try {
      await navigator.clipboard.writeText(content)
      if (token === attempt.current) setFeedback({ id: film.id, field, ok: true })
    } catch {
      if (token !== attempt.current) return
      if (details.current) details.current.open = true
      setFeedback({ id: film.id, field, ok: false })
    }
  }

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // No celular, o jeito de hoje de mandar o VÍDEO para TikTok/Instagram/WhatsApp é a folha do sistema com o arquivo.
  // O arquivo é buscado ao abrir o menu (a folha exige o toque recente; buscar depois do toque perde a permissão).
  useEffect(() => {
    setCanShareLink(typeof navigator !== 'undefined' && typeof navigator.share === 'function')
    if (ios && videoSrc) {
      return prepararFotos(videoSrc, filename, state => setPreparation({ src: videoSrc, id: film.id, state }))
    }
    if (!videoSrc || typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return
    if (!window.matchMedia?.('(pointer: coarse)').matches) return
    let vivo = true
    const ctrl = new AbortController()
    fetch(videoSrc, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (!vivo || !blob) return
        const f = new File([blob], `kineo-film-${film.id.slice(0, 6)}.mp4`, { type: blob.type || 'video/mp4' })
        if (navigator.canShare({ files: [f] })) {
          setFile(f)
          setCanShareFile(true)
        }
      })
      .catch(() => {})
    return () => {
      vivo = false
      ctrl.abort()
    }
  }, [videoSrc, film.id, filename, ios])

  async function sendIOS(toFiles = false) {
    if (!videoSrc || sharing.current || (!toFiles && photos.status !== 'ready')) return
    if (!caminhoDoArquivo(videoSrc)) {
      void onDownload()
      return
    }
    sharing.current = true
    const token = attempt.current
    try {
      const result = await salvarNoMenuIOS({
        url: videoSrc, filename, surface: 'library', exportType: 'current_asset', videoId: film.id,
      }, !toFiles && photos.status === 'ready' ? photos.file : null)
      if (token !== attempt.current) return
      if (result === 'blob' || result === 'fallback_opened') onClose()
      if (result === 'failed' || result === 'unsupported') {
        setPreparation({ src: videoSrc, id: film.id, state: { status: 'files' } })
      }
    } finally {
      sharing.current = false
    }
  }

  async function sendFile() {
    if (!file) return
    track('share_file_sheet', film.id)
    try {
      await navigator.share({ files: [file], title: film.title, text })
    } catch {
      /* a pessoa fechou a folha */
    }
  }

  function postTo(dest: (typeof POST_DESTINOS)[number]) {
    track(`share_post_${dest.id}`, film.id)
    if (ios) {
      void sendIOS()
      return
    }
    // Iniciar no gesto, antes de abrir a aba. Não esperar a permissão para baixar.
    if (pack) void copyPost(legendaDaRede(pack, dest.id), 'post')
    // Abre a aba no mesmo toque (senão o navegador bloqueia) e baixa o MP4 em seguida.
    window.open(dest.uploadUrl, '_blank', 'noopener,noreferrer')
    void onDownload()
  }

  async function setVisibility(action: 'publish' | 'unpublish') {
    if (busy) return
    setBusy(action)
    setError('')
    track(action === 'publish' ? 'share_link_publish' : 'share_link_unpublish', film.id)
    try {
      const res = await fetch('/api/video/visibility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId: film.id, action, source: 'my_videos' }),
      })
      if (!res.ok) throw new Error(String(res.status))
      onPublishedChange(action === 'publish')
    } catch {
      setError(action === 'publish' ? 'Could not create the link. Nothing changed.' : 'Could not remove the page. It is still up — try again.')
    } finally {
      setBusy(null)
    }
  }

  async function copyLink() {
    if (!linkOk) return
    track('share_link_copy', film.id)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      window.prompt('Copy this link', url)
    }
  }

  async function moreApps() {
    if (!linkOk) return
    track('share_link_more', film.id)
    try {
      await navigator.share({ title: film.title, text, url })
    } catch {
      /* fechou */
    }
  }

  return (
    <div className="kshare0912-backdrop" role="presentation" onClick={onClose}>
      <div
        className="kshare0912"
        data-ios={ios || undefined}
        role="dialog"
        aria-modal="true"
        aria-labelledby="kshare0912-title"
        data-kineo="library-share-0912"
        onClick={(ev) => ev.stopPropagation()}
      >
        <div className="kshare0912-head">
          <div>
            <h2 id="kshare0912-title">Share</h2>
            <p className="kshare0912-film">{film.title}</p>
          </div>
          <button ref={closeRef} type="button" className="kshare0912-x" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>

        {videoSrc ? (
          <section className="kshare0912-sec" data-kineo="share-post-video">
            <h3>Post the video</h3>
            {ios ? (
              <>
                {photos.status !== 'files' && (
                  <button
                    type="button"
                    className="kshare0912-primary"
                    disabled={photos.status !== 'ready'}
                    aria-label={photos.status === 'ready' ? labelsIOS.photos : labelsIOS.loading}
                    onClick={() => void sendIOS()}
                  >
                    {labelsIOS.label}
                  </button>
                )}
                <span className="kshare0912-progress" role="status" aria-live="polite">{labelsIOS.announcement}</span>
                <p className="kshare0912-hint">{photos.status === 'files' ? avisoDireto('ios') : labelsIOS.hint}</p>
                <button type="button" className="kshare0912-dest kshare0912-files" onClick={() => void sendIOS(true)}>
                  {labelsIOS.files}
                </button>
              </>
            ) : (
              <p className="kshare0912-hint">{pack ? hint : "Downloads the MP4 and opens the app's upload page. You post it."}</p>
            )}
            {!ios && canShareFile ? (
              <button type="button" className="kshare0912-primary" onClick={() => void sendFile()}>
                Send video to TikTok, Instagram, WhatsApp…
              </button>
            ) : null}
            {(!ios || photos.status !== 'files') && <div className="kshare0912-grid is-3">
              {POST_DESTINOS.map((d) => (
                <button key={d.id} type="button" className="kshare0912-dest" disabled={ios && photos.status !== 'ready'} onClick={() => postTo(d)}>
                  <span className="kshare0912-dot" style={{ background: d.color }} aria-hidden="true" />
                  {d.label}
                </button>
              ))}
            </div>}
            {pack && (
              <>
                <div role="status" className="kshare-post-status">
                  {notice && (!notice.ok ? manual : notice.field === 'post' ? pasted : done)}
                </div>
                <details key={film.id} ref={details} className="kshare-post" data-kineo="share-post-copy">
                  <summary>{summary}</summary>
                  {[
                    [title, pack.ytTitle],
                    [caption + ' · TikTok / Instagram', pack.tiktokCaption],
                    [description + ' · YouTube', pack.ytDescription],
                    [tags, hashtagsDoPost(pack)],
                  ].map(([label, value]) => value ? (
                    <div key={label} className="kshare-post-item">
                      <div>
                        <strong>{label}</strong>
                        <button type="button" aria-label={copy + ' · ' + label} onClick={() => void copyPost(value, label)}>
                          {notice?.ok && notice.field === label ? done : copy}
                        </button>
                      </div>
                      <p dir="auto" translate="no">{value}</p>
                    </div>
                  ) : null)}
                </details>
              </>
            )}
          </section>
        ) : null}

        <section className="kshare0912-sec" data-kineo="share-link">
          <h3>Send a link</h3>
          {!published ? (
            <div className="kshare0912-publish">
              <p>
                The film and transcript may appear in search. Once published, anyone with the link can watch and start from the title. You can remove it anytime.
              </p>
              <button
                type="button"
                className="kshare0912-primary"
                disabled={busy !== null}
                onClick={() => void setVisibility('publish')}
              >
                {busy === 'publish' ? 'Creating…' : 'Create public link'}
              </button>
            </div>
          ) : linkOk ? (
            <>
              <div className="kshare0912-link">
                <input readOnly value={url} aria-label="Public link" onFocus={(ev) => ev.currentTarget.select()} />
                <button type="button" onClick={() => void copyLink()}>
                  {copied ? '✓ Copied' : 'Copy'}
                </button>
              </div>
              <div className="kshare0912-grid">
                {LINK_DESTINOS.map((d) => (
                  <a
                    key={d.id}
                    className="kshare0912-dest"
                    href={buildLinkShareHref(d.id, url, text)}
                    target={d.id === 'email' ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    onClick={() => track(`share_link_${d.id}`, film.id)}
                  >
                    <span className="kshare0912-dot" style={{ background: d.color }} aria-hidden="true" />
                    {d.label}
                  </a>
                ))}
                {canShareLink ? (
                  <button type="button" className="kshare0912-dest" onClick={() => void moreApps()}>
                    <span className="kshare0912-dot" aria-hidden="true" />
                    More apps…
                  </button>
                ) : null}
              </div>
              <button
                type="button"
                className="kshare0912-remove"
                disabled={busy !== null}
                onClick={() => void setVisibility('unpublish')}
              >
                {busy === 'unpublish' ? 'Removing…' : 'Remove public page'}
              </button>
            </>
          ) : null}
          {error ? (
            <p className="kshare0912-error" role="alert">
              {error}
            </p>
          ) : null}
        </section>
      </div>
    </div>
  )
}
