'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { trackClosedEvent } from '@/lib/analytics'
import { OUVE_A_HISTORIA_2912, type FotoDaEspera, type Historia2912 } from '@/lib/growth/fotosDaEspera2712'
import type { PremiereItem } from '@/components/premiere/Premiere'
import { useFluxoCopy } from './useFluxoCopy'
import './ouveHistoria2912.css'

/** A conclusão do filme não depende do áudio. Só a troca de player espera a escolha da pessoa. */
export function useHistoria2912(geracao: string | null | undefined, pronta: boolean, ativa: boolean, clique?: number | null, line = false) {
  const [voz, guardar] = useState<Historia2912>()
  const [escolha, escolher] = useState<string>()
  const [ouvindo, ouvir] = useState<string | null>(null)
  const recebe = useCallback((h: Historia2912) => guardar(a => a?.geracao === h.geracao ? a : h), [])
  const pode = ativa && (line || OUVE_A_HISTORIA_2912 !== 'off')
  const desta = pode && voz && voz.geracao === geracao ? voz : null
  const aguarda = !!(pronta && desta && ouvindo === desta.geracao)
  const painel = (fotos: readonly FotoDaEspera[], itens: readonly PremiereItem[] = [], assistir?: () => void) => {
    if (line || !desta || (pronta && !aguarda)) return null
    const capas = itens.flatMap((i, n) => i.posterLimpo && i.posterUrl ? [{ cena: n + 1, url: i.posterUrl }] : [])
    return <OuveHistoria key={desta.geracao} voz={desta} inicio={clique ?? desta.inicio} fotos={[...capas, ...fotos]}
      ver={() => {
        // Troca os players no mesmo gesto, inclusive no Safari.
        flushSync(() => { escolher(desta.geracao); ouvir(null) })
        assistir?.()
      }}
      pronta={pronta} aoOuvir={ouvir} falhou={() => { ouvir(null); guardar(undefined) }} />
  }
  return { voz: desta, escolheu: !!(pronta && desta && escolha === desta.geracao), recebe: pode ? recebe : undefined, aguarda, painel }
}

function OuveHistoria({ voz, inicio, fotos, pronta, aoOuvir, falhou, ver }: {
  voz: Historia2912; inicio: number; fotos: FotoDaEspera[]; pronta: boolean
  ver: () => void; aoOuvir: (id: string | null) => void; falhou: () => void
}) {
  const t = useFluxoCopy()
  const audio = useRef<HTMLAudioElement>(null), pedido = useRef(0)
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cancelarEspera = () => {
    if (espera.current !== null) clearTimeout(espera.current)
    espera.current = null
  }
  const liberar = () => { cancelarEspera(); aoOuvir(null) }
  // Seis segundos quase parada viram pausa: a pessoa retoma no botão. Antes do primeiro som, a voz segue chegando.
  const aguardarRede = () => {
    if (espera.current !== null) return
    const posicao = audio.current?.currentTime ?? 0
    espera.current = setTimeout(() => {
      espera.current = null
      if ((audio.current?.currentTime ?? 0) - posicao >= 1) { aguardarRede(); return }
      if (enviados.current.has('story_preview_played')) { audio.current?.pause(); mudar('pausa') }
      aoOuvir(null)
    }, 6000)
  }
  const [estado, mudar] = useState<'convite' | 'tocando' | 'pausa' | 'fim'>('convite')
  const [posicao, marcar] = useState({ cena: 1, indice: -1 })
  const { cena, indice } = posicao
  const tocando = estado === 'tocando', fim = estado === 'fim', legenda = tocando || estado === 'pausa'
  const foto = fotos.find(f => f.cena === cena) ?? fotos.find(f => f.cena === 0) ?? fotos[0]
  // Respeita o corte da imagem mesmo se a transcrição vier sem pontuação.
  const daCena = voz.palavras.findIndex(w => w.start >= voz.cenas[cena - 1])
  const primeira = daCena + Math.floor((indice - daCena) / 4) * 4
  const grupo = indice < daCena || daCena < 0 ? [] : voz.palavras.slice(primeira, primeira + 4)
    .filter(w => w.start < (voz.cenas[cena] ?? Infinity))
  const enviados = useRef(new Set<string>())
  const temFoto = useRef(!!foto)
  temFoto.current = !!foto
  const registrar = (evento: 'story_preview_shown' | 'story_preview_played' | 'story_preview_finished') => {
    if (enviados.current.has(evento)) return
    enviados.current.add(evento)
    void trackClosedEvent(evento, { seconds: Math.max(0, Math.round((Date.now() - inicio) / 1000)), duration: voz.duracao, has_photo: temFoto.current }, '/create/film').catch(() => {})
  }

  useEffect(() => {
    const a = audio.current!
    const visibilidade = () => {
      if (document.hidden) { pedido.current++; a.pause(); liberar() }
      else registrar('story_preview_shown')
    }
    const outro = (e: Event) => {
      if (e.target instanceof HTMLMediaElement && e.target !== a && !e.target.muted) a.pause()
    }
    visibilidade()
    document.addEventListener('visibilitychange', visibilidade)
    document.addEventListener('play', outro, true)
    return () => {
      document.removeEventListener('visibilitychange', visibilidade)
      document.removeEventListener('play', outro, true)
      pedido.current++
      a.pause()
      liberar()
    }
  }, [voz.geracao]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!tocando) return
    let quadro: number
    const ler = () => {
      const segundo = audio.current?.currentTime ?? 0
      const cena = voz.cenas.filter(s => s <= segundo).length
      const indice = voz.palavras.findIndex(w => w.start > segundo)
      const atual = (indice < 0 ? voz.palavras.length : indice) - 1
      marcar(p => p.cena === cena && p.indice === atual ? p : { cena, indice: atual })
      quadro = requestAnimationFrame(ler)
    }
    ler()
    return () => cancelAnimationFrame(quadro)
  }, [tocando, voz])

  const tocar = () => {
    const a = audio.current!
    const vez = ++pedido.current
    if (a.paused === false) { a.pause(); mudar('pausa'); liberar(); return }
    document.querySelectorAll<HTMLMediaElement>('video,audio').forEach(m => { if (m !== a && !m.paused && !m.muted) m.pause() })
    if (fim) { a.currentTime = 0; marcar({ cena: 1, indice: -1 }) }
    // Safari precisa do play dentro do gesto, sem aguardar metadados.
    const recusou = () => {
      if (pedido.current === vez) { mudar('pausa'); liberar() }
    }
    try { void a.play().catch(recusou) } catch { recusou() }
  }
  const rotulo = t(tocando ? 'Pause narration' : fim ? 'Hear it again' : legenda ? 'Resume narration' : 'Hear your story')
  return <div className="fa-ouve" data-estado={estado}>
    <audio ref={audio} preload="none" src={voz.url} onError={() => { cancelarEspera(); falhou() }}
      onPlaying={e => { if (!document.hidden && !e.currentTarget.paused && !e.currentTarget.ended) { cancelarEspera(); aoOuvir(voz.geracao); mudar('tocando'); registrar('story_preview_played') } }}
      onWaiting={aguardarRede}
      onPause={e => { if (e.currentTarget.paused && !e.currentTarget.ended) { mudar('pausa'); liberar() } }}
      onEnded={() => { cancelarEspera(); mudar('fim'); registrar('story_preview_finished'); if (!pronta) aoOuvir(null) }} />
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {foto && <img key={foto.url} src={foto.url} alt="" onError={e => { e.currentTarget.hidden = true }} />}
    <div className="fa-ouve-acao">
      {pronta && <div role="status">
        <button type="button" onClick={() => { audio.current?.pause(); ver() }}>{t('Watch it')}</button></div>}
      {legenda && <p dir="auto" className="fa-ouve-texto" translate="no" aria-hidden="true">{grupo.map((p, i) =>
        <span key={i} data-agora={i + primeira === indice || undefined}>{p.word} </span>)}</p>}
      {fim && !pronta && <p role="status">{t("That's your story. Now the camera is filming it.")}</p>}
      <button type="button" onClick={tocar} aria-label={rotulo} className="fa-ouve-tocar">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={tocando ? 'M6 4h4v16H6zm8 0h4v16h-4z' : 'M6 3.5v17l14-8.5z'} /></svg>
        {!legenda && <span>{rotulo}</span>}
      </button>
    </div>
    {legenda && <span className="fa-leitor" translate="no" dir="auto">{voz.palavras.map(w => w.word).join(' ')}</span>}
  </div>
}
