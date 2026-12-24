'use client'

import type { ReactNode } from 'react'
import { comNumeros, useFluxoCopy } from './useFluxoCopy'
import type { PremiereItem } from '@/components/premiere/Premiere'
import { Cartas, LugarDoAviso, tamanhoDoTexto } from './Palco'
import { renderWaitTimeOnly } from '@/lib/renderWaitCopy'

/** Filming: a etapa real em letras grandes e as cenas entrando no baralho. A capa conferida aparece nítida; o resto espera a conferência. */
export function EsperaNoFluxo({ frase, titulo, agora, itens, prontas, limpa, proteger, aviso, depoisDoTitulo, perguntas, children, rodape, tempo, podeSair, rotulo }: {
  frase: string; titulo: string; agora?: string | null; itens: readonly PremiereItem[]; prontas: number; limpa: (i: PremiereItem) => boolean; proteger: boolean
  aviso: ReactNode; depoisDoTitulo?: ReactNode; perguntas?: ReactNode; children?: ReactNode; rodape?: string; rotulo: string
  /** Quanto o filme costuma demorar. Vale desde o primeiro segundo, antes mesmo de o pedido ser aceito. */
  tempo?: string | null
  /** O servidor já aceitou o pedido e termina o filme sozinho. Antes disso a tela pede para a pessoa ficar. */
  podeSair?: boolean
}) {
  const t = useFluxoCopy()
  const total = itens.length
  const pct = total ? Math.round(prontas / total * 100) : 0
  // A mais recente vem na frente: é a que a pessoa quer ver.
  const ordem = [...itens.filter(i => i.status === 'ready').reverse(), ...itens.filter(i => i.status !== 'ready')]
  const cartas = ordem.map(i => {
    const clara = !proteger || limpa(i), feita = i.status === 'ready' && Boolean(i.url)
    return {
      id: i.key,
      imagem: i.posterUrl ?? undefined,
      video: feita && !limpa(i) && (i.kind ?? 'video') === 'video' ? i.url ?? undefined : undefined,
      borrada: !clara && (Boolean(i.posterUrl) || feita),
      texto: i.posterUrl || feita ? undefined : t(i.label),
      selo: feita && !clara ? t('Clear picture after the safety check') : i.posterUrl || feita ? t(i.label) : undefined,
    }
  })
  // O prazo fica logo abaixo do título: no pé da tela, o celular só o mostrava depois de rolar além da enquete.
  const prazo = tempo ?? (podeSair && rodape ? renderWaitTimeOnly(rodape) : null), nota = podeSair ? null : rodape
  // Retomado já na montagem, o filme não traz cenas soltas: fica uma carta com o nome dele.
  if (!cartas.length) cartas.push({ id: 'filme', imagem: undefined, video: undefined, borrada: false, texto: titulo, selo: undefined })
  return <section className="fa-espera" aria-label={t(rotulo)} data-premiere-layout="fluxo" data-premiere-desfocado={proteger ? '' : undefined}>
    <div className="fa-coluna">
      <h1 className="fa-titulo" data-premiere-status="" data-tam={tamanhoDoTexto(frase)} aria-live="polite">{comNumeros(t, frase)}</h1>
      {total > 1 && <>
        <ol className="fa-fio" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} data-premiere-pct={pct} aria-label={t('Scenes')}>{itens.map(i => <li key={i.key} data-estado={i.status} />)}</ol>
        <p className="fa-suave">{prontas} / {total} {t('scenes ready')}</p>
      </>}
      {(prazo || nota) && <div className="fa-prazo" data-prazo="">
        {prazo && <strong>{comNumeros(t, prazo)}</strong>}
        {nota && <p>{t(nota)}</p>}
      </div>}
      {podeSair && <div className="fa-sair" data-pode-fechar="">
        <strong>{t('You can close this page')}</strong>
        <p>{t("We keep making your film either way. When it's ready, it will be in your Library and in a link we email you. If you stay, it plays right here.")}</p>
      </div>}
      <p className="fa-dele" dir="auto">{agora ? t(agora) : titulo}</p>
      {depoisDoTitulo}
      <div className="fa-acoes">{aviso}</div>
      {children}
      {perguntas}
      <LugarDoAviso />
    </div>
    <Cartas rotulo={t('Scene')} cartas={cartas} filmando={!total || prontas < total} />
  </section>
}
