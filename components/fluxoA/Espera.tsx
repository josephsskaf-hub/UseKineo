'use client'

import type { ReactNode } from 'react'
import { useUiCopy } from '@/components/InterfaceLanguage'
import type { PremiereItem } from '@/components/premiere/Premiere'
import { Cartas } from './Palco'

/** Filming: a etapa real em letras grandes e as cenas entrando no baralho. A capa conferida aparece nítida; o resto espera a conferência. */
export function EsperaNoFluxo({ frase, titulo, agora, itens, prontas, limpa, proteger, aviso, depoisDoTitulo, perguntas, children, rodape, rotulo }: {
  frase: string; titulo: string; agora?: string | null; itens: readonly PremiereItem[]; prontas: number; limpa: (i: PremiereItem) => boolean; proteger: boolean
  aviso: ReactNode; depoisDoTitulo?: ReactNode; perguntas?: ReactNode; children?: ReactNode; rodape?: string; rotulo: string
}) {
  const t = useUiCopy()
  const total = itens.length
  const pct = total ? Math.round(prontas / total * 100) : 0
  // A mais recente vem na frente: é a que a pessoa quer ver.
  const ordem = [...itens.filter(i => i.status === 'ready').reverse(), ...itens.filter(i => i.status !== 'ready')]
  const cartas = ordem.map(i => {
    const clara = !proteger || limpa(i), feita = i.status === 'ready' && Boolean(i.url)
    return {
      id: i.key,
      imagem: i.posterUrl ?? undefined,
      video: feita && clara && !limpa(i) && (i.kind ?? 'video') === 'video' ? i.url ?? undefined : undefined,
      borrada: Boolean(i.posterUrl) && !clara,
      texto: i.posterUrl || (feita && clara) ? undefined : i.label,
      selo: feita && !clara ? t('Clear picture after the safety check') : i.posterUrl || feita ? i.label : undefined,
    }
  })
  return <section className="fa-espera" aria-label={rotulo} data-premiere-layout="fluxo" data-premiere-desfocado={proteger ? '' : undefined}>
    <div className="fa-coluna">
      <h1 className="fa-titulo" data-premiere-status="" aria-live="polite">{frase}</h1>
      {total > 1 && <>
        <ol className="fa-fio" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} data-premiere-pct={pct} aria-label={t('Scenes')}>{itens.map(i => <li key={i.key} data-estado={i.status} />)}</ol>
        <p className="fa-suave">{prontas} / {total} {t('scenes ready')}</p>
      </>}
      <p className="fa-dele" dir="auto">{agora || titulo}</p>
      {depoisDoTitulo}
      <div className="fa-acoes">{aviso}</div>
      {children}
      {perguntas}
      {rodape && <p className="fa-suave">{rodape}</p>}
    </div>
    <Cartas rotulo={t('Scene')} cartas={cartas} filmando={prontas < total} />
  </section>
}
