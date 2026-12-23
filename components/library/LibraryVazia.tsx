'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { useEmCena, useMovimento } from '@/components/homeZero/emCena'
import { CENAS_ZERO, capaZero, videoZero } from '@/lib/home/homeZeroCenas'
import { trackEvent } from '@/lib/analytics'
import Baralho from './Baralho'
import FilmesEmAndamento, { type FilmeEmAndamento } from './FilmesEmAndamento'

const EXEMPLOS = ['baleia', 'raposinha', 'tigre', 'robo'].flatMap(n => CENAS_ZERO.filter(c => c.nome === n))
  .map(c => ({ id: c.nome, nome: c.nome, capa: capaZero(c.nome, true), src: videoZero(c.nome, true) }))

/** Ninguém tem filme no primeiro dia: a tela diz o que vai morar aqui e leva às duas criações. Com o primeiro já sendo feito, ela mostra em que pé ele está. */
export default function LibraryVazia({ andando = [] }: { andando?: readonly FilmeEmAndamento[] }) {
  const t = useUiCopy()
  const palco = useRef<HTMLElement>(null)
  const [frente, setFrente] = useState(EXEMPLOS[0].id)
  const naTela = useEmCena(palco), move = useMovimento()
  const conta = (destino: 'film' | 'cartoon') => () => void trackEvent('library_create_clicked', { tab: 'videos', video_count: 0, placement: 'empty', destination: destino })
  const fazendo = andando.length > 0
  return <section ref={palco} className="la-palco la-vazia" aria-label={t('Empty library')} data-fazendo={fazendo || undefined}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <div className="la-ambiente" aria-hidden="true"><img key={frente} src={capaZero(frente, true)} alt="" /></div>
    <div className="la-fala">
      {fazendo ? <FilmesEmAndamento filmes={andando} /> : <h2>{t('Your screening room is ready')}</h2>}
      <p className="la-suave">{t('Your finished films will appear here.')}</p>
      <div className="la-acoes">
        <Link href="/create/film" className={fazendo ? 'la-vidro' : 'la-vai'} onClick={conta('film')}>{t(fazendo ? 'Create' : 'Create your first film')}</Link>
        {!fazendo && <Link href="/create/cartoon" className="la-vidro" onClick={conta('cartoon')}>{t('Create your first cartoon')}</Link>}
      </div>
    </div>
    <Baralho cartas={EXEMPLOS} frente={frente} vivo={naTela && move} aoAcabar={() => setFrente(f => EXEMPLOS[(EXEMPLOS.findIndex(e => e.id === f) + 1) % EXEMPLOS.length].id)} />
  </section>
}
