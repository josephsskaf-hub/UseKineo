'use client'

// TROCA-BONITA-2712 — a troca de plano dentro do site, no lugar da caixa do navegador. O que perguntar, quanto cobrar e o que dizer depois continuam em lib/growth/planSwitch.ts; os textos desenhados saem de
// lib/growth/caixaDaTroca2712.ts. Aqui se desenha e se espera a pessoa. A tela põe <TrocaDePlano2712 porta={…} />, chama `pergunta` no lugar de window.confirm e depois conta como acabou (`termina`).
import { useEffect, useId, useRef, useState, type CSSProperties, type MutableRefObject } from 'react'
import { createPortal } from 'react-dom'
import { useMovimento } from '@/components/homeZero/emCena'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { PASTA_DAS_CARTAS } from '@/lib/cartasDosPlanos'
import { CAIXA_DA_TROCA_COPY as COPY, CAIXA_DA_TROCA_DE_SEMPRE as SEMPRE, caixaDaTroca, emPedacos, lequeDaTroca } from '@/lib/growth/caixaDaTroca2712'
import { planSwitchErrorText, type PlanSwitchAsked, type PlanSwitchConfirm, type PlanSwitchOutcome, type PlanSwitchTier } from '@/lib/growth/planSwitch'
import { fillCopy } from '@/lib/billing/subscriberUpgrade'
import './trocaDePlano2712.css'

export type PortaDaTroca = {
  /** Abre a caixa e espera a pessoa. Num navegador sem <dialog>, a caixa de sempre, com o texto de sempre. Sem porta, a pessoa saiu da tela enquanto a conta carregava: quem chama responde não. */
  pergunta: PlanSwitchConfirm
  /** Como a troca acabou. Volta quando a pessoa fecha a caixa: true = ela viu. Sem caixa aberta, volta false na hora. */
  termina: (fim: PlanSwitchOutcome) => Promise<boolean>
}
/** `texto` = a pergunta em texto; depois do sim, o que há para dizer (o erro, ou a descida que ficou marcada). */
type Aberta = { fase: 'pergunta' | 'trocando' | 'pronto' | 'erro'; texto: string; pedido: PlanSwitchAsked; saldo?: number | null }
const CRIAR_FILME = '/create/film'

/** `noMeioDoFilme`: a caixa abriu por cima da tela em que a pessoa cria. No fim, o botão só fecha a caixa, e ela continua de onde parou. Nos outros lugares, o botão leva à tela de criar. */
export default function TrocaDePlano2712({ porta, noMeioDoFilme }: { porta: MutableRefObject<PortaDaTroca | null>; noMeioDoFilme?: boolean }) {
  const ui = useUiCopy(), nome = useId()
  const [aberta, setAberta] = useState<Aberta | null>(null)
  const agora = useRef<Aberta | null>(null), espera = useRef<((sim: boolean) => void) | null>(null), foraDaCaixa = useRef(false)
  const janela = useRef<HTMLDialogElement>(null), titulo = useRef<HTMLHeadingElement>(null)
  const poe = (nova: Aberta | null) => { agora.current = nova; setAberta(nova) }
  const responde = (sim: boolean) => { const quem = espera.current; espera.current = null; quem?.(sim) }
  const esperaAPessoa = () => new Promise<boolean>((ok) => { espera.current = ok })

  const pergunta: PlanSwitchConfirm = (texto, pedido) => {
    if (typeof HTMLDialogElement === 'undefined' || !('showModal' in HTMLDialogElement.prototype)) return window.confirm(texto)
    responde(false)
    poe({ fase: 'pergunta', texto, pedido })
    return esperaAPessoa()
  }
  const termina = async (fim: PlanSwitchOutcome) => {
    const a = agora.current
    if (a?.fase !== 'trocando' || fim.status === 'cancelled') return false
    if (fim.status === 'error') poe({ ...a, fase: 'erro', texto: ui(planSwitchErrorText(fim.error)) })
    // A descida do Business só vale na renovação: ela continua no plano de antes, e o texto diz até quando.
    else poe({ ...a, fase: 'pronto', texto: fim.tier !== a.pedido.to && 'notice' in fim ? fim.notice : '', saldo: fim.credits })
    await esperaAPessoa()
    return true
  }
  const paga = () => { if (agora.current?.fase !== 'pergunta') return; poe({ ...agora.current, fase: 'trocando' }); responde(true) }
  const fechou = () => { poe(null); responde(false) }
  /** Escape, clique fora ou o botão. Com o pagamento em curso a caixa fica até ele responder. */
  const sai = () => { if (agora.current?.fase === 'trocando') return; janela.current?.close(); fechou() }

  useEffect(() => { porta.current = { pergunta, termina } })
  useEffect(() => () => { porta.current = null; responde(false) }, []) // eslint-disable-line react-hooks/exhaustive-deps -- só na saída
  const fase = aberta?.fase
  useEffect(() => {
    if (!fase || fase === 'trocando') return
    if (!janela.current?.open) janela.current?.showModal()
    // O foco começa no título, nunca no botão de pagar.
    titulo.current?.focus({ preventScroll: true })
    for (const rola of [janela.current, titulo.current?.parentElement]) rola?.scrollTo?.(0, 0)
  }, [fase])

  if (!aberta) return null
  const { pedido, texto } = aberta, caixa = caixaDaTroca(pedido, texto, ui), trocando = fase === 'trocando', feito = fase === 'pronto' && !texto, soTexto = fase === 'erro' || fase === 'pronto' || caixa.jeito === 'texto'
  return createPortal(<dialog ref={janela} className="td" aria-labelledby={nome} data-kineo="troca-de-plano" data-fase={fase} data-jeito={caixa.jeito}
    onCancel={(e) => { e.preventDefault(); sai() }} onClose={fechou}
    onPointerDown={(e) => { foraDaCaixa.current = e.target === e.currentTarget }}
    // Quem está por baixo não ouve: a janela que mostra o aviso também fecha com clique e com Escape.
    onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget && foraDaCaixa.current) sai() }} onKeyDown={(e) => e.stopPropagation()}>
    <Leque from={pedido.from} to={pedido.to} />
    <div className="td-lado" data-solto={soTexto || undefined}>
      {feito
        ? <h2 key="feito" ref={titulo} id={nome} tabIndex={-1} className="td-feito">{fillCopy(ui(COPY.done), { plan: caixa.para })}</h2>
        : <h2 key="rota" ref={titulo} id={nome} tabIndex={-1} className="td-rota" aria-label={caixa.titulo}>
          {caixa.de && <><span>{caixa.de}</span><svg viewBox="0 0 26 14" aria-hidden="true"><path d="M1 7h23M18 1l6 6-6 6" /></svg></>}<span>{caixa.para}</span></h2>}
      {fase === 'erro' ? <div className="td-texto" role="alert"><p dir="auto">{texto}</p></div>
        : fase === 'pronto' ? <>
          {texto && <div className="td-texto"><p dir="auto">{texto}</p></div>}
          {feito && typeof aberta.saldo === 'number' && <p className="td-hoje td-saldo">{emPedacos(ui(COPY.ready), { credits: String(aberta.saldo) }).map((p, i) => (p.forte ? <strong key={i}>{p.texto}</strong> : <span key={i}>{p.texto.trim()}</span>))}</p>}
        </> : <Pergunta caixa={caixa} ui={ui} />}
      <div className="td-acoes">
        {fase === 'pronto' ? noMeioDoFilme ? <button type="button" className="td-paga" onClick={sai}>{ui(COPY.goOn)}</button> : <a className="td-paga" href={CRIAR_FILME}>{ui(SEMPRE.makeFilm)}</a>
          : fase !== 'erro' && <button type="button" className="td-paga" aria-disabled={trocando || undefined} aria-busy={trocando || undefined} onClick={paga}>{trocando ? ui(SEMPRE.switching) : <span><Frase pedacos={caixa.sim} /></span>}</button>}
        {!(fase === 'pronto' && noMeioDoFilme) && <button type="button" className="td-fica" disabled={trocando} onClick={sai}>{fase === 'erro' || fase === 'pronto' ? ui(SEMPRE.close) : caixa.nao}</button>}
      </div>
      <p className="td-fala" role="status">{trocando ? ui(SEMPRE.switching) : ''}</p>
    </div>
  </dialog>, document.body)
}

function Pergunta({ caixa, ui }: { caixa: ReturnType<typeof caixaDaTroca>; ui: (text: string) => string }) {
  const { hoje, linhas, nada, creditos, proxima } = caixa
  if (!hoje || !creditos) return <div className="td-texto">{caixa.texto.map((p) => <p key={p} dir="auto">{p}</p>)}</div>
  return <>
    <p className="td-hoje">
      <strong key={hoje.valor} dir="ltr" aria-hidden="true">{hoje.partes ? <><i>{hoje.partes[0]}</i>{hoje.partes[1]}<small>{hoje.partes[2]}</small></> : hoje.valor}</strong>
      <span className="td-fala">{hoje.valor + ' '}</span>
      <span>{ui(COPY.today)}<em>{hoje.aoLado}</em></span>
    </p>
    <dl className="td-conta">
      {linhas.map((l) => <div key={l.nome} data-menos={l.menos}><dt>{l.nome}{l.porque && <small>{l.porque}</small>}</dt><dd><bdi>{l.valor}</bdi></dd></div>)}
    </dl>
    {nada && <p className="td-nada">{nada}</p>}
    <div className="td-creditos" style={{ '--ja': `${(creditos.tem / Math.max(1, creditos.total)) * 100}%` } as CSSProperties}>
      <p><span>{ui(COPY.added)}</span><b dir="ltr">+{creditos.mais}</b></p>
      <div className="td-barra" aria-hidden="true"><i />{creditos.tem > 0 && <i />}</div>
      <p className="td-escala"><span>{fillCopy(ui(COPY.have), { credits: creditos.tem })}</span><span>{fillCopy(ui(COPY.total), { total: creditos.total })}</span></p>
    </div>
    {proxima && <p className="td-depois"><Frase pedacos={proxima} /></p>}
  </>
}

/** Cada valor fica isolado: numa língua que se lê da direita para a esquerda, o símbolo do dinheiro não troca de lado. */
const Frase = ({ pedacos }: { pedacos: ReturnType<typeof emPedacos> }) => <>{pedacos.map((p, i) => (p.forte ? <b key={i}><bdi>{p.texto}</bdi></b> : p.texto))}</>

/** As cartas que a pessoa já tinha ficam, e as do plano novo chegam. Só a da frente mostra o filme, e só para quem deixa o movimento ligado. */
function Leque({ from, to }: { from: PlanSwitchTier | null; to: PlanSwitchTier }) {
  const movimento = useMovimento(), cartas = lequeDaTroca(from, to), voltas = Math.max(1, Math.ceil((cartas.length - 1) / 2))
  return <div className="td-palco" aria-hidden="true"><div className="td-leque">
    {cartas.map(({ filme, chega }, i) => {
      const abre = (i % 2 ? 1 : -1) * Math.ceil(i / 2) / voltas
      return <div key={filme} className="td-carta" data-nova={chega === null ? undefined : ''}
        style={{ zIndex: cartas.length - i, '--n': chega ?? 0, '--giro': `${abre * 19}deg`, '--x': `${abre * 21}%`, '--claro': i ? Math.max(.5, .86 - i * .045) : 1 } as CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element -- miniatura leve e local */}
        <img src={`${PASTA_DAS_CARTAS}${filme}.webp`} alt="" decoding="async" draggable={false} />
        {i === 0 && movimento && <Filme src={`${PASTA_DAS_CARTAS}${filme}.mp4`} />}
      </div>
    })}
  </div></div>
}

/** Por cima da capa, e só depois de já estar rodando: a carta nunca pisca vazia. */
function Filme({ src }: { src: string }) {
  const [roda, setRoda] = useState(false)
  return <video className={roda ? 'visto' : undefined} src={src} autoPlay muted loop playsInline preload="auto" tabIndex={-1} onPlaying={() => setRoda(true)} />
}
