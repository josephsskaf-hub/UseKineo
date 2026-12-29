'use client'

import { useState } from 'react'
import { abreEmOutraAba, continuarHistoria, type Historia } from '@/lib/create/historiasDoStudio2412'
import { capaZero, miniZero, videoZero, type CenaZero } from '@/lib/home/homeZeroCenas'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'
import type { Carta } from './Palco'
import { cenaNaCarta } from './cenas'
import { useFluxoCopy } from './useFluxoCopy'
import './studioVivo.css'

// STUDIO-VIVO-2412 — as peças que só a tela única tem. O estado e o pedido continuam no FilmeNoFluxo e no StudioSimples.
export const LUZ_DO_STUDIO = '#f2b98a'
const TIPOS: readonly { look: FilmLook; nome: string; cena: string }[] = [{ look: 'photoreal', nome: 'Film', cena: 'capitao' }, { look: 'animated3d', nome: 'Cartoon style', cena: 'raposinha' }]

/** As duas cartas do topo. São um atalho do seletor de estilo que já existe: não navegam e não tocam no texto. */
export function TiposDeFilme({ look, escolher }: { look: string; escolher: (look: FilmLook) => void }) {
  const t = useFluxoCopy()
  return <div className="sv-tipos" role="group" aria-label={t('Film style')}>
    {TIPOS.map(x => <button key={x.look} type="button" data-sv-tipo={x.look} aria-pressed={look === x.look} onClick={() => escolher(x.look)} /* ESTILO-MOSTRADO-2712: tocar no que já está aceso também é escolher, e vai no pedido */>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={miniZero(x.cena)} width={640} height={360} alt="" loading="lazy" decoding="async" /><b>{t(x.nome)}</b>
    </button>)}
  </div>
}

/** EPISODIO-NA-CAIXA-2612 — o que é o texto da caixa, e o toque que a esvazia. */
export function EtiquetaDoProximo({ serie, numero, limpar }: { serie: string; numero: number | null; limpar: () => void }) {
  const t = useFluxoCopy()
  const [antes, depois = ''] = (numero === null ? t('Next episode') + ' · {title}' : t('Episode {n} of {title}').replace('{n}', String(numero))).split('{title}')
  return <div className="fa-suave sv-proximo" data-episodio="" data-proximo="">
    <p role="status">{serie ? <>{antes}<bdi>{serie}</bdi>{depois}</> : t('Next episode')}</p>
    <button type="button" className="fa-link" data-proximo-limpar="" onClick={limpar}>{t('Clear')}</button>
  </div>
}

type Midia = Pick<Carta, 'imagem' | 'video' | 'legenda' | 'aoFalhar'>
const deitadaDe = (c: CenaZero): Midia => ({ imagem: capaZero(c.nome), video: c.pronto ? videoZero(c.nome) : undefined })

/** Quatro cartas: as frases da pessoa sobre imagens de exemplo. Com a caixa vazia, só a da frente fala. */
export function cartasDoStudio({ frases, cenas, primeira, deitada, vazio, quem }: { frases: readonly string[]; cenas: readonly CenaZero[]; primeira?: Midia; deitada: boolean; vazio: string; quem: string }): Carta[] {
  return [...(primeira ? [primeira] : []), ...cenas.map(deitada ? deitadaDe : cenaNaCarta)].slice(0, 4)
    .map((midia, i) => ({ id: 'carta-' + i, ...midia, ...(frases[i] ? { texto: frases[i], quem } : i ? {} : { texto: vazio }) }))
}

/** Os últimos filmes da pessoa. `guarda`: há um texto dela na caixa, então o primeiro toque pergunta antes de trocar. */
export function HistoriasDaPessoa({ guarda, historias, naCaixa, voltar }: {
  guarda: boolean; historias: Historia[]; naCaixa?: string; voltar: () => void
}) {
  const t = useFluxoCopy()
  const [abrindo, setAbrindo] = useState<string | null>(null)
  const [confirma, setConfirma] = useState<string | null>(null)
  const [semCapa, setSemCapa] = useState<readonly string[]>([])
  if (!historias.length) return null
  async function continuar(h: Historia, ev: React.MouseEvent) {
    if (h.id === naCaixa) { ev.preventDefault(); voltar(); return }
    if (abreEmOutraAba(ev)) return
    if (abrindo || (guarda && confirma !== h.id)) { ev.preventDefault(); if (!abrindo) setConfirma(h.id); return }
    setAbrindo(h.id)
    await continuarHistoria(h, ev)
    // A página já está trocando; se a pessoa voltar pelo navegador, o cartão responde de novo.
    setTimeout(() => setAbrindo(null), 4000)
  }
  return <section className="sv-historias" aria-labelledby="sv-historias">
    <h2 id="sv-historias">{t('Continue your stories')}</h2>
    <div>{historias.map(h => <a key={h.id} href={h.id === naCaixa ? '#cx-ideia' : h.link} data-sv-historia={h.id} aria-busy={abrindo === h.id || undefined} onClick={ev => void continuar(h, ev)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {h.capa && !semCapa.includes(h.id) && <img src={h.capa} alt="" loading="lazy" decoding="async" onError={() => setSemCapa(s => [...s, h.id])} />}
      <span><b dir="auto">{h.titulo}</b><em role="status">{t(h.id === naCaixa ? 'In the box above' : abrindo === h.id ? 'Opening…' : guarda && confirma === h.id ? 'Replace your text?' : 'Next episode')}</em></span>
    </a>)}</div>
  </section>
}
