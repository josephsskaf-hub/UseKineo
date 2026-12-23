'use client'

import { isValidElement, useEffect, useRef, useState } from 'react'
import { useFluxoCopy, useIdeiaDoExemplo } from './useFluxoCopy'
import type { CaixaNaMoldura } from '@/components/studio/StudioSimples'
import { useFilmReadyPermission } from '@/components/video/FilmReadyNotice1112'
import { useFilmAdvanced } from '@/components/create/FilmAdvancedSettings'
import CreateTabs from '@/components/create/CreateTabs'
import GoogleNoTopo from '@/components/create/GoogleNoTopo'
import { ATIVACAO_EVENTO_AVANCADO, ATIVACAO_EVENTO_CHIP, ATIVACAO_EVENTO_ORIGEM, IDEIAS_DE_UM_TOQUE, chipsDoFilme, type OrigemDoTexto } from '@/components/create/CaixaNovaDoFilme'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { CREATE_EVENTS, CREATE_EXAMPLES, FILM_IDEA_MAX_CHARS } from '@/lib/create/tabs'
import { CAIXA_NOVA_CONFIANCA, CAIXA_NOVA_CONFIANCA_GRATIS, CAIXA_NOVA_PLACEHOLDER } from '@/lib/create/caixaNovaTexto'
import { publicStandardShortFilmLabel } from '@/lib/create/publicFilmControls1112'
import type { FilmReference } from '@/lib/create/filmReference'
import { LINHA_DO_FILME_GRATIS } from '@/lib/growth/filmeGratisNaCaixa'
import { MOTOR_PADRAO } from '@/lib/create/motorOpcional'
import { miniZero } from '@/lib/home/homeZeroCenas'
import { Ajustes, Cartas, Fundo, LugarDoAviso, Palco, Topo, Vai, frasesDoTexto, tamanhoDoTexto, useAlturaDoCampo, type Ajuste } from './Palco'
import { cartasDoTexto, cenaPorId, cenasDe, filmeDaCena, luzDaCena } from './cenas'
import { guardarCena } from './luz'
import { useCelular } from './useCelular'

const CENAS = cenasDe('film')
const ESTILOS: Record<string, string> = { photoreal: 'Realistic', animated3d: 'Cartoon', anime: 'Anime' }
const propDoSeletor = (no: unknown, nome: string): unknown => isValidElement(no) ? (no.props as Record<string, unknown>)[nome] : undefined

/** Idea e Script do Film. O estado, as recusas, o preço e o pedido continuam sendo do StudioSimples. */
export default function FilmeNoFluxo({ c, preco, showRecreate, showClip, reference }: { c: CaixaNaMoldura; preco: number | null; showRecreate: boolean; showClip: boolean; reference?: FilmReference }) {
  const t = useFluxoCopy(), ideiaDe = useIdeiaDoExemplo()
  const celular = useCelular()
  const advanced = useFilmAdvanced(c)
  const aviso = useFilmReadyPermission()
  const [etapa, setEtapa] = useState<'idea' | 'script'>(c.texto.trim() ? 'script' : 'idea')
  const [cenaId, setCenaId] = useState((cenaPorId(reference?.id) ?? CENAS.find(x => ideiaDe(x.frase) === c.texto) ?? CENAS[0]).nome)
  const [ideias, setIdeias] = useState(false)
  const cena = cenaPorId(cenaId) ?? CENAS[0]
  const temTexto = c.texto.trim().length > 0
  const exemplos = CREATE_EXAMPLES.film

  useEffect(() => { guardarCena(cena.nome) }, [cena.nome])

  useEffect(() => { void trackClosedEvent(CREATE_EVENTS.tabViewed, { tab: 'film', box: 'caixa_nova' }) }, [])

  // O primeiro filme grátis: enquanto ele vale, os ajustes que mudariam a cobrança ficam atrás de um toque.
  const [avancado, setAvancado] = useState(false)
  const [usouAjustes, setUsouAjustes] = useState(false)
  const [jaFoiGratis, setJaFoiGratis] = useState(false)
  useEffect(() => { if (c.firstFilmFree) setJaFoiGratis(true) }, [c.firstFilmFree])
  const modoGratis = (jaFoiGratis || Boolean(c.firstFilmFree) || Boolean(c.checkingAccount)) && !avancado && !usouAjustes

  const [isChatGpt, setIsChatGpt] = useState(false)
  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location?.search ?? '')
      const pelaUrl = p.get('source')?.toLowerCase() === 'chatgpt' || p.get('from')?.toLowerCase() === 'chatgpt' || p.get('chatgpt') === '1' ||
        p.get('utm_source')?.toLowerCase().includes('chatgpt') || Boolean(p.get('chatgpt_quickstart'))
      let peloCadastro = false
      try { peloCadastro = !c.visitor && (sessionStorage.getItem('kineo_signup_source') === 'chatgpt' || sessionStorage.getItem('kineo_first_touch_chatgpt') === '1') } catch { /* sem storage, vale a URL */ }
      if (pelaUrl || peloCadastro) setIsChatGpt(true)
    } catch { /* a recepção é só texto */ }
  }, [c.visitor])

  // De onde veio o texto. O mesmo registro de sempre, usado no Generate.
  const origem = useRef<OrigemDoTexto | null>(temTexto ? 'link' : null)
  const editado = useRef(false)
  const ultimoTexto = useRef(c.texto)

  // Texto que chega de fora (home, rascunho, volta do cadastro) já abre o roteiro.
  const textoVisto = useRef(c.texto)
  useEffect(() => {
    const deFora = c.texto !== textoVisto.current && c.texto !== ultimoTexto.current
    textoVisto.current = c.texto
    if (deFora && c.texto.trim()) setEtapa('script')
  }, [c.texto])
  const chegou = useRef(reference?.id)
  useEffect(() => { if (reference?.id && reference.id !== chegou.current) { chegou.current = reference.id; const nova = cenaPorId(reference.id); if (nova) setCenaId(nova.nome) } }, [reference?.id])

  function escrever(v: string) {
    if (!v.trim()) { origem.current = null; editado.current = false }
    else if (origem.current === null || ultimoTexto.current !== c.texto) { origem.current = ultimoTexto.current !== c.texto && c.texto.trim() ? 'pre_preenchido' : 'digitado'; editado.current = origem.current !== 'digitado' }
    else if (origem.current !== 'digitado') editado.current = true
    ultimoTexto.current = v
    c.escrever(v)
  }
  function preencher(texto: string, de: OrigemDoTexto) {
    const v = texto.slice(0, FILM_IDEA_MAX_CHARS)
    origem.current = de; editado.current = false; ultimoTexto.current = v
    c.escrever(v)
    setIdeias(false)
  }
  function usarIdeia(i: { id: string; ideia: string }, posicao: number) {
    preencher(i.ideia, 'chip')
    void trackEvent(ATIVACAO_EVENTO_CHIP, { idea: i.id, position: posicao, free_mode: modoGratis })
    seguir()
  }
  function usarExemplo(e: { id: string; idea: string | null }) {
    if (e.idea) preencher(e.idea, 'exemplo')
    void trackClosedEvent(CREATE_EVENTS.exampleClicked, { tab: 'film', example: e.id, box: 'caixa_nova' })
    seguir()
  }
  function abrirCena(nome: string) {
    const nova = cenaPorId(nome)
    if (!nova) return
    setCenaId(nome)
    // A ideia da cena só entra se o campo está vazio ou guarda a ideia de outra cena.
    if (!temTexto || CENAS.some(x => ideiaDe(x.frase) === c.texto)) preencher(ideiaDe(nova.frase), 'exemplo')
    void trackClosedEvent(CREATE_EVENTS.exampleClicked, { tab: 'film', example: nome, box: 'caixa_nova' })
  }
  function seguir() {
    setEtapa('script')
    window.scrollTo?.(0, 0)
    window.requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-testid="studio-simple-generate"]')?.focus({ preventScroll: true }))
  }
  function voltarAIdeia() {
    setEtapa('idea')
    window.requestAnimationFrame(() => c.caixa.current?.focus({ preventScroll: true }))
  }
  function gerar() {
    if (temTexto && !c.checkingAccount && !advanced.blocked) {
      if (!c.visitor) aviso.requestOnGenerate()
      if (ultimoTexto.current !== c.texto) { origem.current = 'pre_preenchido'; editado.current = false; ultimoTexto.current = c.texto }
      const base = origem.current ?? 'digitado'
      void trackEvent(ATIVACAO_EVENTO_ORIGEM, { origin: editado.current && base !== 'digitado' ? `${base}_editado` : base, free_mode: modoGratis, first_film_free: Boolean(c.firstFilmFree), visitor: Boolean(c.visitor), chars: c.texto.trim().length })
    }
    advanced.generate()
  }

  const roteiro = etapa === 'script'
  useAlturaDoCampo(c.caixa, c.texto, etapa)

  const chips = chipsDoFilme(c, advanced, t)
  const chip = (id: string) => chips.find(x => x.id === id)!
  const usa = (a: Ajuste): Ajuste => ({ ...a, aoAbrir: () => { setUsouAjustes(true); a.aoAbrir?.() } })
  const voz = propDoSeletor(c.filmVoicePicker, 'value') === 'characters' && propDoSeletor(c.filmVoicePicker, 'available') !== false ? 'Characters talk' : 'Narrator'
  const estilo = String(propDoSeletor(c.filmStylePicker, 'look') ?? '')
  const seletorDeVoz: Ajuste[] = c.filmVoicePicker ? [{ id: 'voz', nome: 'Voice', valor: t(voz), menu: () => c.filmVoicePicker, naLinha: true }] : []
  const seletorDeEstilo: Ajuste[] = c.filmStylePicker ? [{ id: 'estilo', nome: 'Film style', valor: t(ESTILOS[estilo] ?? 'Film style'), menu: () => c.filmStylePicker, naLinha: modoGratis }] : []
  const ajustes: Ajuste[] = modoGratis ? [...seletorDeVoz, ...seletorDeEstilo] : [
    usa({ ...chip('duracao'), naLinha: true }),
    ...seletorDeVoz,
    usa({ ...chip('narracao'), naLinha: true }),
    ...seletorDeEstilo,
    usa(chip('formato')),
    usa(chip('motor')),
  ]

  const gratis = Boolean(c.firstFilmFree) && !advanced.surcharge
  const oferta = c.motor === MOTOR_PADRAO && !c.temFilmeGratis && !c.firstFilmFree && !c.checkingAccount && !advanced.starActive && !advanced.blocked ? publicStandardShortFilmLabel(c.duracao, c.formato) : null
  const custo = c.checkingAccount || gratis || preco === null ? null : preco + advanced.surcharge
  const confianca = c.firstFilmFree && !c.checkingAccount && !advanced.blocked && !advanced.surcharge ? CAIXA_NOVA_CONFIANCA_GRATIS : CAIXA_NOVA_CONFIANCA
  const titulo = isChatGpt ? (c.firstFilmFree ? 'Paste your ChatGPT script — your first 15s film is free' : 'Paste your ChatGPT script') : 'What do you want to make?'
  const longe = c.texto.length > c.limiteMax * .8
  const frases = roteiro ? frasesDoTexto(c.texto) : []
  const primeira = reference && temTexto ? { imagem: reference.poster, video: reference.src } : undefined

  return <Palco tela={etapa} luz={luzDaCena(cena.nome)} fundo={<Fundo filme={filmeDaCena(cena, celular)} apagado={roteiro} />}
    dados={{ 'data-create-shell': 'film', 'data-caixa-nova-tela': '' }}>
    <Topo passo={roteiro ? 'Script' : 'Idea'} voltar={{ Idea: voltarAIdeia }} visitante={c.visitor} />
    {roteiro && <Cartas rotulo={t('Scene')} cartas={cartasDoTexto(frases, [cena, ...CENAS.filter(x => x !== cena)], primeira)} legenda={t('Example images. Your film gets its own.')} />}
    <section className="fa-coluna" aria-labelledby="fa-titulo">
      {!roteiro && <CreateTabs active="film" showRecreate={showRecreate} showClip={showClip} signedIn={!c.visitor} />}
      <h1 id="fa-titulo" className="fa-leitor">{t(roteiro ? 'Your script' : titulo)}</h1>
      <textarea id="cx-ideia" ref={c.caixa} className="fa-texto" data-testid="caixa-nova-idea" data-tam={temTexto ? tamanhoDoTexto(c.texto) : isChatGpt ? 'm' : 'g'} rows={1} dir="auto"
        value={c.texto} aria-label={t('Your idea')} aria-describedby={roteiro ? undefined : 'fa-dica'} placeholder={t(titulo)}
        onChange={e => escrever(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && temTexto && !c.checkingAccount) { e.preventDefault(); if (roteiro) gerar(); else seguir() } }} />
      {!roteiro && !temTexto && <p className="fa-suave" id="fa-dica">{t(CAIXA_NOVA_PLACEHOLDER)}</p>}
      {longe && <p className="fa-suave" aria-live="polite">{c.texto.trim().length} / {c.limiteMax}</p>}
      {c.aviso && <p className="fa-aviso" role="alert">{c.aviso}</p>}
      {roteiro && <>
        {modoGratis && !c.firstFilmFree && !c.checkingAccount && !c.aviso && <p className="fa-suave" role="status" data-cx-gratis-aviso="">{t('This idea asks for a longer film, so it uses credits. Your free film is 15 s.')}</p>}
        <Ajustes ajustes={ajustes} extra={modoGratis ? undefined : advanced.panel} aoAbrirMais={() => { setUsouAjustes(true); advanced.open() }}
          antes={modoGratis ? <button type="button" data-cx-avancado="" onClick={() => { setAvancado(true); void trackEvent(ATIVACAO_EVENTO_AVANCADO, { has_text: temTexto }) }}>{t(`${c.duracao} s`)} · {t('Advanced options')}</button> : undefined} />
        {oferta && <p className="fa-suave" data-standard-film-15s="">{oferta}.</p>}
      </>}
      <div className="fa-acoes">
        {roteiro
          ? <Vai data-testid="studio-simple-generate" onClick={gerar} disabled={!temTexto || advanced.blocked || c.checkingAccount} aria-describedby="fa-confianca" custo={custo}>{t(gratis ? 'First film free' : c.checkingAccount ? 'Checking credits…' : 'Generate video')}</Vai>
          : <Vai data-testid="fluxo-ideia-segue" onClick={seguir} disabled={!temTexto}>{t(gratis && !c.checkingAccount ? 'First film free' : 'Generate video')}</Vai>}
        <GoogleNoTopo c={c} />
      </div>
      {roteiro && !c.visitor && <div className="fa-suave">{c.temFilmeGratis && <p data-testid="studio-free-film-line">{LINHA_DO_FILME_GRATIS}</p>}{aviso.option}</div>}
      {roteiro && <ul className="fa-confianca" id="fa-confianca" aria-label={t('Before you generate')}>{confianca.map(f => <li key={f}>{t(f)}</li>)}</ul>}
      {!c.visitor && <LugarDoAviso />}
    </section>
    {!roteiro && <nav className="fa-cenas" aria-label={t('Try one')}>
      {CENAS.map(x => <button key={x.nome} type="button" aria-pressed={x === cena} data-cx-exemplo={x.nome} aria-label={t(x.frase)} onClick={() => abrirCena(x.nome)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={miniZero(x.nome)} alt="" />
      </button>)}
      <button type="button" className="fa-mais-ideias" aria-haspopup="dialog" aria-expanded={ideias} onClick={() => setIdeias(true)}>{t('More ideas')}</button>
    </nav>}
    {ideias && <Ideias titulo={t('More ideas')} fechar={() => setIdeias(false)}>
      <div className="fa-prontas" role="group" aria-label={t('Quick ideas')} data-cx-ideias="">{IDEIAS_DE_UM_TOQUE.map((i, n) => <button key={i.id} type="button" data-cx-ideia={i.id} onClick={() => usarIdeia(i, n + 1)}>{t(i.titulo)}</button>)}</div>
      <div className="fa-grade">{exemplos.map(e => <button key={e.id} type="button" data-cx-exemplo={e.id} aria-label={`${t('Use idea')} · ${t(e.title)}`} onClick={() => usarExemplo(e)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={e.poster} alt="" loading="lazy" /><span>{t(e.title)}</span>
      </button>)}</div>
    </Ideias>}
  </Palco>
}

/** A gaveta das ideias prontas: escolher só preenche o texto. */
export function Ideias({ titulo, fechar, children }: { titulo: string; fechar: () => void; children: React.ReactNode }) {
  const t = useFluxoCopy()
  const caixa = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = caixa.current; if (d && !d.open) d.showModal() }, [])
  return <dialog ref={caixa} className="fa-gaveta" aria-label={titulo} onClose={fechar} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
    <div><header><h2>{titulo}</h2><button type="button" aria-label={t('Close')} onClick={() => caixa.current?.close()}>×</button></header>{children}</div>
  </dialog>
}
