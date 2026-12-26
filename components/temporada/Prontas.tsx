'use client'

// TEMPORADA-2612 (T2) — as histórias prontas: o piloto tocando, o título e uma linha. O toque liga o som e volta ao começo; só um fala por vez.
import { useEffect, useRef, useState } from 'react'
import { useEmCena, useMovimento } from '@/components/homeZero/emCena'
import type { Pronta } from '@/lib/temporada2612/prontas'
import Comprar, { fraseDaCompra } from './Comprar'
import type { Precos } from './TemporadaCriar'

function Carta({ h, t, fala, conta, preco, aoTocar, aoSumir, aoMudar }: { h: Pronta; t: (en: string) => string; fala: boolean; conta: string | null; preco?: string; aoTocar: () => void; aoSumir: (motivo: string) => void; aoMudar: () => void }) {
  const caixa = useRef<HTMLLIElement>(null), video = useRef<HTMLVideoElement>(null), perto = useEmCena(caixa), move = useMovimento()
  const toca = perto && (move || fala)
  useEffect(() => { const v = video.current; if (!v) return; if (toca) void v.play().catch(() => {}); else v.pause() }, [toca])
  useEffect(() => { const v = video.current; if (!v) return; v.muted = !fala; if (fala) { v.currentTime = 0; void v.play().catch(() => {}) } }, [fala])
  return <li ref={caixa} data-fala={fala || undefined}>
    <button type="button" aria-pressed={fala} aria-label={`${h.titulo} · ${t(fala ? 'Mute' : 'Play with sound')}`} onClick={aoTocar}>
      <video ref={video} src={h.video} poster={h.capa ?? undefined} muted loop playsInline preload="metadata" tabIndex={-1} aria-hidden="true" />
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.4l4.6 3.8V5.7L7.4 9.5z" />{fala ? <path d="M15.4 8.6a5 5 0 0 1 0 6.8M18 6a8.6 8.6 0 0 1 0 12" /> : <path d="m16 9.6 4.8 4.8m0-4.8L16 14.4" />}</svg>
    </button>
    <h3 dir="auto">{h.titulo}</h3><p dir="auto">{h.linha}</p>
    <Comprar conta={conta} preco={preco} onde="story" t={t} compra={{ historia: h.id }} aoSumir={aoSumir} aoMudar={aoMudar} />
  </li>
}

export default function Prontas({ historias, t, conta, precos, aoSumir, aoMudar }: { historias: readonly Pronta[]; t: (en: string) => string; conta: string | null; precos: Precos; aoSumir: (id: string) => void; aoMudar: () => void }) {
  const [fala, setFala] = useState<string | null>(null), [saiu, setSaiu] = useState<string | null>(null)
  // A história que não dá mais para comprar sai da tela com o motivo, em vez de sumir com o aviso dela.
  const some = (id: string, motivo: string) => { setSaiu(motivo); aoSumir(id) }
  return <div className="tp-prontas"><h2>{t('Pick a ready story')}</h2>{saiu && <p className="tp-aviso" role="status">{t(fraseDaCompra(saiu))}</p>}
    <ul role="list">{historias.map(h => <Carta key={h.id} h={h} t={t} fala={fala === h.id} conta={conta} preco={precos[h.episodios]} aoSumir={motivo => some(h.id, motivo)} aoMudar={aoMudar} aoTocar={() => setFala(x => x === h.id ? null : h.id)} />)}</ul></div>
}
