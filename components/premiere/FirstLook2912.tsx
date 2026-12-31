'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useFluxoCopy } from '@/components/fluxoA/useFluxoCopy'
import copy from '@/lib/ui/firstLookCopy2912.json'
import { esteAparelho } from '@/lib/ui/instalar'
import { trackClosedEvent } from '@/lib/analytics'
import { ESTREIA_NA_HORA_2912, nextLook, type Film, type Layer } from '@/lib/firstLook2912'
import { playback, type Playback } from './firstLookPlayback'
import styles from './firstLook.module.css'

type Session = {
  film: Film; id: string; clipAt: number; player?: Playback; swapped?: boolean
}

export function firstLookBrowser() {
  const device = esteAparelho()
  return !device.nativo && !(device.instalado && /iPhone|iPad|iPod/.test(device.ua))
}

export function useFirstLook(renderId: string | null, phase: string) {
  const clipAt = useRef(0)
  const [session, setSession] = useState<Session>()
  const [refilming, setRefilming] = useState(false)
  const [withdrawn, setWithdrawn] = useState<string>()
  const gone = useRef<string>()
  const current = session && session.id === renderId && phase === 'composing' ? session : undefined
  useEffect(() => {
    if (session && !current) setSession(undefined)
  }, [session, current])
  function remove() {
    gone.current = current?.id
    setWithdrawn(current?.id)
    setSession(undefined)
  }
  return {
    clipAt,
    checkedClip: current?.film.clip,
    checkedWidth: current?.film.width,
    checkedMark: current?.film.layers?.find(layer => layer.track === 9 && layer.type === 'text'),
    refilming: !!current && refilming,
    // A poll keeps the hook it started with, so a removal is read at call time.
    get active() { return !!current && gone.current !== current.id },
    withdrawn: !!renderId && renderId === withdrawn,
    start(id: string, film: unknown) {
      if (ESTREIA_NA_HORA_2912 === 'off' || !film || !clipAt.current || !firstLookBrowser()) return
      setRefilming(false)
      setSession({ film: film as Film, id, clipAt: clipAt.current })
    },
    status(data: Parameters<typeof nextLook>[0]) {
      if (!current) return
      const action = nextLook(data)
      if (action === 'remove') remove()
      if (action === 'replay') setRefilming(true)
      return action
    },
    remove,
    waitForEnd: () => current?.player?.waitForEnd(),
    delivered() { if (current) current.swapped = true },
    panel: current ? <FirstLook key={current.id} session={current} refilming={refilming} failed={remove} /> : null,
  }
}

function caption(layer: Layer, width: number) {
  return <span dir={layer.text_direction ?? 'auto'} style={{
    position: 'absolute', left: layer.x, top: layer.y, width: layer.width,
    transform: `translate(-50%, -${layer.y_anchor ?? '50%'})`,
    color: layer.fill_color, lineHeight: layer.line_height, whiteSpace: 'pre-line',
    fontFamily: `"${layer.font_family}", var(--font-manrope, Manrope), sans-serif`, fontWeight: layer.font_weight,
    fontSize: layer.font_size ? `${100 * layer.font_size / width}cqw` : undefined,
  }}>
    <span style={{ background: layer.background_color, padding: '.12em .28em', borderRadius: '.18em',
      boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}>
      {layer.text?.split(/(\[color #[\da-f]{6}\].*?\[\/color\])/gi).map((part, i) => {
        const rich = /^\[color (#[\da-f]{6})\](.*?)\[\/color\]$/i.exec(part)
        return rich ? <span key={i} style={{ color: rich[1] }}>{rich[2]}</span> : part
      })}
    </span>
  </span>
}

export function FirstLook({ session, refilming, failed }: {
  session: Session; refilming: boolean; failed: () => void
}) {
  const t = useFluxoCopy(copy)
  const video = useRef<HTMLVideoElement>(null)
  const [time, tick] = useState(0)
  const [active, playing] = useState(false)
  const [audible, sound] = useState(false)
  const [ready, setReady] = useState(false)
  const { film } = session
  useEffect(() => {
    const player = session.player = playback(video.current!, film, {
      tick, playing, sound, failed, ready: () => setReady(true),
    })
    let sent = false
    function report(event?: PageTransitionEvent) {
      if (event?.persisted) return
      const { started, ...stats } = player.stats()
      if (sent || started === null) return
      sent = true
      void trackClosedEvent('film_first_look_2912', {
        render_id: session.id, clip_to_play_ms: started - session.clipAt, ...stats,
        swapped: !!session.swapped, check_ms: film.checkMs, check_usd: film.checkUsd,
      })
    }
    window.addEventListener('pagehide', report)
    return () => {
      window.removeEventListener('pagehide', report)
      report()
      player.dispose()
      session.player = undefined
    }
  }, [session, film]) // eslint-disable-line react-hooks/exhaustive-deps

  const tap = () => void session.player?.tap()
  const label = ready ? t('Watch final film') : audible && active ? t('Mute') : t('Tap for sound')
  return <section className={styles.room} aria-label={t('First look')}
    style={{ '--frame-ratio': film.width / film.height } as CSSProperties}>
    <div className={styles.copy}>
      <div className={styles.note}>
        <h1>{ready ? t('Your film is ready') : t('First look')}</h1>
        <p role="status">{ready ? t('The final film will play after this loop.') : refilming
          ? t('We’re filming one scene again. Keep watching this version. We’ll replace it right here.')
          : t('Your download is almost ready.')}</p>
      </div>
      <button type="button" className={styles.sound} onClick={tap}>{label}</button>
    </div>
    <button className={styles.screen} type="button" aria-label={ready ? label : active ? t('Pause') : t('Play')}
      onClick={() => session.player?.toggle()}>
      <video ref={video} src={film.clip} muted playsInline disablePictureInPicture disableRemotePlayback preload="auto" />
      {film.layers.map((e, i) => e.track === 1 || time < e.time || time >= e.time + e.duration ? null :
        e.type === 'shape' ? <span key={i} style={{ position: 'absolute', inset: 0, background: e.fill_color, mixBlendMode: e.blend_mode }} />
          : <span key={i}>{caption(e, film.width)}</span>)}
      {!active && <span className={styles.play} aria-hidden>▶</span>}
    </button>
  </section>
}
