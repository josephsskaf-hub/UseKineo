'use client'

import { useMensagem } from '@/components/Maestro2912'

import { MESMA_IDEIA_AVISO } from '@/lib/growth/segundaIdeia2812'
import { isValidElement, useEffect, useRef, useState, type ClipboardEvent } from 'react'
import { useEarlyIdea } from '@/lib/create/useEarlyIdea'
import { useAccountActor } from '@/components/AccountActorContext'
import { ideiaDaAba } from '@/lib/create/ideiaDaAba2512'
import { comNumeros, mesmaIdeia, useFluxoCopy, useIdeiaDoExemplo } from './useFluxoCopy'
import type { CaixaNaMoldura } from '@/components/studio/StudioSimples'
import { useFilmReadyPermission } from '@/components/video/FilmReadyNotice1112'
import { useFilmAdvanced } from '@/components/create/FilmAdvancedSettings'
import GoogleNoTopo, { destinoDoGoogleNoTopo } from '@/components/create/GoogleNoTopo'
import { pendingHomeFilm, tagGuestEditor } from '@/lib/create/publicEditor'
import { ATIVACAO_EVENTO_AVANCADO, ATIVACAO_EVENTO_CHIP, ATIVACAO_EVENTO_ORIGEM, chipsDoFilme, registrarExemplo, type OrigemDoTexto } from '@/components/create/CaixaNovaDoFilme'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { CREATE_EVENTS, FILM_IDEA_MAX_CHARS } from '@/lib/create/tabs'
import { CAIXA_NOVA_CONFIANCA, CAIXA_NOVA_CONFIANCA_GRATIS, CAIXA_NOVA_PLACEHOLDER } from '@/lib/create/caixaNovaTexto'
import { publicStandardShortFilmLabel } from '@/lib/create/publicFilmControls1112'
import type { FilmReference } from '@/lib/create/filmReference'
import { LINHA_DO_FILME_GRATIS } from '@/lib/growth/filmeGratisNaCaixa'
import { MOTOR_PADRAO, ROTULO_PADRAO, custoNoBotao, duracoesDoMotor, durationOnSwitch, kling4AoVivo } from '@/lib/create/motorOpcional'
import { engineDisplayName } from '@/lib/enginePlanGate'
import { useRegraDaConta } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { KLING4_PAID_COPY } from '@/lib/kling4PaidPresentation'
import { useHistorias } from '@/lib/create/historiasDoStudio2412'
import { STUDIO_VIVO_2412 } from '@/lib/create/studioVivo2412'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'
import { colarPorCima2512 } from '@/lib/create/colarPorCima2512'
import { capaZero, miniZero } from '@/lib/home/homeZeroCenas'
import { Ajustes, CaixaDaIdeia, Cartas, CartaDoExemplo, Fundo, LugarDoAviso, Palco, Topo, Vai, frasesDoTexto, tamanhoDoTexto, useAlturaDoCampo, type Ajuste } from './Palco'
import { PERGUNTAS, cartasDoTexto, cenaNaCarta, cenaPorId, cenasDe, filmeDaCena, luzDaCena } from './cenas'
import { guardarCena } from './luz'
import { useCelular } from './useCelular'
import { Ideias, OfertaDaTemporada } from './DepoisDoToque'
import PedidoParado from './PedidoParado'
import LinhaDeJaneiro from '@/components/growth/LinhaDeJaneiro'
import FilmeEmAndamento from './FilmeEmAndamento'
import { EtiquetaDoProximo, HistoriasDaPessoa, LUZ_DO_STUDIO, TiposDeFilme, cartasDoStudio } from './StudioVivo'
import { IDEIAS_DE_FILME, capaDaIdeia, trechoDaIdeia } from './ideiasProntas'

const CENAS = cenasDe('film')
/** A cena da abertura e a ideia pronta que este texto é, se for uma das nossas. */
const TODAS_AS_CENAS = [...CENAS, ...cenasDe('cartoon'), ...PERGUNTAS]
const cenaDoTexto = (texto: string) => TODAS_AS_CENAS.find(x => mesmaIdeia(x.frase, texto))
const prontaDoTexto = (texto: string) => IDEIAS_DE_FILME.find(x => mesmaIdeia(x.frase, texto))?.id ?? null
const ESTILOS: Record<string, string> = { photoreal: 'Realistic', animated3d: 'Cartoon', anime: 'Anime' }
const propDoSeletor = (no: unknown, nome: string): unknown => isValidElement(no) ? (no.props as Record<string, unknown>)[nome] : undefined

/** STUDIO-VIVO-2412: tudo em uma tela. Em 'off', Idea e Script seguem como duas etapas. */
const VIVO = STUDIO_VIVO_2412 === 'public'

/** A tela do Film. O estado, as recusas, o preço e o pedido continuam sendo do StudioSimples. */
export default function FilmeNoFluxo({ c, preco, reference }: { c: CaixaNaMoldura; preco: number | null; showRecreate: boolean; showClip: boolean; reference?: FilmReference }) {
  const t = useFluxoCopy(), ideiaDe = useIdeiaDoExemplo()
  const regra = useRegraDaConta() // KINEO-CREDITO-POR-SEGUNDO-2612
  const celular = useCelular()
  const advanced = useFilmAdvanced(c)
  const aviso = useFilmReadyPermission()
  const [etapa, setEtapa] = useState<'idea' | 'script'>(c.texto.trim() ? 'script' : 'idea')
  const [cenaId, setCenaId] = useState((cenaDoTexto(c.texto) ?? cenaPorId(reference?.id) ?? CENAS[0]).nome)
  const [ideias, setIdeias] = useState(false)
  useEffect(() => Ideias?.preparar?.(() => setIdeias(true)), [])
  const cena = cenaPorId(cenaId) ?? CENAS[0]
  const temTexto = c.texto.trim().length > 0
  const [falta, setFalta] = useState(false)
  const [erroLogin, setErroLogin] = useState(false)
  function entrar(e: React.MouseEvent<HTMLAnchorElement>) {
    // Já avisou que não consegue guardar o texto: o segundo toque entra assim mesmo, em vez de prender a pessoa.
    if (!temTexto || erroLogin || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    try {
      // O mesmo vínculo da home exige que a conta tenha concluído este login.
      const salvo = c.signupFilmDraft?.()
      if (!salvo) throw new Error()
      const redirect = destinoDoGoogleNoTopo({ ...c, signupFilmDraft: () => ({ ...salvo, fromHome: true }) }, localStorage)
      const id = new URLSearchParams(redirect.split('?')[1]).get('draft')
      if (!id || !pendingHomeFilm(id)) throw new Error()
      tagGuestEditor('film', id)
      window.location.assign('/login?' + new URLSearchParams({ redirect }))
    } catch { setErroLogin(true) }
  }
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

  const veioDeExemplo = useRef(reference?.fromExample)
  const [isChatGpt, setIsChatGpt] = useState(false)
  // LINK-EDITOR-2912 · o link do assistente já traz o roteiro na caixa: o título não pede para colar.
  const [roteiroNoLink, setRoteiroNoLink] = useState(false)
  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location?.search ?? '')
      const pelaUrl = p.get('source')?.toLowerCase() === 'chatgpt' || p.get('from')?.toLowerCase() === 'chatgpt' || p.get('chatgpt') === '1' ||
        (!veioDeExemplo.current && p.get('utm_source')?.toLowerCase().includes('chatgpt')) || Boolean(p.get('chatgpt_quickstart'))
      let peloCadastro = false
      try { peloCadastro = !c.visitor && (sessionStorage.getItem('kineo_signup_source') === 'chatgpt' || sessionStorage.getItem('kineo_first_touch_chatgpt') === '1') } catch { /* sem storage, vale a URL */ }
      if (pelaUrl || peloCadastro) setIsChatGpt(true)
      if (/^kineo_(?:gpt_store|assistant_link|paste_page|claude_connector|chatgpt_plugin)$/.test(p.get('intent_campaign') ?? '') && (p.has('draft') || p.has('prompt'))) setRoteiroNoLink(true)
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
    if (erroLogin) setErroLogin(false)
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
  /** COLAR-POR-CIMA-2512 — o texto colado entra no lugar da nossa ideia, e a cena dela sai da frente. */
  const nossaIdeia = !c.proximo?.intacto && !editado.current && ultimoTexto.current === c.texto &&
    (c.initialSample || origem.current === 'exemplo' || origem.current === 'chip')
  function colar(e: ClipboardEvent<HTMLTextAreaElement>) {
    // The ready episode is never selected by a tap, but pasting still replaces it.
    if (!nossaIdeia && !c.proximo?.intacto) return
    const f = e.currentTarget
    if (f && f.selectionStart !== f.selectionEnd && f.selectionEnd - f.selectionStart < f.value.length) return
    const v = colarPorCima2512(Boolean(c.proximo?.intacto || (cenaDoTexto(c.texto) ?? prontaDoTexto(c.texto))), e.clipboardData?.getData('text/plain'))
    if (v === null) return
    e.preventDefault()
    origem.current = null; ultimoTexto.current = c.texto
    setPronta(null); setDaCena(false)
    escrever(v)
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
  /** Uma cena da abertura escolhida em More ideas: como as outras ideias, a frase dela entra na caixa. */
  function usarCena(nome: string, frase: string) {
    setCenaId(nome)
    setPronta(null)
    setDaCena(true)
    preencher(ideiaDe(frase), 'exemplo')
    void trackClosedEvent(CREATE_EVENTS.exampleClicked, { tab: 'film', example: nome, box: 'caixa_nova' })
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
    if (VIVO) { window.requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-testid="studio-simple-generate"]')?.focus()); return }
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
  function voltarAIdeia() {
    setEtapa('idea')
    window.requestAnimationFrame(() => c.caixa.current?.focus({ preventScroll: true }))
  }
  function gerar() {
    if (temTexto && !c.checkingAccount && !advanced.blocked) {
      if (!c.visitor) aviso.requestOnGenerate()
      if (ultimoTexto.current !== c.texto) { origem.current = 'pre_preenchido'; editado.current = false; ultimoTexto.current = c.texto }
      const base = origem.current ?? 'digitado'
      void trackEvent(ATIVACAO_EVENTO_ORIGEM, { ...(c.pronto && VIVO ? { episode_ready: true } : {}), origin: editado.current && base !== 'digitado' ? `${base}_editado` : base, free_mode: modoGratis, first_film_free: Boolean(c.firstFilmFree), visitor: Boolean(c.visitor), chars: c.texto.trim().length })
    }
    advanced.generate()
  }

  /** Na tela única um clique gera. */
  function gerarOuDizer() {
    if (advanced.blocked || c.checkingAccount) return
    if (temTexto) gerar()
    else { setFalta(true); c.caixa.current?.focus() }
  }
  /** Texto escrito sobre o exemplo antes da hidratação. */
  const actor = useAccountActor()
  const [comRascunho] = useState(() => c.initialSample && actor !== undefined && !!ideiaDaAba(actor, c.texto))
  useEarlyIdea(c.caixa, c.initialSample && nossaIdeia && !comRascunho ? c.texto : undefined, text => {
    origem.current = null
    escrever(text)
  })
  useEffect(() => { const noCampo = c.caixa.current?.value ?? ''; if (!c.texto && noCampo.trim()) escrever(noCampo) }, []) // eslint-disable-line react-hooks/exhaustive-deps -- só ao acordar

  const historias = useHistorias(VIVO && !c.visitor)
  useMensagem('dinheiro', !!c.avisoDeVolta)
  const destacar = useMensagem('episodio', !!(VIVO && c.pronto || c.proximo || c.origem?.episodioDe || c.origem?.serieDe))
  const pronto = destacar && VIVO ? c.pronto : undefined
  const [capaFalhou, setCapaFalhou] = useState<string | null>(null)
  const [aberto, setAberto] = useState<string | null>(null)
  const resumo = pronto && aberto !== pronto.video_id
  const visto = useRef<string>()
  const ultimoRetorno = useRef(0)
  const focarTexto = useRef(false)
  function contar(nome: string) {
    if (!pronto) return
    const { video_id, numero, via } = pronto
    void trackClosedEvent(nome, { video_id, numero, via })
  }
  useEffect(() => {
    if (!pronto) { setAberto(null); return }
    const id = [pronto.video_id, pronto.numero, pronto.via].join('/')
    if (visto.current === id) return
    visto.current = id
    contar(CREATE_EVENTS.episodeReadyShown)
  }, [pronto])
  function voltarNaCaixa() {
    const botao = document.querySelector<HTMLButtonElement>('[data-testid="studio-simple-generate"]')
    botao?.closest('.fa-caixa')?.scrollIntoView({ block: 'center' })
    botao?.focus({ preventScroll: true })
    const agora = Date.now()
    if (agora - ultimoRetorno.current > 750) contar(CREATE_EVENTS.episodeCardReturned)
    ultimoRetorno.current = agora
  }

  const roteiro = !VIVO && etapa === 'script'
  useAlturaDoCampo(c.caixa, c.texto, etapa, resumo)
  useEffect(() => {
    if (!resumo && focarTexto.current) {
      focarTexto.current = false
      c.caixa.current?.focus()
    }
  }, [resumo, c.caixa])

  const chips = chipsDoFilme(c, advanced, t)
  const chip = (id: string) => chips.find(x => x.id === id)!
  const usa = (a: Ajuste): Ajuste => ({ ...a, aoAbrir: () => { setUsouAjustes(true); a.aoAbrir?.() } })
  const voz = propDoSeletor(c.filmVoicePicker, 'value') === 'characters' ? 'Characters talk' : 'Narrator'
  const estilo = String(propDoSeletor(c.filmStylePicker, 'look') ?? '')
  const seletorDeVoz: Ajuste[] = c.filmVoicePicker ? [{ id: 'voz', nome: 'Voice', valor: t(voz), menu: () => c.filmVoicePicker, naLinha: true }] : []
  // Na tela única, Film e Cartoon são as cartas do topo; o Anime segue em Film style, dentro de More.
  const estiloNasCartas = VIVO && modoGratis && estilo !== 'anime'
  const seletorDeEstilo: Ajuste[] = c.filmStylePicker && !estiloNasCartas ? [{ id: 'estilo', nome: 'Film style', valor: t(ESTILOS[estilo] ?? 'Film style'), menu: () => c.filmStylePicker, naLinha: modoGratis }] : []
  // KINEO-HD1080-2412 — a imagem em 1080p, pelo dobro dos créditos. Com foto de pessoa no filme ela não se aplica.
  const hd = c.hd1080, hdCabe = Boolean(hd?.cabe) && !advanced.starActive, hdLigado = Boolean(hd?.ligado) && hdCabe
  // QUALIDADE-NUMA-FERRAMENTA-2512 [dono 25/12: "aqui também não está nem dando para mudar de motor, né? (…) Nem dá para ver mais o motor"] — motor e imagem
  // numa escolha só, na linha, com os créditos de cada um. O número é o mesmo do botão: custoNoBotao (motor) e hd.preco (1080p).
  const duracaoCom = (motor: string) => durationOnSwitch(c.duracao, duracoesDoMotor(motor, kling4AoVivo(c.kling4)))
  const linhaDoMotor = (motor: string, dica: string) => {
    const segundos = duracaoCom(motor), creditos = custoNoBotao(motor, segundos, c.kling4, regra)
    return <small key={creditos + '/' + segundos}>{t(dica)}{creditos === null ? '' : ' · ' + comNumeros(t, creditos + ' credits')}{segundos === c.duracao ? '' : ' · ' + comNumeros(t, segundos + ' s')}</small>
  }
  const seletorDeQualidade: Ajuste[] = [{ id: 'qualidade', nome: 'Quality', valor: c.motor !== MOTOR_PADRAO ? engineDisplayName(c.motor) : hdLigado ? '1080p picture' : ROTULO_PADRAO, naLinha: true, aoAbrir: c.abrirMotores,
    menu: f => <div className="cx-pilha" data-create-engine="">
      <div className="cx-lista" role="group" aria-label={t('Quality')}>
        <button type="button" className="cx-opcao cx-opcao-larga" aria-pressed={c.motor === MOTOR_PADRAO && !hdLigado} data-studio-engine={MOTOR_PADRAO} onClick={() => { hd?.escolher(false); c.escolherMotor(MOTOR_PADRAO); f() }}>{t(ROTULO_PADRAO)}{linhaDoMotor(MOTOR_PADRAO, 'Start here for a narrated story')}</button>
        {hd && <button type="button" className="cx-opcao cx-opcao-larga" aria-pressed={hdLigado} disabled={!hdCabe} data-studio-hd="1080" onClick={() => { c.escolherMotor(MOTOR_PADRAO); hd.escolher(true); f() }}>{t('1080p picture')}<small>{hdCabe ? t('Sharper scenes') + ' · ' + comNumeros(t, hd.preco + ' credits') : t(hd.cabe ? 'Not available with a photo of a person.' : 'For narrated films of 30 to 60 s, vertical or wide.')}</small></button>}
        {c.motores?.map(o => o.estado === 'livre'
          ? <button key={o.key} type="button" className="cx-opcao cx-opcao-larga" aria-pressed={c.motor === o.key} data-studio-engine={o.key} onClick={() => { c.escolherMotor(o.key); f() }}>{o.nome}{linhaDoMotor(o.key, 'Vertical film with narration')}</button>
          : o.estado === 'trancado'
            ? <a key={o.key} className="cx-opcao cx-opcao-larga cx-trancado" href={o.href} data-studio-engine-locked={o.key}>{o.nome}<small>{t(o.aviso)}</small></a>
            : <button key={o.key} type="button" className="cx-opcao cx-opcao-larga" disabled data-studio-engine-paused={o.key}>{o.nome}<small>{t(o.aviso)}</small></button>)}
      </div>
      {c.motoresEstado === 'lendo' && <p className="cx-nota-menu" role="status">{t('Checking available engines…')}</p>}
      {c.motoresEstado === 'falhou' && !c.motores?.length && <>
        <p className="cx-nota-menu" role="status">{t('Only Standard is available right now.')}</p>
        {!c.visitor && <button type="button" className="cx-opcao" onClick={c.abrirMotores}>{t('Retry')}</button>}
      </>}
      {c.motor === 'hollywood' && kling4AoVivo(c.kling4) && <p className="cx-nota-menu" data-kling4-film-limits="">{t(KLING4_PAID_COPY.limits)}</p>}
    </div> }]
  const ajustes: Ajuste[] = modoGratis ? [...seletorDeVoz, ...seletorDeEstilo] : [
    usa({ ...chip('duracao'), naLinha: true }),
    ...seletorDeVoz,
    usa({ ...chip('narracao'), naLinha: true }),
    ...seletorDeEstilo,
    ...seletorDeQualidade.map(usa),
    usa(chip('formato')),
  ]

  const gratis = Boolean(c.firstFilmFree) && !advanced.surcharge
  const oferta = c.motor === MOTOR_PADRAO && !c.temFilmeGratis && !c.firstFilmFree && !c.checkingAccount && !advanced.starActive && !advanced.blocked ? publicStandardShortFilmLabel(c.duracao, c.formato) : null
  const custo = c.checkingAccount || gratis || preco === null ? null : hdLigado && hd ? hd.preco : preco + advanced.surcharge
  const confianca = c.firstFilmFree && !c.checkingAccount && !advanced.blocked && !advanced.surcharge ? CAIXA_NOVA_CONFIANCA_GRATIS : CAIXA_NOVA_CONFIANCA
  const titulo = roteiroNoLink && c.texto.trim() ? 'Your script is ready' : isChatGpt ? (c.firstFilmFree ? 'Paste your ChatGPT script — your first 15s film is free' : 'Paste your ChatGPT script') : 'What do you want to make?'
  const longe = c.texto.length > c.limiteMax * .8
  // O cartão de continuação é texto nosso: aparece na língua da tela. O episódio escrito fica na língua do filme.
  const nomeDoPronto = pronto && (pronto.daCasa ? t(pronto.titulo) : pronto.titulo), ganchoDoPronto = pronto && (pronto.daCasa ? t(pronto.gancho) : pronto.gancho)
  const frases = pronto ? [ganchoDoPronto ?? ''] : VIVO ? frasesDoTexto(c.texto, 4) : roteiro ? frasesDoTexto(c.texto) : []
  // TELA-ANTIGA-SAI-2412 — o episódio abre com o filme anterior na carta da frente.
  const episodio = Boolean(c.origem?.episodioDe || c.origem?.serieDe) && !c.proximo
  const continua = episodio || Boolean(c.proximo)
  // Com a sugestão aberta, a primeira carta é o último filme da pessoa, e ela diz isso. As de trás seguem sendo exemplos.
  const primeira = continua && c.anterior ? { ...(c.proximo ? { legenda: t('From your last film.') } : {}), video: c.anterior.video, ...(c.anterior.poster ? { imagem: c.anterior.poster } : {}) } : pronta ? { imagem: capaDaIdeia(pronta), video: trechoDaIdeia(pronta) } : daCena && temTexto ? cenaNaCarta(cena) : reference && temTexto ? { imagem: reference.poster, video: reference.src } : undefined

  const texto = <textarea id="cx-ideia" hidden={resumo || undefined} ref={c.caixa} className="fa-texto" data-testid="caixa-nova-idea" data-tam={roteiro ? tamanhoDoTexto(c.texto) : undefined} data-proximo-texto={c.proximo?.intacto ? '' : undefined} rows={roteiro ? 1 : 3} dir="auto"
    value={c.texto} aria-label={t('Your idea')} placeholder={t(CAIXA_NOVA_PLACEHOLDER)}
    data-early-idea={c.initialSample ? '' : undefined} data-idea-sample={c.texto && nossaIdeia ? '' : undefined}
    onChange={e => escrever(e.target.value)} onPaste={colar}
    onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { if (VIVO) { e.preventDefault(); gerarOuDizer() } else if (temTexto && !c.checkingAccount) { e.preventDefault(); if (roteiro) gerar(); else seguir() } } }} />

  const campo = <>{texto}{pronto && <>
    {resumo && <div className="sv-resumo">
      <strong dir="auto">{nomeDoPronto}</strong>
      <p dir="auto">{ganchoDoPronto}</p>
    </div>}
    <div className="sv-editar">
      {resumo && <button type="button" aria-controls="cx-ideia" onClick={() => {
        contar(CREATE_EVENTS.episodeTextOpened)
        focarTexto.current = true
        setAberto(pronto.video_id)
      }}>{t('Read or change the text')}</button>}
      <button type="button" data-proximo-limpar="" onClick={() => {
        focarTexto.current = true
        pronto.limpar()
      }}>{t('Clear')}</button>
    </div>
  </>}{c.sairDoEpisodio && <div className="sv-editar">
    <button type="button" data-proximo-limpar="" onClick={c.sairDoEpisodio}>{t('Clear')}</button>
  </div>}</>

  const avisos = <>
    {erroLogin && <p className="fa-aviso" role="alert">{t(c.texto.length > c.limiteMax ? 'Shorten the outline to fit the editor.' : 'Your browser could not save this draft. Allow session storage and try again.')}</p>}
    {longe && <p className="fa-suave" aria-live="polite">{c.texto.trim().length} / {c.limiteMax}</p>}
    {c.aviso && <p className={'fa-aviso' + (c.aviso === t(MESMA_IDEIA_AVISO) ? ' fa-aviso-calmo' : '')} role="alert">{c.aviso}</p>}
    {c.dica && <p className="fa-suave" role="status" data-roteiro-dica="">{c.dica}</p>}
  </>
  // Trocar Film e Cartoon pode mudar a voz, e o seletor dela está fechado: o aviso aparece junto da caixa.
  const restaurarVoz = voz === 'Narrator' && propDoSeletor(c.filmVoicePicker, 'undo')
  const avisoDaVoz = VIVO ? propDoSeletor(c.filmVoicePicker, 'notice') : null
  const mudou = modoGratis && !c.firstFilmFree && !c.checkingAccount && !c.aviso && <p className="fa-suave" role="status" data-cx-gratis-aviso="">{t('This idea asks for a longer film, so it uses credits. Your free film is 15 s.')}</p>
  const opcoes = <Ajustes ajustes={ajustes} extra={modoGratis ? undefined : advanced.panel} aoAbrirMais={() => { setUsouAjustes(true); advanced.open() }}
    antes={modoGratis ? <button type="button" data-cx-avancado="" onClick={() => { setAvancado(true); void trackEvent(ATIVACAO_EVENTO_AVANCADO, { has_text: temTexto }) }}>{t(`${c.duracao} s`)} · {t('Advanced options')}</button> : undefined} />
  const linhaDaOferta = oferta && <p className="fa-suave" data-standard-film-15s="">{oferta}.</p>
  const antesDeGerar = <>
    {!c.visitor && <div className="fa-suave">{c.temFilmeGratis && <p data-testid="studio-free-film-line">{LINHA_DO_FILME_GRATIS}</p>}{aviso.option}</div>}
    {/* Ao chegar o saldo, substitua a lista inteira. Um tradutor pode ter refeito os itens enquanto a conta carregava. */}
    <ul key={confianca === CAIXA_NOVA_CONFIANCA_GRATIS ? 'free' : 'standard'} className="fa-confianca" id="fa-confianca" aria-label={t('Before you generate')}>{confianca.map(f => <li key={f}>{t(f)}</li>)}</ul>
    {c.visitor && <LinhaDeJaneiro lugar="create_film" />}
  </>
  const rotulo = t(gratis ? (c.avisoDeVolta ? 'Generate' : 'First film free')
    : c.avisoDeVolta ? 'Generate' : c.checkingAccount ? 'Checking credits…' : 'Generate video')
  const protegerTexto = temTexto && !c.proximo?.intacto && !cenaDoTexto(c.texto) && !prontaDoTexto(c.texto)
  const ideiasProntas = IDEIAS_DE_FILME.map((i, n) => ({ id: i.id, texto: t(i.frase), filme: i.id, dados: { 'data-cx-ideia': i.id }, usar: () => usarIdeia(i.id, i.frase, n + 1) }))

  // A linha só diz um número quando o botão diz o dele. Sem preço no botão (outra duração escrita no texto, palavra por palavra) ou com a foto de uma pessoa, ela fica no que é certo: o texto está salvo.
  const parado = c.parado && (custo === null || advanced.starActive || advanced.surcharge ? { faltam: null } : c.parado)

  const desenho = estilo === 'animated3d' || estilo === 'anime'
  const exemplo = VIVO && !desenho && !pronto && !continua && reference?.fromExample ? reference : undefined
  // A visita continua quando a carta sai por uma edição e volta com a mesma frase.
  const vistos = useRef(new Set<string>())
  const idExemplo = exemplo?.id
  useEffect(() => {
    if (!idExemplo) return
    function registrar() {
      if (!document.hidden && idExemplo) registrarExemplo(vistos.current, CREATE_EVENTS.exampleFilmShown, idExemplo)
    }
    registrar()
    if (document.hidden) {
      document.addEventListener('visibilitychange', registrar)
      return () => document.removeEventListener('visibilitychange', registrar)
    }
  }, [idExemplo])
  if (VIVO) {
    const deitada = c.formato === '16:9'
    const trocarEstilo = propDoSeletor(c.filmStylePicker, 'onSelect') as ((look: FilmLook) => void) | undefined
    const doEstilo = desenho ? cenasDe('cartoon') : CENAS, daVez = [...doEstilo, ...(desenho ? [] : PERGUNTAS)].find(x => x.nome === cenaId) ?? doEstilo[0]
    const cenas = [daVez, ...doEstilo.filter(x => x !== daVez)]
    // O filme anterior do episódio abre sempre; a ideia pronta e a referência, só quando o estilo é o delas.
    const capa = pronto && (c.anterior?.poster || historias.find(h => h.id === pronto.video_id)?.capa)
    const capaAnterior = capa && capa !== capaFalhou
      ? { imagem: capa, legenda: t('From your previous film.'), aoFalhar: () => setCapaFalhou(capa) } : undefined
    const abre = pronto ? capaAnterior
      : (continua && c.anterior) || (!desenho && (pronta || !daCena)) ? primeira : undefined
    const cartas = cartasDoStudio({ frases, cenas, primeira: abre, deitada, vazio: t('Your story starts here.'), quem: t(voz === 'Narrator' ? 'Narrator' : 'Character speaking') })
    if (pronto) cartas[0].quem = undefined // dir="auto" começa pelo gancho, inclusive em hebraico e árabe
    // A chegada tardia da capa troca a imagem sem remontar o baralho.
    const chaveDasCartas = pronto?.video_id ?? (abre ? primeira?.imagem ?? primeira?.video : null) ?? cenas[0].nome
    return <Palco tela="studio" luz={LUZ_DO_STUDIO} fundo={<Fundo filme={filmeDaCena(cenas[0], celular)} apagado />}
      dados={{ 'data-create-shell': 'film', 'data-caixa-nova-tela': '', 'data-episodio-pronto': pronto ? '' : undefined }}>
      <Topo produto="film" passo="Idea" visitante={c.visitor} aoEntrar={entrar} compra={{ ideia: c.texto }} />
      {exemplo ? <CartaDoExemplo key={exemplo.id} filme={exemplo} formato={c.formato} aoOuvir={() => registrarExemplo(vistos.current, CREATE_EVENTS.exampleFilmSound, exemplo.id)} /> :
        <Cartas key={(desenho ? 'desenho' : 'filme') + chaveDasCartas} rotulo={t('Scene')} formato={c.formato} cartas={cartas} legenda={t('Example images. Your film gets its own.')} aoTocar={abre || (temTexto && !cenaDoTexto(c.texto) && !prontaDoTexto(c.texto)) ? undefined : i => { if (cenas[i]) abrirCena(cenas[i].nome) }} />}
      <section className="fa-coluna" aria-labelledby="fa-titulo">
        {trocarEstilo && <TiposDeFilme look={estilo} escolher={trocarEstilo} />}
        <h1 id="fa-titulo" className="fa-pergunta">{pronto ? t('Episode {n} is ready').replace('{n}', String(pronto.numero)) : t(titulo)}</h1>
        {!c.visitor && <FilmeEmAndamento />}
        {!pronto && <>
        {destacar && c.proximo && <EtiquetaDoProximo {...c.proximo} />}
        {destacar && episodio && <p className="fa-suave" data-episodio="">{t('Next episode')}{c.anterior ? <> · <bdi>{c.anterior.titulo}</bdi></> : null}</p>}
        </>}
        {c.avisoDeVolta && <p className="fa-aviso" role="alert">{t(c.avisoDeVolta)}</p>}
        {c.recuperar}
        <CaixaDaIdeia campo={c.caixa} falta={falta} pe={<>
          <button type="button" className="fa-mais-ideias" aria-haspopup="dialog" aria-expanded={ideias} onClick={() => setIdeias(true)}>{t('More ideas')}</button>
          <Vai data-testid="studio-simple-generate" onClick={gerarOuDizer} disabled={advanced.blocked || c.checkingAccount} aria-describedby="fa-confianca" custo={custo}>{rotulo}</Vai>
        </>}>{campo}{opcoes}</CaixaDaIdeia>
        {parado && <PedidoParado c={c} parado={parado} />}
        {/* Embaixo da caixa: em cima, empurrava o botão de gerar para fora da primeira tela do celular. */}
        {destacar && !pronto && c.proximo?.temporada && <OfertaDaTemporada lugar="box" {...c.proximo.temporada} />}
        {avisos}
        {typeof avisoDaVoz === 'string' && avisoDaVoz && <p className="fa-suave" role="status" data-sv-voz="">{t(avisoDaVoz)}{typeof restaurarVoz === 'function' && <> <button type="button" onClick={() => restaurarVoz()} style={{ minHeight: 44, font: 'inherit', textDecoration: 'underline' }}>{t('Characters talk')}</button></>}</p>}
        {mudou}
        {linhaDaOferta}
        <div className="fa-acoes"><GoogleNoTopo c={c} /></div>
        {antesDeGerar}
        {!c.visitor && <HistoriasDaPessoa guarda={protegerTexto} historias={historias} naCaixa={pronto?.video_id} voltar={voltarNaCaixa} />}
        {!c.visitor && <LugarDoAviso />}
      </section>
      {ideias && <Ideias protegerTexto={protegerTexto} fechar={() => setIdeias(false)} cartas={[...ideiasProntas, ...CENAS.map(x => ({ id: 'cena-' + x.nome, texto: t(x.frase), imagem: capaZero(x.nome, true), dados: { 'data-cx-exemplo': x.nome }, usar: () => usarCena(x.nome, x.frase) }))]} />}
    </Palco>
  }

  return <Palco tela={etapa} luz={luzDaCena(cena.nome)} fundo={<Fundo filme={filmeDaCena(cena, celular)} apagado={roteiro} />}
    dados={{ 'data-create-shell': 'film', 'data-caixa-nova-tela': '' }}>
    <Topo produto="film" passo={roteiro ? 'Script' : 'Idea'} voltar={{ Idea: voltarAIdeia }} visitante={c.visitor} aoEntrar={entrar} compra={{ ideia: c.texto }} />
    {roteiro && <Cartas rotulo={t('Scene')} cartas={cartasDoTexto(frases, [...(daCena && !pronta ? [] : [cena]), ...CENAS.filter(x => x !== cena)], primeira)} legenda={t('Example images. Your film gets its own.')} />}
    <section className="fa-coluna" aria-labelledby="fa-titulo">
      <h1 id="fa-titulo" className={roteiro ? 'fa-leitor' : 'fa-pergunta'}>{t(roteiro ? 'Your script' : titulo)}</h1>
      {!c.visitor && <FilmeEmAndamento />}
      {roteiro && c.proximo && <EtiquetaDoProximo {...c.proximo} />}
      {roteiro && episodio && <p className="fa-suave" data-episodio="">{t('Next episode')}{c.anterior ? <> · <bdi>{c.anterior.titulo}</bdi></> : null}</p>}
      {roteiro ? campo : <CaixaDaIdeia campo={c.caixa} falta={falta} pe={<>
        <button type="button" className="fa-mais-ideias" aria-haspopup="dialog" aria-expanded={ideias} onClick={() => setIdeias(true)}>{t('More ideas')}</button>
        <Vai data-testid="fluxo-ideia-segue" onClick={() => pedir(c.caixa.current?.value ?? c.texto)}>{t(gratis && !c.checkingAccount ? 'First film free' : 'Generate video')}</Vai>
      </>}>{campo}</CaixaDaIdeia>}
      {parado && <PedidoParado c={c} parado={parado} />}
      {avisos}
      {roteiro && <>
        {mudou}
        {opcoes}
        {linhaDaOferta}
      </>}
      <div className="fa-acoes">
        {roteiro && <Vai data-testid="studio-simple-generate" onClick={gerar} disabled={!temTexto || advanced.blocked || c.checkingAccount} aria-describedby="fa-confianca" custo={custo}>{rotulo}</Vai>}
        <GoogleNoTopo c={c} />
      </div>
      {roteiro && antesDeGerar}
      {!c.visitor && <LugarDoAviso />}
    </section>
    {!roteiro && <nav className="fa-cenas" aria-label={t('Try one')}>
      {CENAS.map(x => <button key={x.nome} type="button" aria-pressed={x === cena} data-cx-exemplo={x.nome} aria-label={t(x.frase)} onClick={() => abrirCena(x.nome)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={miniZero(x.nome)} width={640} height={360} alt="" loading="lazy" decoding="async" />
      </button>)}
    </nav>}
    {ideias && <Ideias protegerTexto={protegerTexto} fechar={() => setIdeias(false)} cartas={ideiasProntas} />}
  </Palco>
}
