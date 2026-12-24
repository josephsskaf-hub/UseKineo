'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { CaixaNaMoldura } from '@/components/studio/StudioSimples'
import { trackEvent } from '@/lib/analytics'
import {
  FALA_MAX, FICHA_MAX, IMAGEM_MAX, NOME_MAX, PARTES, RESPOSTA_MAX, batidasDe, batidasDeCenas, nomeDaBatida, palavrasDasCenas, roteiroDoDiretor, trocarVirada,
  type Cena, type Historia, type Parte,
} from '@/lib/create/diretor'
import { falhou, pedirAoDiretor, type FalhaDoDiretor } from '@/lib/create/diretorPedido'
import { narrationLanguage, type NarrationLanguage } from '@/lib/textLanguage'
import { guardarDiretor, lerDiretor } from './diretorGuardado'
import { Ajustes, LugarDoAviso, Palco, Topo, Vai, useAlturaDoCampo, type Ajuste } from './Palco'
import { comNumeros, useFluxoCopy } from './useFluxoCopy'
import './diretor.css'

const PERGUNTAS: Record<Parte, string> = { who: 'Who is it about?', want: 'What do they want?', block: 'What stands in the way?', turn: 'What changes everything?', end: 'How does it end?' }

/** Um texto que a pessoa muda tocando nele. Uma linha só: Enter não abre outra. */
function Campo({ valor, mudar, ...resto }: { valor: string; mudar: (v: string) => void } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useAlturaDoCampo(ref, valor)
  return <textarea {...resto} ref={ref} rows={1} dir="auto" className="di-campo" value={valor} onChange={e => mudar(e.target.value.replace(/[\r\n]+/g, ' '))} onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }} />
}

/** A luz do set: ocupa o lugar da imagem que ainda não existe, sem fingir que é uma cena do filme. `giro` muda com a cena. */
const Luz = ({ giro = 0 }: { giro?: number }) => <div className="di-luz" aria-hidden="true" style={{ '--giro': `${giro}deg` } as CSSProperties}><i /><i /><b /></div>


/** Story e Scenes: o diretor transforma uma linha em história e a história em cenas. O filme sai pelo botão, pelo preço e pelo pedido de sempre. */
export default function Diretor({ c, ideia, dono, luz, ajustesDaHistoria, ajustesDasCenas, custo, gratis, voltar, filmar }: {
  c: CaixaNaMoldura; ideia: string; dono: string | null | undefined; luz: string
  ajustesDaHistoria: readonly Ajuste[]; ajustesDasCenas: readonly Ajuste[]; custo: number | null; gratis: boolean
  voltar: () => void; filmar: (roteiro: string, language: NarrationLanguage) => void
}) {
  const t = useFluxoCopy()
  const guardado = useRef(lerDiretor(dono, ideia))
  const [historia, setHistoria] = useState<Historia | null>(guardado.current?.historia ?? null)
  const [cenas, setCenas] = useState<Cena[] | null>(guardado.current?.cenas ?? null)
  const [language, setLanguage] = useState<NarrationLanguage>(guardado.current?.language ?? 'en')
  /** De que história, duração, motor e língua as cenas nasceram: se nada mudou, abrir Scenes não escreve de novo. */
  const [receita, setReceita] = useState(guardado.current?.receita ?? '')
  /** Quantas palavras este filme pede, dito pelo servidor junto com as cenas. */
  const [minimo, setMinimo] = useState(guardado.current?.minimo ?? 0)
  const [etapa, setEtapa] = useState<'story' | 'scenes'>(guardado.current?.cenas ? guardado.current.etapa : 'story')
  const [aberta, setAberta] = useState(0)
  const [lendo, setLendo] = useState(false)
  const [falha, setFalha] = useState<FalhaDoDiretor | null>(null)
  const [vazia, setVazia] = useState(false)
  const finalDaPessoa = useRef(false), cenasMexidas = useRef(false), vez = useRef(0)
  /** A escolha da pessoa. No pedido do filme a língua vira a das falas, e isso não é uma escolha nova. */
  const lingua = useRef(c.lingua)
  if (etapa === 'story') lingua.current = c.lingua
  const titulo = useRef<HTMLHeadingElement>(null), tira = useRef<HTMLOListElement>(null)

  const agora = JSON.stringify([historia && [historia.nome, historia.ficha, historia.partes], c.duracao, c.motor, c.lingua])
  const batidas = cenas ? batidasDeCenas(cenas.length) : batidasDe(c.duracao)

  const escreverHistoria = useCallback(async () => {
    const minha = ++vez.current
    setLendo(true); setFalha(null)
    const r = await pedirAoDiretor({ step: 'story', idea: ideia, language: c.lingua, engine: c.motor })
    if (minha !== vez.current) return
    setLendo(false)
    if (falhou(r)) { setFalha(r); return }
    finalDaPessoa.current = false
    setHistoria(r.story as Historia); setLanguage(narrationLanguage(r.language) ?? 'en'); setCenas(null); setReceita('')
  }, [ideia, c.lingua, c.motor])
  useEffect(() => {
    titulo.current?.closest('main')?.scrollIntoView?.({ block: 'start' })
    if (!guardado.current) { void escreverHistoria(); void trackEvent('director_opened', { chars: ideia.length, seconds: c.duracao }) }
    return () => { vez.current++ }
    // A história nasce uma vez por ideia; mudar um ajuste depois não a reescreve.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { if (historia) guardarDiretor(dono, { ideia, historia, cenas, minimo, language, receita, etapa, duracao: c.duracao, lingua: lingua.current }) }, [dono, ideia, historia, cenas, minimo, language, receita, etapa, c.duracao, c.lingua])
  useEffect(() => {
    const lista = tira.current, atual = lista?.children[aberta] as HTMLElement | undefined
    if (lista && atual) lista.scrollTo?.({ left: atual.offsetLeft - (lista.clientWidth - atual.offsetWidth) / 2, behavior: 'smooth' })
  }, [aberta, etapa, cenas])

  function ir(para: 'story' | 'scenes') {
    setEtapa(para); setFalha(null)
    window.requestAnimationFrame(() => { titulo.current?.closest('main')?.scrollIntoView?.({ block: 'start' }); titulo.current?.focus({ preventScroll: true }) })
  }
  async function dividir() {
    if (!historia) return
    const falta = PARTES.find(p => !historia.partes[p].trim())
    if (falta || !historia.nome.trim()) { setVazia(true); document.getElementById(falta ? 'di-' + falta : 'di-nome')?.focus(); return }
    setVazia(false); setAberta(0); ir('scenes')
    if (cenas && receita === agora) return
    const minha = ++vez.current
    setCenas(null); setLendo(true)
    const r = await pedirAoDiretor({ step: 'scenes', idea: ideia, story: historia, duration: c.duracao, engine: c.motor, language: c.lingua === 'auto' ? language : c.lingua })
    if (minha !== vez.current) return
    setLendo(false)
    if (falhou(r)) { setFalha(r); return }
    cenasMexidas.current = false
    setCenas(r.scenes as Cena[]); setMinimo(Number(r.min_words) || 0); setLanguage(narrationLanguage(r.language) ?? language); setReceita(agora)
  }
  const mudarParte = (p: Parte, v: string) => { if (p === 'end') finalDaPessoa.current = true; setVazia(false); setHistoria(h => h && { ...h, partes: { ...h.partes, [p]: v } }) }
  const mudarCena = (i: number, novo: Partial<Cena>) => { cenasMexidas.current = true; setCenas(cs => cs && cs.map((x, n) => n === i ? { ...x, ...novo } : x)) }
  function trocar(i: number) {
    void trackEvent('director_turn_swapped', { option: i + 1 })
    setHistoria(h => h && trocarVirada(h, i, finalDaPessoa.current))
  }

  const palavras = cenas ? palavrasDasCenas(cenas, language) : 0
  const curta = Boolean(cenas) && palavras < minimo * .92
  const semFala = Boolean(cenas?.some(x => !x.fala.trim() || !x.imagem.trim()))
  const historiaMudou = Boolean(cenas) && receita !== agora
  const cena = cenas?.[Math.min(aberta, cenas.length - 1)]
  const nome = historia?.nome ?? ''

  function criar() {
    if (!historia || !cenas || semFala || c.checkingAccount) return
    void trackEvent('director_film_requested', { seconds: c.duracao, engine: c.motor, language, scenes: cenas.length, words: palavras, edited: cenasMexidas.current })
    filmar(roteiroDoDiretor(historia, cenas), language)
  }

  const recado: ReactNode = falha && <div className="di-falha" role="alert"><p className="fa-aviso">{t(falha.texto)}</p>
    {falha.tentar && <button type="button" className="fa-vidro" onClick={() => void (historia ? dividir() : escreverHistoria())}>{t('Try again')}</button>}</div>
  const topo = <Topo produto="film" passo="Script" nome={etapa === 'story' ? 'Story' : 'Scenes'} voltar={{ Idea: voltar }} visitante={c.visitor} />

  if (etapa === 'story') return <Palco tela="story" luz={luz} dados={{ 'data-create-shell': 'film', 'data-diretor': 'story' }}>
    {topo}
    <section className="di-historia" aria-labelledby="di-titulo" aria-busy={lendo}>
      <h1 id="di-titulo" ref={titulo} tabIndex={-1}>{t(historia ? 'Here’s your story.' : lendo ? 'Finding your story…' : 'Your story')}</h1>
      {recado}
      <ol className="di-partes">{PARTES.map(p => <li key={p}>
        <label htmlFor={'di-' + p}>{t(PERGUNTAS[p])}</label>
        {historia ? <Campo id={'di-' + p} valor={historia.partes[p]} mudar={v => mudarParte(p, v)} maxLength={RESPOSTA_MAX} aria-invalid={vazia && !historia.partes[p].trim() || undefined} />
          : <span className="di-espera" data-anda={lendo || undefined} aria-hidden="true" />}
        {p === 'turn' && historia && historia.outras.length > 0 && <div className="di-outras"><p>{t('Or try:')}</p>
          {historia.outras.map((o, i) => <button key={o.turn} type="button" dir="auto" data-di-virada={i} onClick={() => trocar(i)}>{o.turn}</button>)}</div>}
      </li>)}</ol>
      {vazia && <p className="fa-aviso" role="alert">{t('Answer every question first.')}</p>}
      <div className="di-fecho">
        {historia && <Ajustes ajustes={ajustesDaHistoria} />}
        <Vai data-testid="diretor-cenas" disabled={!historia || lendo} onClick={() => void dividir()}>{t(cenas && !historiaMudou ? 'See the scenes' : 'Break it into scenes')}</Vai>
        <p className="fa-suave">{t(historiaMudou && cenasMexidas.current ? 'New scenes will replace the ones you edited.' : historia ? 'Tap any answer to change it.' : 'Nothing is charged until you create the film.')}</p>
      </div>
      {!c.visitor && <LugarDoAviso />}
    </section>
    <figure className="di-quadro di-pessoa">
      <Luz />
      {historia && <div>
        <Campo id="di-nome" valor={nome} mudar={v => setHistoria(h => h && { ...h, nome: v })} maxLength={NOME_MAX} aria-label={t('Name')} data-nome="" />
        <Campo id="di-ficha" valor={historia.ficha} mudar={v => setHistoria(h => h && { ...h, ficha: v, fichaMotor: undefined })} maxLength={FICHA_MAX} aria-label={t('How they look')} placeholder={t('How they look')} />
        <p>{t('This look goes into every scene.')}</p>
      </div>}
    </figure>
  </Palco>

  const indice = cenas ? Math.min(aberta, cenas.length - 1) : 0
  return <Palco tela="scenes" luz={luz} dados={{ 'data-create-shell': 'film', 'data-diretor': 'scenes' }}>
    {topo}
    <figure className="di-quadro" key={'q' + indice}>
      <Luz giro={(indice - (batidas.length - 1) / 2) * 7} />
      <div>
        <label htmlFor="di-ve">{t('We see')}</label>
        {cena ? <Campo id="di-ve" valor={cena.imagem} mudar={v => mudarCena(indice, { imagem: v, imagemMotor: undefined })} maxLength={IMAGEM_MAX} aria-invalid={!cena.imagem.trim() || undefined} />
          : <span className="di-espera" data-anda={lendo || undefined} aria-hidden="true" />}
      </div>
    </figure>
    <section className="di-cena" aria-labelledby="di-titulo" aria-busy={lendo}>
      <p className="di-conta">{comNumeros(t, `Scene ${indice + 1} of ${batidas.length}`)}</p>
      <h1 id="di-titulo" ref={titulo} tabIndex={-1}>{t(cena ? nomeDaBatida(batidas[indice]) : lendo ? 'Writing your scenes…' : 'Scenes')}</h1>
      {recado}
      <div className="di-fala">
        <label htmlFor="di-ouve">{t('We hear')}</label>
        {cena ? <Campo id="di-ouve" valor={cena.fala} mudar={v => mudarCena(indice, { fala: v })} maxLength={FALA_MAX} aria-invalid={!cena.fala.trim() || undefined} />
          : <span className="di-espera" data-anda={lendo || undefined} aria-hidden="true" />}
      </div>
      {cena?.porque && <p className="di-nota"><b>{t('Why it works.')}</b> <span dir="auto">{cena.porque}</span></p>}
    </section>
    <div className="di-baixo">
      <ol className="di-tira" ref={tira} aria-label={t('Scenes')}>{batidas.map((b, i) => <li key={b}>
        <button type="button" disabled={!cenas} aria-current={i === indice && cenas ? 'true' : undefined} data-di-cena={i} onClick={() => setAberta(i)}><i style={{ '--k': i } as CSSProperties}>{i + 1}</i>{t(nomeDaBatida(b))}</button>
      </li>)}</ol>
      <div className="di-fecho">
        <div className="di-linha"><button type="button" onClick={() => ir('story')}>{t('Edit story')}</button><Ajustes ajustes={ajustesDasCenas} /></div>
        <Vai data-testid="diretor-criar" disabled={!cenas || lendo || semFala || c.checkingAccount} custo={gratis ? null : custo} onClick={criar}>{t(gratis ? 'First film free' : 'Create my film')}</Vai>
        {c.aviso ? <p className="fa-aviso" role="alert">{c.aviso}</p> : c.dica ? <p className="fa-suave" role="status">{c.dica}</p>
          : <p className="fa-suave" role="status">{semFala ? t('Every scene needs a picture and a line.') : curta ? comNumeros(t, `Your scenes have ${palavras} words. This length needs about ${minimo}.`) : t('Nothing is charged until you create the film.')}</p>}
      </div>
    </div>
  </Palco>
}
