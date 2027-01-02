'use client'

// FILME-EM-ANDAMENTO-2812 — a linha acima da caixa: o filme desta conta está sendo feito, quanto falta, e um toque abre a espera dele. Regra e chave em lib/create/filmeEmAndamento2812.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useAccountActor } from '@/components/AccountActorContext'
import ActiveRenderPill, { type FilmeNaCriacao } from '@/components/ActiveRenderPill'
import { FILME_NA_CRIACAO_2812, linhaDoFilme2812 } from '@/lib/create/filmeEmAndamento2812'
import { useFotosDaHistoria2812, useGeracao2812 } from '@/lib/create/useFilmeEmAndamento2812'
import { editarIdeiaDoFilme, temIdeiaDoFilme } from '@/lib/create/ideiaPorFilme2912'
import { filmSubmissionNotice } from '@/lib/renderWaitCopy'
import { useSemVoltaSobrando, useVoltarFecha } from '@/lib/ui/voltarFecha'
import { comPrimeiroQuadro } from '@/lib/videoPrimeiroQuadro'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { useHistoria2912 } from './OuveHistoria2912'
import { EsperaNoFluxo } from './Espera'
import { VideoQualityFailurePanel } from './DepoisDoToque'
import type { VideoQualityFailure } from '@/lib/cinematic/qualityFailureUi'
import { useLuzDoFilme } from './luz'
import { comNumeros, useFluxoCopy } from './useFluxoCopy'
import './filmeEmAndamento.css'

/** Só para quem está na conta. Sem filme em andamento nada aparece, e o servidor só é perguntado de novo enquanto houver um.
    A linha, a espera e as fotos são de uma conta: trocou a conta nesta aba, a peça inteira sai, com o que ela ainda esperava ouvir, e outra começa do zero. */
export default function FilmeEmAndamento() {
  const conta = useAccountActor()
  useSemVoltaSobrando()
  return FILME_NA_CRIACAO_2812 === 'public' && conta ? <ActiveRenderPill key={conta} naCriacao={(f, recusa) => <Linha f={f} recusa={recusa} />} /> : null
}

function Linha({ f, recusa }: { f: FilmeNaCriacao | null; recusa?: VideoQualityFailure | null }) {
  const t = useFluxoCopy()
  const fazendo = f?.filme.state === 'rendering' ? f.filme : null, andando = fazendo !== null, montando = Boolean(fazendo?.renderId)
  const geracao = useGeracao2812(andando, montando, fazendo?.startedAtMs, fazendo?.renderId)
  const [aberta, setAberta] = useState<false | 'espera'>(false)
  const sumiu = f === null && !(recusa && aberta === 'espera')
  useEffect(() => { if (sumiu) setAberta(false) }, [sumiu])
  const naSala = aberta === 'espera' && f?.filme.state === 'completed'
  useEffect(() => {
    if (!naSala) return
    f?.assistindo?.(true)
    return () => f?.assistindo?.(false)
  }, [naSala, f?.assistindo])
  // O filme deixou de andar com a pessoa na caixa: o lugar da linha fica, e o texto dela não pula.
  const apareceu = useRef(false)
  if (fazendo) apareceu.current = true
  if (!f) return apareceu.current ? <>
    <div className="fa-andando" data-vaga="" aria-hidden="true" />
    {aberta === 'espera' && recusa && <Sala key="sala" filme={{ state: 'failed', recusa }} fechar={() => setAberta(false)} />}
  </> : null

  // A espera aberta recebe o arquivo sem trocar de janela. Fora dela, só o cartão anuncia.
  if (!fazendo && !aberta) return <>{f.cartao}</>
  const [titulo, falta] = fazendo ? comNumeros(t, linhaDoFilme2812({ comecouEm: Math.min(fazendo.startedAtMs, geracao ? Date.parse(geracao.started_at) : Infinity), agora: f.agora, segundos: fazendo.segundos, motor: fazendo.motor })).split(' · ') : [t('Your film is ready')]
  const tempo = montando && geracao === undefined ? undefined : falta
  return <>
    {fazendo && <>
      <span className="fa-leitor" role="status">{titulo}</span>
      <button type="button" className="fa-andando" data-filme="andando" onClick={() => { f.tocar?.(); setAberta('espera') }}>
        <i aria-hidden="true" /><b>{titulo}</b>{tempo && <span>{tempo}</span>}<em>{t('See it')}</em>
      </button>
    </>}
    {aberta && <Sala key="sala" filme={f.filme} geracao={geracao?.id} tempo={tempo} fechar={viu => { setAberta(false); if (viu) f.visto() }} />}
  </>
}

/** O arquivo que acabou de ficar pronto às vezes ainda recusa: tenta de novo nos mesmos intervalos da tela do gerador, e para. */
const DE_NOVO_MS = [2000, 4000, 8000, 16000]

/** A espera do gerador, a mesma tela, por cima da caixa; ficou pronto, o filme passa ali. A pessoa não sai da página: o que ela escreveu continua atrás.
    Toca sozinho só quando ela pediu para ver; quem esperava encontra a capa e aperta o play. Baixar é na Library, onde o arquivo sai com o nome certo. */
function Sala({ filme, geracao, tempo, fechar }: { filme: FilmeNaCriacao['filme'] | { state: 'failed'; recusa: VideoQualityFailure }; geracao?: string; tempo?: string; fechar: (viu: boolean) => void }) {
  const t = useFluxoCopy(), lingua = useInterfaceLanguage('avisos'), luz = useLuzDoFilme()
  const conta = useAccountActor()
  const [indisponivel, setIndisponivel] = useState<string | null>(null)
  const recusada = filme.state === 'failed' && filme.recusa.canEdit ? filme.recusa.generationId : null
  const editar = recusada && recusada !== indisponivel && temIdeiaDoFilme(conta, recusada) ? () => {
    const destino = editarIdeiaDoFilme(conta, recusada)
    if (destino) window.location.replace(destino)
    else setIndisponivel(recusada)
  } : undefined
  const caixa = useRef<HTMLDialogElement>(null), viu = useRef(false), tentou = useRef(0)
  useEffect(() => {
    const d = caixa.current
    if (d && !d.open) d.showModal()
    // O que a pessoa ouvia na página, como o capítulo anterior, para: nada fala por baixo do filme. Os fundos, mudos e em laço, seguem.
    document.querySelectorAll<HTMLMediaElement>('video,audio').forEach(m => { if (!m.paused && !(m.muted && m.loop)) m.pause() })
  }, [])
  useVoltarFecha(() => caixa.current?.close())
  const ultima = useRef<{ id: string; fotos: ReturnType<typeof useFotosDaHistoria2812> }>()
  const terminou = filme.state === 'completed'
  const historia = useHistoria2912(terminou ? ultima.current?.id : geracao, terminou, filme.state !== 'failed')
  const lidas = useFotosDaHistoria2812(filme.state === 'rendering' ? geracao : undefined, filme, historia.recebe)
  if (filme.state === 'rendering' && geracao) ultima.current = { id: geracao, fotos: lidas }
  const fotos = historia.aguarda ? ultima.current?.fotos ?? [] : lidas
  const frase = filme.state === 'completed' ? 'Your film is ready' : 'Your film is being made', fundo = fotos[0]?.url ?? (filme.state === 'completed' ? filme.capa : undefined)
  return createPortal(<dialog ref={caixa} className="fa-espera-aberta" aria-label={filme.state === 'failed' ? undefined : t(frase)} aria-labelledby={filme.state === 'failed' ? 'video-quality-failure-title' : undefined} style={{ '--luz': luz } as CSSProperties} onClose={() => fechar(viu.current)}>
    <div className="fa fa-palco" data-fa-tela="filming">
      <div className="fa-fundo" data-apagado="" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {fundo && <img src={fundo} alt="" />}
      </div>
      <button type="button" className="fa-volta" onClick={() => caixa.current?.close()}><span aria-hidden="true">‹</span> {t('Back')}</button>
      {filme.state === 'failed'
        ? <div className="fa-coluna"><VideoQualityFailurePanel failure={filme.recusa} onEdit={editar} /></div>
        : filme.state === 'completed' && !historia.aguarda
        ? <section className="fa-espera" aria-label={t(frase)}>
          <div className="fa-coluna"><h1 className="fa-titulo">{t(frase)}</h1>{filme.title && <p className="fa-dele"><bdi>{filme.title}</bdi></p>}</div>
          <video className="fa-filme" src={comPrimeiroQuadro(filme.url)} poster={filme.capa} controls controlsList="nodownload" autoPlay={false} playsInline onPlaying={() => { viu.current = true }}
            onError={e => { const v = e.currentTarget, ms = DE_NOVO_MS[tentou.current++]; if (ms) setTimeout(() => { if (v.isConnected) v.load() }, ms) }} />
        </section>
        : <EsperaNoFluxo pronto={terminou} historia={historia.painel(fotos, [], () => { const v = caixa.current?.querySelector('video'); v?.focus(); void v?.play().catch(() => {}) })} rotulo={frase} frase={frase} titulo="" agora={terminou ? null : filme.renderId ? 'Putting your final film together' : filme.segundos ? 'Filming your scenes' : 'Getting your scenes ready to film'} itens={[]} prontas={0} limpa={() => false} proteger fotos={fotos}
          tempo={tempo} aviso={null} /* enquanto o servidor não aceita o pedido, quem o segura é esta aba */
          rodape={terminou ? undefined : filme.segundos ? 'If you need to leave, we keep making it. It will be in your Library and in a link we email you.' : filmSubmissionNotice(lingua, false).note} />}
    </div>
  </dialog>, document.body)
}
