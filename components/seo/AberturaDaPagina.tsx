'use client'

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { usePalco } from '@/components/homeZero/Palco'
import type { CenaZero } from '@/lib/home/homeZeroCenas'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import { SHOWCASE_FREE_FILM_LINE, type ShowcaseExample, type ShowcaseKind } from '@/lib/home/twoDoorsShowcase'
import { custoDaSerie, SERIES_DA_ABERTURA, type NomeDaSerie } from '@/lib/seo/serieDaAbertura'
import '@/components/homeZero/homeZero.css'

/** O que a página manda para a abertura: o título com a frase curta, a aba em que ela abre e, se houver, a série pronta dessa aba. */
export type AberturaDeBusca = { topo: ReactNode; tituloId: string; tipo?: ShowcaseKind; /** Nome da cena que abre a página. */ abre?: string; serie?: NomeDaSerie }

/** A cena que está na tela. `pronto` vira true quando o navegador assume a página: antes disso o envio é o do próprio HTML.
 *  `episodio`: 1, 2 ou 3 quando a frase é de uma série. */
export type CenaNaTela = { cena: CenaZero; frase: string; indice: number; pronto: boolean; episodio?: number }

export type CaixaDaPagina = {
  texto: string
  muda: (texto: string) => void
  aoEnviar: (event: FormEvent<HTMLFormElement>) => void
  campoId: string
  rotulo: string
  ancora?: string
  nome?: string
  exige?: boolean
  acao?: string
  escondidos?: ReactNode
  dica?: string
  gratis?: boolean
  /** Duração de um episódio pago quando o botão leva ao editor de desenho. */
  segundos?: number
  aviso?: ReactNode
  controles?: ReactNode
}

/** A primeira tela da home numa página de busca. O desenho é o mesmo palco (components/homeZero/Palco.tsx); o texto, o destino e a
 *  medição são os da caixa que a página já tinha, que entra em `caixa`. */
export default function AberturaDaPagina({ topo, tituloId, tipo = 'film', abre, serie, caixa }: AberturaDeBusca & { caixa: (naTela: CenaNaTela) => CaixaDaPagina }) {
  const t = useTextoZero()
  const conta = typeof useAccountActor() === 'string'
  const box = useRef<HTMLDivElement>(null)
  const [pronto, setPronto] = useState(false)
  const previa = useRef<HTMLDialogElement>(null)
  const botao = useRef<HTMLButtonElement | null>(null)
  const [vista, setVista] = useState<ShowcaseExample | null>(null)
  function play(item: ShowcaseExample, _posicao: number, quem: HTMLButtonElement) {
    botao.current = quem
    setVista(item)
    previa.current?.showModal()
  }
  const { cena, frase, indice, episodio, desenha } = usePalco({ signedIn: conta, play, tipoInicial: tipo, abre, episodios: serie && SERIES_DA_ABERTURA[serie] })
  const minha = caixa({ cena, frase, indice, pronto, episodio })
  const muda = useRef(minha.muda)
  muda.current = minha.muda
  useEffect(() => {
    // O que a pessoa escreveu antes de a página acordar continua na caixa.
    const escrito = box.current?.querySelector('textarea')?.value
    if (escrito) muda.current(escrito)
    setPronto(true)
  }, [])
  return <div className="cena-home klp edition-home vit" data-cena="home">
    <div className="hz">
      {desenha({
        idea: minha.texto, changeIdea: minha.muda, error: minha.aviso, box, controls: minha.controles,
        submit: () => box.current?.querySelector('form')?.requestSubmit(),
        pagina: { topo, tituloId, campoId: minha.campoId, ancora: minha.ancora, rotulo: minha.rotulo, nome: minha.nome, exige: minha.exige, acao: minha.acao, aoEnviar: minha.aoEnviar, escondidos: minha.escondidos, dica: minha.dica, gratis: minha.gratis,
          custo: serie && custoDaSerie(!conta && minha.gratis !== false && Boolean(SHOWCASE_FREE_FILM_LINE), minha.segundos) },
      })}
      <dialog ref={previa} className="cena-previa" aria-label={vista?.title} onClose={() => { setVista(null); botao.current?.focus() }} onClick={e => { if (e.target === e.currentTarget) previa.current?.close() }}>
        {vista && <>
          <button type="button" aria-label={t('Close preview')} onClick={() => previa.current?.close()}>×</button>
          <video src={vista.src} poster={vista.poster} controls autoPlay playsInline aria-label={vista.title} />
        </>}
      </dialog>
    </div>
  </div>
}
