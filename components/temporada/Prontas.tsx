'use client'

// TEMPORADA-2612 (T2) — as histórias prontas: o piloto tocando, o título e uma linha. O toque liga o som e volta ao começo; só um fala por vez.
import { useEffect, useRef, useState } from 'react'
import { useEmCena, useMovimento } from '@/components/homeZero/emCena'
import type { Preco, Precos } from '@/lib/temporada2612/precos'
import type { Pronta } from '@/lib/temporada2612/prontas'
import { maisPiloto, type Piloto } from '@/lib/temporada2612/viu'
import Comprar from './Comprar'
import SeSairErrado from './SeSairErrado'

function Carta({ h, t, fala, conta, preco, aoTocar, aoSumir, aoMudar, visto, aoAssistir }: { h: Pronta; t: (en: string) => string; fala: boolean; conta: string | null; preco?: Preco; aoTocar: () => void; aoSumir: (motivo: string) => void; aoMudar: () => void; /** O maior trecho de piloto visto nesta visita, em qualquer cartão. */ visto: Piloto; aoAssistir: (p: Piloto) => void }) {
  const caixa = useRef<HTMLLIElement>(null), video = useRef<HTMLVideoElement>(null), perto = useEmCena(caixa), move = useMovimento()
  const toca = perto && (move || fala)
  // Metade do piloto tocando na tela é ter assistido. Pular, voltar ao começo e repetir não somam o que não passou.
  const [piloto, setPiloto] = useState<Piloto>('none'), conta1 = useRef({ antes: 0, tudo: 0, som: 0 })
  const passou = (v: HTMLVideoElement) => { const c = conta1.current, d = v.currentTime - c.antes; c.antes = v.currentTime; if (!(d > 0 && d < 1.5) || !(v.duration > 0)) return; c.tudo += d; if (!v.muted) c.som += d; const p: Piloto = c.som >= v.duration / 2 ? 'sound' : c.tudo >= v.duration / 2 ? 'muted' : 'none'; if (p !== piloto && maisPiloto(p, piloto) === p) { setPiloto(p); aoAssistir(p) } }
  useEffect(() => { const v = video.current; if (!v) return; if (toca) void v.play().catch(() => {}); else v.pause() }, [toca])
  useEffect(() => { const v = video.current; if (!v) return; v.muted = !fala; if (fala) { v.currentTime = 0; void v.play().catch(() => {}) } }, [fala])
  return <li ref={caixa} data-fala={fala || undefined}>
    <button type="button" aria-pressed={fala} aria-label={`${h.titulo} · ${t(fala ? 'Mute' : 'Play with sound')}`} onClick={aoTocar}>
      <video ref={video} src={h.video} poster={h.capa ?? undefined} muted loop playsInline preload="metadata" tabIndex={-1} aria-hidden="true" onTimeUpdate={x => passou(x.currentTarget)} />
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
