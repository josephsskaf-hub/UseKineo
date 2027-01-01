'use client'

// KINEO-CAIXA-UNICA-0411 [fundador 04/11: "1a"] — a porta do Studio: produto, texto e Generate na mesma tela; ajustes numa folha; login só ao gerar.
//
// Olhando a Higgsfield: "a gente não deixa ele chegar na parte onde pode escrever a história dele"; "tem muito conteúdo a página"; "o motor está muito em
// evidência". O Generate monta o MESMO pedido do Studio completo e cai no /studio/create, que confere saldo e motor e, sem conta, manda ao cadastro e devolve
// ao mesmo pedido. A moldura Film oferece os ajustes de câmera e referências no próprio editor.
import { EPISODIO_PRONTO_2912, lerEpisodioPronto } from '@/lib/create/episodioPronto2912'
import { STUDIO_VIVO_2412 } from '@/lib/create/studioVivo2412'
import { linkVisivel } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-CLIP-RECREATE-3011
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { CAMERA_PRESETS } from '@/lib/create/filmCameraPresets'
import { useRouter } from 'next/navigation'
import { trackEvent, trackClosedEvent } from '@/lib/analytics'
import { useMrrStudioFunnel } from '@/lib/growth/useMrrStudioFunnel'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { promptLimitState } from '@/lib/studioPromptLimit'
import { decideSexualContentRefusal, sexualContentRefusalMessage } from '@/lib/contentPolicy/sexualContent'
import { refusalEvent, selectRefusedWord } from '@/lib/contentPolicy/refusalEditor'
import { CHATGPT_LINK_MESSAGE, isStandaloneHttpUrl } from '@/lib/scriptInput'
import { NARRATION_LANGUAGES } from '@/lib/textLanguage'
import { MIN_DURATION_ALL_ENGINES } from '@/lib/durationByEngine'
import { nomeDoMotorEscolhido, pedidoDoStudioSimples, type FilmeDaCaixa } from '@/lib/growth/studioSimples'
import { deviceCopy, deviceForFilm, type DeviceFilm } from '@/lib/growth/segundoFilme0101'
import { nativeFilmApp } from '@/lib/growth/filmReturn0101'
import { EVENTO_DA_LINHA, LINHA_DO_FILME_GRATIS, filmeGratisNaCaixa } from '@/lib/growth/filmeGratisNaCaixa' // KINEO-CAIXA-GRATIS-VISIVEL-0411
import { temCookieDeSessao } from '@/lib/growth/visitanteEscreveAntes' // KINEO-CAIXA-GRATIS-VISIVEL-0411
import { falaLongaDoGratis } from '@/lib/create/falaDoFilmeGratis' // FALA-GRATIS-ANTES-2312
import { contaPagaDoSaldo } from '@/lib/create/filmNaMoldura' // KINEO-STUDIO-NA-MOLDURA-ABRE-1011
import { useFluxoCopy } from '@/components/fluxoA/useFluxoCopy'
import { MESMA_IDEIA_AVISO, SEGUNDA_IDEIA_2812, SEGUNDA_IDEIA_EVENTO, filmeSendoFeito, perguntarDoFilme, qualIdeia } from '@/lib/growth/segundaIdeia2812' // SEGUNDA-IDEIA-2812
import { custoDoMotor, durationOnSwitch, motorGeravel, motoresCandidatos, duracoesDoMotor, flagsDoCorpo, kling4AoVivo, motoresOpcionais, type FlagsDoSeletor, type OpcaoDeMotor } from '@/lib/create/motorOpcional' // KINEO-MOTOR-OPCIONAL-1011
import { MAX_NEW_FILM_SECONDS, publicStandardShortFilmLabel } from '@/lib/create/publicFilmControls1112'
import { rebaseKling4Lease } from '@/lib/kling4PaidPresentation' // KINEO-MOTOR-OPCIONAL-1011 — a mesma leitura do Kling 4.0 que o Studio antigo faz
import { KineoBrandIcon } from '@/components/KineoBolt' // KINEO-CELULAR-A-0611
import { CARD_ENTRY_RESUME_CONFIRMED_EVENT, SEM_INICIO_AUTOMATICO_VERSION } from '@/lib/growth/semInicioAutomatico'
import { checkoutForEditor, forgetCheckoutDraft, leaveFilmForLibrary, takeLibraryFilmDraft } from '@/lib/create/libraryFilmDraft'
import { consumirParada } from '@/lib/create/paradaNoEditor2812'
import { sendFilmRequest } from '@/lib/create/pedidoNaAba2912'
import { cancelOnHistoryReturn, forgetSignupFilm, matchesGenerate, rememberGenerate } from '@/lib/create/signupFilm3012'
import FilmSignupStatus from './FilmSignupStatus'
import { guardarPedidoDaCaixa, oQueParou } from '@/lib/create/saidaDaParede2712'
import { clearEditorCheckout, editorCheckoutHref, editorPricingLink, rememberEditorCheckout, tagEditorCheckoutHistory } from '@/lib/create/editorCheckoutReturn1112'
import { editorPlansHref } from '@/lib/create/editorAttemptClient'
import { CHECKOUT_EDITOR_RETURN_1112 } from '@/lib/growth/cardEntryResumeDraft'
import { homeFilmDraftFromPath } from '@/lib/create/homeFilmSignupReceipt'
import { filmHandoff, finishFilmRecovery, filmSignup, editorBackRef, tagGuestEditor, pendingHomeFilm, restoreFilm, validEditorFilmDraft, type FilmEntry, type GuestFilmDraft } from '@/lib/create/publicEditor'
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { CREATE_EDITION_CSS } from '@/components/siteNovo/createEditionStyle'
import { takeHomeFilmIdea } from '@/lib/create/homeFilmIdea'
import { adiarMedida0101 } from '@/lib/cinematic/filmeCalado0101'
import { useAccountActor } from '@/components/AccountActorContext'
import { readPastedDirectives } from '@/lib/pastedDirectives'
import { requestFilmProjection } from './requestFilmProjection'
import { decidirRomanceAdulto } from '@/lib/cinematic/romanceGuard'
import { leituraDoEstilo2712, type FilmLook } from '@/lib/cinematic/filmLook2511'
import FilmStylePicker from './FilmStylePicker'
import FilmVoicePicker from './FilmVoicePicker'
import { characterVoiceAvailable, drawnFilm2412 } from '@/lib/cinematic/characterVoiceAvailable'
import RoteiroLongo, { motivoSemParte2, useDicaDoRoteiro, useRoteiroCopy } from '@/components/create/RoteiroLongo' // ROTEIRO-LONGO-2312
import { limiteDoRoteiro, type LimiteDoRoteiro } from '@/lib/create/roteiroLongo'
import { filmeAdiadoGuardado, esquecerParte2, guardarParte2, parte2Guardada, textoInteiroGuardado } from '@/lib/create/parte2DoRoteiro'
import { guardarIdeiaDaAba, ideiaDaAba } from '@/lib/create/ideiaDaAba2512'
import { PROXIMO_EVENTOS, PROXIMO_NA_CAIXA_2612, aindaEhOProximo, guardarProximoDaAba, lerProximo, marcarProximoPedido, proximoDaAba, proximoPedidoHaPouco, type ProximoNaCaixa } from '@/lib/create/proximoNaCaixa2612' // EPISODIO-NA-CAIXA-2612
import { lerOferta, type Oferta } from '@/lib/temporada2612/portas'
import { estrelaSobretaxa } from '@/lib/estrelaDoFilme'
import { useCustoDoFilme, useRegraDaConta } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { hd1080Cabe2412, sobretaxaHd1080_2412 } from '@/lib/create/hd1080Filme2412' // KINEO-HD1080-2412
import { crowdedDialogue } from '@/lib/create/episodeDialogue3012'
import { resolveNarrationLanguage } from '@/lib/textLanguage'
import { linguaDoRoteiro } from '@/lib/linguaDoRoteiro'
import { filmVoiceEnabled, voiceModeFields, type FilmVoiceMode } from '@/lib/cinematic/filmVoice2511'

const CSS = `
.ksx{max-width:760px;margin:0 auto;padding:clamp(20px,6vh,64px) 16px 48px;color:var(--text)}
.ksx-chips{display:flex;gap:6px;overflow-x:auto;padding:2px;margin:0 0 18px;scrollbar-width:none}
.ksx-chip{flex:none;height:44px;display:inline-flex;align-items:center;padding:0 15px;border-radius:12px;border:1px solid var(--border);background:var(--card);color:var(--text2,var(--text));font-size:14px;font-weight:700;text-decoration:none}
.ksx-chip:hover{border-color:var(--text)}
.ksx-chip[aria-current="page"]{background:var(--text);border-color:var(--text);color:var(--bg,#fff)}
.ksx h1{margin:0 0 16px;font-size:clamp(26px,5vw,38px);line-height:1.12;font-weight:800;letter-spacing:-.02em;color:var(--text)}
.ksx-box{border:1.5px solid var(--border2,var(--border));border-radius:20px;background:var(--card);padding:14px;display:flex;flex-direction:column;gap:12px}
.ksx-box:focus-within{border-color:var(--text)}
.ksx-box textarea{width:100%;box-sizing:border-box;border:0;outline:0;resize:vertical;min-height:108px;background:transparent;color:var(--text);font-size:16px;font-weight:600;line-height:1.45;font-family:inherit;padding:2px}
.ksx-box textarea::placeholder{color:var(--muted2,var(--muted))}
.ksx-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ksx-set{height:44px;padding:0 14px;border-radius:12px;border:1px solid var(--border);background:transparent;color:var(--text);font-size:14px;font-weight:700;font-family:inherit;cursor:pointer}
.ksx-set:hover{border-color:var(--text)}
.ksx-set{display:inline-flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap}
.ksx-set-v{font-weight:600;color:var(--muted2,var(--muted))}
.ksx-go{height:44px;margin-left:auto;padding:0 22px;border-radius:12px;border:0;background:#2997ff;color:#000;font-size:15px;font-weight:800;font-family:inherit;cursor:pointer}
.ksx-go:focus-visible,.ksx-set:focus-visible,.ksx-chip:focus-visible,.ksx-film:focus-visible{outline:2px solid #2997ff;outline-offset:2px}
.ksx-msg{margin:0;font-size:13px;font-weight:600;line-height:1.45;color:#d7263d}
.ksx-films{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:26px}
.ksx-film{position:relative;display:block;width:100%;aspect-ratio:9/14;border:0;padding:0;border-radius:14px;overflow:hidden;background:var(--card2,var(--card));cursor:pointer;text-align:left}
.ksx-film img{width:100%;height:100%;object-fit:cover;display:block}
.ksx-film span{position:absolute;left:0;right:0;bottom:0;padding:26px 9px 9px;background:linear-gradient(transparent,rgba(0,0,0,.78));color:#fff;font-size:12px;font-weight:700;line-height:1.3}
.ksx-hint{margin:10px 0 0;font-size:13px;font-weight:600;color:var(--muted2,var(--muted))}
.ksx-gratis{margin:10px 2px 0;font-size:13px;font-weight:600;color:var(--muted2,var(--muted))}
.ksx-dim{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:80;display:flex;align-items:flex-end;justify-content:center}
.ksx-sheet{width:100%;max-width:520px;max-height:90vh;overflow:auto;box-sizing:border-box;background:var(--card);color:var(--text);border-radius:22px 22px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:16px}
.ksx-sheet h2{margin:0;font-size:19px;font-weight:800;color:var(--text)}
.ksx-lab{display:block;margin:0 0 8px;font-size:12px;font-weight:700;color:var(--muted2,var(--muted))}
.ksx-opts{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px}
.ksx-opt{height:44px;border-radius:11px;border:1px solid var(--border);background:transparent;color:var(--text);font-size:14px;font-weight:700;font-family:inherit;cursor:pointer}
.ksx-opt[aria-pressed="true"]{background:var(--text);border-color:var(--text);color:var(--bg,#fff)}
.ksx-sel{width:100%;height:44px;border-radius:11px;border:1px solid var(--border);background:var(--card);color:var(--text);font-size:14px;font-weight:600;font-family:inherit;padding:0 10px}
.ksx-check{display:flex;gap:10px;align-items:center;min-height:44px;font-size:14px;font-weight:600;color:var(--text)}
.ksx-check input{width:20px;height:20px;flex:none}
.ksx-motor{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:44px;font-size:14px;font-weight:700;color:var(--text)}
.ksx-motor a{color:#1f7fe0;font-weight:700;text-decoration:none;white-space:nowrap}
.ksx-done{height:48px;border:0;border-radius:13px;background:#2997ff;color:#000;font-size:15px;font-weight:800;font-family:inherit;cursor:pointer}
@media (min-width:640px){.ksx-dim{align-items:center}.ksx-sheet{border-radius:22px}}
@media (max-width:560px){.ksx-films{grid-template-columns:repeat(2,minmax(0,1fr))}.ksx-go{flex:1 1 110px;margin-left:0;padding:0 12px}.ksx-set{flex:1 1 auto;padding:0 10px}}
.ksx-marca,.ksx-chip img{display:none}
/* KINEO-CELULAR-A-0611 — no celular, marca e caixa primeiro; produtos e filmes depois. */
@media (max-width:767px){
.ksx{display:flex;flex-direction:column;padding-top:clamp(24px,8vh,64px)}
.ksx-marca{display:flex;order:1;align-items:center;justify-content:center;gap:9px;margin:0 0 18px;font-size:27px;font-weight:800;letter-spacing:-.02em;color:var(--text)}
.ksx h1{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;margin:0}
.ksx-box{order:2}
.ksx-gratis{order:3}
.ksx-chips{order:4;margin:18px 0 0;overflow:visible;gap:8px;padding:0}
.ksx-chip{position:relative;flex:1 1 0;min-width:0;height:auto;aspect-ratio:4/5;align-items:flex-end;padding:8px;overflow:hidden;color:#fff;font-size:13px;text-shadow:0 1px 5px rgba(0,0,0,.85);border-radius:14px}
.ksx-chip img{display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ksx-chip b{position:relative;font-weight:800}
.ksx-chip[aria-current="page"]{background:var(--card);color:#fff;border:2px solid #2997ff}
.ksx-films{order:5}
.ksx-hint{order:6}
.ksx-row{flex-wrap:nowrap;justify-content:space-between}
.ksx-set{flex:0 1 auto;border-radius:999px}
.ksx-go{flex:none;width:44px;margin-left:0;padding:0;border-radius:50%;font-size:0}
.ksx-go::before{content:"↑";font-size:20px;line-height:1}
}
@media (prefers-reduced-motion:no-preference){.ksx-sheet{animation:ksx-up .18s ease-out}@keyframes ksx-up{from{transform:translateY(16px);opacity:.6}to{transform:none;opacity:1}}}
`

const DURACOES = [15, 35, 60] as const
const LOOK_NAME: Record<FilmLook, string> = { photoreal: 'Realistic', animated3d: 'Cartoon', anime: 'Anime' }
const FORMATOS = ['9:16', '16:9', '1:1', '4:5'] as const
const PRODUTOS: ReadonlyArray<{ rotulo: string; href: string | null; img: string }> = [
  { rotulo: 'Film', href: null, img: '/posters/hero-seedance.webp' },
  { rotulo: 'Ad', href: '/ads/new?utm_source=studio_door', img: '/home-images/perfume-splash.webp' },
  { rotulo: 'Cartoon', href: '/kids-cartoon', img: '/kids-cartoon/leo.webp' },
  { rotulo: 'Clip', href: '/clips', img: '/posters/galeria/knight-cat.webp' },
].filter((p) => linkVisivel(p.href)) // KINEO-ESCONDE-CLIP-RECREATE-3011 — dono 30/11: a porta Clip some com o interruptor

// KINEO-STUDIO-NA-MOLDURA-1011 [fundador 10/11: "Quero todas as telas com o design que fizemos no codex"] — o que a moldura nova recebe:
// o estado e os handlers DESTE componente, sem cópia. Gerar, recusas, eventos e o pedido continuam só aqui (gerar()).
export interface CaixaNaMoldura {
  avisoDeVolta?: string
  recuperar?: ReactNode
  motor: string; texto: string; escrever: (v: string) => void; caixa: RefObject<HTMLTextAreaElement>; aviso: string | null; limiteMax: number
  duracao: number; opcoesDuracao: readonly number[]; setDuracao: (d: number) => void; formato: string; formatos: readonly string[]; setFormato: (f: string) => void
  lingua: string; setLingua: (l: string) => void; palavraPorPalavra: boolean; setPalavraPorPalavra: (v: boolean) => void; maisOpcoes: string; temFilmeGratis: boolean; gerar: () => void
  /** ROTEIRO-LONGO-2312 — orientação sobre o tamanho do roteiro. Não é erro. */
  dica?: string | null
  /** KINEO-STUDIO-NA-MOLDURA-ABRE-1011 — a MESMA leitura de /api/credits que a linha do filme grátis; true só com prova de plano pago. */
  contaPaga: boolean
  /** KINEO-HD1080-2412 — a imagem em 1080p. Ausente = a conta não tem a opção. `cabe` = este filme pode; `preco` = o total em créditos com ela. */
  hd1080?: { ligado: boolean; cabe: boolean; preco: number; escolher: (v: boolean) => void }
  /** KINEO-MOTOR-OPCIONAL-1011 — a escolha OPCIONAL de motor (só na moldura). null = ainda não aberta / lendo; [] com estado 'falhou' = só o padrão. */
  motores: OpcaoDeMotor[] | null; motoresEstado: 'fechado' | 'lendo' | 'pronto' | 'falhou'; abrirMotores: () => void; escolherMotor: (k: string) => void
  /** KINEO-MOTOR-OPCIONAL-1011 — a leitura do Kling 4.0 pago (GET /api/kling4-paid/availability), feita junto com as flags; null = não lida. */
  kling4: unknown
  camera: string; setCamera: (value: string) => void; gerarComReferencias: (paths: string[], selectionIsCurrent: () => boolean) => void
  initialSample?: boolean
  deviceFilm?: DeviceFilm; visitor?: boolean; firstFilmFree?: boolean; checkingAccount?: boolean
  signupFilmDraft?: () => { draft: GuestFilmDraft; fromHome: boolean }
  filmStylePicker?: ReactNode
  filmVoicePicker?: ReactNode
  /** TELA-ANTIGA-SAI-2412 — de onde este filme veio, para a tela dizer. `anterior` só com o filme lido deste navegador. */
  origem?: OrigemDoFilme
  pronto?: NonNullable<ReturnType<typeof lerEpisodioPronto>> & { video_id: string; via: 'link' | 'box'; limpar: () => void }
  anterior?: { titulo: string; video: string; poster: string | null } | null
  /** EPISODIO-NA-CAIXA-2612 — a caixa abriu com o próximo episódio que já estava escrito. `intacto` = sem mudança da pessoa. */
  proximo?: { serie: string; numero: number | null; intacto: boolean; limpar: () => void; temporada?: { conta: string; oferta: Oferta } }
  /** SAIDA-DA-PAREDE-2712 — a pessoa voltou dos planos sem pagar. `faltam` = os créditos que faltam agora para este filme; null = o preço ainda não foi lido. */
  parado?: { faltam: number | null }
}

import { useUiCopy } from '@/components/InterfaceLanguage'
import { decidirDescidaFilmeGratis } from '@/lib/growth/descidaFilmeGratis'
import { duracaoSugeridaPeloLink, pedidoComOrigem, type OrigemDoFilme } from '@/lib/create/chegadaNaTelaNova2412' // TELA-ANTIGA-SAI-2412
import { useEpisodeHandoff } from '@/components/siteNovo/EpisodeHandoff'
import { rememberEpisodeChoice } from '@/lib/offers/continuationEpisodeChoice'
import { NEXT_EPISODE_GENERATE_EVENT } from '@/lib/proximoEpisodioLink'
import { CHATGPT_QUICKSTART_VARIANT } from '@/lib/growth/chatgptQuickstart'
import { duracaoDaUrlNaEntrada } from '@/lib/growth/entradaSeedance15'

export default function StudioSimples({ estiloTexto0101: estiloDisponivel0101 = false, estiloCasal0101 = false, entry, filmes, motor: motorDoLink, campanha, ideiaInicial = '', moldura, showFilmStyle = false, initialFilmLook, initialLookChanged = false, initialVoiceMode, publicLookEntry = false, proximoNaCaixa = false }:  { /** EPISODIO-NA-CAIXA-2612 — conta que chegou a Film sem ideia no endereço */ proximoNaCaixa?: boolean; entry?: FilmEntry; estiloTexto0101?: boolean; estiloCasal0101?: boolean; publicLookEntry?: boolean; filmes: ReadonlyArray<FilmeDaCaixa>; motor: string; campanha: string; ideiaInicial?: string; moldura?: (c: CaixaNaMoldura) => ReactNode; showFilmStyle?: boolean; initialFilmLook?: FilmLook; initialLookChanged?: boolean; initialVoiceMode?: FilmVoiceMode }) {
  const router = useRouter()
  const regra = useRegraDaConta(), creditCostForDuration = useCustoDoFilme() // KINEO-CREDITO-POR-SEGUNDO-2612
  const registrar = useMrrStudioFunnel()
  const caixa = useRef<HTMLTextAreaElement>(null)
  const retornoPago = useRef<string | null>(null)
  const refusalStreak = useRef(0)
  const [texto, setTexto] = useState(ideiaInicial) // KINEO-CAIXA-COM-IDEIA-0611 — só preenche; o filme nunca começa sozinho
  const [styleChoice, setStyleChoice] = useState<{ initial: FilmLook; chosen: FilmLook; changed: boolean; moved?: boolean } | null>(() =>
    initialFilmLook ? { initial: initialFilmLook, chosen: initialFilmLook, changed: entry?.look_changed ?? initialLookChanged } : null,
  )
  const [camera, setCamera] = useState(entry?.naCriacao?.camera ?? '')
  const [voiceMode, setVoiceMode] = useState<FilmVoiceMode>(initialVoiceMode ?? 'narrator')
  const [beforeDialogue, setBeforeDialogue] = useState<{
    duration: number; language: string; style: typeof styleChoice; aspect: string; engine: string; voice: FilmVoiceMode
  } | null>(null)
  const [voiceNotice, setVoiceNotice] = useState('')
  const voiceTap = useRef<FilmVoiceMode | null>(null) // o toque na voz vale mais que qualquer rascunho que chegue depois dele
  function switchToNarrator(code: 'duration' | 'language' | 'aspect' | 'engine' | 'style', reason: string) {
    if (!moldura || voiceMode !== 'characters') return
    void trackClosedEvent('film_voice_switched', { from: 'characters', to: 'narrator', reason: code, surface: 'studio_simple' })
    voiceTap.current = 'narrator'
    setVoiceMode('narrator')
    setBeforeDialogue(null)
    setVoiceNotice(reason)
  }
  const dialoguePreset = Boolean(moldura && beforeDialogue && voiceMode === 'characters')
  // KINEO-BICHO-FALA-2412 — a conta com a chave (campo do /api/credits) fala também no desenho; sem ela, a fala pede Realistic como sempre
  const [cartoonTalk, setCartoonTalk] = useState(entry?.cartoonTalk === true)
  const drawnLook = (cartoonTalk || beforeDialogue) && showFilmStyle && styleChoice && styleChoice.chosen !== 'photoreal' ? styleChoice.chosen : undefined
  const selectedLook = dialoguePreset ? drawnLook ?? 'photoreal' : showFilmStyle ? styleChoice?.chosen : undefined
  const actor = useAccountActor()
  const naLinguaDaTela = useFluxoCopy()
  const roteiroCopy = useRoteiroCopy(), dicaDoRoteiro = useDicaDoRoteiro() // ROTEIRO-LONGO-2312
  const homeIdea = useRef(false)
  const restoredDraft = useRef<string>()
  const [restoredCheckout, setRestoredCheckout] = useState<string>()
  const recoveringDraft = useRef<string>()
  const homeIdeaActor = useRef<string | null | undefined>(undefined)
  const typedInEditor = useRef(false)
  // TELA-ANTIGA-SAI-2412 — a duração que o link do ChatGPT ou do Next film sugere não é escolha da pessoa: o filme grátis e o saldo podem ajustá-la.
  const [origem, setOrigem] = useState(entry?.origem) // quem se cadastra no meio volta com a mesma origem, guardada no rascunho
  const [sugerida, setSugerida] = useState<number | null>(entry && !entry.draftId ? duracaoSugeridaPeloLink(entry.origem, entry.duration) : null)
  const touched = useRef(Boolean(entry?.resumed) && sugerida === null)
  const [deviceSignal, setDeviceFilm] = useState<DeviceFilm>()
  const [contaLida, setContaLida] = useState<{ saldo: unknown; gratis: boolean } | null>(null)
  const linguaTocada = useRef(entry?.naCriacao?.lingua ?? false)
  const handoff = useEpisodeHandoff(actor, origem?.episodioDe ?? null, origem?.episodioDe ? ideiaInicial || null : null)
  const [checkingAccount, setCheckingAccount] = useState(Boolean(entry && !entry.visitor))
  // EPISODIO-NA-CAIXA-2612 — o nosso texto na caixa, enquanto ele ainda é o nosso.
  // É sempre de uma conta: trocou a conta, ele some antes de aparecer, ser guardado ou contado.
  const [sugestao, setSugestao] = useState<{ dono: string; p: ProximoNaCaixa } | null>(null)
  const deOutraConta = actor !== undefined && (Boolean(sugestao && sugestao.dono !== actor) || (homeIdeaActor.current !== undefined && homeIdeaActor.current !== actor))
  const proximo = sugestao && !deOutraConta ? sugestao.p : null
  // A etiqueta antiga tolera edições. A prévia exige igualdade exata com a chegada.
  const [originalDoLink, setOriginalDoLink] = useState(ideiaInicial)
  const ativo = STUDIO_VIVO_2412 === 'public' && (EPISODIO_PRONTO_2912 === 'public' ||
    (EPISODIO_PRONTO_2912 === 'casa' && entry?.episodioCasa && entry.episodioCasa === actor))
  const pronto = ativo && !deOutraConta && origem?.episodioDe
    ? lerEpisodioPronto(texto, proximo?.texto ?? originalDoLink) : null
  const marcaPronto = pronto ? { episode_ready: true } : {}
  const [caixaLivre, setCaixaLivre] = useState<string | null>(null) // a conta cuja caixa abriu sem nada para voltar
  const antesDoProximo = useRef<{ duracao: number; formato: string; lingua: string; motor: string; estilo: typeof styleChoice; origem: typeof origem } | null>(null)
  const proximoVisto = useRef<{ dono: string; id: string } | null>(null), proximoPedido = useRef(false), limpou = useRef(false)
  const [duracao, setDuracao] = useState<number>(Math.min(MAX_NEW_FILM_SECONDS, entry?.visitor && motorDoLink === 'seedance' && entry.confirmedCountry && (!entry.resumed || sugerida !== null) ? 15 : entry?.duration ?? (entry && !entry.naCriacao && initialVoiceMode === 'characters' ? 15 : 60)))
  const [formato, setFormato] = useState<string>(entry?.aspect ?? '9:16')
  const [lingua, setLingua] = useState<string>(entry?.language ?? 'auto') /* KINEO-ROTEIRO-NA-LINGUA-0411 — sem escolha, o filme fala a língua do texto */
  const voiceAvailable = filmVoiceEnabled() && characterVoiceAvailable(duracao, lingua, texto, selectedLook, false, '', cartoonTalk)
  const effectiveVoice = voiceMode // A disponibilidade controla o seletor. O pedido mantém a voz até a pessoa decidir.
  const [palavraPorPalavra, setPalavraPorPalavra] = useState(entry?.verbatim ?? false)
  const [folha, setFolha] = useState(false)
  const [aviso, setAviso] = useState<string | null>(entry?.adjustment || null)
  const [avisoDeVolta, setAvisoDeVolta] = useState(entry?.naCriacao?.aviso ?? '')
  const [temFilmeGratis, setTemFilmeGratis] = useState(false) // KINEO-CAIXA-GRATIS-VISIVEL-0411 — só com prova do servidor; desconhecido = não mostra
  const [saldo, setSaldo] = useState<number | null>(null) // ROTEIRO-LONGO-2312 — da mesma leitura de /api/credits
  const [parou, setParou] = useState<{ texto: string; saldo: number | null } | null>(null) // SAIDA-DA-PAREDE-2712 — o pedido que parou por falta de crédito nesta aba
  const [contaPaga, setContaPaga] = useState(false) // KINEO-STUDIO-NA-MOLDURA-ABRE-1011 — só com prova do servidor (contaPagaNaTela); desconhecido = false
  // KINEO-MOTOR-OPCIONAL-1011 [fundador 10/11: "se a pessoa quiser escolher, ela tem que ter essa opção"] — SÓ na moldura: o motor escolhido no
  // passo Details (padrão = o do link). Sem moldura, o motor é o do link, como sempre. As flags do seletor (o MESMO /api/me/credits do Studio
  // antigo) só são lidas quando a pessoa abre a linha do motor: nada a mais na rede para quem não quer escolher.
  const [escolhido, setEscolhido] = useState(motorDoLink)
  const [filmsDelivered, setFilmsDelivered] = useState<number | null>(null)
  const [flags, setFlags] = useState<FlagsDoSeletor | null>(null)
  const [motoresEstado, setMotoresEstado] = useState<'fechado' | 'lendo' | 'pronto' | 'falhou'>('fechado')
  const [kling4, setKling4] = useState<unknown>(null)
  const translateEngine = useUiCopy()
  // Refresh the short-lived quote on demand. Never infer price or plan from a draft.
  const checkKling = async () => {
    try {
      const r = await fetch('/api/kling4-paid/availability', { cache: 'no-store', credentials: 'same-origin' })
      const next = r.ok ? rebaseKling4Lease(await r.json(), Date.now()) : null
      setKling4(next)
      return next
    } catch { setKling4(null); return null }
  }
  const motor = moldura ? escolhido : motorDoLink
  const deviceFilm = contaPaga ? undefined : deviceForFilm(deviceSignal, motor, duracao)
  // KINEO-HD1080-2412 — a escolha fica guardada, mas só vale no filme em que cabe (o servidor confere de novo e recusa sem cobrar).
  const [hd1080Aberto, setHd1080Aberto] = useState(false)
  const [hd1080Escolhido, setHd1080Escolhido] = useState(entry?.naCriacao?.hd ?? false)
  const precoStandard = creditCostForDuration('cinematic_ai', true, duracao)
  const hd1080CabeEm = (segundos: number) => hd1080Cabe2412({ standard: motor === 'seedance', segundos, formato, narrador: effectiveVoice !== 'characters', estrela: false })
  const hd1080LigadoEm = (segundos: number) => hd1080Aberto && hd1080Escolhido && hd1080CabeEm(segundos)
  // A opção aparece mesmo com outro motor escolhido: escolher 1080p volta ao Standard.
  const hd1080Cabe = hd1080Cabe2412({ standard: true, segundos: duracao, formato, narrador: effectiveVoice !== 'characters', estrela: false }), hd1080Ligado = hd1080LigadoEm(duracao)
  const nomeMotor = nomeDoMotorEscolhido(motor)
  const opcoesDuracao = moldura ? duracoesDoMotor(motor, kling4AoVivo(kling4)) : motor === 'seedance' ? duracoesDoMotor(motor) : DURACOES.filter((d) => d >= MIN_DURATION_ALL_ENGINES) // KINEO-MOTOR-OPCIONAL-1011: na moldura, a tabela do servidor
  // ESTILO-MOSTRADO-2712 — sem escolha, fica aceso o estilo que o servidor vai dar a este pedido, pela mesma função dele. Só o toque da pessoa vai no pedido.
  const casalAberto0101 = estiloCasal0101 && effectiveVoice !== 'characters'
  const estiloTexto0101 = estiloDisponivel0101 && (casalAberto0101 || !decidirRomanceAdulto(texto).ativo)
  const lido = showFilmStyle ? leituraDoEstilo2712(texto, { casalAberto0101, comoEsta: palavraPorPalavra, traco15: duracao === 15 && motor === 'seedance' && effectiveVoice !== 'characters' }) : null
  const look = selectedLook ?? lido?.vai ?? null
  const filmStylePicker = showFilmStyle && look && <FilmStylePicker estiloCasal0101={casalAberto0101} look={look} asks={selectedLook ?? lido?.pede} text={texto} onSelect={next => {
    if (cartoonTalk && dialoguePreset) setVoiceNotice(`Dialogue set to 15 s, ${LOOK_NAME[next]} and English${next === 'photoreal' ? '' : ', one or two characters'}.`)
    if (next !== 'photoreal' && !cartoonTalk) switchToNarrator('style', 'Narrator selected because dialogue needs Realistic.')
    setStyleChoice(choice => ({
      initial: choice?.initial ?? look,
      chosen: next,
      changed: true,
      moved: choice?.moved === true || next !== (choice?.chosen ?? look),
    }))
  }} />
  function selectVoice(next: FilmVoiceMode) {
    touched.current = true
    voiceTap.current = next
    if (!moldura) { setVoiceMode(next); return }
    if (next === 'narrator') {
      setVoiceMode(next)
      setBeforeDialogue(null)
      setVoiceNotice('Narrator selected.')
      return
    }
    if (dialoguePreset && voiceAvailable && formato === '9:16' && motor === 'seedance') return
    setBeforeDialogue({ duration: duracao, language: lingua, style: styleChoice, aspect: formato, engine: motor, voice: effectiveVoice })
    setDuracao(15)
    setLingua('en')
    setFormato('9:16')
    setEscolhido('seedance')
    const drawn = cartoonTalk && showFilmStyle && look && look !== 'photoreal' ? look : null // KINEO-BICHO-FALA-2412: o desenho escolhido fica
    if (showFilmStyle) setStyleChoice(drawn ? { initial: styleChoice?.initial ?? drawn, chosen: drawn, changed: styleChoice?.changed === true } : { initial: styleChoice?.initial ?? look ?? 'photoreal', chosen: 'photoreal', changed: look === 'photoreal' && styleChoice?.changed === true })
    setVoiceMode('characters')
    const extra = [formato !== '9:16' && 'vertical', motor !== 'seedance' && 'Standard engine'].filter(Boolean)
    setVoiceNotice('Dialogue set to 15 s, ' + (drawn ? `${LOOK_NAME[drawn]} and English, one or two characters` : 'Realistic and English') + (extra.length ? ' · ' + extra.join(', ') : '') + '.')
  }
  function undoDialogue() {
    if (!beforeDialogue) return
    setDuracao(beforeDialogue.duration)
    setLingua(beforeDialogue.language)
    setFormato(beforeDialogue.aspect)
    setEscolhido(beforeDialogue.engine)
    setStyleChoice(beforeDialogue.style)
    if (voiceMode === 'characters' && beforeDialogue.voice === 'narrator') void trackClosedEvent('film_voice_switched', { from: 'characters', to: 'narrator', reason: 'undo', surface: 'studio_simple' })
    voiceTap.current = beforeDialogue.voice
    setVoiceMode(beforeDialogue.voice)
    setBeforeDialogue(null)
    setVoiceNotice('Previous settings restored.')
  }
  // Only an inherited choice can fall back automatically. An explicit retry still goes through the writer's checks.
  const episodeProblem = origem?.episodioDe && voiceMode === 'characters' && voiceTap.current !== 'characters'
    ? duracao !== 15 ? 'Narrator selected because dialogue needs 15 seconds.'
      : lingua !== 'auto' && lingua !== 'en' || resolveNarrationLanguage('en', texto).language !== 'en' ? 'Narrator selected because dialogue needs English.'
      : crowdedDialogue(texto) ? 'Narrator selected because only two characters can talk. Edit the cast to try again.'
      : drawnFilm2412(texto, selectedLook) && (entry?.pairTalk === false || !cartoonTalk && !checkingAccount)
        ? 'Narrator selected because cartoon dialogue is unavailable on this account.'
      : '' : ''
  useEffect(() => {
    if (!episodeProblem || voiceTap.current !== null) return
    setVoiceMode('narrator')
    setBeforeDialogue(null)
    setVoiceNotice(episodeProblem)
  }, [episodeProblem])
  const retryVoice = origem?.episodioDe && voiceMode === 'narrator' && voiceNotice.startsWith('Narrator selected because')
    ? () => {
        if (cartoonTalk || !drawnFilm2412(texto, selectedLook)) { selectVoice('characters'); return }
        voiceTap.current = 'characters'
        setVoiceMode('characters')
        setVoiceNotice('Cartoon dialogue needs access on this account.')
      } : undefined
  const episodeNotice = origem?.episodioDe && voiceMode === 'characters' && !voiceNotice
    ? 'Up to two characters talk. Anyone else stays silent.' : voiceNotice
  const filmVoicePicker = filmVoiceEnabled() && <FilmVoicePicker value={voiceMode} onSelect={selectVoice} available={voiceAvailable}
    adjustOnSelect={Boolean(moldura)} notice={episodeNotice} undo={beforeDialogue ? undoDialogue : retryVoice} {...(cartoonTalk && drawnFilm2412(texto, selectedLook) ? { drawn: true } : {})} />
  const limite = useMemo(() => promptLimitState(texto, analyzePromptMaxChars(palavraPorPalavra ? 'verbatim' : 'ai')), [texto, palavraPorPalavra])

  useEffect(() => { void trackEvent('studio_simple_viewed', { engine: motorDoLink, campaign: campanha }) }, [motorDoLink, campanha]) // KINEO-MOTOR-OPCIONAL-1011: o motor do link (trocar no passo não recarrega nada)

  // TELA-ANTIGA-SAI-2412 — as chegadas que o Studio antigo contava, com os mesmos nomes e dados.
  const chegadaContada = useRef(false)
  useEffect(() => {
    if (chegadaContada.current || !origem || entry?.draftId) return // a volta do cadastro não é outra chegada
    chegadaContada.current = true
    if (origem.chatgpt) void trackEvent('chatgpt_quickstart_studio_ready', { variant: CHATGPT_QUICKSTART_VARIANT, input_type: origem.chatgpt, duration: entry?.duration ?? null, engine: 'seedance' })
    if (origem.proximoFilme && !origem.chatgpt && !origem.serieDe) window.requestAnimationFrame(() => {
      const fino = window.matchMedia?.('(pointer: fine)').matches === true
      if (fino && (!document.activeElement || document.activeElement === document.body)) caixa.current?.focus({ preventScroll: true })
      void trackEvent('film_ready_next_film_arrived', { version: 'film_ready_exits_v1', focused: Boolean(caixa.current) && document.activeElement === caixa.current, pointer_fine: fino })
    })
  }, [origem, entry?.duration, entry?.draftId])

  // KINEO-CAIXA-GRATIS-VISIVEL-0411 — sem cookie de sessão nem pergunta: visitante não vê a linha e não gera 401.
  useEffect(() => {
    if (entry ? entry.visitor : !temCookieDeSessao(document.cookie)) return
    let vivo = true
    void fetch('/api/credits', { cache: 'no-store', credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.deviceFilm && nativeFilmApp()) d = { ...d, deviceFilm: undefined }
        if (vivo && typeof d?.credits === 'number') setSaldo(d.credits)
        if (vivo && d?.cartoonTalk === true) setCartoonTalk(true) // KINEO-BICHO-FALA-2412
        if (vivo && d?.hd1080 === true) setHd1080Aberto(true) // KINEO-HD1080-2412
        if (vivo && contaPagaDoSaldo(d)) setContaPaga(true) // KINEO-STUDIO-NA-MOLDURA-ABRE-1011 — mesma resposta, nenhuma chamada a mais
        if (vivo && typeof d?.filmsDelivered === 'number') setFilmsDelivered(d.filmsDelivered) // KINEO-MOTOR-OPCIONAL-1011 — o muro do 1º filme, da mesma resposta
        if (vivo && d) {
          setDeviceFilm(d.deviceFilm)
          if (d.deviceFilm) setTemFilmeGratis(false)
        }
        if (vivo && d) setContaLida({ saldo: d.credits, gratis: filmeGratisNaCaixa(d) && Boolean(entry?.confirmedCountry) })
        if (!vivo || !filmeGratisNaCaixa(d)) return
        if (entry && !entry.confirmedCountry) return
        setTemFilmeGratis(true)
        if (entry && !entry.resumed && motorDoLink === 'seedance' && !touched.current) setDuracao(15)
        void trackEvent(EVENTO_DA_LINHA, { engine: motorDoLink, surface: 'studio_simple' })
      })
      .catch(() => { /* leitura que falhou = não mostra */ })
      .finally(() => { if (vivo) setCheckingAccount(false) })
    return () => { vivo = false }
  }, [motorDoLink, entry?.visitor, entry?.confirmedCountry])

  const quinzeDisponivel = opcoesDuracao.includes(15)
  // Um link de conversa pode vir com duração explícita, inclusive depois do cadastro.
  // Mostre a mesma opção grátis que o servidor aplicaria ao pedido.
  useEffect(() => {
    if (!temFilmeGratis || voiceMode !== 'characters' || origem?.episodioDe || duracao <= 15) return
    const ajuste = decidirDescidaFilmeGratis({
      engine: motor, requestedSeconds: duracao, balance: saldo, paid: contaPaga, freeFilmEntitled: temFilmeGratis,
      shortSeconds: 15, shortVisible: quinzeDisponivel, custoSeedance: s => custoDoMotor('seedance', s, false, regra),
    })
    if (ajuste.descer) setDuracao(15)
  }, [temFilmeGratis, voiceMode, origem?.episodioDe, duracao, saldo, contaPaga, motor, regra, quinzeDisponivel])

  // O link pede 35 ou 60 s: se a conta tem o filme grátis abre em 15 s; se o saldo não paga, na maior duração que ele paga. Vale na chegada e na volta do cadastro.
  useEffect(() => {
    if (!contaLida || sugerida === null || touched.current || motor !== 'seedance') return
    const cabe = contaLida.gratis ? 15 : duracaoDaUrlNaEntrada({ durUrl: sugerida, balance: contaLida.saldo as number, autoStart: false, custoSeedance: s => custoDoMotor('seedance', s, false, regra) })
    setDuracao(cabe ?? Math.min(sugerida, MAX_NEW_FILM_SECONDS))
  }, [contaLida, sugerida, motor, regra])

  useEffect(() => {
    if (!folha) return
    const fechar = (e: KeyboardEvent) => { if (e.key === 'Escape') setFolha(false) }
    window.addEventListener('keydown', fechar)
    return () => window.removeEventListener('keydown', fechar)
  }, [folha])

  const siteNovoActive = useSiteNovoActive()
  useEffect(() => {
    if (!entry || entry.draftId || entry.resumed || entry.verbatim || ideiaInicial || actor === undefined) return
    const hash = window.location.hash ?? ''
    const customCast = entry.look === 'animated3d' && hash.startsWith('#own-cast=')
    if (!customCast && !hash.startsWith('#home-film=')) return
    let text: string | null = null
    try {
      const owner = (customCast || siteNovoActive) && !typedInEditor.current && (entry.visitor ? actor === null : Boolean(actor)) ? actor : undefined
      text = takeHomeFilmIdea(customCast ? hash.replace('#own-cast=', '#home-film=') : hash, entry.visitor && actor === null && !typedInEditor.current, sessionStorage, Date.now(), owner, customCast || siteNovoActive)
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    } catch { /* Continue with the ordinary editor when local browser storage is blocked. */ }
    if (text !== null) {
      homeIdea.current = true
      homeIdeaActor.current = customCast || siteNovoActive ? actor : null
      setTexto(text)
    }
  }, [siteNovoActive, actor, entry, ideiaInicial])

  useEffect(() => {
    const trocou = homeIdeaActor.current !== undefined && actor !== undefined && actor !== homeIdeaActor.current
    if (trocou) {
      // Trocou a conta: nada do que estava na caixa passa para a nova. O rascunho de quem saiu fica guardado no nome dela.
      homeIdeaActor.current = undefined
      retornoPago.current = null
      restoredDraft.current = undefined
      setRestoredCheckout(undefined)
      voiceTap.current = null
      setAvisoDeVolta('')
      setHd1080Escolhido(false)
      homeIdea.current = false
      teveTexto.current = false; typedInEditor.current = false
      setTexto('')
      setCaixaLivre(null)
      if (sugestao) {
        agora.current = { ...agora.current, ajustes: antesDoProximo.current ?? agora.current.ajustes }
        voltarAjustes()
      }
      proximoVisto.current = null; proximoPedido.current = false; limpou.current = false
    }
    const naCaixa = trocou ? '' : caixa.current?.value.trim() ?? ''
    if (!entry) return
    // Back may reuse the original document from before replaceState.
    // For guests only, read the opaque return id from the restored address.
    const draftId = entry.visitor && typeof window !== 'undefined' && window.location?.pathname === '/create/film'
      ? homeFilmDraftFromPath('/create/film' + window.location.search) ?? entry.draftId
      : entry.draftId
    if (draftId && (actor === undefined || (!entry.visitor && !actor))) return
    if (draftId && entry.visitor && (actor !== null || typedInEditor.current)) return
    // Back may reopen the same signup URL. The owner's newer edits win for that exact return.
    const checkoutParam = CHECKOUT_EDITOR_RETURN_1112 && typeof window !== 'undefined' ? new URLSearchParams(window.location?.search).get('checkout_return') : null
    const checkoutId = checkoutParam ?? undefined
    const noFilm = typeof window !== 'undefined' && window.location?.pathname === '/create/film'
    // Explicit returns must never pick up a different film from this tab.
    const emptyReceipt = noFilm && new URLSearchParams(window.location.search).get('intent_campaign') === 'checkout_empty'
    if (!checkoutId && emptyReceipt && !typedInEditor.current) return
    const volta = noFilm && !checkoutId && actor !== undefined ? consumirParada(entry.visitor || typedInEditor.current ? null : actor) : null
    const libraryReturn = !entry.visitor && actor && !typedInEditor.current && noFilm
      ? volta?.rascunho ?? (checkoutId ? checkoutForEditor(actor, checkoutId) : takeLibraryFilmDraft(actor)) : null
    // The Home handoff consumed its hash above. Discard the older Library return for this URL.
    if (libraryReturn && homeIdea.current && !checkoutId && !draftId) return
    if (checkoutId && libraryReturn && editorCheckoutHref() === '/create/film?checkout_return=' + checkoutId) clearEditorCheckout()
    if (!libraryReturn && draftId && draftId === restoredDraft.current) return
    // IDEIA-DA-ABA-2512 — nada mais novo chegou: volta o que a pessoa tinha na caixa, com os ajustes dela. Texto vindo da home ou de Cartoons entra sozinho.
    const linkSource = draftId && !checkoutId && !ideiaInicial && !typedInEditor.current && !naCaixa ? filmHandoff(draftId) : undefined
    const local = !(entry.naCriacao?.aviso && ideiaInicial) && !libraryReturn && actor !== undefined && !homeIdea.current && !typedInEditor.current && !naCaixa.replace(ideiaInicial.trim(), '')
      ? ideiaDaAba(actor, ideiaInicial, linkSource && entry.visitor ? undefined : draftId) : null
    // A guest edit must match this exact handoff, not just another idea in the same tab.
    // Uma volta consumida só pode reabrir a cópia desse mesmo recibo e dessa conta.
    const daAba = checkoutId && (local?.ajustes as { checkoutId?: string } | undefined)?.checkoutId !== checkoutId ? null
      : linkSource && entry.visitor && local?.retomada !== draftId ? null : local
    // A recusa de texto longo permite editar o excesso. Só o envio exige o limite.
    const anteriorDaAba = daAba?.tela === 'film' ? daAba.ajustes as GuestFilmDraft | undefined : undefined
    const comAjustes = anteriorDaAba && anteriorDaAba.text === daAba?.texto && validEditorFilmDraft({ ...anteriorDaAba, text: '' }) ? anteriorDaAba : null
    if (daAba) { homeIdeaActor.current = actor; restoredDraft.current = daAba.retomada }
    const guardado = actor ? proximoDaAba(actor) : null
    if (guardado && actor) proximoVisto.current = { dono: actor, id: guardado.proximo.filme.id }
    // O texto que volta é exatamente o que estava ligado ao episódio: a etiqueta e o filme de origem voltam com ele.
    const religar = (voltou: string, comOsAjustes: boolean) => {
      if (!guardado || !actor || !proximoNaCaixa || guardado.naCaixa !== voltou) return
      proximoPedido.current = guardado.encerrado
      if (comOsAjustes) { antesDoProximo.current = agora.current.ajustes; ajustarAoFilme(guardado.proximo) }
      setSugestao({ dono: actor, p: guardado.proximo })
      setOrigem({ episodioDe: guardado.proximo.filme.id })
    }
    if (daAba && linkSource?.retried) finishFilmRecovery()
    if (daAba && !comAjustes) { setTexto(daAba.texto); religar(daAba.texto, true); return }
    // A última escolha explícita da voz vence: o toque, ou a voz de um link diferente do que abriu este rascunho. O texto volta; a voz e os ajustes que ela pede ficam.
    const vozNova = voiceTap.current ?? (initialVoiceMode && !draftId && !checkoutId && comAjustes?.vozDoLink !== initialVoiceMode ? initialVoiceMode : null)
    if (daAba && comAjustes && vozNova && Boolean(comAjustes.dialogue) !== (vozNova === 'characters')) { setTexto(daAba.texto); religar(daAba.texto, false); return }
    const adiado = !checkoutId && !draftId && !entry.visitor && !ideiaInicial.trim() && !homeIdea.current && !typedInEditor.current && !naCaixa
      ? filmeAdiadoGuardado(actor)?.draft : null
    const saved = libraryReturn ?? comAjustes ?? adiado ?? (draftId
      ? restoreFilm(draftId, !entry.visitor, ideiaInicial ? undefined : actor, entry.homeDraftCallbackOwner) ?? (entry.visitor && actor === null ? pendingHomeFilm(draftId) : null)
      : null)
    // ROTEIRO-LONGO-2312 — sem outro texto chegando, a caixa vazia abre a parte 2 do roteiro que a pessoa dividiu.
    const caixaVazia = !checkoutId && !saved && !draftId && !entry.visitor && !ideiaInicial.trim() && !homeIdea.current && !typedInEditor.current && !naCaixa
    const parte2 = caixaVazia ? parte2Guardada(actor) : null, segunda = parte2 ?? (caixaVazia ? textoInteiroGuardado(actor) : null)
    if (segunda) {
      homeIdeaActor.current = actor
      touched.current = true
      setEscolhido(segunda.engine === 'hollywood' ? 'hollywood' : 'seedance')
      setTexto(segunda.text); setFormato(segunda.aspect); setDuracao(segunda.duration); setLingua(segunda.language); setPalavraPorPalavra(true)
      if (showFilmStyle && segunda.look) setStyleChoice({ initial: segunda.look, chosen: segunda.look, changed: segunda.look_changed === true })
      setDica(roteiroCopy(parte2 ? 'pronta' : 'inteiro'))
      return
    }
    if (!saved) {
      if (draftId && linkSource && !linkSource.retried && !homeIdea.current) {
        if (recoveringDraft.current !== draftId) {
          recoveringDraft.current = draftId
          window.location.replace('/go/' + linkSource.token + '?restore=' + linkSource.at)
        }
        return
      }
      if (draftId && !ideiaInicial?.trim() && !homeIdea.current) setAviso('This draft has expired or is unavailable in this tab.')
      if (caixaVazia && actor && !checkoutId) setCaixaLivre(actor)
      return
    }
    if (!daAba && linkSource?.retried) finishFilmRecovery()
    restoredDraft.current = draftId ?? daAba?.retomada
    if (checkoutId && (libraryReturn || daAba)) setRestoredCheckout(checkoutId)
    if (saved.homeHandoff || libraryReturn) homeIdeaActor.current = actor
    if (libraryReturn?.retomadaPaga && checkoutId && actor) retornoPago.current = actor
    if (volta) {
      const { motivo, idioma, assinante } = volta
      setAvisoDeVolta(volta.aviso)
      void trackClosedEvent('parada_voltou_ao_editor_2812', { motivo, idioma, assinante })
      window.requestAnimationFrame(() => {
        const campo = caixa.current
        if (!campo || typedInEditor.current || homeIdeaActor.current !== actor) return
        // Com o episódio pronto na frente, o campo está guardado: o foco vai para o botão que o abre.
        if (campo.hidden) { document.querySelector<HTMLElement>('[aria-controls="cx-ideia"]')?.focus({ preventScroll: true }); return }
        const celular = !window.matchMedia('(pointer: fine)').matches
        if (celular) campo.readOnly = true
        campo.focus({ preventScroll: true })
        if (celular) campo.readOnly = false
      })
    }
    setAviso(saved.duration > MAX_NEW_FILM_SECONDS ? 'New films are available up to 60 s. Review the duration before generating.' : entry.adjustment || null)
    // Quem não mexeu na duração volta do cadastro com a do link, para o saldo da conta decidir como na chegada.
    const aberta = saved.sugerida ?? null
    touched.current = voiceTap.current !== null || aberta === null
    if (aberta !== null) setSugerida(aberta)
    if (saved.origem) setOrigem(saved.origem)
    else religar(saved.text, false)
    if (saved.origem?.episodioDe) {
      setOriginalDoLink(saved.episodioEditado ? '' : saved.text)
      // O recibo dos planos traz a origem inclusive para a caixa automática.
      if (ativo && guardado && saved.origem.episodioDe === guardado.proximo.filme.id &&
          lerEpisodioPronto(guardado.proximo.texto)) religar(saved.text, false)
    }
    const allowedEngine = (key: string) => motoresCandidatos().includes(key) ? key : 'seedance'
    setCamera(CAMERA_PRESETS.find(item => item.key === saved.camera)?.key ?? '')
    setTexto(saved.text)
    setPalavraPorPalavra(saved.verbatim)
    if (saved.hd1080) setHd1080Escolhido(true) // SAIDA-DA-PAREDE-2712
    // A conta pode chegar depois da escolha, de Undo ou de uma troca de duração.
    // O preset escolhido na tela já está aplicado, inclusive seus ajustes.
    if (voiceTap.current === 'characters') return
    setEscolhido(allowedEngine(saved.engine))
    setFormato(saved.aspect); setDuracao(Math.min(saved.duration, MAX_NEW_FILM_SECONDS)); setLingua(saved.language)
    linguaTocada.current = saved.linguaEscolhida === true // KINEO-LINGUA-DA-IDEIA-2612 — a escolha volta com o rascunho
    if (saved.verbatim && !saved.dialogue) {
      const longo = medirRoteiro({ texto: saved.text, motor: allowedEngine(saved.engine), duracao: saved.duration, lingua: saved.language, opcoes: duracoesDoMotor(allowedEngine(saved.engine)) })
      if (longo || (allowedEngine(saved.engine) === 'seedance' && saved.duration === 15 && falaLongaDoGratis(saved.text, linguaDaFala(saved.text, saved.language)))) setDica('medir')
    }
    if (showFilmStyle && ['photoreal', 'animated3d', 'anime'].includes(saved.look ?? '') && saved.look) setStyleChoice({ initial: saved.look, chosen: saved.look, changed: saved.look_changed === true })
    if (voiceTap.current === 'narrator') return
    if (saved.dialogue && filmVoiceEnabled()) {
      setVoiceMode('characters')
      const previous = saved.dialogue.look
      const style = showFilmStyle && previous && ['photoreal','animated3d','anime'].includes(previous)
        ? { initial: previous, chosen: previous, changed: saved.dialogue.look_changed === true } : null
      setBeforeDialogue({ ...saved.dialogue, duration: Math.min(saved.dialogue.duration, MAX_NEW_FILM_SECONDS), style, engine: allowedEngine(saved.dialogue.engine), voice: 'narrator' })
    } else {
      setVoiceMode('narrator')
      setBeforeDialogue(null)
    }
    setVoiceNotice('')
  }, [entry?.draftId, actor])

  // Enquanto a conta carrega, o rascunho mantém a escolha. O pedido continua exigindo HD disponível.
  const hdNoRascunho = hd1080Ligado || (checkingAccount && hd1080Escolhido)
  const agora = useRef({ texto, voiceMode, ajustes: { duracao, formato, lingua, motor: escolhido, estilo: styleChoice, origem } })
  agora.current = { texto, voiceMode, ajustes: { duracao, formato, lingua, motor: escolhido, estilo: styleChoice, origem } }
  /** Os ajustes do filme anterior, como o botão Next episode. O que o endereço pediu e o que a pessoa já mudou ficam. */
  function ajustarAoFilme(p: ProximoNaCaixa) {
    if (touched.current) return
    const a = p.ajustes, motorDele = motorDoLink === 'seedance' && a.engine && motoresCandidatos().includes(a.engine) ? a.engine : motorDoLink
    if (a.voiceMode && filmVoiceEnabled()) setVoiceMode(a.voiceMode)
    setEscolhido(motorDele)
    if (a.seconds && !entry?.duration) setDuracao(Math.min(durationOnSwitch(a.seconds, duracoesDoMotor(motorDele, motorDele === 'hollywood')), MAX_NEW_FILM_SECONDS))
    if (a.aspect && entry?.aspect === '9:16') setFormato(a.aspect)
    if (a.language && entry?.language === 'auto') setLingua(a.language)
    if (showFilmStyle && a.look && !entry?.look) setStyleChoice(s => s?.changed ? s : { initial: a.look!, chosen: a.look!, changed: false })
  }
  function voltarAjustes() {
    const antes = antesDoProximo.current
    antesDoProximo.current = null
    setSugestao(null)
    setOrigem(antes?.origem)
    // A troca de texto desfaz o vínculo, mas mantém a conversa e seus ajustes.
    if (antes && !touched.current && voiceMode !== 'characters') {
      setDuracao(antes.duracao); setFormato(antes.formato); setLingua(antes.lingua); setEscolhido(antes.motor)
      setStyleChoice(s => s?.changed ? s : antes.estilo)
    }
  }
  useEffect(() => {
    if (PROXIMO_NA_CAIXA_2612 !== 'public' || !proximoNaCaixa || !entry || !caixaLivre || caixaLivre !== actor) return
    let vale = true
    void lerProximo(caixaLivre).then(p => {
      const mostrado = proximoDaAba(caixaLivre)
      if (!vale || !p || (mostrado?.encerrado && mostrado.proximo.filme.id === p.filme.id) || proximoPedidoHaPouco(caixaLivre, p.filme.id)) return
      // Enquanto a resposta vinha, a pessoa começou a escrever ou escolheu outra coisa: vale o dela.
      if (typedInEditor.current || agora.current.texto.trim() || caixa.current?.value.trim() || agora.current.voiceMode === 'characters') return
      antesDoProximo.current = agora.current.ajustes
      homeIdeaActor.current = caixaLivre
      proximoVisto.current = { dono: caixaLivre, id: p.filme.id }
      proximoPedido.current = false
      const anterior = mostrado?.proximo
      const mesmo = anterior && anterior.filme.id === p.filme.id && anterior.numero === p.numero && anterior.texto === p.texto
      if (mesmo && mostrado?.hd1080 && !touched.current) setHd1080Escolhido(true)
      const episodio = mesmo ? { ...p, ajustes: { ...p.ajustes, voiceMode: anterior.ajustes.voiceMode ?? p.ajustes.voiceMode, seconds: anterior.ajustes.seconds, look: anterior.ajustes.look } } : p
      const vozDoLink = initialVoiceMode && (!mesmo || anterior.ajustes.vozDoLink !== initialVoiceMode)
      ajustarAoFilme(vozDoLink ? { ...episodio, ajustes: { ...episodio.ajustes, voiceMode: initialVoiceMode } } : episodio)
      setOrigem({ episodioDe: p.filme.id })
      setSugestao({ dono: caixaLivre, p })
      setTexto(p.texto)
      void trackEvent(PROXIMO_EVENTOS.preencheu, { video_id: p.filme.id, episode_number: p.numero, chars: p.texto.length })
    })
    return () => { vale = false }
  }, [caixaLivre, actor, proximoNaCaixa])
  // O texto deixou de ser o nosso (limpou, apagou, colou ou escolheu outra ideia): a etiqueta sai e os ajustes voltam ao que eram.
  useEffect(() => {
    if (!sugestao || !proximo) return
    if (aindaEhOProximo(texto, proximo.texto)) {
      // A sugestão intacta fica só no episódio desta conta, nunca na caixa compartilhada com a home.
      const ajustes = { ...proximo.ajustes, voiceMode, seconds: duracao, look: selectedLook ?? proximo.ajustes.look, vozDoLink: initialVoiceMode }
      guardarProximoDaAba(sugestao.dono, { ...proximo, ajustes }, texto, proximoPedido.current, hdNoRascunho)
      return
    }
    voltarAjustes()
    guardarProximoDaAba(sugestao.dono, proximo, '', true)
    void trackEvent(PROXIMO_EVENTOS.limpou, { video_id: proximo.filme.id, how: limpou.current ? 'button' : texto.trim() ? 'replaced' : 'erased' })
    limpou.current = false
  }, [texto, sugestao, deOutraConta, voiceMode, duracao, selectedLook, hdNoRascunho])

  const teveTexto = useRef(false)
  useEffect(() => {
    if (deOutraConta) return // o texto que está saindo não é da conta nova
    if (actor && texto.trim() && texto !== ideiaInicial && homeIdeaActor.current === undefined) homeIdeaActor.current = actor // o texto é de quem o escreveu
    if (texto.trim()) teveTexto.current = true
    if (!entry || actor === undefined || !teveTexto.current) return
    const guestLink = entry.visitor && actor === null && entry.draftId && filmHandoff(entry.draftId)
    const retomada = (guestLink || (!entry.visitor && actor)) && !ideiaInicial && (!entry.draftId || restoredDraft.current === entry.draftId) ? restoredDraft.current : undefined
    const { draft } = signupFilmDraft()
    const { origem: _origem, sugerida: _sugerida, ...ajustes } = draft
    // O nosso texto sem mudança não vira ideia dela: não aparece em Cartoons nem na home. Depois de pedido, sim, para voltar dos planos com ele.
    const checkoutId = restoredCheckout
    guardarIdeiaDaAba(actor, { tela: 'film', texto: texto === proximo?.texto && !proximoPedido.current && !checkoutId ? '' : texto, base: ideiaInicial,
      ajustes: { ...(retomada || checkoutId ? draft : ajustes), ...(checkoutId ? { checkoutId } : {}), ...(initialVoiceMode ? { vozDoLink: initialVoiceMode } : {}) }, retomada })
    if (actor && checkoutId) {
      const copia = ideiaDaAba(actor, ideiaInicial)?.ajustes as (GuestFilmDraft & { checkoutId?: string }) | undefined
      if (copia?.checkoutId === checkoutId && copia.text === texto && Boolean(copia.dialogue) === Boolean(draft.dialogue)) {
        forgetCheckoutDraft(actor, checkoutId)
      }
    }
  }, [entry, actor, proximo, texto, motor, duracao, formato, lingua, palavraPorPalavra, selectedLook, styleChoice?.changed, camera, voiceMode, beforeDialogue, hdNoRascunho, initialVoiceMode, restoredCheckout])

  useEffect(() => {
    if (!entry || entry.visitor || !actor) return
    function save(event: MouseEvent) {
      if (!actor || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
      const toPricing = Boolean(editorPricingLink(event))
      if (!link || link.origin !== window.location.origin || (!toPricing && link.pathname !== '/library') || (link.target && link.target !== '_self')) return
      if (toPricing) clearEditorCheckout()
      if (toPricing && !texto.trim()) return
      const checkoutId = crypto.randomUUID()
      const saved = leaveFilmForLibrary(actor, {
        ...(ativo && origem?.episodioDe && texto !== (proximo?.texto ?? originalDoLink) ? { episodioEditado: true as const } : {}),
        ...(origem ? { origem } : {}), text: texto, camera, look: selectedLook, ...(styleChoice?.changed && { look_changed: true }), engine: motor, duration: duracao, aspect: formato, ...(hdNoRascunho ? { hd1080: true as const } : {}),
        language: lingua, ...(linguaTocada.current ? { linguaEscolhida: true as const } : {}), verbatim: palavraPorPalavra,
        dialogue: dialogueDraft(),
      }, checkoutId)
      if (checkoutId && saved) {
        tagEditorCheckoutHistory('film', checkoutId)
        if (!toPricing) return
        rememberEditorCheckout('film', checkoutId)
        const plans = editorPlansHref(link.href, actor, 'film', checkoutId)
        if (plans !== link.href) {
          event.preventDefault()
          window.location.assign(plans)
        }
      }
    }
    document.addEventListener('click', save, true)
    return () => document.removeEventListener('click', save, true)
  }, [entry, actor, texto, camera, selectedLook, styleChoice?.changed, motor, duracao, formato, lingua, palavraPorPalavra, voiceMode, dialoguePreset, beforeDialogue, hdNoRascunho, ativo, origem, proximo, originalDoLink])

  const maisOpcoes = useMemo(() => {
    const q = new URLSearchParams({ avancado: '1', engine: motor, intent_campaign: campanha })
    if (texto.trim() && texto.length < 1500) q.set('prompt', texto)
    if (selectedLook) q.set('look', selectedLook)
    if (selectedLook && styleChoice?.changed) q.set('look_changed', '1')
    const { voice_mode } = voiceModeFields(effectiveVoice)
    if (voice_mode === 'characters') {
      q.set('duration', String(duracao))
      if (dialoguePreset) q.set('language', 'en')
    }
    if (voice_mode) q.set('voice_mode', voice_mode)
    return `/studio?${q.toString()}`
  }, [motor, campanha, texto, selectedLook, styleChoice?.changed, effectiveVoice, duracao, dialoguePreset])

  const requestedDuration = entry && readPastedDirectives(texto, opcoesDuracao).suggestedDuration
  const firstFilmFree = Boolean(entry?.confirmedCountry && (entry.visitor || temFilmeGratis) && duracao === 15 &&
    motor === 'seedance' && !palavraPorPalavra && (!requestedDuration || requestedDuration === 15))
  const verifyingOffer = useRef(false)
  // Um clique, um pedido: enquanto a página troca, o segundo clique do mesmo texto não envia de novo. Se a troca não acontecer, em 6 s o botão volta a valer.
  const enviado = useRef({ em: 0, texto: '' })
  const currentOrder = useRef('')
  const order = JSON.stringify([texto, motor, duracao, formato, lingua, linguaTocada.current, palavraPorPalavra, selectedLook, effectiveVoice, camera])
  currentOrder.current = order
  useEffect(() => () => { currentOrder.current = '' }, [])
  function dialogueDraft(): GuestFilmDraft['dialogue'] {
    if (voiceMode !== 'characters') return null
    // Um link, uma edição ou um pedido retomado pode não ter histórico de Undo.
    if (!beforeDialogue) return { engine: motor, duration: duracao, aspect: formato, language: lingua, look: selectedLook, ...(styleChoice?.changed && { look_changed: true }) }
    return { engine: beforeDialogue.engine, duration: beforeDialogue.duration, aspect: beforeDialogue.aspect,
      language: beforeDialogue.language, look: beforeDialogue.style?.chosen ?? entry?.look, ...(beforeDialogue.style?.changed && { look_changed: true }) }
  }
  function signupFilmDraft(): { draft: GuestFilmDraft; fromHome: boolean } {
    // O visitante pode entrar numa conta da casa. Uma edição anterior ao login também é dele.
    const guardarEdicao = ativo || (entry?.visitor && EPISODIO_PRONTO_2912 === 'casa')
    const draft: GuestFilmDraft = {
      ...(guardarEdicao && origem?.episodioDe && texto !== (proximo?.texto ?? originalDoLink) ? { episodioEditado: true as const } : {}),
      text: texto, ...(camera ? { camera } : {}), look: styleChoice?.chosen ?? entry?.look, ...(styleChoice?.changed && { look_changed: true }), engine: motor,
      duration: duracao, aspect: formato, language: lingua, ...(linguaTocada.current ? { linguaEscolhida: true as const } : {}), verbatim: palavraPorPalavra,
      ...(origem ? { origem } : {}), ...(sugerida !== null && !touched.current ? { sugerida } : {}), ...(hdNoRascunho ? { hd1080: true as const } : {}),
      dialogue: dialogueDraft(),
    }
    return { draft, fromHome: homeIdea.current }
  }
  // KINEO-LINGUA-DA-IDEIA-2612 — inglês que a pessoa não escolheu (veio da página ou do rascunho) é só o padrão: vale a língua do texto. A fala dos personagens segue em inglês.
  function escolherLingua(l: string) { touched.current = true; linguaTocada.current = true; if (l !== 'en') switchToNarrator('language', 'Narrator selected because dialogue needs English.'); setLingua(l) }
  const inglesPadrao = (l: string) => l === 'en' && !linguaTocada.current && !dialoguePreset && effectiveVoice !== 'characters'
  const linguaDaFala = (t: string, escolhida: string) => linguaDoRoteiro({ hint: escolhida === 'auto' ? 'en' : escolhida, explicita: escolhida !== 'auto' && !inglesPadrao(escolhida), texto: t, motor: 'seedance' }).language
  // ROTEIRO-LONGO-2312 — o roteiro próprio que não cabe para aqui, com o preço e a saída, antes de qualquer espera.
  function medirRoteiro(f: { texto: string; motor: string; duracao: number; lingua: string; opcoes: readonly number[]; extra?: (s: number) => number; aoGerar?: boolean }): LimiteDoRoteiro | null {
    if (f.aoGerar && typeof adiarMedida0101 === 'function' && adiarMedida0101(actor, f.motor, f.duracao, f.texto)) return null
    if (f.motor !== 'seedance' && f.motor !== 'hollywood') return null
    if (f.motor === 'hollywood' && (!moldura || !kling4 || kling4AoVivo(kling4))) return null // Kling 4.0 tem régua própria no servidor
    return limiteDoRoteiro({
      script: f.texto, engine: f.motor, duration: f.duracao, opcoes: f.opcoes, saldo,
      language: linguaDoRoteiro({ hint: f.lingua === 'auto' ? 'en' : f.lingua, explicita: f.lingua !== 'auto' && !inglesPadrao(f.lingua) && !(origem && !linguaTocada.current), texto: f.texto, motor: f.motor }).language,
      custo: s => custoDoMotor(f.motor, s, false, regra) + (f.extra?.(s) ?? 0),
    })
  }
  const [dica, setDica] = useState<string | null>(null) // 'medir' = enquanto a pessoa encurta, a frase acompanha o texto e some quando cabe
  const limiteAoEncurtar = dica === 'medir' && palavraPorPalavra ? medirRoteiro({ texto, motor, duracao, lingua, opcoes: opcoesDuracao }) : null
  // FALA-GRATIS-ANTES-2312 — quem voltou para encurtar o filme grátis de 15 s vê quantas palavras cabem no ritmo do texto dela.
  const gratisAoEncurtar = dica === 'medir' && palavraPorPalavra && !contaPaga && motor === 'seedance' && duracao === 15 ? falaLongaDoGratis(texto, linguaDaFala(texto, lingua)) : null
  const dicaNaTela = dica !== 'medir' ? dica : limiteAoEncurtar ? dicaDoRoteiro(limiteAoEncurtar)
    : gratisAoEncurtar ? roteiroCopy('gratisDica', { w: gratisAoEncurtar.palavrasQueCabem, p: gratisAoEncurtar.palavras }) : null
  // SAIDA-DA-PAREDE-2712 — fechou os planos sem pagar, apertou voltar ou recarregou: a linha fica enquanto faltar crédito para este texto. O saldo é o de agora, e o preço é o da função que cobra.
  useEffect(() => { setParou(entry && !entry.visitor && actor ? oQueParou(actor) : null) }, [entry, actor])
  useEffect(() => {
    if (!parou) return
    let vivo = true
    const reler = () => { void fetch('/api/credits', { cache: 'no-store', credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).then(d => {
      if (vivo && typeof d?.credits === 'number') {
        setSaldo(d.credits)
        setDeviceFilm(nativeFilmApp() ? undefined : d.deviceFilm)
        if (d.deviceFilm && !nativeFilmApp()) setTemFilmeGratis(false)
      }
    }).catch(() => { /* vale o saldo que já estava */ }) }
    window.addEventListener('creditsChanged', reler)
    return () => { vivo = false; window.removeEventListener('creditsChanged', reler) }
  }, [parou])
  useEffect(() => { if (parou && motor === 'hollywood' && !kling4) void checkKling() }, [parou, motor]) // o preço do Kling 4.0 vem do servidor
  const semPreco = motor === 'hollywood' && !kling4, saldoAgora = saldo ?? parou?.saldo ?? null
  const preco = custoDoMotor(motor, duracao, kling4AoVivo(kling4), regra) + (motor === 'seedance' && hd1080Ligado ? precoStandard : 0) // em 1080p, o dobro
  const faltam = saldoAgora === null ? 0 : preco - saldoAgora
  const naFalta = parou !== null && (contaLida !== null || !checkingAccount) && !deOutraConta && !firstFilmFree && (semPreco || faltam > 0) && aindaEhOProximo(texto, parou.texto)
  const faltaVista = useRef(false)
  useEffect(() => {
    if (!naFalta || faltaVista.current) return
    faltaVista.current = true
    void trackEvent('wall_return_shown', { missing: semPreco ? null : faltam, credits: saldoAgora, engine: motor, duration: duracao, paid: contaPaga })
  }, [naFalta])
  const [longo, setLongo] = useState<{ limite: LimiteDoRoteiro; paths: string[]; atual: () => boolean } | null>(null)
  const seguirCom = useRef<{ texto: string; duracao: number; paths: string[]; atual: () => boolean } | null>(null)
  function seguirComRoteiro() {
    if (!longo) return
    const { limite, paths, atual } = longo
    const proximo = limite.tipo === 'divide' ? limite.parte1 : texto
    if (limite.tipo === 'divide' && !guardarParte2(actor, limite.parte1, {
      text: limite.parte2, look: selectedLook, ...(styleChoice?.changed && { look_changed: true }), engine: motor, duration: limite.segundosDaParte2, aspect: formato, language: lingua, verbatim: true, dialogue: null })) {
      setLongo(null); setAviso(roteiroCopy(motivoSemParte2(actor)))
      return
    }
    seguirCom.current = { texto: proximo, duracao: limite.segundos, paths, atual }
    touched.current = true
    setLongo(null); setAviso(null); setDica(null); setTexto(proximo); setDuracao(limite.segundos)
  }
  useEffect(() => {
    const s = seguirCom.current
    if (!s || s.texto !== texto || s.duracao !== duracao) return
    seguirCom.current = null
    void gerarComReferencias(s.paths, s.atual)
  })
  function encurtarRoteiro() {
    if (!longo) return
    setDica('medir'); setLongo(null)
    window.requestAnimationFrame(() => caixa.current?.focus())
  }
  const avisoDoRoteiro = longo ? <RoteiroLongo limite={longo.limite} superficie="film" conta={actor} aoSeguir={seguirComRoteiro} aoEncurtar={encurtarRoteiro} /> : null
  const [signupStep, setSignupStep] = useState<'opening' | 'starting' | null>(null)
  const continuing = useRef(false)
  const canContinue = (id: string) => matchesGenerate(id, order, actor, entry?.homeDraftCallbackOwner)
  useEffect(() => {
    if (signupStep !== 'opening') return
    const release = () => {
      enviado.current = { em: 0, texto: '' }
      setSignupStep(null)
    }
    const timer = setTimeout(() => {
      forgetSignupFilm()
      release()
    }, 8_000)
    // Leave the request for the next page, but don't cache a blocked editor.
    const leaving = () => {
      clearTimeout(timer)
      release()
    }
    window.addEventListener('pagehide', leaving)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pagehide', leaving)
    }
  }, [signupStep])

  useEffect(() => {
    if (!entry || window.location.pathname !== '/create/film') return
    return cancelOnHistoryReturn(() => {
      continuing.current = false
      enviado.current = { em: 0, texto: '' }
      setSignupStep(null)
    })
  }, [entry?.draftId])

  useEffect(() => {
    const id = entry?.draftId
    if (!id || entry.visitor || !actor || checkingAccount || continuing.current ||
        restoredDraft.current !== id || window.location.pathname !== '/create/film') return
    if (!texto && !typedInEditor.current) return
    if (typedInEditor.current || deOutraConta || !canContinue(id) ||
        (!firstFilmFree && (saldo === null || !Number.isFinite(saldo) || semPreco || saldo < preco))) {
      forgetSignupFilm()
      if (signupStep !== null) setSignupStep(null)
      return
    }
    // Let the restored fields settle and show the transition before submitting.
    setSignupStep('starting')
    const timer = setTimeout(() => {
      if (!canContinue(id) || typedInEditor.current || currentOrder.current !== order) {
        setSignupStep(null)
        forgetSignupFilm()
        return
      }
      continuing.current = true
      void gerarComReferencias([], () => true, id).finally(() => {
        forgetSignupFilm()
        continuing.current = false
        setSignupStep(null)
      })
    }, 700)
    return () => clearTimeout(timer)
  }, [entry?.draftId, entry?.homeDraftCallbackOwner, actor, checkingAccount, deOutraConta, order, saldo, preco, semPreco, firstFilmFree])

  function gerar() { return gerarComReferencias([], () => true) }
  async function gerarComReferencias(paths: string[], selectionIsCurrent: () => boolean, signupId?: string) {
    if (!signupId && (signupStep || continuing.current)) return
    setAvisoDeVolta('')
    if (deOutraConta) return // a caixa da conta anterior está saindo
    const idea = entry && palavraPorPalavra ? texto : texto.trim()
    const direction = !palavraPorPalavra && CAMERA_PRESETS.find(p => p.key === camera)
    const t = direction ? idea + '\n\n[camera: ' + direction.prompt + ']' : idea
    const recusar = (m: string) => { setAviso(m); caixa.current?.focus() }
    if (!idea.trim()) { caixa.current?.focus(); return }
    if (isStandaloneHttpUrl(idea)) return recusar(CHATGPT_LINK_MESSAGE)
    if (limite.over) return recusar('This text is too long. Shorten it a little and try again.')
    if (direction && promptLimitState(t, limite.max).over) return recusar('Shorten your idea or set camera movement to Automatic.')
    // Usar o texto da caixa, sem aparar nem acrescentar a instrução de câmera.
    const sexual = decideSexualContentRefusal(texto.replace(/\r\n?/g, '\n'))
    if (sexual.refuse) {
      setAviso(sexualContentRefusalMessage(sexual.namedPerson, sexual.match, translateEngine))
      selectRefusedWord(caixa.current, sexual.match)
      void trackEvent('sexual_content_refused_client', refusalEvent(sexual, 'studio_simple', ++refusalStreak.current))
      return
    }
    refusalStreak.current = 0
    if (checkingAccount) return
    if (enviado.current.texto === t && Date.now() - enviado.current.em < 6_000) return
    if (entry?.visitor) {
      try {
        const { draft, fromHome } = signupFilmDraft()
        const next = filmSignup(draft, fromHome)
        const ref = editorBackRef(next,'film')
        if (!ref) throw new Error('Draft unavailable')
        tagGuestEditor('film',ref)
        rememberGenerate(ref, order)
        enviado.current = { em: Date.now(), texto: t }
        setSignupStep('opening')
        window.location.assign(next)
      } catch {
        forgetSignupFilm()
        enviado.current = { em: 0, texto: '' }
        setSignupStep(null)
        recusar('Your browser could not save this draft. Allow session storage and try again.')
      }
      return
    }
    // SEGUNDA-IDEIA-2812 — a mesma ideia, com o filme dela sendo feito: a tela diz isso e fica onde está. Só o servidor diz que está sendo feito; sem resposta, segue como sempre.
    if (SEGUNDA_IDEIA_2812 === 'public' && actor && !contaPaga && saldo !== null && saldo < preco && qualIdeia(actor, t, Date.now()) === 'mesma') {
      if (verifyingOffer.current) return
      verifyingOffer.current = true
      setCheckingAccount(true)
      const fazendo = filmeSendoFeito(await perguntarDoFilme(), Date.now())
      verifyingOffer.current = false
      setCheckingAccount(false)
      if (currentOrder.current !== order) return
      if (fazendo) {
        void trackEvent(SEGUNDA_IDEIA_EVENTO, { same_idea: true, to: 'stay', engine: motor, duration: duracao })
        return recusar(naLinguaDaTela(MESMA_IDEIA_AVISO))
      }
    }
    if (entry && !motorGeravel(motor, flags)) {
      if (motoresEstado === 'fechado') {
        setMotoresEstado('lendo')
        void fetch('/api/me/credits', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(d => {
          const available = flagsDoCorpo(d, filmsDelivered)
          setFlags(available); setMotoresEstado(available ? 'pronto' : 'falhou')
          setAviso(motorGeravel(motor, available) ? 'Engine available. Press Generate to continue.' : 'This engine is unavailable on your current plan. Choose Standard or check your plan.')
        }).catch(() => { setMotoresEstado('falhou'); setAviso('Could not verify engine access. Choose Standard or reload to try again.') })
        return recusar('Checking engine access…')
      }
      return recusar('This engine needs an eligible plan. Choose Standard or check your plan.')
    }
    if (moldura && motor === 'hollywood' && duracao === 30) {
      if (formato !== '9:16' || paths.length) return recusar(translateEngine('Kling 4.0 requires 9:16 without face references. Change the format or choose Standard.'))
      if (!kling4AoVivo(kling4)) {
        if (verifyingOffer.current) return
        verifyingOffer.current = true
        setCheckingAccount(true)
        const live = await checkKling()
        verifyingOffer.current = false
        setCheckingAccount(false)
        if (currentOrder.current !== order) return
        return recusar(translateEngine(kling4AoVivo(live) ? 'Review the cost on Generate.' : 'Check Kling availability or choose Standard.'))
      }
    }
    if (moldura && !opcoesDuracao.includes(duracao)) return recusar(translateEngine('Select an available length for this engine.'))
    if (palavraPorPalavra && effectiveVoice !== 'characters') {
      const limiteDoTexto = medirRoteiro({ texto: idea, aoGerar: true, motor, duracao, lingua, opcoes: opcoesDuracao, extra: s => paths.length ? estrelaSobretaxa(motor, s) : sobretaxaHd1080_2412(creditCostForDuration('cinematic_ai', true, s), s, hd1080LigadoEm(s)) })
      if (limiteDoTexto) { setAviso(null); setLongo({ limite: limiteDoTexto, paths, atual: selectionIsCurrent }); return }
    }
    if (firstFilmFree) {
      if (verifyingOffer.current) return
      verifyingOffer.current = true
      setCheckingAccount(true)
      try {
        const response = await fetch('/api/credits', { cache: 'no-store', credentials: 'same-origin' })
        if (!response.ok) throw new Error('Credits unavailable')
        const checked = await response.json()
        if (checked?.deviceFilm && nativeFilmApp()) delete checked.deviceFilm
        if (!filmeGratisNaCaixa(checked)) {
          setTemFilmeGratis(false)
          if (checked?.deviceFilm) setDeviceFilm(checked.deviceFilm)
          else return recusar('The free film is no longer available. Review the credit cost before continuing.')
        }
        if (currentOrder.current !== order) return
      } catch {
        return recusar('Could not confirm your free film. Try again.')
      } finally {
        verifyingOffer.current = false
        setCheckingAccount(false)
      }
    }
    if (signupId && (!canContinue(signupId) || typedInEditor.current || currentOrder.current !== order)) return
    if (!selectionIsCurrent()) return recusar('Photo selection changed. Review your photos and press Generate again.')
    try {
      if (paths.length) sessionStorage.setItem('kineo:studio:estrela:v1', JSON.stringify({ t: Date.now(), engine: motor, duration: duracao, prompt: t, paths, consent: true }))
      else sessionStorage.removeItem('kineo:studio:estrela:v1')
    } catch { if (paths.length) return recusar('Your photo selection could not be saved. Please try again.') }
    setAviso(null)
    enviado.current = { em: Date.now(), texto: t }
    // A língua que o link do episódio trouxe é um palpite: sem escolha da pessoa, vale a língua do texto.
    const linguaDoPedido = (origem && lingua !== 'auto' && !linguaTocada.current && !dialoguePreset) || inglesPadrao(lingua)
      ? linguaDoRoteiro({ hint: lingua, explicita: false, texto: t, motor }).language : lingua
    registrar('mrr_generate_clicked')
    void trackEvent('studio_simple_generate_clicked', { ...marcaPronto, engine: motor, duration: duracao, aspect: formato, language: lingua, verbatim: palavraPorPalavra, chars: t.length, page_idea_kept: ideiaInicial !== '' && t === ideiaInicial.trim() })
    if (look) {
      void trackEvent('studio_film_style_submitted', { initial_look: styleChoice?.initial ?? look, chosen_look: selectedLook ?? null, changed: (estiloTexto0101 ? styleChoice?.changed : styleChoice?.moved) ?? false })
    }
    try { sessionStorage.setItem('kineo:studio:go:v1', JSON.stringify({ t: Date.now(), engine: motor, prompt: t, language: lingua === 'auto' ? 'en' : lingua })) } catch {}
    if (proximoVisto.current && proximoVisto.current.dono === actor) void trackEvent(PROXIMO_EVENTOS.criou, { video_id: proximoVisto.current.id, text: !proximo ? 'own' : idea.trim() === proximo.texto.trim() ? 'ours' : 'ours_edited', engine: motor, duration: duracao })
    if (entry && actor) { // SAIDA-DA-PAREDE-2712 — se faltar crédito, a volta traz tudo como estava aqui. A etiqueta do próximo episódio tem gaveta própria.
      const { sugerida: _sugerida, origem: deOnde, ...rascunho } = signupFilmDraft().draft
      guardarPedidoDaCaixa(actor, t, { ...rascunho, ...(deOnde && !proximo ? { origem: deOnde } : {}) })
    }
    if (proximo && actor) {
      proximoPedido.current = true
      guardarProximoDaAba(actor, { ...proximo, ajustes: { ...proximo.ajustes, voiceMode, seconds: duracao, look: selectedLook ?? proximo.ajustes.look, vozDoLink: initialVoiceMode } }, texto, true, hdNoRascunho)
      marcarProximoPedido(actor, proximo.filme.id)
      const { origem: _o, sugerida: _s, ...ajustes } = signupFilmDraft().draft
      guardarIdeiaDaAba(actor, { tela: 'film', texto, base: ideiaInicial, ajustes: { ...ajustes, vozDoLink: initialVoiceMode, checkoutId: restoredCheckout } })
    }
    if (origem?.episodioDe) {
      if (handoff && handoff.editorText !== t) rememberEpisodeChoice(handoff.film, { ...handoff.episode, script: t }, t)
      void trackEvent(NEXT_EPISODE_GENERATE_EVENT, { ...marcaPronto, series_parent_video_id: origem.episodioDe, engine: motor, duration: duracao, language: linguaDoPedido })
    }
    if (actor && retornoPago.current === actor) {
      retornoPago.current = null
      void trackEvent(CARD_ENTRY_RESUME_CONFIRMED_EVENT, { engine: motor, duration: duracao, credits: saldoAgora,
        mode: 'cinematic_ai', quality: 'cinematic_ai', cost: preco, stage: 'studio_submit', version: SEM_INICIO_AUTOMATICO_VERSION })
    }
    const destino = pedidoComOrigem(pedidoDoStudioSimples({ motor, texto: t, duracao, formato, lingua: linguaDoPedido, inglesEscolhido: linguaTocada.current, palavraPorPalavra, campanha, publicFilm: Boolean(entry) || publicLookEntry, hd1080: hd1080Ligado && !paths.length, ...(selectedLook ? { look: selectedLook } : {}), ...(filmVoiceEnabled() ? { voiceMode: effectiveVoice } : {}) }), origem) + (estiloTexto0101 && styleChoice?.changed ? '&look_changed=1' : '')
    const referencia = actor && sendFilmRequest(actor, signupFilmDraft().draft, signupId ? destino + '&signup_review=1' : destino)
    if (!referencia) {
      enviado.current = { em: 0, texto: '' }
      return recusar('Your browser could not save this draft. Allow session storage and try again.')
    }
    if (signupId) {
      forgetSignupFilm()
      void trackClosedEvent('signup_continues_film', {}, '/create/film')
      window.location.replace(referencia)
      return
    }
    // Na mesma rota, até o reenvio idêntico precisa de uma montagem limpa.
    if (entry?.naCriacao) window.location.assign(referencia)
    else router.push(referencia)
  }

  // KINEO-STUDIO-NA-MOLDURA-1011 — com a moldura (só /create/film, interruptor CREATE_FILM_INPLACE), troca SÓ o desenho; sem ela, nada muda.
  if (moldura) {
    const escrever = (v: string) => {
      if (!typedInEditor.current && actor) {
        try {
          const url = new URL(window.location.href)
          if (url.pathname === '/create/film' && (url.searchParams.has('checkout_return') || url.searchParams.get('intent_campaign') === 'checkout_empty')) {
            url.searchParams.delete('checkout_return')
            setRestoredCheckout(undefined)
            if (url.searchParams.get('intent_campaign') === 'checkout_empty') url.searchParams.delete('intent_campaign')
            window.history.replaceState(window.history.state, '', url.pathname + url.search)
          }
        } catch { /* The in-memory field remains editable. */ }
      }
      if (!v.trim()) esquecerParte2(actor, texto); if (dica !== 'medir') setDica(null); typedInEditor.current = true; setTexto(v); setAvisoDeVolta(''); setAviso(entry?.adjustment || null); if (v.trim()) registrar('mrr_idea_entered') } // o mesmo onChange da caixa abaixo
    // KINEO-MOTOR-OPCIONAL-1011 — depois de uma falha, reabrir tenta de novo. Até a resposta, só o padrão.
    const abrirMotores = () => {
      if (entry?.visitor) { setMotoresEstado('falhou'); return }
      if (!kling4AoVivo(kling4)) void checkKling()
      if (motoresEstado !== 'fechado' && motoresEstado !== 'falhou') return
      setMotoresEstado('lendo')
      void fetch('/api/me/credits', { cache: 'no-store', credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { const f = flagsDoCorpo(d, filmsDelivered); setFlags(f); setMotoresEstado(f ? 'pronto' : 'falhou') })
        .catch(() => setMotoresEstado('falhou'))
    }
    const motores = motoresEstado === 'pronto' && flags ? motoresOpcionais(flags) : motoresEstado === 'falhou' ? [] : null
    // Só escolhe o que a régua deixa livre (o padrão sempre); trancado e pausado nunca viram o motor do pedido.
    const escolherMotor = (k: string) => {
      const livre = k === 'seedance' || (!entry && k === motorDoLink) || (motores ?? []).some((o) => o.key === k && o.estado === 'livre')
      if (!livre) return
      touched.current = true
      if (k !== 'seedance') { setHd1080Escolhido(false); switchToNarrator('engine', 'Narrator selected because dialogue uses the Standard engine.') } // a imagem em 1080p é do Standard: não volta sozinha depois
      setEscolhido(k)
      const opcoes = duracoesDoMotor(k, kling4AoVivo(kling4))
      if (!opcoes.includes(duracao)) setDuracao(durationOnSwitch(duracao, opcoes))
      void trackEvent('create_engine_chosen', { engine: k, from: motor })
    }

    const alvo = entry?.naCriacao?.sugerida
    const ajuste = avisoDeVolta && alvo && alvo > 0 && opcoesDuracao.includes(alvo) && alvo !== duracao ? (
      <button type="button" className="fa-mais-ideias" onClick={() => {
        touched.current = true; if (alvo !== 15) switchToNarrator('duration', 'Narrator selected because dialogue needs 15 s.'); setDuracao(alvo); setAvisoDeVolta('')
        void trackEvent('refusal_notice_action_clicked', { suggested_duration: alvo })
      }}>{naLinguaDaTela('Use {n} seconds').replace('{n}', String(alvo))}</button>
    ) : null
    return <>{signupStep && <FilmSignupStatus ready={signupStep === 'starting'} />}{avisoDoRoteiro}{moldura({ camera, setCamera, gerarComReferencias,
      initialSample: entry?.initialSample && !typedInEditor.current && homeIdeaActor.current === undefined && texto === ideiaInicial,
      avisoDeVolta: deOutraConta ? '' : avisoDeVolta,
      recuperar: !deOutraConta && (ajuste ?? ((!texto.trim() || entry?.naCriacao?.falhou) && entry?.naCriacao?.recuperar)), ...(entry ? { deviceFilm, visitor: entry.visitor, firstFilmFree, checkingAccount, signupFilmDraft } : {}), motor, texto: deOutraConta ? '' : texto, escrever, caixa, aviso, dica: deviceFilm ? deviceCopy(deviceFilm) : dicaNaTela, limiteMax: limite.max, duracao, opcoesDuracao,
      setDuracao: d => { touched.current = true; if (d !== 15) switchToNarrator('duration', 'Narrator selected because dialogue needs 15 s.'); setDuracao(d) },
      formato, formatos: FORMATOS, setFormato: f => { touched.current = true; if (f !== '9:16') switchToNarrator('aspect', 'Narrator selected because dialogue needs vertical video.'); setFormato(f) },
      ...(pronto && origem?.episodioDe ? { pronto: { ...pronto, video_id: origem.episodioDe, via: proximo ? 'box' : 'link',
        limpar: () => { if (proximo) limpou.current = true; else setOrigem(undefined); escrever('') },
      } } : {}),
      ...(origem && !deOutraConta ? { origem, anterior: handoff ? { titulo: handoff.film.title, video: handoff.film.video, poster: handoff.film.poster } : proximo ? proximo.filme : null } : {}),
      ...(proximo ? { proximo: { serie: proximo.serie, numero: proximo.numero, intacto: texto.trim() === proximo.texto.trim(), limpar: () => { limpou.current = true; escrever(''); caixa.current?.focus() }, ...(actor && lerOferta(proximo.temporada) ? { temporada: { conta: actor, oferta: proximo.temporada! } } : {}) } } : {}),
      lingua, setLingua: escolherLingua,
      palavraPorPalavra, setPalavraPorPalavra: v => { touched.current = true; setPalavraPorPalavra(v) }, maisOpcoes, temFilmeGratis: entry ? false : temFilmeGratis, gerar, contaPaga, ...(hd1080Aberto ? { hd1080: { ligado: hd1080Ligado, cabe: hd1080Cabe, preco: precoStandard * 2, escolher: setHd1080Escolhido } } : {}), motores, motoresEstado, abrirMotores, escolherMotor, kling4, filmStylePicker, ...(filmVoicePicker ? { filmVoicePicker } : {}), ...(naFalta ? { parado: { faltam: semPreco ? null : faltam } } : {}) })}</>
  }

  return (
    <div className={siteNovoActive ? 'ksx edition-palette site-film-edition' : 'ksx'} data-testid="studio-simples">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {siteNovoActive && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + CREATE_EDITION_CSS }} />}
      {avisoDoRoteiro}
      <nav className="ksx-chips" aria-label="What to make">
        {PRODUTOS.map((p) => p.href
          ? <a key={p.rotulo} className="ksx-chip" href={p.href} data-kineo={`studio-simple-${p.rotulo.toLowerCase()}`}><img src={p.img} alt="" loading="lazy" /><b>{p.rotulo}</b></a>
          : <span key={p.rotulo} className="ksx-chip" aria-current="page"><img src={p.img} alt="" loading="lazy" /><b>{p.rotulo}</b></span>)}
      </nav>
      <span className="ksx-marca" aria-hidden="true"><KineoBrandIcon size={30} />Kineo</span>{/* KINEO-CELULAR-A-0611 */}
      <h1>What&apos;s your film about?</h1>
      <div className="ksx-box">
        <textarea
          ref={caixa}
          value={texto}
          rows={4}
          aria-label="Your idea"
          placeholder="One idea is enough. A finished film comes out: voiced, scored and captioned."
          onChange={(e) => {
            setTexto(e.target.value); setAviso(null); if (e.target.value.trim()) registrar('mrr_idea_entered')
            if (process.env.NEXT_PUBLIC_KINEO_STUDIO_FILM_3D === 'true') requestFilmProjection(e.currentTarget)
          }}
        />
        {filmStylePicker}
        {filmVoicePicker}
        {aviso ? <p className="ksx-msg" role="alert">{aviso}</p> : null}
        {dicaNaTela ? <p className="ksx-gratis" role="status">{dicaNaTela}</p> : null}
        <div className="ksx-row">
          <button type="button" className="ksx-set" data-testid="studio-simple-settings" aria-haspopup="dialog" onClick={() => setFolha(true)}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" strokeLinecap="round" aria-hidden="true"><path d="M2 4h7M13 4h1M2 12h1M7 12h7"></path><circle cx="11" cy="4" r="2"></circle><circle cx="5" cy="12" r="2"></circle></svg>Settings<span className="ksx-set-v">{duracao} s · {formato}</span></button>
          <button type="button" className="ksx-go" data-testid="studio-simple-generate" aria-label="Generate" onClick={gerar}>Generate</button>
        </div>
      </div>
      {temFilmeGratis ? <p className="ksx-gratis" data-testid="studio-free-film-line">{LINHA_DO_FILME_GRATIS}</p> : null}
      {filmes.length > 0 ? (
        <>
          <div className="ksx-films">
            {filmes.map((f, i) => (
              <button key={f.id} type="button" className="ksx-film" data-kineo="studio-simple-film" onClick={() => { setTexto(f.ideia ?? f.title); setAviso(null); registrar('mrr_idea_entered'); void trackEvent('studio_best_film_clicked', { film_id: f.id, engine: f.engine, position: i + 1, surface: 'studio_simple' }); caixa.current?.focus() }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.poster} alt="" loading={i < 4 ? 'eager' : 'lazy'} />
                <span>{f.title}</span>
              </button>
            ))}
          </div>
          <p className="ksx-hint">Tap a film to start from its idea.</p>
        </>
      ) : null}
      {folha ? (
        <div className="ksx-dim" onClick={(e) => { if (e.target === e.currentTarget) setFolha(false) }}>
          <div className="ksx-sheet" role="dialog" aria-modal="true" aria-label="Settings">
            <h2>Settings</h2>
            <div><span className="ksx-lab">Length</span><div className="ksx-opts">{opcoesDuracao.map((d) => <button key={d} type="button" className="ksx-opt" aria-pressed={duracao === d} onClick={() => setDuracao(d)}>{d} s</button>)}</div></div>
            <div><span className="ksx-lab">Format</span><div className="ksx-opts">{FORMATOS.map((f) => <button key={f} type="button" className="ksx-opt" aria-pressed={formato === f} onClick={() => setFormato(f)}>{f}</button>)}</div></div>
            <div><label className="ksx-lab" htmlFor="ksx-lingua">Narration</label><select id="ksx-lingua" className="ksx-sel" value={lingua} onChange={(e) => escolherLingua(e.target.value)}><option value="auto">Same as my text</option>{NARRATION_LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.native}</option>)}</select></div>
            <label className="ksx-check"><input type="checkbox" checked={palavraPorPalavra} onChange={(e) => setPalavraPorPalavra(e.target.checked)} />Narrate my text word for word</label>
            <div className="ksx-motor"><span>{(motor === 'seedance' && !temFilmeGratis && publicStandardShortFilmLabel(duracao, formato)) || (nomeMotor ? `Engine: ${nomeMotor}` : 'Engine: Auto')}</span><a href={maisOpcoes} data-kineo="studio-simple-more">More options</a></div>
            <button type="button" className="ksx-done" onClick={() => setFolha(false)}>Done</button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
