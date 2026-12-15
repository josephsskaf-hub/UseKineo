'use client'

import { useUiCopy } from '@/components/InterfaceLanguage'

// KINEO-CAIXA-NOVA-1511 [dono 15/11: "o mais importante é o fluxo onde a pessoa faz a magia acontecer… deixar um lugar mais confortável, que mais
// pessoas olhem e confiem… olhar todos os líderes de mercado e repetir igual"] — a CAIXA DE CRIAR no padrão de Higgsfield, Kling, Hailuo e Dreamina
// (docs/DESENHO-CAIXA-DE-CRIAR-1511.md): uma caixa grande e calma; o "+" da foto DENTRO dela, à esquerda; ajustes em chips que abrem menus
// pequenos; o Generate à direita com o custo; linha de confiança embaixo; exemplos reais numa fileira ("Try one").
// É SÓ DESENHO: não tem estado de pedido, não chama rede, não cobra. Quem usa (ex.: CaixaNovaDoFilme) passa o texto, os handlers e o número do
// botão já calculados pelo código que cobra. Nada aqui gera sozinho: o clique num exemplo só PREENCHE a caixa.
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import './caixa-nova.css'
import ContagemSocial from './ContagemSocial' // KINEO-FILMES-VIRAIS-1511

export interface ChipDaCaixa {
  id: string
  /** Nome do ajuste (leitor de tela e título do menu): "Length", "Format"… */
  nome: string
  icone: ReactNode
  /** O valor escolhido, curto: "35 s", "9:16". */
  valor: string
  /** O conteúdo do menu pequeno. Recebe `fechar` para quem fecha ao escolher. */
  menu: (fechar: () => void) => ReactNode
  inline?: boolean
  aoAbrir?: () => void
}

export type FotoDaCaixa =
  | { tipo: 'settings'; rotulo: string; dica: string }
  | { tipo: 'link'; href: string; rotulo: string; dica: string }
  | { tipo: 'upload'; previa: string | null; enviando: boolean; rotulo: string; aceita: string; aoEscolher: (f: File) => void; aoRemover: () => void }
  /** KINEO-CARTOON-IGUAL-FILM-0812 — o rosto escolhido no lugar do "+" (Cartoon): o toque abre o chip `chip` (a escolha do personagem). */
  | { tipo: 'avatar'; src: string; rotulo: string; dica: string; chip: string }

export interface ExemploDaCaixa { id: string; title: string; video: string; poster: string }

export interface CaixaDeCriarProps {
  titulo: string
  storyPreview?: ReactNode
  editLabel?: string
  texto: string
  aoEscrever: (v: string) => void
  caixaRef: RefObject<HTMLTextAreaElement>
  placeholder: string
  aviso: string | null
  limiteMax: number
  foto: FotoDaCaixa | null
  chips: readonly ChipDaCaixa[]
  /** sempreAtivo: o botão não depende do texto (ex.: "See plans" do Cartoon sem plano — leva aos planos, não gera). */
  gerar: { disabled?: boolean; aoClicar: () => void; custo: number | null; label?: string; checking?: boolean; testId: string; sempreAtivo?: boolean }
  confianca: readonly string[]
  /** Linha logo abaixo da caixa (ex.: o filme grátis) — só quando o servidor provou. */
  nota?: ReactNode
  filmStylePicker?: ReactNode
  filmVoicePicker?: ReactNode
  exemplos: readonly ExemploDaCaixa[]
  exemplosTitulo: string
  /** KINEO-CARTOON-IGUAL-FILM-0812 — Cartoon: o vídeo não traz o título gravado (o do Film traz), então o cartão o escreve por cima, no mesmo estilo. */
  exemplosComTitulo?: boolean
  exemplosDica: string
  exemploAtivo: string | null
  aoEscolherExemplo: (e: ExemploDaCaixa) => void
  /** KINEO-ATIVACAO-1O-FILME-0112 — ideias de 1 toque logo abaixo do texto (acima da dobra no celular). */
  ideias?: ReactNode
  /** KINEO-ATIVACAO-1O-FILME-0112 — linha curta logo depois dos seletores de estilo e voz (ex.: o filme grátis). */
  depoisDosAjustes?: ReactNode
  /** KINEO-ATIVACAO-1O-FILME-0112 — no lugar da fileira de chips: um botão discreto que abre os ajustes (modo do 1º filme grátis). */
  chipsRecolhidos?: { rotulo: string; aoAbrir: () => void }
}

const ALTURA_MAX = 320

export default function CaixaDeCriar(p: CaixaDeCriarProps) {
  const t = useUiCopy()
  const caixaDeFora = useRef<HTMLDivElement>(null)
  const botaoDoMenu = useRef<HTMLButtonElement | null>(null)
  const painelDoMenu = useRef<HTMLDivElement>(null)
  const [aberto, setAberto] = useState<string | null>(null)
  const chipAberto = p.chips.find(c => c.id === aberto) ?? null
  const painelEmLinha = chipAberto?.inline === true
  const temTexto = (p.gerar.sempreAtivo || p.texto.trim().length > 0) && !p.gerar.disabled
  const { caixaRef, texto } = p

  // O texto cresce com o que se escreve (e com o exemplo escolhido), até ALTURA_MAX; depois rola por dentro.
  useEffect(() => {
    const t = caixaRef.current
    if (!t) return
    const medir = () => { t.style.height = 'auto'; t.style.height = `${Math.min(t.scrollHeight, ALTURA_MAX)}px` }
    medir()
    // A largura muda (CSS chegando, janela girando): mede de novo, senão a caixa fica alta e vazia.
    if (typeof ResizeObserver === 'undefined') return
    let largura = t.clientWidth
    const ro = new ResizeObserver(() => { if (t.clientWidth !== largura) { largura = t.clientWidth; medir() } })
    ro.observe(t)
    return () => ro.disconnect()
  }, [texto, caixaRef, !!p.storyPreview])

  const fechar = useCallback(() => setAberto(null), [])
  useEffect(() => {
    if (!aberto) return
    if (!painelEmLinha) painelDoMenu.current?.focus({ preventScroll: true })
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      e.preventDefault()
      fechar()
      botaoDoMenu.current?.focus({ preventScroll: true })
    }
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Node
      if (painelEmLinha ? !caixaDeFora.current?.contains(alvo) : !painelDoMenu.current?.contains(alvo) && !botaoDoMenu.current?.contains(alvo)) fechar()
    }
    window.addEventListener('keydown', tecla)
    window.addEventListener('pointerdown', fora)
    return () => { window.removeEventListener('keydown', tecla); window.removeEventListener('pointerdown', fora) }
  }, [aberto, fechar, painelEmLinha])

  function abrir(chip: ChipDaCaixa, botao: HTMLButtonElement) {
    if (aberto === chip.id) { setAberto(null); return }
    botaoDoMenu.current = botao
    setAberto(chip.id)
    chip.aoAbrir?.()
  }

  const perto = p.texto.length > p.limiteMax * 0.8

  return <section className="cx" aria-labelledby="cx-titulo">
    <h1 id="cx-titulo" className="cx-titulo">{p.titulo}</h1>
    <div className="cx-caixa" ref={caixaDeFora} data-caixa-nova="">
      {p.storyPreview ?? <div className="cx-corpo" data-film-label={t('Your film idea')} data-cartoon-label={t('Your cartoon story')}>
        {p.foto ? <Foto foto={p.foto} onChip={(id, botao) => { const chip = p.chips.find(c => c.id === id); if (chip) abrir(chip, botao) }} onSettings={botao => {
          if (aberto === 'mais') { fechar(); return }
          botaoDoMenu.current = botao
          setAberto('mais')
          p.chips.find(chip => chip.id === 'mais')?.aoAbrir?.()
          requestAnimationFrame(() => {
            const photos = caixaDeFora.current?.querySelector<HTMLDetailsElement>('[data-film-star-details]')
            if (photos) { photos.open = true; photos.querySelector('summary')?.focus() }
            else caixaDeFora.current?.querySelector<HTMLSelectElement>('[data-film-camera]')?.focus()
          })
        }} /> : null}
        <textarea id="cx-ideia" ref={p.caixaRef} className="cx-texto" data-testid="caixa-nova-idea" rows={3} value={p.texto} aria-label={p.editLabel ?? "Your idea"} placeholder={p.placeholder}
          onChange={e => p.aoEscrever(e.target.value)}
          onKeyDown={e => { if (!p.editLabel && e.key === 'Enter' && (e.metaKey || e.ctrlKey) && temTexto && !p.gerar.checking) { e.preventDefault(); p.gerar.aoClicar() } }} />
      </div>}
      {p.ideias}
      {p.filmStylePicker}
      {p.filmVoicePicker}
      {p.depoisDosAjustes}
      {p.aviso ? <p className="cx-aviso" role="alert">{p.aviso}</p> : null}
      <div className="cx-base">
        <div className="cx-chips" role="toolbar" aria-label={t('Settings')}>
          {p.chipsRecolhidos ? <button type="button" className="cx-avancado" data-cx-avancado="" aria-expanded="false" onClick={p.chipsRecolhidos.aoAbrir}>{p.chipsRecolhidos.rotulo}<span className="cx-chip-seta" aria-hidden="true">▾</span></button> : null}
          {p.chipsRecolhidos ? null : p.chips.map(c => <button key={c.id} type="button" className="cx-chip" data-cx-chip={c.id} aria-haspopup="dialog" aria-expanded={aberto === c.id}
            aria-label={`${c.nome}: ${c.valor}`} onClick={e => abrir(c, e.currentTarget)}>
            <span className="cx-chip-icone" aria-hidden="true">{c.icone}</span><span>{c.valor}</span><span className="cx-chip-seta" aria-hidden="true">▾</span>
          </button>)}
        </div>
        {perto ? <span className="cx-conta" aria-live="polite">{p.texto.trim().length} / {p.limiteMax}</span> : null}
        <button type="button" className="cx-gerar" data-testid={p.gerar.testId} disabled={!temTexto || p.gerar.checking} onClick={p.gerar.aoClicar} aria-describedby="cx-confianca">
          <span>{t(p.gerar.label ?? 'Generate')}</span>{p.gerar.custo !== null ? <span className="cx-custo" aria-label={`${p.gerar.custo} credits`}>✦ {p.gerar.custo}</span> : null}
        </button>
      </div>
      {chipAberto && !painelEmLinha ? <div className="cx-menu-fundo" aria-hidden="true" /> : null}
      {chipAberto ? <div ref={painelDoMenu} className={chipAberto.inline ? "cx-inline-settings" : "cx-menu"} role="dialog" aria-label={chipAberto.nome} tabIndex={chipAberto.inline ? undefined : -1} data-cx-menu={chipAberto.id}>
        {chipAberto.inline ? <header><h2>{chipAberto.nome}</h2><button type="button" onClick={() => { fechar(); caixaDeFora.current?.querySelector<HTMLButtonElement>('[data-cx-chip="mais"]')?.focus() }}>Done</button></header> : <div className="cx-menu-topo"><p className="cx-menu-nome">{t(chipAberto.nome)}</p><button type="button" aria-label="Close settings" onClick={() => { fechar(); botaoDoMenu.current?.focus({ preventScroll: true }) }}>×</button></div>}
        {chipAberto.menu(chipAberto.inline ? fechar : () => { fechar(); botaoDoMenu.current?.focus({ preventScroll: true }) })}
      </div> : null}
    </div>
    {p.nota}
    <ul className="cx-confianca" id="cx-confianca" aria-label={t('Before you generate')}>
      {p.confianca.map(f => <li key={f}><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>{t(f)}</li>)}
    </ul>
    {p.exemplos.length > 0 ? <Fileira exemplos={p.exemplos} comTitulo={p.exemplosComTitulo === true} titulo={t(p.exemplosTitulo)} dica={t(p.exemplosDica)} ativo={p.exemploAtivo} aoEscolher={p.aoEscolherExemplo} /> : null}
  </section>
}

// KINEO-FILEIRA-VITRINE-0812 [dono 08/12 23:41: "Ou a gente traz um modelo mais sofisticado. Eu amei a parte de trás, só não gostei desses 4 vídeos."]
// A fileira de vitrine dos serviços de streaming: cartões um pouco maiores, o próximo cortado na borda, rola com encaixe (scroll-snap), arrasta no
// celular (rolagem nativa) e tem setas no computador, que só aparecem quando há para onde ir. Com 3 itens fica alinhada à esquerda, sem seta.
// O cartão continua só PREENCHENDO a caixa (aoEscolher): nada começa sozinho. O número só aparece onde há post real (ContagemSocial → cardSocialStats).
function Fileira({ exemplos, comTitulo, titulo, dica, ativo, aoEscolher }: { exemplos: readonly ExemploDaCaixa[]; comTitulo: boolean; titulo: string; dica: string; ativo: string | null; aoEscolher: (e: ExemploDaCaixa) => void }) {
  const trilho = useRef<HTMLDivElement>(null)
  const [borda, setBorda] = useState({ antes: false, depois: false })
  const medir = useCallback(() => {
    const t = trilho.current
    if (!t) return
    const antes = t.scrollLeft > 4, depois = t.scrollLeft + t.clientWidth < t.scrollWidth - 4
    setBorda(b => (b.antes === antes && b.depois === depois ? b : { antes, depois }))
  }, [])
  useEffect(() => {
    medir()
    const t = trilho.current
    if (!t || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(medir)
    ro.observe(t)
    return () => ro.disconnect()
  }, [medir, exemplos.length])
  const andar = (lado: 1 | -1) => {
    const t = trilho.current
    if (!t) return
    const reduzir = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    t.scrollBy({ left: lado * Math.max(160, t.clientWidth * 0.8), behavior: reduzir ? 'auto' : 'smooth' })
  }
  return <div className="cx-exemplos" aria-labelledby="cx-exemplos-titulo" data-cx-vitrine={exemplos.length}>
    <div className="cx-exemplos-topo"><h2 id="cx-exemplos-titulo">{titulo}</h2><p>{dica}</p></div>
    <div className="cx-vitrine" data-antes={borda.antes ? '' : undefined} data-depois={borda.depois ? '' : undefined}>
      <div className="cx-fileira" ref={trilho} onScroll={medir}>
        {exemplos.map(e => <Exemplo key={e.id} e={e} comTitulo={comTitulo} ativo={ativo === e.id} aoEscolher={() => aoEscolher(e)} />)}
      </div>
      {/* As setas são atalho do mouse: o teclado anda pelos próprios cartões (o foco rola a fileira), por isso ficam fora da ordem do Tab. */}
      <button type="button" className="cx-seta cx-seta-antes" aria-hidden="true" tabIndex={-1} hidden={!borda.antes} data-cx-seta="antes" onClick={() => andar(-1)}>
        <svg viewBox="0 0 16 16" width="16" height="16"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <button type="button" className="cx-seta cx-seta-depois" aria-hidden="true" tabIndex={-1} hidden={!borda.depois} data-cx-seta="depois" onClick={() => andar(1)}>
        <svg viewBox="0 0 16 16" width="16" height="16"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </div>
  </div>
}

function Foto({ foto, onSettings, onChip }: { foto: FotoDaCaixa; onSettings: (botao: HTMLButtonElement) => void; onChip: (id: string, botao: HTMLButtonElement) => void }) {
  const arquivo = useRef<HTMLInputElement>(null)
  const mais = <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
  if (foto.tipo === 'settings') return <button type="button" className="cx-foto" aria-label={foto.rotulo} title={foto.dica} data-kineo="caixa-nova-foto" onClick={e => onSettings(e.currentTarget)}>{mais}</button>
  // eslint-disable-next-line @next/next/no-img-element
  if (foto.tipo === 'avatar') return <button type="button" className="cx-foto cx-foto-avatar" aria-label={foto.rotulo} title={foto.dica} data-kineo="caixa-nova-avatar" onClick={e => onChip(foto.chip, e.currentTarget)}><img src={foto.src} alt="" /><span className="cx-foto-troca" aria-hidden="true">▾</span></button>
  if (foto.tipo === 'link') return <a className="cx-foto" href={foto.href} title={`${foto.rotulo} · ${foto.dica}`} aria-label={`${foto.rotulo}. ${foto.dica}`} data-kineo="caixa-nova-foto">{mais}</a>
  if (foto.previa) return <div className="cx-foto cx-foto-cheia">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={foto.previa} alt="Your photo" />
    <button type="button" className="cx-foto-tirar" aria-label="Remove photo" onClick={foto.aoRemover}>×</button>
  </div>
  return <>
    <button type="button" className="cx-foto" aria-label={foto.rotulo} title={foto.rotulo} disabled={foto.enviando} onClick={() => arquivo.current?.click()}>{foto.enviando ? <span className="cx-giro" aria-hidden="true" /> : mais}</button>
    <input ref={arquivo} type="file" accept={foto.aceita} hidden onChange={e => { const f = e.target.files?.[0]; if (f) foto.aoEscolher(f); e.target.value = '' }} />
  </>
}

function Exemplo({ e, comTitulo, ativo, aoEscolher }: { e: ExemploDaCaixa; comTitulo: boolean; ativo: boolean; aoEscolher: () => void }) {
  const t = useUiCopy()
  const video = useRef<HTMLVideoElement>(null)
  return <button type="button" className={ativo ? 'cx-exemplo cx-exemplo-ativo' : 'cx-exemplo'} data-cx-exemplo={e.id} aria-pressed={ativo} aria-label={t('Use idea') + ' · ' + t(e.title)} onClick={aoEscolher}
    onPointerEnter={() => { const v = video.current; if (v) { v.muted = true; void v.play().catch(() => {}) } }}
    onPointerLeave={() => { const v = video.current; if (v) { v.pause(); v.currentTime = 0 } }}>
    <video ref={video} src={e.video} poster={e.poster} muted loop playsInline preload="none" aria-hidden="true" />
    <span className="cx-exemplo-nome"><ContagemSocial video={e.video} /></span>
    {comTitulo ? <span className="cx-exemplo-titulo" aria-hidden="true"><span>{t(e.title)}</span></span> : null}
    <span className="sr-only">{t(e.title)}</span>
    {/* KINEO-CARTOON-IGUAL-FILM-0812 [CEO 09/12] — o botão é o mesmo em todos os cartões; o escolhido se vê pela borda (cx-exemplo-ativo) e por aria-pressed. */}
    <span className="cx-exemplo-usar" aria-hidden="true">{t('Use idea')}</span>
  </button>
}
