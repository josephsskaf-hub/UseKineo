'use client'

// KINEO-BEBE-QUE-FALA-2010 — a tela do template "AI Kids Cartoon Stories" (/kids-cartoon). Regras, listas e textos em
// lib/kidsCartoon/kidsCartoon.ts (puro); quem valida e escreve a história é o servidor (/api/kids-cartoon/story).
//
// KINEO-DESENHO-NOTA9-2110 [TRAVA 8.2 — vai do fundador 21/10 "experiência no mínimo 9"] — o fundador testou em produção e o
// "Make my cartoon" caía no /generate antigo (escuro, categorias adultas, parede de motores, "+21", mediana). Agora o fluxo
// INTEIRO acontece aqui, na tela clara: personagem com rosto → ideia → história para revisar/editar → UMA linha de custo (o
// preço real: creditCostForDuration('cinematic_ai', true, s), a MESMA conta que o servidor debita) → um botão grande → o filme
// sai nesta tela, com progresso, player e download. Os pedidos são os MESMOS do /generate no Seedance 1.5 com "Use my script as
// is" e kids_cartoon (lib kidsCinematicPayload/kidsComposePayload): POST /api/generate-video-cinematic → /api/cinematic-clip-status
// (com a retomada de cena de 2 rodadas do /generate) → POST /api/compose → /api/compose/status. Moderação, regra infantil,
// personagem em toda cena, marca d'água e débito continuam no servidor; se a aba fechar, o cron finish-stranded-renders termina.
// KINEO-DESENHO-SOM-2110 — sem a pílula do motor no topo (fundador 21/10: nome de motor na porta de entrada "perde a vontade de comprar"); o botão
// "Captions on the video" (ligado por padrão) viaja no corpo do filme como kids_captions:false quando desligado.
// KINEO-CARTOON-TELA-0411 [fundador 05/11] — o layout da tela nova de anúncios: cabeçalho igual, formulário à esquerda, personagem à direita (celular: formulário primeiro), um botão principal, opcionais em "More options", preço só na linha do botão final. Pedidos, endpoints e retomada do filme não mudaram.
import { readMediaDraft, saveMediaDraft } from '@/lib/create/visitorMediaDraft'
import CartoonSequel from './CartoonSequel'
import { cartoonMemory, nextCartoonDraft, type CartoonMemory, type NextCartoon } from '@/lib/kidsCartoon/cartoonSequel'
import SeriesPlanner from './SeriesPlanner'
import { episodeLinks, nextEpisodeLine, rememberEpisode, secondEpisodeLink, type EpisodeLine, readSeries, savedSeries, removeGuestSeries, storedSeries, storeSeries, episodeIdea, startSeries, type SeriesPlan } from '@/lib/kidsCartoon/seriesPlan'
import { useAccountActor } from '@/components/AccountActorContext'
import { clearEditorCheckout, editorCheckoutHref, editorPricingLink, rememberEditorCheckout, tagEditorCheckoutHistory } from '@/lib/create/editorCheckoutReturn1112'
import { editorPlansHref } from '@/lib/create/editorAttemptClient'
import { guardarIdeiaDoDesenho } from '@/lib/create/ideiaPorFilme2912'
import { CHECKOUT_EDITOR_RETURN_1112 } from '@/lib/growth/cardEntryResumeDraft'
import { editorBackRef, tagGuestEditor, validFilmDraftId } from '@/lib/create/publicEditor'
import { nextSceneDraft, transferredScript } from '@/lib/kidsCartoon/nextScene'
import { seasonGuide } from '@/lib/library/seasonGuide'
import { CREATE_TRACKING_PARAM } from '@/lib/create/arrivalParams'
import { cartoonLoginHref, forgetGuestCartoon, markCartoonDelivered, matchesCartoonReturn, readCartoonReturn, saveCartoonReturn, type CartoonReturnDraft } from '@/lib/kidsCartoon/cartoonReturnDraft'
import FilmVoicePicker from '@/components/studio/FilmVoicePicker'
import { filmVoiceEnabled, voiceModeFields, type FilmVoiceMode } from '@/lib/cinematic/filmVoice2511'
import { guardarRascunhoDoDesenho, hasCartoonDraft, lerRascunhoDoDesenho } from '@/lib/ads/rascunhoDoVisitante' // KINEO-CARDS-ANTES-DO-LOGIN-0411
import Link from 'next/link'
import CartoonPlanDialog from './CartoonPlanDialog'
import { CARTOON_FREE_FILM_HREF, cartoonFreeFilmDraftHref, cartoonFreeFilmSignupHref } from '@/lib/kidsCartoon/cartoonFreeFilm'
import { worldFor } from '@/lib/create/cartoonWorld'
import { campoDaAba, guardarCampoDaAba, esquecerIdeiaDaAba, guardarIdeiaDaAba, ideiaDaAba } from '@/lib/create/ideiaDaAba2512'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import type { CartoonPlanChoice } from '@/lib/kidsCartoon/cartoonPlans'
import CartoonOffer, { CARTOON_OFFER_CSS, CartoonPurchaseDock } from './CartoonOffer'
import { NARRATION_LANGUAGES, type NarrationLanguage } from '@/lib/textLanguage' // KINEO-IDIOMAS-FORMATOS-2410
import { useCreditReturn } from '@/lib/create/useCreditReturn'
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import { ShortSpeechHint } from './ShortSpeechHint'
import { parseVideoQualityFailure, shortNarrationExit } from '@/lib/cinematic/qualityFailureUi'
import { useNormal3112, useReadyTitle3112 } from '@/components/fluxoA/Espera3112'
import { useFotosDaHistoria2812 } from '@/lib/create/useFilmeEmAndamento2812'
import { esperaAtiva3112, motor3112 } from '@/lib/espera3112'
import type { Historia2912 } from '@/lib/growth/fotosDaEspera2712'
import { trackEvent } from '@/lib/analytics'
import BuyCreditsLink from '@/components/billing/BuyCreditsEntry' // KINEO-ASSINANTE-COMPRA-SEMPRE-1211 — "Buy credits" para o assinante com qualquer saldo
import SubscriberUpgradeNudge from '@/components/billing/SubscriberUpgradeNudge' // KINEO-RECARGA-DESENHO-1211 — o aviso do assinante sem saldo (recarga/troca), o MESMO do Studio
import { scheduleProgressCheck } from '@/lib/scheduleProgressCheck'
import { PremiereResult, PremiereStage, usePremiereBeacon, type PremiereItem } from '@/components/premiere/Premiere' // KINEO-ESTREIA-3110
import { creditCostForDuration } from '@/lib/credits/engineCost'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { useRegraDaConta } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { STUDIO_KIT_CSS } from '@/components/studioKit' // KINEO-CARTOON-TELA-0411 — a mesma pilha de estilos do /ads/v2
import { ADS_WIZARD_THEME_CSS } from '@/app/(dashboard)/ads/new/adsWizardTheme' // KINEO-CARTOON-TELA-0411
import { ADS_QUADRO_STUDIO_CSS, ADS_QUADRO_TINT_CSS } from '@/app/(dashboard)/ads/v2/AdsV2Quadro' // KINEO-CARTOON-TELA-0411
import { ProductStageStyles, useProductStage } from '@/components/ProductStage' // KINEO-CARTOON-TELA-0411
import KidsEpisodioGratis from '@/components/kidsCartoon/KidsEpisodioGratis' // KINEO-CARTOON-TELA-0411 — o 1º episódio grátis, sem o quadro de planos
import { KIDS_EPISODIO_GRATIS_LIVE } from '@/lib/kidsVenda/ofertaKids' // KINEO-CARTOON-SO-PLANO-0411
import { KIDS_TELA_CSS, kidsTelaCopy } from '@/lib/kidsCartoon/telaCartoon' // KINEO-CARTOON-TELA-0411
import AutoLoopVideo from '@/components/media/AutoLoopVideo' // KINEO-AUTOLOOP-0112 — os personagens mexem sozinhos (loops de 4 s, Kling 4, dono 01/12)
// KINEO-AUTOLOOP-0112 — quem tem loop pronto em public/kids-cartoon/loops/<id>.{webm,mp4} e <id>-poster.webp (a Cora não é pública)
export const KIDS_LOOPS_0112 = new Set(['leo', 'mia', 'dino', 'pip', 'bibi', 'ollie', 'preta', 'guilhermina', 'amora'])
import {
  KIDS_CARTOON_DEFAULT_DURATION,
  KIDS_CARTOON_DURATIONS,
  cartoonCharacters,
  isKidsCharacterId,
  KIDS_HANDOFF_PROMPT_MAX_CHARS,
  KIDS_IDEAS,
  KIDS_IDEA_MAX_CHARS,
  KIDS_PLANS_PATH,
  KIDS_REFUSAL_MESSAGE,
  isKidsCartoonLanguage,
  kidsCinematicPayload,
  kidsComposePayload,
  kidsContentRefusal,
  kidsCostLine,
  kidsDurationChip,
  kidsTemplateCopy,
  type KidsCartoonDuration,
  type KidsCartoonLanguage,
  type KidsCharacterId,
  type KidsIdeaId,
} from '@/lib/kidsCartoon/kidsCartoon'

const LANG_LABEL = Object.fromEntries(NARRATION_LANGUAGES.map(l => [l.code, l.native])) as Record<NarrationLanguage, string> // KINEO-IDIOMAS-FORMATOS-2410
/** O preço do filme na duração: a MESMA função e os MESMOS argumentos do débito do servidor (generate-video-cinematic). */
export function kidsCartoonCost(seconds: number, regra?: RegraDoCredito): number {
  return creditCostForDuration('cinematic_ai', true, seconds, regra)
}

const POLL_MS = 5000
const CLIPS_DEADLINE_MS = 25 * 60_000
const COMPOSE_DEADLINE_MS = 20 * 60_000
const RENDER_KEY = 'kineo:kids-cartoon:render:v1'
const coraRenderKey = (owner: string) => RENDER_KEY + ':cora:' + owner
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
function newGenerationId(): string {
  try { if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID() } catch { /* cai no id local */ }
  return `kids-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

/** O que precisa sobreviver a um recarregar de página (só dados do próprio pedido; nada de segredo). */
interface KidsRender {
  draftRef?: string
  boundDraft?: boolean
  line?: EpisodeLine
  generationId: string
  deliveredLanguage?: KidsCartoonLanguage
  captionChoice?: boolean
  ownerId?: string
  voice_mode?: FilmVoiceMode
  startedAt: number
  script: string
  caption: string
  character: KidsCharacterId
  language: KidsCartoonLanguage
  duration: KidsCartoonDuration
  ids: (string | null)[]
  model: string
  models: string[]
  scenePrompts: string[]
  voiceover: string
  captions: string[]
  speed: number | null
  quality: string
  retried: number
  renderId: string | null
}

type Stage = 'idle' | 'writing' | 'review' | 'starting' | 'clips' | 'composing' | 'done' | 'failed'

export const KIDS_TEMPLATE_CSS = `
.kkc{--line:var(--border,#E4E4E0);--txt:var(--text,#0E1116);--blue:var(--accent,#0A5CFF);--soft:var(--accent-soft,#E8EFFF)}
.kkc-sec{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:22px;margin:0 0 14px;min-width:0}
.kkc textarea{width:100%;min-height:96px}
.kkc .kkc-go,.ace button.kkc-go{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:1px solid var(--blue);border-radius:11px;background:var(--blue);color:#fff!important;font:inherit;font-weight:750;font-size:15px;padding:13px 22px;cursor:pointer;text-decoration:none}
.kkc-go[disabled]{opacity:.55;cursor:default}
.kkc-ghost{border:1px solid var(--line);background:transparent;color:inherit;border-radius:11px;padding:11px 18px;font:inherit;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
.kkc-err{color:#C62828;margin:10px 0 0;font-size:14px}
.kkc-note{color:var(--muted);font-size:13px;margin:8px 0 0;line-height:1.5}
.kkc-story{font-size:1.05rem;line-height:1.6;margin:0 0 14px;white-space:pre-wrap}
.kkc-cap{display:flex;gap:10px;align-items:flex-start;background:var(--soft);border-radius:12px;padding:12px;font-size:14px;line-height:1.5;margin:12px 0 0}
.kkc-cap p{margin:0;flex:1}
.kkc *,.kkc *::before,.kkc *::after{box-sizing:border-box}
.kkc-who{display:flex;align-items:center;gap:12px;margin:0 0 12px}
.kkc-who img{width:52px;height:52px;border-radius:50%;object-fit:cover}
.kkc-who b{display:block;font-size:16px}.kkc-who span{font-size:13px;color:var(--muted)}
.kkc-edit{min-height:180px!important;font-size:1.02rem!important;line-height:1.6}
.kkc-buy{display:flex;flex-direction:column;gap:12px;border-top:1px solid var(--line);margin-top:16px;padding-top:16px}
.kkc-cost{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:700;line-height:1.4}
.kkc-toggle{display:flex;align-items:flex-start;gap:12px;margin:16px 0 0;cursor:pointer}
.kkc-toggle input{appearance:none;-webkit-appearance:none;width:44px;height:26px;border-radius:999px;background:var(--line);position:relative;flex-shrink:0;cursor:pointer;transition:background .2s;margin:0}
.kkc-toggle input::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .2s}
.kkc-toggle input:checked{background:var(--blue)}.kkc-toggle input:checked::after{transform:translateX(18px)}
.kkc-toggle input:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.kkc-toggle b{display:block;font-size:15px}.kkc-toggle small{display:block;font-size:13px;color:var(--muted);margin-top:2px}
.kkc-cost i{width:9px;height:9px;border-radius:50%;background:#12B76A;flex-shrink:0}
.kkc-cost[data-enough=false]{color:#B42318}.kkc-cost[data-enough=false] i{background:#B42318}
.kkc .kkc-big,.ace button.kkc-big{font-size:16px;padding:14px 26px;min-width:280px}
.kkc-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.kkc-steps{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:10px}
.kkc-steps li{display:flex;align-items:center;gap:12px;font-size:15px;color:var(--muted)}
.kkc-steps li b{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:13px;border:2px solid var(--line);flex-shrink:0}
.kkc-steps li[data-s=on]{color:var(--txt);font-weight:700}.kkc-steps li[data-s=on] b{border-color:var(--blue);border-top-color:transparent;animation:kkcspin 1s linear infinite}
.kkc-steps li[data-s=ok]{color:var(--txt)}.kkc-steps li[data-s=ok] b{background:#12B76A;border-color:#12B76A;color:#fff}
.kkc-bar{height:8px;border-radius:999px;background:var(--soft);overflow:hidden;margin:16px 0 0}
.kkc-bar i{display:block;height:100%;background:var(--blue);border-radius:999px;transition:width .6s ease}
.kkc-done{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:24px;align-items:start}
.kkc-ready{font-size:clamp(1.3rem,2.2vw,1.7rem)!important;letter-spacing:-.02em!important;text-transform:none!important;color:var(--txt)!important;margin:0 0 14px!important}
.kkc-quote{border-inline-start:3px solid var(--line);padding-inline-start:12px;margin-top:14px!important;font-style:italic}
.kkc-video{width:100%;aspect-ratio:9/16;border-radius:16px;background:#000;display:block;object-fit:contain}
@keyframes kkcspin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.kkc-steps li[data-s=on] b{animation:none}}
@media (max-width:760px){.kkc .kkc-go,.ace button.kkc-go{width:100%}.kkc .kkc-big,.ace button.kkc-big{min-width:0}.kkc-done{grid-template-columns:1fr}.kkc-ready{font-size:clamp(1.3rem,2.2vw,1.7rem)!important;letter-spacing:-.02em!important;text-transform:none!important;color:var(--txt)!important;margin:0 0 14px!important}
.kkc-quote{border-inline-start:3px solid var(--line);padding-inline-start:12px;margin-top:14px!important;font-style:italic}
.kkc-video{max-width:300px;margin:0 auto}.kkc-edit{min-height:280px!important}.kkc-ghost{width:100%;justify-content:center}}
`

/** KINEO-CARTOON-IGUAL-FILM-0812 [dono 08/12 23:41: "eu quero o fluxo dos cartoons igual ao fluxo dos vídeos normais"] — o que a casca da caixa
 *  nova (components/create/CaixaNovaDoCartoon.tsx) recebe. É o MESMO estado e as MESMAS ações deste editor (write, make, planos, retomada):
 *  a casca só desenha. Endpoint, corpo do pedido, débito, regra da Cora e visitante → cadastro continuam aqui, num lugar só. */
export interface CartoonNaCaixa {
  ui: string
  ideaLang: 'en' | 'pt' | 'es'
  t: ReturnType<typeof kidsTemplateCopy>
  visitante: boolean
  stage: Stage
  busy: boolean
  reviewing: boolean
  renderView: boolean
  renderTitle: string
  characters: ReturnType<typeof cartoonCharacters>
  character: KidsCharacterId
  setCharacter: (c: KidsCharacterId) => void
  char: ReturnType<typeof cartoonCharacters>[number]
  idea: string
  setIdea: (v: string) => void
  ideaId: KidsIdeaId | null
  setIdeaId: (v: KidsIdeaId | null) => void
  language: KidsCartoonLanguage
  setLanguage: (l: KidsCartoonLanguage) => void
  languageLabel: string
  duration: KidsCartoonDuration
  setDuration: (d: KidsCartoonDuration, chosen?: boolean) => void
  duracaoRestaurada: boolean
  actor: string | null | undefined
  captions: boolean
  setCaptions: (v: boolean) => void
  script: string
  setScript: (v: string) => void
  pairInput?: ReactNode
  restorePrevious?: () => void
  editedRefusal: string | null
  error: string | null
  cost: number
  costLine: { text: string; enough: boolean | null }
  shorterFits: boolean
  shorterLabel: string
  semPlano: boolean
  /** SAIDA-DA-PAREDE-2712 — viu os planos nesta tela e fechou sem pagar. */
  fechouPlanos: boolean
  filmeGratis: boolean
  openFreeFilm: (event: ReactMouseEvent) => void
  /** DESENHO-GRATIS-2512 — visitante num país em que o primeiro filme é grátis. */
  gratisNoPais: boolean
  needPlans: boolean
  recargaPintou: boolean
  setRecargaPintou: (v: boolean) => void
  plansHref: string
  write: (dur?: KidsCartoonDuration) => Promise<void>
  make: () => Promise<void>
  irAosPlanos: () => void
  plansFromReview: () => void
  keepForPlans: () => void
  backToIdea: () => void
  readBalance: () => void
  setBalance: (b: number) => void
  guardarRascunho: () => void
  /** O que já existe e é igual nas duas cascas: séries (logado), episódio grátis, painel de venda e a sala de estreia do filme. */
  sequel?: boolean
  nextTitle?: string
  episodeNumber?: number
  previousVideoId?: string
  series: ReactNode
  episodioGratis: ReactNode
  episodios: ReactNode
  estreia: ReactNode
}

type EditorProps = { espera3112?: boolean; internalWait3112?: boolean; visitante?: boolean; episodios?: ReactNode; ideiaInicial?: string; accountId?: string | null; planSeries?: boolean; coraAllowed?: boolean; personagemInicial?: string; /** DESENHO-NUMA-TELA-2512 — quem abre a tela quando ninguém foi escolhido. */ personagemPadrao?: KidsCharacterId; /** O servidor confirmou o país do filme grátis. */ gratisNoPais?: boolean; /** KINEO-CARTOON-IGUAL-FILM-0812 — a casca da caixa nova (só /create/cartoon); sem ela, a tela de sempre do /kids-cartoon */ moldura?: (k: CartoonNaCaixa) => ReactNode; /** O fluxo em tela cheia (FLUXO_A_RELEASE): muda só o desenho da espera. */ fluxoA?: boolean }
export default function KidsCartoonTemplate(props: EditorProps) {
  const actor = useAccountActor()
  const expected = props.accountId ?? null
  if (actor !== undefined && actor !== expected) return <a href="/create/cartoon">Reopen Cartoon</a>
  return <CartoonEditor key={expected ?? 'guest'} {...props} actor={actor} />
}

function CartoonEditor({ visitante = false, episodios = null, ideiaInicial = '', planSeries = false, coraAllowed = false, personagemInicial, personagemPadrao, gratisNoPais = false, moldura, fluxoA = false, espera3112 = false, internalWait3112 = false, actor }: EditorProps & { actor: string | null | undefined }) {
  const ui = useInterfaceLanguage('avisos'), linguaDoPedido = useInterfaceLanguage() // a narração começa na língua de sempre; os avisos usam a do menu
  const translate = useUiCopy()
  const sourceCopy = kidsTemplateCopy(ui)
  const t = Object.fromEntries(Object.entries(sourceCopy).map(([k,v])=>[k,translate(v)])) as typeof sourceCopy
  const tela = kidsTelaCopy(ui) // KINEO-CARTOON-TELA-0411
  useProductStage('ads') // KINEO-CARTOON-TELA-0411 — o mesmo fundo e a mesma barra lateral da tela de anúncios
  const ideaLang: 'en' | 'pt' | 'es' = ui === 'pt' || ui === 'es' ? ui : 'en' // KINEO-IDIOMAS-FORMATOS-2410 — idioma editorial da interface separado da narração
  const [character, setCharacter] = useState<KidsCharacterId>(() => isKidsCharacterId(personagemInicial, coraAllowed) ? personagemInicial : personagemPadrao ?? 'leo')
  const [idea, setIdea] = useState(ideiaInicial) // WATCH: public seed only; restored visitor draft below retains priority.
  const [series, setSeries] = useState<SeriesPlan | null>(null)
  const [ideaId, setIdeaId] = useState<KidsIdeaId | null>(null)
  const [language, setLanguage] = useState<KidsCartoonLanguage>(isKidsCartoonLanguage(linguaDoPedido) ? linguaDoPedido : 'en')
  const [duration, setDuration] = useState<KidsCartoonDuration>(visitante && gratisNoPais ? TRIAL_FREE_FILM_SECONDS : KIDS_CARTOON_DEFAULT_DURATION)
  const [stage, setStage] = useState<Stage>('idle')
  const [semPlano, setSemPlano] = useState(false) // KINEO-CARTOON-SO-PLANO-0411 — o servidor disse que esta conta não tem plano: o botão vira "See plans"
  const [error, setError] = useState<string | null>(null)
  const [needPlans, setNeedPlans] = useState(false)
  const [recargaPintou, setRecargaPintou] = useState(false) // KINEO-RECARGA-DESENHO-1211 — o aviso do assinante pintou: o link de planos sai do lugar
  const [script, setScript] = useState('')
  const [caption, setCaption] = useState('')
  const [copied, setCopied] = useState(false)
  const [captions, setCaptions] = useState(true) // KINEO-DESENHO-SOM-2110 — legenda no vídeo (ligada por padrão)
  const [balance, setBalance] = useState<number | null>(null)
  const [clips, setClips] = useState<{ done: number; total: number }>({ done: 0, total: 0 })
  const [composePct, setComposePct] = useState(0)
  const [filmeGratis, setFilmeGratis] = useState(false) // KINEO-CELULAR-FLUXO-0611 — por último: o guardião do Cartoon conta os estados pela ordem
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [continuation, setContinuation] = useState(false)
  const [nextLine, setNextLine] = useState<EpisodeLine>()
  const [deliveredCartoon, setDeliveredCartoon] = useState<CartoonMemory | null>(null)
  const [deliveredEnding, setDeliveredEnding] = useState<string | null>(null)
  // KINEO-ESTREIA-3110 — o status de CADA cena que o poll já recebia (só tela) + a fala de cada cena para a linha "agora".
  const [sceneClips, setSceneClips] = useState<{ status: string; url: string | null }[]>([])
  const [sceneLines, setSceneLines] = useState<string[]>([])
  const sceneArrival = useRef<{ draft: NonNullable<ReturnType<typeof nextSceneDraft>>; ref: string } | null>(null)
  const pairFile = useRef<HTMLInputElement>(null)
  const alive = useRef(true)
  const resumedDraft = useRef<string | null>(null)
  const submitting = useRef(false)
  const newWait = espera3112 && fluxoA && !!actor
  const [order, setOrder] = useState<{ id: string; start: number; models: string[]; retry: number; retryIds?: string }>()
  const [voice, setVoice] = useState<Historia2912>()
  const motorEspera = motor3112('seedance', order && (stage === 'clips' || stage === 'composing') ? order.models : [])
  const normalEspera = useNormal3112(newWait && ['starting', 'clips', 'composing'].includes(stage), motorEspera, duration, order?.id, newWait && (stage === 'failed' || stage === 'done'))
  const waiting = newWait && (stage === 'starting' || stage === 'clips' || stage === 'composing') ? order : undefined
  const photos = useFotosDaHistoria2812(waiting?.id, waiting?.id, setVoice, true)
  useReadyTitle3112(newWait && stage === 'done' && !!videoUrl)
  usePremiereBeacon(stage === 'done' && Boolean(videoUrl), 'cartoon', newWait) // KINEO-ESTREIA-3110

  const regra = useRegraDaConta() // KINEO-CREDITO-POR-SEGUNDO-2612
  const cost = kidsCartoonCost(duration, regra)
  const costLine = kidsCostLine(ui, { seconds: duration, cost, balance })
  const shortCost = kidsCartoonCost(15, regra)
  const shorterFits = duration !== 15 && typeof balance === 'number' && balance >= shortCost
  const editedRefusal = stage === 'review' ? kidsContentRefusal(script) : null
  const busy = stage === 'writing' || stage === 'starting' || stage === 'clips' || stage === 'composing'
  const characters = cartoonCharacters(coraAllowed)
  const char = characters.find((c) => c.id === character) ?? characters[0]

  const [balanceFailed, setBalanceFailed] = useState(false)
  const balanceRead = useRef(0)
  function readBalance() {
    if (visitante) return
    const request = ++balanceRead.current
    fetch('/api/credits', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((d) => {
        if (!alive.current || request !== balanceRead.current) return
        const failed = !!d?.readFailed || !!d?.migrationNeeded || !Number.isFinite(d?.credits)
        setBalanceFailed(failed)
        setBalance(failed ? null : d.credits)
      })
  }
  /** TROCA-BONITA-2712 — subiu de plano no aviso de sem crédito: o roteiro fica na tela, e a recusa por falta de crédito sai dela. */
  function recebeSaldo(b: number) {
    balanceRead.current++
    setBalanceFailed(false)
    setBalance(b)
    if (stage === 'failed' && needPlans) { setStage('review'); setNeedPlans(false); setError(null) }
  }

  // Identify a link by its history entry, without keeping the erased prompt
  // in the choice. A different arrival gets a fresh entry.
  function entradaDaEscolha() {
    if (!ideiaInicial && !personagemInicial) return ''
    try {
      const state = window.history.state
      if (typeof state?.cartoonEntry === 'string') return state.cartoonEntry
      const cartoonEntry = crypto.randomUUID()
      window.history.replaceState({ ...state, cartoonEntry }, '')
      return cartoonEntry
    } catch { return undefined }
  }
  const naCaixaAgora = useRef(idea), teveIdeia = useRef(false)
  naCaixaAgora.current = idea
  const [reference, setReference] = useState('')
  const [restored, setRestored] = useState(false)
  const [restorePrevious, setRestorePrevious] = useState<() => void>()
  const [duracaoRestaurada, setDuracaoRestaurada] = useState(false)
  const [planOwner, setPlanOwner] = useState<string | null>(null)
  const [fechouPlanos, setFechouPlanos] = useState(false) // SAIDA-DA-PAREDE-2712 — a pessoa viu os planos e fechou: a tela diz que o texto está salvo e o que falta
  const [planChoice, setPlanChoice] = useState<CartoonPlanChoice | null>(null)
  // A duration change is checked against the new plan capacities on reopen.
  const creditReturn = useRef<string | null>(null)
  useCreditReturn(() => {
    if (!actor || !restored || busy || !reference || !saveCartoonReturn(reference, actor, editorDraft(script ? 'review' : 'idle'))) return null
    return reference
  }, ref => { creditReturn.current = ref }, !visitante)
  useEffect(() => {
    if (planChoice !== null) setPlanChoice(null)
  }, [actor, reference, character, idea, ideaId, series, script, semPlano, visitante])
  useEffect(() => {
    if (actor === undefined) return
    let active = true
    const query = new URLSearchParams(window.location.search)
    const requested = (query.get('volta') === '1' || query.get('resume') === '1') ? query.get('draft') : creditReturn.current
    // Keep old checkout links usable. Only normalize an unambiguous reference.
    if (validFilmDraftId(requested) && query.get('volta') === '1' && window.location.pathname === '/create/cartoon'
        && query.getAll('volta').length === 1 && query.getAll('draft').length === 1 && !query.has('resume')) {
      const clean = new URL(window.location.href)
      clean.searchParams.delete('volta')
      clean.searchParams.set('resume','1')
      try { window.history.replaceState(window.history.state, '', clean) } catch { /* The old reference is still valid. */ }
    }
    if (personagemInicial === 'lumi' && !sceneArrival.current && window.location.hash?.startsWith('#scene=')) {
      const draft = nextSceneDraft(new URL(window.location.href))
      if (draft) sceneArrival.current = { draft, ref: crypto.randomUUID() }
    }
    const ref = validFilmDraftId(requested) ? requested : sceneArrival.current?.ref ?? crypto.randomUUID()
    setReference(ref)
    function applyDraft(r: NonNullable<ReturnType<typeof lerRascunhoDoDesenho>>, escolhido = true) {
      if (isKidsCharacterId(r.character, coraAllowed)) setCharacter(r.character as KidsCharacterId)
      if (typeof r.captions === 'boolean') setCaptions(r.captions)
      if (typeof r.idea === 'string') setIdea(r.idea)
      if (isKidsCartoonLanguage(r.language)) setLanguage(r.language)
      if (KIDS_IDEAS.some((i) => i.id === r.ideaId)) setIdeaId(r.ideaId as KidsIdeaId) // KINEO-CARTOON-SO-PLANO-0411
      if ((KIDS_CARTOON_DURATIONS as readonly unknown[]).includes(r.duration)) {
        setDuration(r.duration as KidsCartoonDuration)
        setDuracaoRestaurada(escolhido)
      }
    }
    async function restore() {
      if (sceneArrival.current && !validFilmDraftId(requested)) {
        const { draft } = sceneArrival.current
        applyDraft(draft)
        setScript(draft.script); setStage('review')
        const clean = new URL(window.location.href)
        clean.hash = ''
        if (saveCartoonReturn(ref, actor, draft)) {
          clean.searchParams.set('draft', ref)
          clean.searchParams.set('resume', '1')
        }
        window.history.replaceState(window.history.state, '', clean)
        return
      }
      if (validFilmDraftId(requested)) {
        const latest = readCartoonReturn(requested, actor)
        if (latest) {
          if (!coraAllowed && (latest.character === 'cora' || readSeries(latest.series, true)?.character === 'cora')) return
          applyDraft(latest, latest.homeDefaultDuration !== true)
          if (actor && latest.deliveredVideo !== undefined) {
            // Refreshing a delivery is a read, never another ready event or a render.
            setStage('done')
            setVideoUrl(null)
            setCaption(latest.caption)
            const id = latest.deliveredVideo
            if (!validFilmDraftId(id) || query.getAll('draft').length !== 1) return
            const replay = await fetch('/api/library/cartoon-sequel?video=' + id + '&include=playback', {
              cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(12000),
            }).then(res => res.ok ? res.json() : null).catch(() => null)
            if (!active || replay?.owner !== actor || replay.id !== id ||
              typeof replay.source !== 'string' || !replay.source) return
            setVideoUrl(replay.source)
            const memory: CartoonMemory | null = replay.cartoon
            if (memory?.character === latest.character) {
              setDeliveredCartoon(memory)
              setDeliveredEnding(memory.ending)
              setNextLine(nextEpisodeLine(id, latest.character, episodeLinks(actor, latest.character).get(id)))
              if (planSeries) setSeries(readSeries(latest.series, coraAllowed))
            }
            return
          }
          if (editorCheckoutHref() === '/create/cartoon?resume=1&draft=' + requested && actor) {
            void trackEvent('kids_cartoon_checkout_restored', { duration: latest.duration, stage: latest.stage })
          }
          if (planSeries) setSeries(readSeries(latest.series, coraAllowed))
          setScript(latest.script); setCaption(latest.caption); setStage(latest.stage)
          if (editorCheckoutHref() === '/create/cartoon?resume=1&draft=' + requested) clearEditorCheckout()
        } else if (actor) {
          const saved = await readMediaDraft('cartoon', actor)
          if (!active || resumedDraft.current === requested) return
          if (saved) {
            forgetGuestCartoon(requested)
            if (!coraAllowed && (saved.fields.character === 'cora' || readSeries(saved.fields.series, true)?.character === 'cora')) return
            applyDraft({ ...saved.fields, duration: Number(saved.fields.duration), captions: saved.fields.captions === 'true' })
            const reviewed = transferredScript(saved.fields)
            if (reviewed) { setScript(reviewed); setStage('review') }
            const transferred = planSeries && readSeries(saved.fields.series, coraAllowed)
            if (transferred) {
              setSeries(transferred)
              try {
                const latestPlan = storedSeries(transferred.id, actor, coraAllowed)
                if (latestPlan) setSeries(latestPlan)
                else storeSeries(transferred, actor)
              } catch { /* Available in the current editor. */ }
            }
          }
          else setError('This draft is unavailable or has expired.')
        }
      } else if (actor) {
        // Watch chooses a cast even for characters without a starter story.
        // Keep the previous draft in its original slot until explicitly restored.
        const explicitHomeCast = query.get('utm_source') === 'home_card' && isKidsCharacterId(personagemInicial, coraAllowed)
        if (explicitHomeCast) {
          if (voltaDaAba()) return
          const tab = ideiaDaAba(actor)
          const previous = tab?.tela === 'cartoon' ? tab : null
          const legacy = hasCartoonDraft(actor, coraAllowed)
          if (legacy || previous) setRestorePrevious(() => () => {
            if (!active) return
            const saved = legacy ? lerRascunhoDoDesenho(actor) : null
            const draft: ReturnType<typeof lerRascunhoDoDesenho> = saved ?? (previous && { ...previous.ajustes as object, idea: previous.texto })
            if (draft && (draft.character !== 'cora' || coraAllowed)) {
              setIdeaId(null)
              setSeries(null)
              applyDraft(draft)
            } else setError('This draft is unavailable or has expired.')
            setRestorePrevious(undefined)
          })
          return
        }
        const previous = ideiaInicial.trim() ? null : lerRascunhoDoDesenho(actor)
        if (previous) {
          if (previous.character !== 'cora' || coraAllowed) applyDraft(previous, false)
        }
        else if (coraAllowed && !personagemInicial && !personagemPadrao && !ideiaInicial.trim() && !savedSeries(actor, true).length) setCharacter('cora')
        if (!previous) voltaDaAba()
      } else voltaDaAba()
    }
    // An explicit cast only restores edits made on this history entry.
    function voltaDaAba() {
      if (actor === undefined || naCaixaAgora.current !== ideiaInicial) return
      // Ready-made stories belong to Cartoon only. Never put a verb fragment in Film.
      const escolha = moldura && campoDaAba(actor, 'cartoon-choice', { base: '', personagem: '', idea: '', ideaId: '', character: '', language: '', duration: 0, captions: true })
      if (escolha && escolha.base === entradaDaEscolha() && escolha.personagem === (personagemInicial ?? '') &&
          (!escolha.idea || worldFor(escolha.character)?.paths.some(p => p.idea === escolha.idea))) {
        applyDraft(escolha)
        return escolha.idea !== ideiaInicial || escolha.character !== personagemInicial
      }
      const daAba = moldura && ideiaDaAba(actor, ideiaInicial)
      if (!daAba || daAba.texto.length > KIDS_IDEA_MAX_CHARS) return
      if (personagemInicial) {
        const origin = daAba.ajustes as { entry?: string; cast?: string } | undefined
        if (daAba.tela !== 'cartoon' || !origin?.entry || origin.entry !== entradaDaEscolha() || origin.cast !== personagemInicial) return
      }
      applyDraft({ ...(daAba.tela === 'cartoon' ? daAba.ajustes as object : {}), idea: daAba.texto } as Parameters<typeof applyDraft>[0])
      return true
    }
    void restore().catch(() => { if (active) setError('Could not restore your cartoon draft.') })
      .finally(() => { if (active) setRestored(true) })
    return () => { active = false }
  }, [actor, coraAllowed, ideiaInicial, personagemInicial])

  useEffect(() => {
    if (actor === undefined) return
    alive.current = true
    readBalance()
    if (!visitante) fetch('/api/kids-venda/status', { cache: 'no-store', credentials: 'same-origin' }).then((x) => (x.ok ? x.json() : null)).then((d: { cartoon_plan?: unknown; free_film?: unknown } | null) => { if (alive.current && d?.cartoon_plan === false) setSemPlano(true); if (alive.current && d?.free_film === true) setFilmeGratis(true) /* KINEO-CELULAR-FLUXO-0611 */ }).catch(() => { /* sem leitura: a rota decide no clique */ }) // KINEO-CARTOON-SO-PLANO-0411
    // A page restored from the back/forward cache can still be showing the old paywall.
    function onResume(event: PageTransitionEvent) {
      if (!event.persisted || !actor || visitante) return
      readBalance()
      void fetch('/api/kids-venda/status', { cache: 'no-store', credentials: 'same-origin' })
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (!alive.current || typeof data?.cartoon_plan !== 'boolean') return
          setSemPlano(!data.cartoon_plan)
          setFilmeGratis(data.free_film === true)
          if (data.cartoon_plan) setPlanOwner(null)
        }).catch(() => {})
    }
    window.addEventListener('pageshow', onResume)
    const onCredits = () => readBalance()
    window.addEventListener('creditsChanged', onCredits)
    // Retomada: o filme que estava saindo nesta conta, nesta aba ou noutra, continua na mesma tela depois de recarregar.
    try {
      const route = new URLSearchParams(window.location?.search)
      const returning = route.get('volta') === '1' || route.get('resume') === '1'
      const requested = route.get('draft')
      if (!visitante && !sceneArrival.current && (returning || route.get('utm_source') !== 'home_card')) {
        const keys = coraAllowed && actor ? [coraRenderKey(actor), RENDER_KEY] : [RENDER_KEY]
        for (const key of keys) {
          const raw = localStorage.getItem(key)
          if (!raw) continue
          const r = JSON.parse(raw) as KidsRender
          if (key === RENDER_KEY ? r?.character === 'cora' : r?.character !== 'cora' || r.ownerId !== actor) continue
          if (!actor || r?.ownerId !== actor) continue
          if (returning && (route.getAll('draft').length !== 1 || !matchesCartoonReturn(requested, actor, r))) continue
          const age = Date.now() - r.startedAt
          if (typeof r.generationId === 'string' && r.generationId && age >= 0 && age < CLIPS_DEADLINE_MS + COMPOSE_DEADLINE_MS) {
            if (returning) resumedDraft.current = requested
            setCharacter(r.character); setLanguage(r.language); setDuration(r.duration); setScript(r.script); setCaption(r.caption)
            if (typeof r.captionChoice === 'boolean') setCaptions(r.captionChoice)
            void follow(r)
            break
          }
          localStorage.removeItem(key)
        }
      }
    } catch { /* sem armazenamento */ }
    return () => { alive.current = false; window.removeEventListener('pageshow', onResume); window.removeEventListener('creditsChanged', onCredits) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actor, coraAllowed])

  // KINEO-PORTA-DESENHO-VISTA-1211 — a porta "só com plano" ganha IMPRESSÃO (antes só existia o clique, kids_cartoon_plans_clicked):
  // uma vez por montagem, quando o servidor disse que a conta não tem plano. Só telemetria; a tela não muda.
  const portaVista = useRef(false)
  useEffect(() => {
    if (!semPlano || visitante || portaVista.current) return
    portaVista.current = true
    void trackEvent('kids_cartoon_plan_door_shown', { duration, free_film: filmeGratis })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [semPlano, visitante])

  function save(r: KidsRender | null, target = r?.character ?? character) {
    if (target === 'cora' && (!coraAllowed || !actor)) return
    const key = target === 'cora' && actor ? coraRenderKey(actor) : RENDER_KEY
    try {
      if (r) localStorage.setItem(key, JSON.stringify(target === 'cora' ? { ...r, ownerId: actor } : r))
      else localStorage.removeItem(key)
    } catch { /* sem armazenamento */ }
  }
  function fail(message: string, reason: string, plans = false) {
    if (!alive.current) return
    setError(message); setNeedPlans(plans); setStage('failed')
    window.dispatchEvent(new Event('creditsChanged'))
    void trackEvent('kids_cartoon_failed', { reason, character, language, duration })
  }

  /** KINEO-CARTOON-SO-PLANO-0411 — sem plano: nada começa; guarda o que a pessoa escolheu e vai aos planos. */
  const canReturn = restored && reference && (idea.trim() || ideaId || script || series || (actor && semPlano)) && !busy
  const plansHref = canReturn ? KIDS_PLANS_PATH + '?from=cartoon&draft=' + reference : KIDS_PLANS_PATH
  function keepForPlans() {
    if (!canReturn) return false
    const inReview = stage === 'review' || (stage === 'failed' && Boolean(script))
    const saved = saveCartoonReturn(reference, actor, { character, idea, ideaId, language, duration, captions,
      ...(series && { series: JSON.stringify(series) }),
      stage: inReview ? 'review' : 'idle', script: inReview ? script : '', caption: inReview ? caption : '' })
    if (saved && actor && CHECKOUT_EDITOR_RETURN_1112) {
      rememberEditorCheckout('cartoon', reference)
      tagEditorCheckoutHistory('cartoon', reference)
    } else if (saved && window.location.pathname === '/create/cartoon') {
      const back = new URL(window.location.href)
      back.searchParams.set('draft', reference)
      back.searchParams.delete('volta')
      back.searchParams.set('resume', '1')
      window.history.replaceState(window.history.state, '', back)
    }
    return saved && editorCheckoutHref() === '/create/cartoon?resume=1&draft=' + reference
  }
  useEffect(() => {
    if (!actor) return
    function keepFromMenu(event: MouseEvent) {
      const link = editorPricingLink(event)
      if (!link) return
      clearEditorCheckout()
      if (keepForPlans() && actor && reference && !new URL(link.href).searchParams.has('draft')) {
        const plans = editorPlansHref(link.href, actor, 'cartoon', reference)
        if (plans !== link.href) {
          event.preventDefault()
          window.location.assign(plans)
        }
      }
    }
    document.addEventListener('click', keepFromMenu, true)
    return () => document.removeEventListener('click', keepFromMenu, true)
  }, [actor, canReturn, reference, stage, character, idea, ideaId, language, duration, captions, series, script, caption])

  function irAosPlanos() {
    keepForPlans()
    void trackEvent('kids_cartoon_plans_clicked', { credits: cost, balance, duration, surface: 'form' })
    if (actor && semPlano && !visitante) {
      setPlanOwner(actor)
      return
    }
    window.location.assign(plansHref)
  }

  // The story or render request can finish before the initial plan lookup.
  // Only an explicit plan refusal should open the chooser. Never retry the order.
  function showRequiredPlans(resume: 'idle' | 'review') {
    setSemPlano(true)
    setStage(resume)
    setError(null)
    setNeedPlans(false)
    if (actor && !visitante) setPlanOwner(actor)
  }

  function editorDraft(step: CartoonReturnDraft['stage'], seconds = duration): CartoonReturnDraft {
    return { character, idea, ideaId, language, duration: seconds, captions,
      ...(series && { series: JSON.stringify(series) }), stage: step,
      script: step === 'review' ? script : '', caption: step === 'review' ? caption : '' }
  }

  function signInAgain(step: CartoonReturnDraft['stage'], seconds = duration) {
    if (!actor || !alive.current) return false
    try {
      const href = cartoonLoginHref(crypto.randomUUID(), actor, editorDraft(step, seconds))
      if (!href) return false
      if (editorCheckoutHref() === '/create/cartoon?resume=1&draft=' + reference) clearEditorCheckout()
      window.location.assign(href)
      return true
    } catch { return false }
  }

  function dismissPlans() {
    setPlanOwner(null)
    setFechouPlanos(true)
    if (editorCheckoutHref() === '/create/cartoon?resume=1&draft=' + reference) clearEditorCheckout()
  }

  // The person's idea first. A reviewed cartoon script names a character the film does not have, so it never travels.
  // DESENHO-GRATIS-2512 — a história pronta começa pelo verbo e o filme grátis não tem o elenco: ela viaja com o nome e o que ele é ("Miso (Baker kitten) puts…").
  const daLista = KIDS_IDEAS.find(item => item.id === ideaId)?.[ideaLang]
  const pronta = daLista ?? (worldFor(character)?.paths.some(path => path.idea === idea) ? idea : '')
  const freeFilmIdea = pronta ? `${char.name} (${char.kind[daLista ? ideaLang : 'en']}) ${pronta}` : idea.trim()
  // A língua escolhida na tela viaja junto. Sem escolha, o texto da pessoa decide a voz, como no Film.
  const freeFilmLanguage = pronta || language !== (isKidsCartoonLanguage(linguaDoPedido) ? linguaDoPedido : 'en') ? language : 'auto'
  // IDEIA-DA-ABA-2512 — só o texto da pessoa. A história pronta de um personagem começa pelo verbo e não serve na caixa de Films.
  useEffect(() => {
    if (idea.trim()) teveIdeia.current = true
    if (moldura && restored && actor !== undefined && stage === 'idle') {
      if (pronta || !idea.trim()) {
        guardarCampoDaAba(actor, 'cartoon-choice', { base: entradaDaEscolha(), personagem: personagemInicial ?? '',
          character, language, duration, captions, idea, ideaId: ideaId ?? '' })
      }
      // Refresh only an editable return from signup, never a review or a delivery.
      const back = readCartoonReturn(reference, actor)
      if (back?.stage === 'idle' && !back.script && !back.activeGeneration && back.deliveredVideo === undefined) {
        saveCartoonReturn(reference, actor, { ...back, character, language, duration, captions, idea, ideaId,
          homeDefaultDuration: back.homeDefaultDuration && !duracaoRestaurada })
      }
    }
    if (!moldura || !restored || actor === undefined || stage !== 'idle' || !teveIdeia.current || pronta) return
    guardarIdeiaDaAba(actor, { tela: 'cartoon', texto: idea, base: ideiaInicial, ajustes: { character, language, duration, captions,
      ...(personagemInicial && { entry: entradaDaEscolha(), cast: personagemInicial }) } })
  }, [moldura, restored, actor, stage, idea, ideaId, pronta, ideiaInicial, personagemInicial, character, language, duration, duracaoRestaurada, captions, reference])
  function openFreeFilm(event: ReactMouseEvent) {
    // A new tab cannot read this tab's draft: it opens Film without the idea.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const destino = visitante ? cartoonFreeFilmSignupHref(freeFilmIdea, freeFilmLanguage) : cartoonFreeFilmDraftHref(freeFilmIdea, () => window.sessionStorage, freeFilmLanguage)
    if (freeFilmIdea && destino === CARTOON_FREE_FILM_HREF) {
      setPlanOwner(null)
      setFechouPlanos(true)
      setError(translate('Could not keep your draft. Allow browser storage and try again.'))
      return
    }
    dismissPlans()
    window.location.assign(destino)
  }

  const retryBalance = balanceFailed && <button type="button" onClick={readBalance}>{translate('That did not work. Please try again.')}</button>
  const planDialog = actor && planOwner === actor && semPlano && !visitante ? (
    <CartoonPlanDialog
      key={duration} previousChoice={planChoice} rememberChoice={setPlanChoice}
      character={char} duration={duration} compareHref={plansHref}
      freeFilm={filmeGratis ? { withIdea: !!freeFilmIdea, open: openFreeFilm } : null}
      story={(stage === 'review' || stage === 'failed' ? script.trim() : '') || idea.trim() || KIDS_IDEAS.find(item => item.id === ideaId)?.[ideaLang] || ''}
      prepare={keepForPlans} dismiss={dismissPlans}
      onSessionExpired={() => signInAgain(stage === 'review' || (stage === 'failed' && script) ? 'review' : 'idle')}
      onActivated={() => { dismissPlans(); setSemPlano(false); setFilmeGratis(false); readBalance() }}
    />
  ) : null

  async function write(dur: KidsCartoonDuration = duration) {
    if (!visitante && semPlano) { irAosPlanos(); return }
    if (visitante) {
      try {
        const signup = await saveMediaDraft('cartoon', { ...(stage === 'review' && character === 'lumi' && script && { sceneScript: script }), character, idea, ideaId: ideaId ?? '', language, duration: String(dur), captions: String(captions), ...(series && { series: JSON.stringify(series) }) }, [])
        if (series) removeGuestSeries(series.id)
        const ref = editorBackRef(signup,'cartoon')
        if (actor === null && ref && saveCartoonReturn(ref, null, {
          character, idea, ideaId, language, duration:dur, captions,
          ...(series && { series:JSON.stringify(series) }),
          stage:stage==='review'?'review':'idle', script:stage==='review'?script:'', caption:stage==='review'?caption:'',
        })) tagGuestEditor('cartoon',ref)
        if (ref !== reference) forgetGuestCartoon(reference)
        window.location.assign(signup)
      }
      catch { setError(translate('Could not keep your draft. Allow browser storage and try again.')) }
      return
    }
    // Ao editar uma recusa, a caixa abre na ideia. Sem alterações, conservar
    // o roteiro que a pessoa já revisou em vez de escrever outro por cima.
    const anterior = stage === 'idle' && actor ? readCartoonReturn(reference, actor) : null
    if (anterior?.stage === 'idle' && anterior.script.trim() && anterior.idea === idea &&
        anterior.ideaId === ideaId && anterior.character === character && anterior.language === language &&
        anterior.duration === dur && !anterior.activeGeneration && anterior.deliveredVideo === undefined) {
      setScript(anterior.script); setCaption(anterior.caption); setError(null); setStage('review')
      return
    }
    const canRestoreReview = Boolean(script) && (stage !== 'idle' || !filmVoiceEnabled())
    setStage('writing'); setError(null); setNeedPlans(false); setCopied(false)
    try {
      const res = await fetch('/api/kids-cartoon/story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ character, language, duration: dur, idea: idea.trim(), ideaId, ...voiceModeFields('narrator') }),
      })
      if (res.status === 401) {
        const step = canRestoreReview ? 'review' : 'idle'
        setStage(step)
        if (!signInAgain(step, dur)) setError(translate('Could not keep your draft. Allow browser storage and try again.'))
        return
      }
      const data = await res.json().catch(() => ({})) as { script?: string; caption?: string; error?: string; reason?: string }
      if (data.reason === 'kids_plan_required') {
        showRequiredPlans(canRestoreReview ? 'review' : 'idle')
        return
      }
      if (!res.ok || !data.script) { setError(data.error ?? 'Something went wrong. Nothing was charged — please try again.'); setStage(canRestoreReview ? 'review' : 'idle'); return }
      setScript(data.script); setCaption(data.caption ?? ''); setStage('review')
      void trackEvent('kids_cartoon_story_ready', { character, language, duration: dur, idea_id: ideaId })
    } catch {
      setError('Network error. Nothing was charged — please try again.'); setStage(canRestoreReview ? 'review' : 'idle')
    }
  }

  /** POST com a reconexão de sempre do /generate (409/503 + pending = o MESMO pedido ainda sendo aceito; o generationId é a chave). */
  async function postJson(url: string, body: unknown): Promise<{ res: Response; data: Record<string, unknown> }> {
    for (let i = 0; ; i++) {
      try {
        const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        const data = await res.json().catch(() => ({})) as Record<string, unknown>
        if ((res.status === 409 || res.status === 503) && data.pending === true && i < 40) {
          await sleep(typeof data.retry_after_ms === 'number' ? Math.min(10000, Math.max(1000, data.retry_after_ms)) : i < 4 ? 3000 : 10000)
          continue
        }
        return { res, data }
      } catch {
        if (i >= 12) throw new Error('network')
        await sleep(i < 4 ? 3000 : 10000)
      }
    }
  }

  async function make() {
    if (!visitante && semPlano) { irAosPlanos(); return }
    const texto = script.trim()
    if (!texto || kidsContentRefusal(texto)) return
    const pair = coraAllowed && character === 'cora' && duration === 35 ? pairFile.current?.files?.[0] : undefined
    if (pair && (pair.type !== 'image/jpeg' || pair.size !== 83707)) {
      setError('Choose the original Cora-Mia.jpg. Nothing was charged.')
      return
    }
    if (submitting.current) return
    submitting.current = true
    const generationId = newGenerationId()
    if (newWait) {
      setSceneClips([])
      setOrder({ id: generationId, start: Date.now(), models: [], retry: 0 })
    }
    guardarIdeiaDoDesenho(actor, generationId, editorDraft('review'))
    setStage('starting'); setError(null); setNeedPlans(false); setVideoUrl(null); setClips({ done: 0, total: 0 }); setComposePct(0)
    setSceneClips([]); setSceneLines([]) // KINEO-ESTREIA-3110 — filme novo começa com a sala vazia
    void trackEvent('kids_cartoon_make_clicked', { character, language, duration, credits: cost, balance, captions })
    try {
      const frame = pair ? await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new Error('reference'))
        reader.readAsDataURL(pair)
      }) : null
      const { res, data } = await postJson('/api/generate-video-cinematic', { ...(frame && { cartoon_pair_frame: frame }), ...kidsCinematicPayload({ generationId, script: texto, request: { character, language, duration }, captions }), ...voiceModeFields('narrator') })
      if (res.status === 401) {
        setStage('review')
        if (!signInAgain('review')) setError(translate('Could not keep your draft. Allow browser storage and try again.'))
        return
      }
      const msg = typeof data.error === 'string' ? data.error : null
      if (data.reason === 'kids_plan_required') {
        showRequiredPlans('review')
        return
      }
      if (res.status === 402) {
        // credits_held_by_render: o saldo está preso num filme que ainda volta sozinho — pedir compra aqui seria o defeito de 15/08.
        fail(msg ?? `You need ${cost} credits.`, `dispatch_402_${typeof data.reason === 'string' ? data.reason : 'credits'}`, data.reason !== 'credits_held_by_render')
        return
      }
      if (!res.ok && data.reason === 'narration_over_short_clip') {
        const overrun = res.status === 422 && data.generationId === generationId
          ? shortNarrationExit(parseVideoQualityFailure(data, generationId), ui) : null
        if (overrun) {
          setStage('review')
          setError([overrun.title + '.', overrun.detail, overrun.settled].join(' '))
          window.dispatchEvent(new Event('creditsChanged'))
        } else {
          fail(translate('We could not confirm your credit balance. Please wait before starting another video.'), 'narration_settlement_unconfirmed')
        }
        return
      }
      if (!res.ok) { fail(msg ?? 'The cartoon could not start. Nothing was charged — please try again.', `dispatch_${res.status}`); return }
      if (data.generationId !== generationId) { fail('We could not verify this cartoon. Nothing was composed — please try again.', 'generation_id_mismatch'); return }
      esquecerIdeiaDaAba()
      const ids = Array.isArray(data.fal_request_ids) ? data.fal_request_ids.map((x) => (typeof x === 'string' ? x : null)) : []
      const r: KidsRender = {
        draftRef: reference,
        line: series?.character === character && series.previousEnding && !ideaId ? series.line : undefined,
        deliveredLanguage: isKidsCartoonLanguage(data.language) ? data.language : language, captionChoice: captions,
        generationId, ownerId: actor ?? undefined, startedAt: Date.now(), script: texto, caption, character, language, duration, ids,
        ...voiceModeFields('narrator'),
        model: typeof data.fal_model === 'string' ? data.fal_model : '',
        models: Array.isArray(data.fal_models) ? data.fal_models.filter((m): m is string => typeof m === 'string') : [],
        scenePrompts: Array.isArray(data.scene_prompts) ? data.scene_prompts.map((x) => (typeof x === 'string' ? x : '')) : [],
        voiceover: typeof data.voiceover_script === 'string' && data.voiceover_script.trim() ? data.voiceover_script : texto,
        captions: Array.isArray(data.scene_captions) ? data.scene_captions.map((x) => (typeof x === 'string' ? x : '')) : [],
        speed: typeof data.speed === 'number' ? data.speed : null,
        quality: typeof data.quality === 'string' ? data.quality : 'cinematic_ai',
        retried: 0, renderId: null,
      }
      // Bind the accepted order to a new opaque reference. Old links (including
      // the one from checkout) can never select a different render with the same cast.
      if (actor && alive.current && window.location.pathname === '/create/cartoon') {
        try {
          const ref = crypto.randomUUID()
          if (rememberChapter(ref, { ...editorDraft('review'), activeGeneration: generationId })) {
            setReference(ref)
            r.draftRef = ref
            r.boundDraft = true
          }
        } catch { /* Optional recovery must never stop an accepted order. */ }
      }
      save(r)
      try { window.dispatchEvent(new Event('creditsChanged')) } catch { /* nada */ }
      // A voz aquecida no mesmo instante do /generate (fogo-e-esquece: se falhar, o compose sintetiza como sempre).
      if (r.speed !== null) void fetch('/api/prewarm-voiceover', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ script: r.voiceover, speed: r.speed, language, quality: r.quality, generationId }) }).catch(() => {})
      await follow(r)
    } catch {
      fail(translate('That did not work. Please try again.'), 'network')
    } finally {
      submitting.current = false
    }
  }

  /** Acompanha o filme até o fim: cenas → montagem → pronto. Mesmos endpoints, parâmetros e saídas do /generate. */
  async function follow(r0: KidsRender) {
    let r = { ...r0 }
    if (newWait) setOrder(old => ({ id: r0.generationId, start: old?.id === r0.generationId ? old.start : r0.startedAt,
      models: [...(r0.models ?? []), r0.model], retry: Math.max(old?.id === r0.generationId ? old.retry : 0, r0.retried) }))
    setSceneLines(r.captions) // KINEO-ESTREIA-3110
    try {
      if (!r.renderId) {
        setStage('clips')
        const started = Date.now()
        let urls: string[] | null = null
        let delay = 2500
        let healthy = true
        while (alive.current && !urls) {
          if (Date.now() - started > CLIPS_DEADLINE_MS) { save(null, r.character); fail(translate('That did not work. Please try again.'), 'clips_deadline'); return }
          await new Promise<void>(resolve => scheduleProgressCheck(resolve, delay, healthy))
          if (!alive.current) return
          delay = POLL_MS
          const q = `ids=${encodeURIComponent(JSON.stringify(r.ids))}${r.model ? `&model=${encodeURIComponent(r.model)}` : ''}${r.models.length ? `&models=${encodeURIComponent(JSON.stringify(r.models))}` : ''}&generationId=${encodeURIComponent(r.generationId)}`
          const s = await fetch(`/api/cinematic-clip-status?${q}`, { cache: 'no-store' }).then(async (x) => ({ ok: x.ok, status: x.status, data: await x.json().catch(() => ({})) as Record<string, unknown> })).catch(() => null)
          healthy = Boolean(s?.ok)
          if (!s) continue
          if (!s.ok) {
            if (s.status === 502) { save(null, r.character); fail(typeof s.data.error === 'string' ? s.data.error : translate('That did not work. Please try again.'), 'clips_502'); return }
            if (s.status === 404) { save(null, r.character); fail(translate('That did not work. Please try again.'), 'clips_404'); return }
            continue
          }
          if (newWait) {
            const ids = s.data.sceneRetryIds
            const changed = Array.isArray(ids) && ids.some((v, i) => v !== r.ids[i])
            const key = changed && s.data.takeRepeated == null ? JSON.stringify(ids) : undefined
            const count = typeof s.data.takeRetries === 'number' ? s.data.takeRetries : Number(!!(s.data.takeRepeated || s.data.recuperandoLongo))
            if (count || key) setOrder(old => {
              if (!old || old.id !== r.generationId) return old
              if (key && key !== old.retryIds) return { ...old, retry: old.retry + 1, retryIds: key }
              return count > old.retry ? { ...old, retry: count } : old
            })
          }
          const list = Array.isArray(s.data.clips) ? s.data.clips as { status?: string; url?: string | null }[] : []
          const total = typeof s.data.total === 'number' ? s.data.total : r.ids.length
          setClips({ done: typeof s.data.done === 'number' ? s.data.done : 0, total })
          setSceneClips(list.map((c) => ({ status: typeof c?.status === 'string' ? c.status : 'processing', url: typeof c?.url === 'string' && c.url ? c.url : null }))) // KINEO-ESTREIA-3110
          if (s.data.allDone !== true) continue
          // A retomada de cena do /generate: 1ª rodada com o prompt original, 2ª suavizada no servidor (sanitize).
          const failedIdx = list.map((c, i) => (c.status === 'failed' ? i : -1)).filter((i) => i >= 0)
          if (failedIdx.length > 0 && r.scenePrompts.length > 0 && r.retried < 2) {
            r = { ...r, retried: r.retried + 1 }
            const next = [...r.ids]
            let changed = false
            for (const fi of failedIdx) {
              const p = r.scenePrompts[fi]
              if (!p || p.length < 20) continue
              try {
                const rr = await fetch('/api/retry-hollywood-scene', {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ prompt: p, anchorUrl: null, seconds: 10, model: r.models[fi] ?? (r.model || undefined), generationId: r.generationId, sceneIndex: fi, oldRequestId: r.ids[fi] ?? null, sanitize: r.retried === 2 }),
                })
                const rj = await rr.json().catch(() => ({})) as { requestId?: unknown }
                if (rr.ok && typeof rj.requestId === 'string') { next[fi] = rj.requestId; changed = true }
              } catch { /* melhor esforço: a cena segue fora, como no /generate */ }
            }
            save(r)
            if (changed) { if (newWait) setOrder(old => old && { ...old, retry: old.retry + 1 }); r = { ...r, ids: next }; save(r); continue }
          }
          const done = list.filter((c) => c.status === 'done' && typeof c.url === 'string' && c.url).map((c) => c.url as string)
          if (done.length === 0) { save(null, r.character); fail(translate('That did not work. Please try again.'), 'all_clips_failed'); return }
          urls = done
        }
        if (!alive.current || !urls) return
        setStage('composing')
        const c = await postJson('/api/compose', { ...(r.line && { cartoon_parent: r.line.parent }), ...kidsComposePayload({ generationId: r.generationId, clipUrls: urls, voiceover: r.voiceover, captions: r.captions, duration: r.duration, topic: r.script, quality: r.quality, language: r.language, speed: r.speed }) })
        const renderId = typeof c.data.render_id === 'string' ? c.data.render_id : ''
        if (c.res.status === 402) { save(null, r.character); fail(typeof c.data.error === 'string' ? c.data.error : 'This needs more credits.', 'compose_402', true); return }
        if (!c.res.ok || !renderId) { save(null, r.character); fail(typeof c.data.error === 'string' ? c.data.error : translate('That did not work. Please try again.'), `compose_${c.res.status}`); return }
        r = { ...r, renderId }
        save(r)
      }
      setStage('composing')
      const started = Date.now()
      const q = new URLSearchParams({ quality: r.quality, resume: '1', rapido: '1', duration: String(r.duration), topic: r.script.slice(0, 500) })
      if (r.caption) q.set('ytdesc', r.caption.slice(0, 600))
      let delay = 1500
      let healthy = true
      while (alive.current) {
        if (Date.now() - started > COMPOSE_DEADLINE_MS) { save(null, r.character); fail('This is taking far longer than usual. You will find the cartoon in your library when it finishes.', 'compose_deadline'); return }
        await new Promise<void>(resolve => scheduleProgressCheck(resolve, delay, healthy))
        if (!alive.current) return
        delay = POLL_MS
        const s = await fetch(`/api/compose/status/${encodeURIComponent(r.renderId as string)}?${q.toString()}`, { cache: 'no-store' }).then(async (x) => ({ ok: x.ok, status: x.status, data: await x.json().catch(() => ({})) as Record<string, unknown> })).catch(() => null)
        healthy = Boolean(s?.ok)
        if (!s) continue
        if (s.ok && s.data.phase === 'done' && typeof s.data.final_video_url === 'string' && s.data.final_video_url) {
          save(null, r.character)
          setDeliveredEnding(actor && r.ownerId === actor ? r.captions.filter(line => line.trim()).at(-1)?.trim() ?? '' : null)
          if (actor && r.ownerId === actor) {
            markCartoonDelivered(actor, r, s.data.video_id)
            rememberEpisode(actor, s.data.video_id, r.character, r.line)
            setNextLine(nextEpisodeLine(s.data.video_id, r.character, r.line))
            setDeliveredCartoon(cartoonMemory({ character: r.character, language: r.deliveredLanguage ?? r.language, duration: r.duration,
              captions: r.captionChoice ?? true, script: r.voiceover || r.script }, coraAllowed))
          }
          setVideoUrl(s.data.final_video_url); setComposePct(100); setStage('done')
          try { window.dispatchEvent(new Event('creditsChanged')) } catch { /* nada */ }
          void trackEvent('kids_cartoon_ready', {
            character: r.character, language: r.language, duration: r.duration, ms: Date.now() - r.startedAt,
            ...(actor && r.ownerId === actor ? secondEpisodeLink(s.data.video_id, r.character, r.line) : {}),
          })
          return
        }
        if (s.ok && s.data.phase === 'failed') { save(null, r.character); fail(typeof s.data.error === 'string' ? s.data.error : translate('That did not work. Please try again.'), 'compose_failed'); return }
        if (s.ok && typeof s.data.progress === 'number') setComposePct(s.data.progress)
        if (!s.ok && (s.status === 400 || s.status === 403 || s.status === 404 || s.status === 410 || s.status === 422)) { save(null, r.character); fail(typeof s.data.error === 'string' ? s.data.error : 'This cartoon can no longer be resumed.', `status_${s.status}`); return }
      }
    } catch {
      fail(translate('That did not work. Please try again.'), 'network')
    }
  }

  function restart() {
    save(null)
    setContinuation(false)
    setNextLine(undefined)
    setDeliveredCartoon(null)
    setDeliveredEnding(null)
    setStage('idle'); setScript(''); setCaption(''); setVideoUrl(null); setError(null); setNeedPlans(false); setClips({ done: 0, total: 0 }); setComposePct(0)
    setSceneClips([]); setSceneLines([]) // KINEO-ESTREIA-3110
  }
  // Only a delivery owned by this account may seed a new chapter with its ending.
  const canPlanNext = planSeries && Boolean(actor) && deliveredEnding !== null &&
    (Boolean(nextLine) || !series || episodeIdea(series, 1) !== idea.trim())

  // Keep only a tab-scoped reference and campaign tags in the address bar.
  function rememberChapter(ref: string, draft: CartoonReturnDraft) {
    if (!saveCartoonReturn(ref, actor, draft) || window.location.pathname !== '/create/cartoon') return
    const params = new URLSearchParams({resume: '1', draft: ref})
    new URLSearchParams(window.location.search).forEach((value, key) => {
      if (CREATE_TRACKING_PARAM.test(key)) params.append(key, value)
    })
    try {
      window.history.replaceState(window.history.state, '', '/create/cartoon?' + params)
      return true
    } catch { return false }
  }

  function applyPlan(next: SeriesPlan, brief?: string) {
    setSeries(next)
    if (brief === undefined) return
    const setup = next.setup ?? { language, duration, captions }
    setCharacter(next.character); setIdea(brief); setIdeaId(null)
    setLanguage(setup.language); setDuration(setup.duration); setCaptions(setup.captions)
    setContinuation(false)
    if (actor && window.location.pathname === '/create/cartoon') {
      const ref = crypto.randomUUID()
      setReference(ref)
      rememberChapter(ref, { ...setup, character: next.character, idea: brief, ideaId: null,
        series: JSON.stringify(next), stage: 'idle', script: '', caption: '' })
    }
    void trackEvent('kids_cartoon_chapter_applied', { surface: 'create_cartoon', duration: setup.duration })
  }

  function startNextCartoon(choice: NextCartoon) {
    if (!actor || !deliveredCartoon) return
    const ref = crypto.randomUUID()
    const draft = nextCartoonDraft(deliveredCartoon, choice, ref, nextLine)
    restart()
    setReference(ref)
    setCharacter(draft.character); setLanguage(draft.language); setDuration(draft.duration)
    setCaptions(draft.captions); setIdea(draft.idea); setIdeaId(null)
    setSeries(readSeries(draft.series, coraAllowed))
    rememberChapter(ref, draft)
    requestAnimationFrame(() => {
      const field = document.getElementById('cx-ideia')
      if (field) { field.focus({ preventScroll: true }); field.scrollIntoView({ block: 'center' }) }
      else window.scrollTo({ top: 0 })
    })
  }
  function nextEpisode() {
    if (canPlanNext) {
      const lastLine = deliveredCartoon?.ending || deliveredEnding
      const existing = series?.character === character && episodeIdea(series, 0) === idea.trim() ? series : null
      const next = existing ? structuredClone(existing) : startSeries('', character)
      if (nextLine) next.line = nextLine
      // Preserve names even when only the main character appears in the last line.
      if (!existing && deliveredCartoon) {
        const names = deliveredCartoon.cast.map(id => characters.find(c => c.id === id)?.name)
        const guests = (deliveredCartoon.guests ?? []).map(g => g.kind ? g.name + ' (' + g.kind + ')' : g.name)
        const cast = [...names, ...guests].filter(Boolean).join(' & ')
        if (cast.length <= KIDS_IDEA_MAX_CHARS) next.episodes[0][0] = cast
      }
      next.setup = { duration: deliveredCartoon?.duration ?? duration, language: deliveredCartoon?.language ?? language, captions: deliveredCartoon?.captions ?? captions }
      if (lastLine && lastLine.length <= KIDS_IDEA_MAX_CHARS && next.previousEnding === undefined) {
        next.previousEnding = lastLine
      }
      setSeries(next)
    }
    restart(); setIdea(''); setIdeaId(null)
    setContinuation(canPlanNext)
    try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch { /* nada */ }
  }

  const progress = stage === 'starting' ? 4 : stage === 'clips' ? 6 + Math.round((clips.total > 0 ? clips.done / clips.total : 0) * 64) : stage === 'composing' ? 72 + Math.round(Math.min(100, composePct) * 0.26) : 100
  const reviewing = stage === 'review' || (stage === 'failed' && Boolean(script))
  const renderView = stage === 'starting' || stage === 'clips' || stage === 'composing' || stage === 'done'
  // KINEO-ESTREIA-3110 — a sala ao vivo do desenho: um cartão por cena (com o rosto do personagem até a cena ficar pronta),
  // que vira o clipe real no poll em que a cena fica pronta; a linha "agora" é a fala da próxima cena.
  const premiereCount = sceneClips.length || clips.total || sceneLines.length
  const renderTitle = stage === 'done' ? t.stepReady
    : stage === 'starting' ? translate('Starting…')
    : stage === 'composing' ? (captions ? t.stepVoice : translate('Adding the voice'))
    : t.stepScenes
  const premiereItems: PremiereItem[] = Array.from({ length: premiereCount }, (_, i) => {
    const c = sceneClips[i]
    const pronta = c?.status === 'done' && Boolean(c.url)
    return {
      key: `k${i}`,
      label: `${translate('Scene')} ${i + 1}`,
      status: pronta ? 'ready' as const : c?.status === 'failed' ? (stage === 'clips' ? 'failed' as const : 'waiting' as const) : stage === 'clips' ? 'working' as const : 'waiting' as const,
      url: pronta && !espera3112 && !esperaAtiva3112(false) ? c!.url : null,
      posterUrl: char.portrait || null,
    }
  }).filter((it) => stage !== 'composing' || it.status === 'ready')
  const premiereNext = premiereItems.findIndex((it) => it.status !== 'ready')
  const premiereLine = stage === 'clips' && premiereNext >= 0 ? (sceneLines[premiereNext] ?? '').trim() : ''
  const premiereNow = premiereLine
    ? { label: `${translate('Scene')} ${premiereNext + 1} · ${translate('Narration')}`, text: `“${premiereLine.length > 180 ? `${premiereLine.slice(0, 177)}…` : premiereLine}”` }
    : moldura ? null : { label: translate('Now'), text: renderTitle }
  const premiereTitle = (() => { const first = (script.match(/^[^.!?。！？]*[.!?。！？]?/)?.[0] ?? '').trim(); return first ? (first.length > 110 ? `${first.slice(0, 107)}…` : first) : `${char.name}’s cartoon` })()

  // KINEO-ESTREIA-3110 — a sala do filme (espera e estreia). KINEO-CARTOON-IGUAL-FILM-0812 — a MESMA nas duas cascas.
  const estreia = renderView ? (
    <section className="kkc-sec" data-kids-render={stage}>
      <div className="kkc-who"><img src={char.portrait} alt="" /><div><b>{char.name}</b><span>{kidsDurationChip(ui, duration, cost)} · {LANG_LABEL[language]}</span></div></div>
      {stage === 'done' && !videoUrl ? (
        <div className="kkc-actions" aria-busy={!restored}>
          <Link className="kkc-ghost" href="/library">{t.library}</Link>
        </div>
      ) : stage === 'done' && videoUrl ? (
        // Player open on delivery. Playback and download both wait for the viewer.
        <PremiereResult
          surface="cartoon"
          kind="video"
          url={videoUrl}
          posterUrl={char.portrait || null}
          title={t.stepReady}
          shareLabel={translate('Share')}
          cinemaTitle={deliveredCartoon?.cast.map(id => characters.find(c => c.id === id)?.name).filter(Boolean).join(' & ') || char.name}
          cinemaLabel={nextLine ? 'Cartoon · ' + String(nextLine.part - 1).padStart(2, '0') : 'Cartoon'}
          autoPlay={false}
          meta={`${duration} s · ${LANG_LABEL[language]}`}
          downloadHref={videoUrl}
          downloadLabel={t.download}
          onDownload={() => { void trackEvent('kids_cartoon_downloaded', { character, language, duration }) }}
          next={deliveredCartoon ? null : { label: 'Next episode', title: `${char.name}’s next adventure`, hint: canPlanNext ? 'Keep the character and plan what happens next.' : 'Same character, a new story — you review it before anything is charged.', cta: canPlanNext ? 'Continue the series' : 'Make the next episode', onClick: nextEpisode }}
        >
          {deliveredCartoon && <CartoonSequel source={videoUrl} surface="delivery" videoId={nextLine?.parent} ui={ideaLang} translate={translate} memory={deliveredCartoon}
            guide={nextLine ? seasonGuide(actor, deliveredCartoon, nextLine.part - 1, false, regra) : undefined}
            onChoose={startNextCartoon} onPlan={canPlanNext ? nextEpisode : undefined} />}
          <div className="kkc-actions">
            <Link className="kkc-ghost" href="/library">{t.library}</Link>
          </div>
          {caption ? (
            <details className="kkc-cap"><summary>{t.caption}</summary>
              <p lang={language} dir="auto" translate="no">{caption}<br /><small>{t.label}</small></p>
              <button type="button" className="kkc-ghost" onClick={() => { try { void navigator.clipboard.writeText(caption); setCopied(true) } catch { /* sem área de transferência */ } }}>{copied ? t.copied : t.copy}</button>
            </details>
          ) : null}
        </PremiereResult>
      ) : (
        // KINEO-ESTREIA-3110 — a espera vira a estreia: a mesma sala de todas as telas de geração (components/premiere).
        <PremiereStage
          surface="cartoon"
          wait3112={waiting ? { ...waiting, internal: internalWait3112, duration, motor: motorEspera, normal: normalEspera, pending: stage === 'starting', sent: true, script, voice } : undefined}
          fotos={waiting ? photos : undefined}
          {...(fluxoA ? { layout: 'fluxo' as const, status: renderTitle } : {})}
          title={premiereTitle}
          items={premiereItems}
          kind="video"
          ratio="9 / 16"
          now={premiereNow}
          progress={progress}
        >
          <p className="kkc-note">{t.wait}</p>
        </PremiereStage>
      )}
    </section>
  ) : null

  // KINEO-CARTOON-IGUAL-FILM-0812 — a casca da caixa nova recebe o MESMO estado e as MESMAS ações; nada de pedido, preço ou regra mora nela.
  const pairInput = coraAllowed && character === 'cora' && duration === 35 && (
    <label className="kkc-note" style={{display:'grid',gap:6,marginBlock:12}}>
      Cora &amp; Mia · Private cast reference (optional)
      <input type="file" ref={pairFile} accept="image/jpeg" style={{maxWidth:'100%'}} />
    </label>
  )
  if (moldura) return <>{planDialog}{retryBalance}{moldura({
    pairInput, restorePrevious: idea === ideiaInicial && character === personagemInicial ? restorePrevious : undefined,
    ui, ideaLang, t, visitante, stage, busy, reviewing, renderView, renderTitle, characters, character, setCharacter: (id) => { if (id !== character) setSeries(null); setCharacter(id) }, char,
    idea, setIdea, ideaId, setIdeaId, language, setLanguage, languageLabel: LANG_LABEL[language], duration,
    setDuration: (d, chosen = true) => { setDuration(d); if (chosen) setDuracaoRestaurada(true) },
    duracaoRestaurada, actor, captions, setCaptions,
    script, setScript: (v: string) => { setScript(v); if (stage === 'failed') setStage('review') },
    editedRefusal: editedRefusal ? (language === 'pt' ? KIDS_REFUSAL_MESSAGE.pt : KIDS_REFUSAL_MESSAGE.en) : null,
    error, cost, costLine, shorterFits, shorterLabel: `${t.shorter} · ${kidsDurationChip(ui, 15, shortCost).split(' · ').slice(1).join(' · ')}`,
    semPlano, fechouPlanos: fechouPlanos && semPlano, filmeGratis, gratisNoPais: visitante && gratisNoPais, openFreeFilm, needPlans, recargaPintou, setRecargaPintou, plansHref, write, make, irAosPlanos, keepForPlans,
    plansFromReview: irAosPlanos,
    backToIdea: () => { setStage('idle'); setScript(''); setError(null) },
    readBalance, setBalance: recebeSaldo,
    guardarRascunho: () => guardarRascunhoDoDesenho({ character, idea, ideaId, language, duration, ...voiceModeFields('narrator') }, actor),
    episodeNumber: series?.character === character ? series.line?.part : undefined,
    previousVideoId: actor && series?.character === character && series.previousEnding ? series.line?.parent : undefined,
    nextTitle: series?.character === character ? series.name : undefined,
    sequel: Boolean(series?.previousEnding && series.character === character && idea.trim()),
    series: planSeries && actor !== undefined && restored ? <SeriesPlanner setup={{duration,language,captions}} coraAllowed={coraAllowed} lang={ideaLang} actor={actor} character={character} current={series} preset={ideaId} continuation={continuation}
      idea={idea || KIDS_IDEAS.find(i => i.id === ideaId)?.[ideaLang] || ''}
      onSave={applyPlan} /> : null,
    episodioGratis: KIDS_EPISODIO_GRATIS_LIVE && !visitante ? <KidsEpisodioGratis character={character} language={language} tema={idea} /> : null,
    episodios,
    estreia,
  })}</>

  return (
    <div className="stu adsw adv2 kps-page adv2q kkc" data-kids-cartoon="template" data-stage={stage}>
      {planDialog}{retryBalance}
      <style dangerouslySetInnerHTML={{ __html: STUDIO_KIT_CSS }} />
      <style dangerouslySetInnerHTML={{ __html: ADS_WIZARD_THEME_CSS }} />
      <ProductStageStyles />
      <style dangerouslySetInnerHTML={{ __html: ADS_QUADRO_TINT_CSS + ADS_QUADRO_STUDIO_CSS }} />
      <style dangerouslySetInnerHTML={{ __html: KIDS_TELA_CSS + KIDS_TEMPLATE_CSS }} />
      <style dangerouslySetInnerHTML={{ __html: CARTOON_OFFER_CSS }} />
      <header className="adsw-header adv2-head">
        <div>
          <h1>{t.title}</h1>
          <p className="sub">{t.lead}</p>
        </div>
      </header>
      {!renderView && !reviewing ? <CartoonOffer language={ui} /> : null}
      {/* KINEO-CELULAR-FLUXO-0611 — conta sem plano com filme grátis aberto: a saída vem antes dos personagens; o desenho segue só com plano. */}
      {semPlano && filmeGratis && !visitante ? (
        <section className="ace-card" data-kineo="kids-filme-gratis">
          <p className="ace-hint">{t.freeFilmNote}</p>
          <Link className="kkc-go kkc-big" href={CARTOON_FREE_FILM_HREF} onClick={event => { void trackEvent('kids_cartoon_free_film_clicked', { surface: 'top' }); openFreeFilm(event) }}>{t.freeFilmCta} <span aria-hidden="true">→</span></Link>
        </section>
      ) : null}
      {episodios}
      <div className="kps-grid">
      <div className="kps-panel">
      {renderView ? estreia : (
        <div className="ace" data-kineo="kids-formulario">
          {reviewing ? null : (<>
          <section className="ace-card" aria-label={t.character} data-kineo="kids-personagem">
            <h3 className="ace-step"><b>1</b>{t.character}</h3>
            <fieldset className="ace-faces" aria-label={t.character}>
              {characters.map((c) => (
                <label key={c.id} className="ace-radio" data-selected={character === c.id} data-kids-character={c.id}>
                  <input type="radio" name="kkc-character" value={c.id} checked={character === c.id} disabled={busy} onChange={() => setCharacter(c.id)} />
                  {KIDS_LOOPS_0112.has(c.id)
                    ? <AutoLoopVideo className="kkc-face" poster={c.portrait || `/kids-cartoon/loops/${c.id}-poster.webp`} webm={`/kids-cartoon/loops/${c.id}.webm`} mp4={`/kids-cartoon/loops/${c.id}.mp4`} />
                    : <span className="kkc-face" aria-hidden="true">{c.portrait ? <img src={c.portrait} alt="" /> : c.name.slice(0, 1)}</span>}
                  <strong>{c.name}</strong>
                  <small>{c.kind[ideaLang]}</small>
                  {character === c.id ? <span className="ace-check" aria-hidden="true">✓</span> : null}
                </label>
              ))}
            </fieldset>
          </section>

          <section className="ace-card" aria-label={t.idea} data-kineo="kids-ideia">
            <h3 className="ace-step"><b>2</b>{t.idea}</h3>
            <label className="ace-field"><textarea aria-label={t.idea} value={idea} maxLength={KIDS_IDEA_MAX_CHARS} placeholder={t.ideaPlaceholder} disabled={busy} onChange={(e) => { setIdea(e.target.value); setIdeaId(null) }} /></label>
            <p className="ace-hint">{t.ready}</p>
            <div className="kkc-chips">
              {KIDS_IDEAS.map((i) => (
                <button key={i.id} type="button" className="kkc-chip" aria-pressed={ideaId === i.id} disabled={busy} onClick={() => { setIdeaId(i.id); setIdea('') }} data-kids-idea={i.id}>{i[ideaLang]}</button>
              ))}
            </div>
            {planSeries && actor !== undefined && restored && <SeriesPlanner setup={{duration,language,captions}} coraAllowed={coraAllowed} lang={ideaLang} actor={actor} character={character} current={series} preset={ideaId} continuation={continuation}
              idea={idea || KIDS_IDEAS.find(i => i.id === ideaId)?.[ideaLang] || ''}
              onSave={applyPlan} />}
          </section>

          {/* KINEO-CARTOON-TELA-0411 — os opcionais fechados e montados, como no anúncio: nenhum valor se perde ao fechar; sem preço aqui. */}
          <details className="ace-more" data-kineo="kids-mais-opcoes">
            <summary><strong>{tela.more}</strong><span className="ace-more-list">{tela.moreList}</span></summary>
            <div className="ace-open-body">
            <div className="ace-fields">
              <label className="ace-field">{t.language}
                <select aria-label={t.language} value={language} disabled={busy} onChange={e => { if (isKidsCartoonLanguage(e.target.value)) setLanguage(e.target.value) }} style={{ width: '100%', minHeight: 46, padding: '10px 12px', border: '1px solid var(--line)', borderRadius: 12, background: 'var(--card)', color: 'var(--txt)', font: 'inherit', colorScheme: 'inherit' }}>{NARRATION_LANGUAGES.map(l => <option key={l.code} value={l.code} lang={l.code} dir={l.rtl ? 'rtl' : 'ltr'}>{l.native}</option>)}</select>
              </label>
              <div className="ace-field">{t.duration}
                <div className="ace-seg" role="group" aria-label={t.duration}>{KIDS_CARTOON_DURATIONS.map((d) => <button key={d} type="button" aria-pressed={duration === d} disabled={busy} onClick={() => setDuration(d)}>{d} s</button>)}</div>
              </div>
            </div>
            <p className="ace-hint">{t.rules}</p>
            </div>
          </details>
          </>)}

          {stage === 'idle' || stage === 'writing' || (stage === 'failed' && !script) ? (
            <div className="ace-actions" data-kineo="kids-botao">
              {filmVoiceEnabled() && <FilmVoicePicker />}
              {semPlano && !visitante ? <button type="button" className="kkc-go kkc-big" data-kineo="kids-ver-planos" onClick={irAosPlanos}>{t.plans} <span aria-hidden="true">→</span></button> : <button type="button" className="kkc-go kkc-big" onClick={() => { void write() }} disabled={busy || (!idea.trim() && !ideaId)}>{stage === 'writing' ? t.writing : t.write} <span aria-hidden="true">→</span></button>}
              {error ? <p className="kkc-err" role="alert">{error}</p> : null}
              {KIDS_EPISODIO_GRATIS_LIVE && !visitante ? <KidsEpisodioGratis character={character} language={language} tema={idea} /> : null}
            </div>
          ) : (
            <section className="ace-card" aria-label={t.story} data-kids-story="1">
              <h3 className="ace-step">{t.story}</h3>
              <div className="kkc-who"><img src={char.portrait} alt="" /><div><b>{char.name}</b><span>{char.kind[ideaLang]} · {LANG_LABEL[language]}</span></div></div>
              <div className="ace-field"><textarea className="kkc-edit" value={script} maxLength={KIDS_HANDOFF_PROMPT_MAX_CHARS} onChange={(e) => { setScript(e.target.value); if (stage === 'failed') setStage('review') }} aria-label={t.story} /></div>
              <p className="kkc-note">{t.storyHint} {t.rules}</p>
              {editedRefusal ? <p className="kkc-err" role="alert">{language === 'pt' ? KIDS_REFUSAL_MESSAGE.pt : KIDS_REFUSAL_MESSAGE.en}</p> : null}
              {!editedRefusal && <ShortSpeechHint ui={ui} language={language} duration={duration} script={script} />}
              <div className="kkc-actions" style={{ marginTop: 10 }}>
                <button type="button" className="kkc-ghost" onClick={() => { void write() }}>{t.again}</button>
                <button type="button" className="kkc-ghost" onClick={() => { setStage('idle'); setScript(''); setError(null) }}>{t.back}</button>
              </div>
              <label className="kkc-toggle" data-kids-captions="1"><input type="checkbox" checked={captions} onChange={(e) => setCaptions(e.target.checked)} /><span><b>{t.captionsToggle}</b><small>{t.captionsHint}</small></span></label>
              {filmVoiceEnabled() && <FilmVoicePicker />}
              {pairInput}
              <div className="kkc-buy" data-kids-cost="1">
                <p className="kkc-cost" data-enough={String(costLine.enough)}><i aria-hidden="true" />{costLine.text}</p>
                {!semPlano && !visitante && costLine.enough !== false ? <BuyCreditsLink surface="kids_cartoon" idea={idea.trim() || null} onOpen={() => guardarRascunhoDoDesenho({ character, idea, ideaId, language, duration, ...voiceModeFields('narrator') }, actor)} /> : null /* KINEO-ASSINANTE-COMPRA-SEMPRE-1211 — com saldo que paga: o link discreto; sem saldo, o aviso abaixo */}
                {semPlano || costLine.enough === false ? (
                  <div className="kkc-actions">
                    {recargaPintou ? null : <Link className="kkc-go kkc-big" href={plansHref} onClick={event => { event.preventDefault(); irAosPlanos() }}>{t.plans} <span aria-hidden="true">→</span></Link>}
                    {!semPlano && shorterFits ? <button type="button" className="kkc-ghost" onClick={() => { setDuration(15); void write(15) }}>{t.shorter} · {kidsDurationChip(ui, 15, shortCost).split(' · ').slice(1).join(' · ')}</button> : null}
                  </div>
                ) : (
                  <div><button type="button" className="kkc-go kkc-big" onClick={make} disabled={!script.trim() || Boolean(editedRefusal)}>{t.make} <span aria-hidden="true">→</span></button></div>
                )}
                {error ? <p className="kkc-err" role="alert">{error}</p> : null}
                {stage === 'failed' && needPlans && !recargaPintou ? <p className="kkc-note"><Link className="kkc-ghost" href={plansHref} onClick={keepForPlans}>{t.plans}</Link></p> : null}
                {/* KINEO-RECARGA-DESENHO-1211 — assinante (o servidor do desenho disse que TEM plano) sem saldo para este desenho, antes do
                    clique (custo > saldo) ou depois do 402: o MESMO aviso do Studio (recarga de 60 por US$ 9 / troca de plano). Quem decide se
                    pinta é o servidor (GET /api/billing/recarga-assinante: plano pago + Stripe + saldo abaixo do filme mais barato); se não
                    pintar, o link de planos de sempre fica. Quem não assina segue na porta de planos. Nada começa sozinho. */}
                {!semPlano && !visitante && (costLine.enough === false || (stage === 'failed' && needPlans)) ? (
                  <SubscriberUpgradeNudge surface="kids_cartoon_sem_saldo" topup idea={idea.trim() || null}
                    onShown={() => setRecargaPintou(true)}
                    plansHref={plansHref}
                    onChoice={(choice) => choice === 'plans' ? keepForPlans() : guardarRascunhoDoDesenho({ character, idea, ideaId, language, duration, ...voiceModeFields('narrator') }, actor)}
                    onDone={(b) => { if (typeof b === 'number') recebeSaldo(b); else readBalance() }} />
                ) : null}
              </div>
            </section>
          )}
        </div>
      )}
      </div>
      {/* KINEO-CARTOON-TELA-0411 — a prévia honesta: o retrato do personagem escolhido, com o rótulo de ilustração; o filme é feito depois. */}
      <div className="adv2s-slot">
        <aside className="ace-stage" aria-label={tela.preview} data-kineo="kids-previa">
          <span className="ace-tag">{tela.tag}</span>
          <h3>{char.name}</h3>
          <p>{char.kind[ideaLang]}</p>
          <div className="ace-stage-media">
            <img className="ace-stage-portrait" src={char.portrait} alt={char.name} />
            <span className="ace-stage-label">{tela.illustrative}</span>
          </div>
        </aside>
      </div>
      </div>
      <CartoonPurchaseDock language={ui} plansHref={plansHref} onPlans={event => {
        if (actor && semPlano && !visitante) { event.preventDefault(); irAosPlanos(); return }
        keepForPlans()
        void trackEvent('kids_cartoon_plans_clicked', { credits: cost, balance, duration, surface: 'purchase_dock' })
      }} />
    </div>
  )
}
