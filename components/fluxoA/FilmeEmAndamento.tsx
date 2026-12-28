'use client'

// FILME-EM-ANDAMENTO-2812 — a linha acima da caixa: o filme desta conta está sendo feito, quanto falta, e um toque abre a espera dele. Regra e chave em lib/create/filmeEmAndamento2812.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import ActiveRenderPill, { type FilmeNaCriacao } from '@/components/ActiveRenderPill'
import { lerEmAndamento, type FilmeEmAndamento as Geracao } from '@/components/library/FilmesEmAndamento'
import { FILME_NA_CRIACAO_2812, linhaDoFilme2812 } from '@/lib/create/filmeEmAndamento2812'
import { filmSubmissionNotice } from '@/lib/renderWaitCopy'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { SEM_FOTOS_2712, fotosNitidas2712, juntaFotos2712, listaDeFotos2712, type FotoDaEspera, type FotosDoPedido } from '@/lib/growth/fotosDaEspera2712'
import { EsperaNoFluxo } from './Espera'
import { useLuzDoFilme } from './luz'
import { Vai } from './Palco'
import { comNumeros, useFluxoCopy } from './useFluxoCopy'
import './filmeEmAndamento.css'

/** Só para quem está na conta. Sem filme em andamento nada aparece, e o servidor só é perguntado de novo enquanto houver um. */
export default function FilmeEmAndamento() {
  return FILME_NA_CRIACAO_2812 === 'public' ? <ActiveRenderPill naCriacao={f => <Linha f={f} />} /> : null
}

const le = (url: string, init?: RequestInit) => fetch(url, { cache: 'no-store', ...init }).then(r => r.ok ? r.json() : null).catch(() => null)

function Linha({ f }: { f: FilmeNaCriacao | null }) {
  const t = useFluxoCopy()
  const fazendo = f?.filme.state === 'rendering' ? f.filme : null, andando = fazendo !== null, montando = Boolean(fazendo?.renderId), sumiu = f === null
  // A sonda conta a montagem desde o começo dela. Quando o filme nasceu, e qual geração é, a lista da Library diz: uma leitura por filme.
  const [geracao, setGeracao] = useState<Geracao | null>()
  useEffect(() => {
    if (!andando) return
    let vivo = true
    setGeracao(undefined)
    void le('/api/renders/in-flight').then(r => {
      const lista = lerEmAndamento(r) ?? []
      if (vivo) setGeracao(lista.filter(g => (g.stage === 'final_cut') === montando).pop() ?? lista.pop() ?? null)
    })
    return () => { vivo = false }
  }, [andando]) // eslint-disable-line react-hooks/exhaustive-deps -- a etapa muda, o filme é o mesmo
  const [aberta, setAberta] = useState(false)
  useEffect(() => { if (sumiu) setAberta(false) }, [sumiu])
  // O filme deixou de andar com a pessoa na caixa: o lugar da linha fica, e o texto dela não pula.
  const apareceu = useRef(false)
  if (f) apareceu.current = true
  if (!f) return apareceu.current ? <div className="fa-andando" data-vaga="" aria-hidden="true" /> : null

  const [titulo, falta] = fazendo ? comNumeros(t, linhaDoFilme2812({ comecouEm: Math.min(fazendo.startedAtMs, geracao ? Date.parse(geracao.started_at) : Infinity), agora: f.agora, segundos: fazendo.segundos, motor: fazendo.motor })).split(' · ') : [t('Your film is ready')]
  const tempo = montando && geracao === undefined ? undefined : falta
  return <>
    <span className="fa-leitor" role="status">{titulo}</span>
    <button type="button" className="fa-andando" data-filme={fazendo ? 'andando' : 'pronto'} onClick={() => { f.tocar(); if (fazendo) setAberta(true) }}>
      <i aria-hidden="true" /><b>{titulo}</b>{tempo && <span>{tempo}</span>}<em>{t(fazendo ? 'See it' : 'Watch it')}</em>
    </button>
    {aberta && <Sala f={f} geracao={geracao?.id} tempo={tempo} fechar={() => setAberta(false)} />}
  </>
}

/** A espera do gerador, a mesma tela, por cima da caixa. Pergunta pelas fotos quando a sonda responde: não há outro relógio. */
function Sala({ f: { filme, tocar }, geracao, tempo, fechar }: { f: FilmeNaCriacao; geracao?: string; tempo?: string; fechar: () => void }) {
  const t = useFluxoCopy(), lingua = useInterfaceLanguage('avisos'), luz = useLuzDoFilme()
  const caixa = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = caixa.current; if (d && !d.open) d.showModal() }, [])
  const fotos = useFotosDaHistoria(geracao, filme)
  const frase = filme.state === 'completed' ? 'Your film is ready' : 'Your film is being made'
  return createPortal(<dialog ref={caixa} className="fa-espera-aberta" aria-label={t(frase)} style={{ '--luz': luz } as CSSProperties} onClose={fechar}>
    <div className="fa fa-palco" data-fa-tela="filming">
      <div className="fa-fundo" data-apagado="" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {fotos[0] && <img src={fotos[0].url} alt="" />}
      </div>
      <button type="button" className="fa-volta" onClick={() => caixa.current?.close()}><span aria-hidden="true">‹</span> {t('Back')}</button>
      {filme.state === 'completed'
        ? <EsperaNoFluxo rotulo={frase} frase={frase} titulo={filme.title ?? ''} itens={[{ key: 'filme', label: 'Ready', status: 'ready' }]} prontas={1} limpa={() => false} proteger fotos={fotos} aviso={<Vai onClick={tocar}>{t('Watch it')}</Vai>} />
        : <EsperaNoFluxo rotulo={frase} frase={frase} titulo="" agora={filme.renderId ? 'Putting your final film together' : filme.segundos ? 'Filming your scenes' : 'Getting your scenes ready to film'} itens={[]} prontas={0} limpa={() => false} proteger fotos={fotos}
          tempo={tempo} aviso={null} /* enquanto o servidor não aceita o pedido, quem o segura é esta aba */
          rodape={filme.segundos ? 'If you need to leave, we keep making it. It will be in your Library and in a link we email you.' : filmSubmissionNotice(lingua, false).note} />}
    </div>
  </dialog>, document.body)
}

/** As fotos do filme em andamento, só as que passaram nas duas conferências (a do filme e a de segurança), como na tela do gerador. */
function useFotosDaHistoria(geracao: string | undefined, leitura: FilmeNaCriacao['filme']): FotoDaEspera[] {
  const [fotos, setFotos] = useState<FotosDoPedido>(SEM_FOTOS_2712), [conferidas, setConferidas] = useState<Record<string, boolean>>({})
  const pedidas = useRef(new Set<string>())
  useEffect(() => {
    if (!geracao) return
    let vivo = true
    void le('/api/film-preview/first?g=' + encodeURIComponent(geracao)).then(j => { if (vivo && j) setFotos(a => juntaFotos2712(a, geracao, listaDeFotos2712(j.fotos), Array.isArray(j.fora) ? j.fora : [])) })
    return () => { vivo = false }
  }, [geracao, leitura])
  useEffect(() => {
    const novas = fotos.vistas.map(v => v.url).filter(u => !pedidas.current.has(u))
    if (!novas.length) return
    novas.forEach(u => pedidas.current.add(u))
    void le('/api/film-preview/covers', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ urls: novas }) }).then((j: { capas?: { url: string; nitida: boolean }[] } | null) => {
      const capas = j?.capas
      if (Array.isArray(capas)) setConferidas(a => ({ ...a, ...Object.fromEntries(capas.map(c => [c.url, c.nitida === true])) }))
      else novas.forEach(u => pedidas.current.delete(u)) // sem resposta, a foto não aparece, e a próxima leitura pede de novo
    })
  }, [fotos, leitura])
  return fotosNitidas2712(fotos.vistas, conferidas)
}
