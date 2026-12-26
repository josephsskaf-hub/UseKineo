'use client'

// TEMPORADA-2612 (T2) — as histórias prontas: o piloto tocando, o título e uma linha. O toque liga o som e volta ao começo; só um fala por vez.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useEmCena, useMovimento } from '@/components/homeZero/emCena'
import type { Preco, Precos } from '@/lib/temporada2612/precos'
import type { Pronta } from '@/lib/temporada2612/prontas'
import { cobrir, maisPiloto, segundosDe, type Piloto, type Trechos } from '@/lib/temporada2612/viu'
import Comprar from './Comprar'
import { MEIO_VIDEO, useNaTela } from './naTela'
import SeSairErrado from './SeSairErrado'

function Carta({ h, t, fala, conta, preco, aoTocar, aoSumir, aoMudar, visto, aoAssistir }: { h: Pronta; t: (en: string) => string; fala: boolean; conta: string | null; preco?: Preco; aoTocar: () => void; aoSumir: (motivo: string) => void; aoMudar: () => void; /** O maior trecho de piloto visto nesta visita, em qualquer cartão. */ visto: Piloto; aoAssistir: (p: Piloto) => void }) {
  const caixa = useRef<HTMLLIElement>(null), video = useRef<HTMLVideoElement | null>(null), perto = useEmCena(caixa), move = useMovimento()
  const toca = perto && (move || fala)
  // Metade do piloto, em trechos distintos e com o vídeo à vista, é ter assistido. Pular, repetir e tocar fora da tela não somam.
  const [quadro, setQuadro] = useState<HTMLVideoElement | null>(null), aVista = useNaTela(quadro, MEIO_VIDEO), guardar = useCallback((v: HTMLVideoElement | null) => { video.current = v; setQuadro(v) }, [])
  const deste = h.video + '|' + (h.versao ?? ''), [ja, setJa] = useState<{ de: string; p: Piloto }>({ de: deste, p: 'none' }), piloto = ja.de === deste ? ja.p : 'none'
  const conta1 = useRef<{ de: string; antes: number; tudo: Trechos; som: Trechos }>({ de: deste, antes: 0, tudo: [], som: [] })
  const passou = (v: HTMLVideoElement) => { if (conta1.current.de !== deste) conta1.current = { de: deste, antes: v.currentTime, tudo: [], som: [] } // a história mudou: o piloto novo se conta do zero
    const c = conta1.current, a = c.antes, b = v.currentTime; c.antes = b; if (!aVista || !(b > a && b - a < 1.5) || !(v.duration > 0)) return; c.tudo = cobrir(c.tudo, a, b); if (!v.muted && v.volume !== 0) c.som = cobrir(c.som, a, b); const p: Piloto = segundosDe(c.som) >= v.duration / 2 ? 'sound' : segundosDe(c.tudo) >= v.duration / 2 ? 'muted' : 'none'; if (p !== piloto && maisPiloto(p, piloto) === p) { setJa({ de: deste, p }); aoAssistir(p) } }
  useEffect(() => { const v = video.current; if (!v) return; if (toca) void v.play().catch(() => {}); else v.pause() }, [toca])
  useEffect(() => { const v = video.current; if (!v) return; v.muted = !fala; if (fala) { v.currentTime = 0; void v.play().catch(() => {}) } }, [fala])
  return <li ref={caixa} data-fala={fala || undefined}>
    <button type="button" aria-pressed={fala} aria-label={`${h.titulo} · ${t(fala ? 'Mute' : 'Play with sound')}`} onClick={aoTocar}>
      <video ref={guardar} src={h.video} poster={h.capa ?? undefined} muted loop playsInline preload="metadata" tabIndex={-1} aria-hidden="true" onTimeUpdate={x => passou(x.currentTarget)} />
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.4l4.6 3.8V5.7L7.4 9.5z" />{fala ? <path d="M15.4 8.6a5 5 0 0 1 0 6.8M18 6a8.6 8.6 0 0 1 0 12" /> : <path d="m16 9.6 4.8 4.8m0-4.8L16 14.4" />}</svg>
    </button>
    <h3 dir="auto">{h.titulo}</h3><p dir="auto">{h.linha}</p>
    <Comprar conta={conta} preco={preco} onde="story" t={t} compra={{ historia: h.id, versao: h.versao }} aoSumir={aoSumir} aoMudar={aoMudar} vista={{ episodios: h.episodios, historia: h.id, piloto: maisPiloto(piloto, visto) }} />
  </li>
}

export default function Prontas({ historias, t, conta, precos, aviso, aoSumir, aoMudar, visto, aoAssistir }: { historias: readonly Pronta[]; t: (en: string) => string; conta: string | null; precos: Precos; /** Por que uma história saiu da lista. */ aviso: string | null; aoSumir: (id: string, motivo: string) => void; aoMudar: (id: string) => void; visto: Piloto; aoAssistir: (p: Piloto) => void }) {
  const [fala, setFala] = useState<string | null>(null)
  return <div className="tp-prontas"><h2>{t('Pick a ready story')}</h2>{aviso && <p className="tp-aviso" role="status">{aviso}</p>}
    <ul role="list">{historias.map(h => <Carta key={h.id} h={h} t={t} fala={fala === h.id} conta={conta} preco={precos[h.episodios]} aoSumir={motivo => aoSumir(h.id, motivo)} aoMudar={() => aoMudar(h.id)} visto={visto} aoAssistir={aoAssistir} aoTocar={() => setFala(x => x === h.id ? null : h.id)} />)}</ul>{historias.some(h => precos[h.episodios]) && <SeSairErrado t={t} pronta />}</div>
}
