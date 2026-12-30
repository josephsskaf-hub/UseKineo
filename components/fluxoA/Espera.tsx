'use client'

import type { ReactNode } from 'react'
import { comNumeros, useFluxoCopy } from './useFluxoCopy'
import type { PremiereItem } from '@/components/premiere/Premiere'
import { Cartas, LugarDoAviso, tamanhoDoTexto } from './Palco'
import { renderWaitTimeOnly } from '@/lib/renderWaitCopy'
import { mostraAsFotos2712, type FotoDaEspera } from '@/lib/growth/fotosDaEspera2712' // FOTO-NA-ESPERA-2712

/** Filming: a etapa real em letras grandes e as cenas entrando no baralho. A capa conferida aparece nítida; o resto espera a conferência. */
export function EsperaNoFluxo({ frase, titulo, agora, itens, prontas, limpa, proteger, aviso, depoisDoTitulo, perguntas, children, rodape, tempo, podeSair, rotulo, historia, pronto, firstLook, fotos = [] }: {
  firstLook?: ReactNode
  /** As fotos do próprio filme que já passaram na conferência: aparecem antes de o pedido voltar. */
  fotos?: readonly FotoDaEspera[]
  historia?: ReactNode
  pronto?: boolean
  frase: string; titulo: string; agora?: string | null; itens: readonly PremiereItem[]; prontas: number; limpa: (i: PremiereItem) => boolean; proteger: boolean
  aviso: ReactNode; depoisDoTitulo?: ReactNode; perguntas?: ReactNode; children?: ReactNode; rodape?: string; rotulo: string
  /** Quanto o filme costuma demorar. Vale desde o primeiro segundo, antes mesmo de o pedido ser aceito. */
  tempo?: string | null
  /** O servidor já aceitou o pedido e termina o filme sozinho. Antes disso a tela pede para a pessoa ficar. */
  podeSair?: boolean
}) {
  const t = useFluxoCopy()
  if (firstLook) return <>{firstLook}</>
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
  // FOTO-NA-ESPERA-2712 — enquanto o filme não chega, a história da pessoa já aparece em fotos, da abertura em diante.
  if (fotos.length && mostraAsFotos2712(fotos.length, itens.map(i => ({ capaNitida: Boolean(i.posterUrl) && (!proteger || limpa(i)), clipeNitido: !proteger && i.status === 'ready' && Boolean(i.url) }))))
    cartas.splice(0, cartas.length, ...fotos.map(f => { const nome = f.cena ? t(`Scene ${f.cena}`) : t('Your character'); return { id: `foto-${f.cena}`, imagem: f.url, video: undefined, borrada: false, texto: undefined, selo: nome, nome } }))
  // Retomado já na montagem, o filme não traz cenas soltas: fica uma carta com o nome dele.
  if (!cartas.length) cartas.push({ id: 'filme', imagem: undefined, video: undefined, borrada: false, texto: titulo, selo: undefined })
  return <section className="fa-espera" aria-label={t(pronto ? 'Your film is ready' : rotulo)} data-premiere-layout="fluxo" data-premiere-desfocado={proteger ? '' : undefined}>
    <div className="fa-coluna">
      <h1 className="fa-titulo" data-premiere-status="" data-tam={tamanhoDoTexto(frase)} aria-live="polite">{comNumeros(t, frase)}</h1>
      {!pronto && <>
      {total > 1 && <ol className="fa-fio" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} data-premiere-pct={pct} aria-label={t('Scenes')}>{itens.map(i => <li key={i.key} data-estado={i.status} />)}</ol>}
      {(prazo || nota) && <div className="fa-prazo" data-prazo="">
        {prazo && <strong>{comNumeros(t, prazo)}</strong>}
        {nota && <p>{t(nota)}</p>}
      </div>}
      {podeSair && <div className="fa-sair" data-pode-fechar="">
        <strong>{t('Stay and watch it start right here')}</strong>
        <p>{t('If you need to leave, we keep making it. It will be in your Library and in a link we email you.')}</p>
        <div className="fa-acoes">{aviso}</div>
      </div>}
      <p className="fa-dele" dir="auto">{agora ? t(agora) : titulo}</p>
      {depoisDoTitulo}
      {!podeSair && <div className="fa-acoes">{aviso}</div>}
      {children}
      {perguntas}
      </>}
      <LugarDoAviso />
    </div>
    {historia ?? <Cartas rotulo={t('Scene')} cartas={cartas} filmando={!total || prontas < total} />}
  </section>
}
