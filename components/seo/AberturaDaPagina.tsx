'use client'

import { keptEarlyText } from '@/components/fluxoA/earlyEditor'
import { useLayoutEffect, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useAccountActor } from '@/components/AccountActorContext'
import { usePalco } from '@/components/homeZero/Palco'
import type { CenaZero } from '@/lib/home/homeZeroCenas'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import { SHOWCASE_FREE_FILM_LINE, type ShowcaseExample, type ShowcaseKind } from '@/lib/home/twoDoorsShowcase'
import { custoDaSerie, SERIES_DA_ABERTURA, type NomeDaSerie } from '@/lib/seo/serieDaAbertura'
import '@/components/homeZero/homeZero.css'

// React 18 can reset the controlled textarea before effects run. Keep the
// last gesture (including a deletion) on this form only, until React takes over.
type EarlyForm = HTMLFormElement & { stopEarly?: () => void; earlyIdea?: { text: string; undo?: string } }
const earlyInput = `(function(f){
var t=f.querySelector('textarea'),s=f.querySelector('select'),u=f.querySelector('[data-undo]'),c=new AbortController(),o={signal:c.signal},a={};
function preview(){var p=document.getElementById(f.parentNode.id+'-selection');if(p)p.firstChild.textContent=t.value}
function set(v,typed,undo){if(t.value!==v)t.value=v;t.defaultValue=typed?'':v;f.earlyIdea=a={text:v,typed:typed,undo:undo};if(s){s.value=v;if(s.selectedIndex<0)s.value='';u.hidden=!undo}preview()}
window.addEventListener('input',function(e){if(e.target===t){set(t.value,true);e.stopPropagation()}},{capture:true,signal:c.signal});
if(s){
s.addEventListener('change',function(){set(s.value,false,a.typed&&t.value.trim()?t.value:a.undo)},o);
u.addEventListener('click',function(){set(a.undo,true)},o)
}
f.closest('section').addEventListener('click',function(e){var b=e.target.closest('[data-episode]');if(b)set(b.querySelector('span').lastChild.textContent,false)},o);
document.addEventListener('DOMContentLoaded',preview,o);
f.stopEarly=function(){c.abort()}
})(document.currentScript.closest('form'))`

/** O que a página manda para a abertura: o título com a frase curta, a aba em que ela abre e, se houver, a série pronta dessa aba. */
export type AberturaDeBusca = {
  topo: ReactNode
  tituloId: string
  tipo?: ShowcaseKind
  abre?: string
  serie?: NomeDaSerie
  /** A stable, editable starting idea instead of an auto-advancing placeholder. */
  starter?: { label: string; submit: string; niches?: { label: string; idea: string }[] }
}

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
export default function AberturaDaPagina({ topo, tituloId, tipo = 'film', abre, serie, starter, caixa }: AberturaDeBusca & { caixa: (naTela: CenaNaTela) => CaixaDaPagina }) {
  const t = useTextoZero()
  const actor = useAccountActor()
  const conta = typeof actor === 'string'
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
  const { cena, frase, indice, episodio, desenha } = usePalco({ signedIn: conta, play, tipoInicial: tipo, abre, fixed: !!starter, episodios: serie && SERIES_DA_ABERTURA[serie] })
  // A cleared starter stays empty. Never send a hidden example in its place.
  const minha = caixa({ cena, frase, indice, pronto: pronto && !starter, episodio })
  const [selection, setSelection] = useState<HTMLElement | null>(null)
  const [undo, setUndo] = useState<{ owner: typeof actor; text: string }>()
  const mine = undo && undo.owner === actor ? undo.text : undefined
  useEffect(() => {
    if (actor === undefined) return
    setUndo(old => {
      if (!old || old.owner === actor) return old
      return old.owner === undefined ? { ...old, owner: actor } : undefined
    })
  }, [actor])
  const muda = useRef(minha.muda)
  muda.current = minha.muda
  const beforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect
  beforePaint(() => {
    // O que a pessoa escreveu antes de a página acordar continua na caixa.
    const field = box.current?.querySelector('textarea')
    const form = field?.form as EarlyForm | null
    const early = form?.earlyIdea
    form?.stopEarly?.()
    if (form) delete form.stopEarly
    if (early) {
      muda.current(early.text)
      if (typeof location !== 'undefined') keptEarlyText()
      if (early.undo) setUndo({ owner: actor, text: early.undo })
      delete form?.earlyIdea
    } else if (field && (starter ? field.value !== minha.texto : !!field.value)) muda.current(field.value)
    if (starter) {
      const preview = document.getElementById(minha.ancora + '-selection')
      // Remove early private input when the portal takes over, also on account changes.
      if (preview?.firstElementChild) preview.firstElementChild.textContent = ''
      setSelection(preview)
    }
    setPronto(true)
  }, [])
  const sample = starter && (starter.niches?.some(n => n.idea === minha.texto)
    || (serie && SERIES_DA_ABERTURA[serie].some(e => e.frase === minha.texto)))
  return <div className="cena-home klp edition-home vit" data-cena="home" data-starter={starter ? '' : undefined} data-idea-sample={sample ? '' : undefined}>
    {selection && createPortal(<span className="film-current">{minha.aviso ?? minha.texto}</span>, selection)}
    <div className="hz">
      {desenha({
        idea: minha.texto, changeIdea: starter ? text => { setUndo(undefined); minha.muda(text) } : minha.muda, error: minha.aviso, box, controls: minha.controles,
        submit: () => box.current?.querySelector('form')?.requestSubmit(),
        pagina: { topo, tituloId,
          submitLabel: starter?.submit,
          visibleLabel: !!starter && !starter.niches,
          earlyInput: starter && <script dangerouslySetInnerHTML={{ __html: earlyInput }} />,
          beforeIdea: starter && <div className="film-choice">
            <label htmlFor={starter.niches ? minha.campoId + '-niche' : minha.campoId}>{starter.label}</label>
            {starter.niches && <button type="button" data-undo="" hidden={!mine} suppressHydrationWarning
              onClick={() => { if (mine) minha.muda(mine); setUndo(undefined) }}>Undo</button>}
            {starter.niches && <select id={minha.campoId + '-niche'}
              value={starter.niches.find(n => n.idea === minha.texto)?.idea ?? ''}
              onChange={event => {
                const sample = starter.niches?.some(n => n.idea === minha.texto)
                  || (serie && SERIES_DA_ABERTURA[serie].some(e => e.frase === minha.texto))
                if (minha.texto.trim() && !sample) setUndo({ owner: actor, text: minha.texto })
                minha.muda(event.target.value)
              }}>
              <option value="" disabled>Choose a niche</option>
              {starter.niches.map(n => <option key={n.label} value={n.idea}>{n.label}</option>)}
            </select>}
          </div>,
          campoId: minha.campoId, ancora: minha.ancora, rotulo: minha.rotulo, nome: minha.nome, exige: minha.exige,
          acao: minha.acao, aoEnviar: minha.aoEnviar, escondidos: minha.escondidos, dica: starter ? '' : minha.dica, gratis: minha.gratis,
          custo: !starter && serie ? custoDaSerie(!conta && minha.gratis !== false && Boolean(SHOWCASE_FREE_FILM_LINE), minha.segundos) : undefined },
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
