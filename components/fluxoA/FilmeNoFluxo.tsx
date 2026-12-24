'use client'

import { isValidElement, useEffect, useRef, useState } from 'react'
import { mesmaIdeia, useFluxoCopy, useIdeiaDoExemplo } from './useFluxoCopy'
import type { CaixaNaMoldura } from '@/components/studio/StudioSimples'
import { useFilmReadyPermission } from '@/components/video/FilmReadyNotice1112'
import { useFilmAdvanced } from '@/components/create/FilmAdvancedSettings'
import GoogleNoTopo from '@/components/create/GoogleNoTopo'
import { ATIVACAO_EVENTO_AVANCADO, ATIVACAO_EVENTO_CHIP, ATIVACAO_EVENTO_ORIGEM, chipsDoFilme, type OrigemDoTexto } from '@/components/create/CaixaNovaDoFilme'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { CREATE_EVENTS, FILM_IDEA_MAX_CHARS } from '@/lib/create/tabs'
import { CAIXA_NOVA_CONFIANCA, CAIXA_NOVA_CONFIANCA_GRATIS, CAIXA_NOVA_PLACEHOLDER } from '@/lib/create/caixaNovaTexto'
import { publicStandardShortFilmLabel } from '@/lib/create/publicFilmControls1112'
import type { FilmReference } from '@/lib/create/filmReference'
import { LINHA_DO_FILME_GRATIS } from '@/lib/growth/filmeGratisNaCaixa'
import { MOTOR_PADRAO } from '@/lib/create/motorOpcional'
import { miniZero } from '@/lib/home/homeZeroCenas'
import { Ajustes, CaixaDaIdeia, Cartas, Fundo, LugarDoAviso, Palco, Topo, Vai, frasesDoTexto, tamanhoDoTexto, useAlturaDoCampo, type Ajuste } from './Palco'
import { cartasDoTexto, cenaNaCarta, cenaPorId, cenasDe, filmeDaCena, luzDaCena } from './cenas'
import { guardarCena } from './luz'
import { useCelular } from './useCelular'
import Ideias from './Ideias'
import { IDEIAS_DE_FILME, capaDaIdeia, trechoDaIdeia } from './ideiasProntas'
import { useAccountActor } from '@/components/AccountActorContext'
import { precoDoGenerate } from '@/lib/create/filmNaMoldura'
import { IDEIA_MAX } from '@/lib/create/diretor'
import type { NarrationLanguage } from '@/lib/textLanguage'
import Diretor from './Diretor'
import { esquecerVolta, lerDiretor, marcarVolta, voltaDoCadastro } from './diretorGuardado'

const CENAS = cenasDe('film')
/** A cena da abertura e a ideia pronta que este texto é, se for uma das nossas. */
const cenaDoTexto = (texto: string) => CENAS.find(x => mesmaIdeia(x.frase, texto))
const prontaDoTexto = (texto: string) => IDEIAS_DE_FILME.find(x => mesmaIdeia(x.frase, texto))?.id ?? null
const ESTILOS: Record<string, string> = { photoreal: 'Realistic', animated3d: 'Cartoon', anime: 'Anime' }
const propDoSeletor = (no: unknown, nome: string): unknown => isValidElement(no) ? (no.props as Record<string, unknown>)[nome] : undefined

/** Idea e Script do Film. O estado, as recusas, o preço e o pedido continuam sendo do StudioSimples. */
export default function FilmeNoFluxo({ c, preco, reference, comDiretor = false }: { /** A segunda porta, decidida no servidor. */ comDiretor?: boolean; c: CaixaNaMoldura; preco: number | null; showRecreate: boolean; showClip: boolean; reference?: FilmReference }) {
  const t = useFluxoCopy(), ideiaDe = useIdeiaDoExemplo()
  const celular = useCelular()
  const advanced = useFilmAdvanced(c)
  const aviso = useFilmReadyPermission()
  const [etapa, setEtapa] = useState<'idea' | 'script'>(c.texto.trim() ? 'script' : 'idea')
  const [cenaId, setCenaId] = useState((cenaDoTexto(c.texto) ?? cenaPorId(reference?.id) ?? CENAS[0]).nome)
  const [ideias, setIdeias] = useState(false)
  const cena = cenaPorId(cenaId) ?? CENAS[0]
  const temTexto = c.texto.trim().length > 0
  const [falta, setFalta] = useState(false)
  /** A ideia pronta que a pessoa escolheu: o filme dela abre o roteiro, até outra cena ou um texto novo. */
  const [pronta, setPronta] = useState<string | null>(() => prontaDoTexto(c.texto))
  /** O texto nasceu da ideia desta cena: ela abre o roteiro. Texto da pessoa segue com o exemplo. */
  const [daCena, setDaCena] = useState(() => Boolean(cenaDoTexto(c.texto) ?? cenaPorId(reference?.id)))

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
    // A carta da frente é a cena da ideia escolhida, venha ela daqui ou de fora. Editar a ideia mantém a cena.
    const nossa = cenaDoTexto(c.texto), outra = prontaDoTexto(c.texto)
    if (nossa) setCenaId(nossa.nome)
    if (nossa || outra || deFora) { setDaCena(Boolean(nossa)); setPronta(outra) }
  }, [c.texto])
  const chegou = useRef(reference?.id)
  useEffect(() => { if (reference?.id && reference.id !== chegou.current) { chegou.current = reference.id; const nova = cenaPorId(reference.id); if (nova) { setCenaId(nova.nome); setDaCena(true) } } }, [reference?.id])

  function escrever(v: string) {
    if (!v.trim()) { origem.current = null; editado.current = false }
    else if (origem.current === null || ultimoTexto.current !== c.texto) { origem.current = ultimoTexto.current !== c.texto && c.texto.trim() ? 'pre_preenchido' : 'digitado'; editado.current = origem.current !== 'digitado' }
    else if (origem.current !== 'digitado') editado.current = true
    ultimoTexto.current = v
    setFalta(false)
    if (!v.trim()) { setPronta(null); setDaCena(false) }
    c.escrever(v)
  }
  function preencher(texto: string, de: OrigemDoTexto) {
    const v = texto.slice(0, FILM_IDEA_MAX_CHARS)
    origem.current = de; editado.current = false; ultimoTexto.current = v
    c.escrever(v)
    setFalta(false)
    setIdeias(false)
  }
  function usarIdeia(id: string, frase: string, posicao: number) {
    preencher(ideiaDe(frase), 'chip')
    setPronta(id)
    void trackEvent(ATIVACAO_EVENTO_CHIP, { idea: id, position: posicao, free_mode: modoGratis })
    seguir()
  }
  function abrirCena(nome: string) {
    const nova = cenaPorId(nome)
    if (!nova) return
    // A ideia da cena só entra se o campo está vazio ou guarda outra ideia nossa, sem mudança.
    const troca = !temTexto || Boolean(cenaDoTexto(c.texto) ?? prontaDoTexto(c.texto))
    setCenaId(nome)
    setPronta(null)
    setDaCena(troca)
    if (troca) preencher(ideiaDe(nova.frase), 'exemplo')
    void trackClosedEvent(CREATE_EVENTS.exampleClicked, { tab: 'film', example: nome, box: 'caixa_nova' })
  }
  function seguir() {
    setFalta(false)
    setEtapa('script')
    window.scrollTo?.(0, 0)
    window.requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-testid="studio-simple-generate"]')?.focus({ preventScroll: true }))
  }
  /** O botão está sempre aceso: sem texto, ele leva à caixa e diz o que falta. */
  function pedir(texto: string) {
    if (texto.trim()) { seguir(); return }
    setFalta(true)
    c.caixa.current?.focus()
  }
  // O diretor: a segunda porta. Só prepara o roteiro; o pedido e o débito são os do botão de sempre (c.gerar).
  const dono = useAccountActor()
  const [diretor, setDiretor] = useState<string | null>(null)
  const [recusada, setLonga] = useState(false), longa = recusada && c.texto.trim().length > IDEIA_MAX
  const antes = useRef<{ lingua: string; literal: boolean } | null>(null)
  const [pedido, setPedido] = useState<{ roteiro: string; lingua: NarrationLanguage } | null>(null)
  const diretorGratis = useRef(false)
  if (!c.palavraPorPalavra) diretorGratis.current = Boolean(c.firstFilmFree)
  function abrirDiretor(linha = c.texto.trim()) {
    if (!linha) { setFalta(true); c.caixa.current?.focus(); return }
    if (linha.length > IDEIA_MAX) { setLonga(true); c.caixa.current?.focus(); return }
    void trackEvent('director_door_clicked', { visitor: Boolean(c.visitor), chars: linha.length })
    // Visitante: o mesmo cadastro do Generate, com o rascunho de sempre. A marca só diz para onde voltar.
    if (c.visitor) { marcarVolta(linha); c.gerar(); return }
    esquecerVolta()
    antes.current = { lingua: c.lingua, literal: c.palavraPorPalavra }
    if (c.palavraPorPalavra) c.setPalavraPorPalavra(false)
    if (linha !== c.texto.trim()) { ultimoTexto.current = linha; c.escrever(linha) }
    const deAntes = lerDiretor(dono, linha)
    if (deAntes) { if (c.opcoesDuracao.includes(deAntes.duracao)) c.setDuracao(deAntes.duracao); c.setLingua(deAntes.lingua) }
    if (voz === 'Characters talk') (propDoSeletor(c.filmVoicePicker, 'onSelect') as ((v: string) => void) | undefined)?.('narrator')
    setDiretor(linha)
  }
  function devolver(texto: string) {
    ultimoTexto.current = texto
    c.escrever(texto)
    if (antes.current) { c.setLingua(antes.current.lingua); c.setPalavraPorPalavra(antes.current.literal) }
  }
  function fecharDiretor() {
    if (diretor !== null) devolver(diretor)
    setPedido(null); setDiretor(null); setEtapa('idea')
    window.requestAnimationFrame(() => c.caixa.current?.focus({ preventScroll: true }))
  }
  function filmarDiretor(roteiro: string, lingua: NarrationLanguage) {
    aviso.requestOnGenerate()
    ultimoTexto.current = roteiro
    c.escrever(roteiro); c.setPalavraPorPalavra(true); c.setLingua(lingua)
    setPedido({ roteiro, lingua })
  }
  // O pedido só sai quando a caixa já tem o roteiro, palavra por palavra, na língua certa.
  useEffect(() => {
    if (!pedido || c.texto !== pedido.roteiro || !c.palavraPorPalavra || c.lingua !== pedido.lingua) return
    setPedido(null)
    c.gerar()
  })
  // Quem entrou na conta pela porta do diretor volta a ele, com a mesma linha.
  useEffect(() => { if (comDiretor && !c.visitor && dono && diretor === null && voltaDoCadastro(c.texto)) abrirDiretor() }, [c.texto, c.visitor, dono])
  const [guardada, setGuardada] = useState<string | null>(null)
  useEffect(() => { setGuardada(c.visitor ? null : lerDiretor(dono)?.ideia ?? null) }, [c.visitor, dono, diretor])
  const emAndamento = guardada !== null && (!temTexto || guardada === c.texto.trim()) ? guardada : undefined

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
  const primeira = pronta ? { imagem: capaDaIdeia(pronta), video: trechoDaIdeia(pronta) } : daCena && temTexto ? cenaNaCarta(cena) : reference && temTexto ? { imagem: reference.poster, video: reference.src } : undefined

  const campo = <textarea id="cx-ideia" ref={c.caixa} className="fa-texto" data-testid="caixa-nova-idea" data-tam={roteiro ? tamanhoDoTexto(c.texto) : undefined} rows={roteiro ? 1 : 3} dir="auto"
    value={c.texto} aria-label={t('Your idea')} placeholder={t(CAIXA_NOVA_PLACEHOLDER)}
    onChange={e => escrever(e.target.value)}
    onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && temTexto && !c.checkingAccount) { e.preventDefault(); if (roteiro) gerar(); else seguir() } }} />

  if (diretor !== null) return <Diretor c={c} ideia={diretor} dono={dono} luz={luzDaCena(cena.nome)} voltar={fecharDiretor} filmar={filmarDiretor}
    gratis={diretorGratis.current && c.duracao === 15 && c.motor === MOTOR_PADRAO}
    custo={c.checkingAccount ? null : precoDoGenerate({ motor: c.motor, duracao: c.duracao, contaPaga: true, palavraPorPalavra: false, texto: '', opcoesDuracao: c.opcoesDuracao, kling4: c.kling4 })}
    ajustesDaHistoria={[{ ...chip('duracao'), naLinha: true }, { ...chip('narracao'), naLinha: true }, { ...chip('motor'), naLinha: true }]}
    ajustesDasCenas={[...seletorDeEstilo.map(a => ({ ...a, naLinha: true })), { ...chip('formato'), naLinha: true }]} />

  return <Palco tela={etapa} luz={luzDaCena(cena.nome)} fundo={<Fundo filme={filmeDaCena(cena, celular)} apagado={roteiro} />}
    dados={{ 'data-create-shell': 'film', 'data-caixa-nova-tela': '' }}>
    <Topo produto="film" passo={roteiro ? 'Script' : 'Idea'} voltar={{ Idea: voltarAIdeia }} visitante={c.visitor} />
    {roteiro && <Cartas rotulo={t('Scene')} cartas={cartasDoTexto(frases, [...(daCena && !pronta ? [] : [cena]), ...CENAS.filter(x => x !== cena)], primeira)} legenda={t('Example images. Your film gets its own.')} />}
    <section className="fa-coluna" aria-labelledby="fa-titulo">
      <h1 id="fa-titulo" className={roteiro ? 'fa-leitor' : 'fa-pergunta'}>{t(roteiro ? 'Your script' : titulo)}</h1>
      {roteiro ? campo : <CaixaDaIdeia campo={c.caixa} falta={falta} pe={<>
        <button type="button" className="fa-mais-ideias" aria-haspopup="dialog" aria-expanded={ideias} onClick={() => setIdeias(true)}>{t('More ideas')}</button>
        <Vai data-testid="fluxo-ideia-segue" onClick={() => pedir(c.caixa.current?.value ?? c.texto)}>{t(gratis && !c.checkingAccount ? 'First film free' : 'Generate video')}</Vai>
      </>}>{campo}</CaixaDaIdeia>}
      {!roteiro && comDiretor && <div className="di-porta">
        <button type="button" className="fa-vidro" data-testid="diretor-porta" onClick={() => abrirDiretor(emAndamento)}>{t(emAndamento ? 'Back to your story' : 'Build it with a director')}</button>
        <p role={longa ? 'alert' : undefined}>{t(longa ? 'The director works from one line. Shorten your idea to a few sentences.' : 'One line becomes a story, then scenes you can change.')}</p>
      </div>}
      {longe && <p className="fa-suave" aria-live="polite">{c.texto.trim().length} / {c.limiteMax}</p>}
      {c.aviso && <p className="fa-aviso" role="alert">{c.aviso}</p>}
      {c.dica && <p className="fa-suave" role="status" data-roteiro-dica="">{c.dica}</p>}
      {roteiro && <>
        {modoGratis && !c.firstFilmFree && !c.checkingAccount && !c.aviso && <p className="fa-suave" role="status" data-cx-gratis-aviso="">{t('This idea asks for a longer film, so it uses credits. Your free film is 15 s.')}</p>}
        <Ajustes ajustes={ajustes} extra={modoGratis ? undefined : advanced.panel} aoAbrirMais={() => { setUsouAjustes(true); advanced.open() }}
          antes={modoGratis ? <button type="button" data-cx-avancado="" onClick={() => { setAvancado(true); void trackEvent(ATIVACAO_EVENTO_AVANCADO, { has_text: temTexto }) }}>{t(`${c.duracao} s`)} · {t('Advanced options')}</button> : undefined} />
        {oferta && <p className="fa-suave" data-standard-film-15s="">{oferta}.</p>}
      </>}
      <div className="fa-acoes">
        {roteiro && <Vai data-testid="studio-simple-generate" onClick={gerar} disabled={!temTexto || advanced.blocked || c.checkingAccount} aria-describedby="fa-confianca" custo={custo}>{t(gratis ? 'First film free' : c.checkingAccount ? 'Checking credits…' : 'Generate video')}</Vai>}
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
    </nav>}
    {ideias && <Ideias fechar={() => setIdeias(false)} cartas={IDEIAS_DE_FILME.map((i, n) => ({ id: i.id, texto: t(i.frase), filme: i.id, dados: { 'data-cx-ideia': i.id }, usar: () => usarIdeia(i.id, i.frase, n + 1) }))} />}
  </Palco>
}
