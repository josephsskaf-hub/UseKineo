// KINEO-TELA-NOVA-1011 [fundador 10/11: "Eu quero no ar os fluxos novos que a gente desenhou para o Recreate, para todos os outros fluxos"]
// A casca nova (v1): recebe, mostra exemplos e o primeiro passo, e ENTREGA ao gerador que já existe. Nada aqui gera, cobra ou modera.
// Cada destino usa SÓ o que ele já lê hoje (o guardião scripts/test-tela-nova-1011.mjs prova lendo o arquivo do destino):
//   Film    → /studio?intent_campaign=…&ideia=…  (app/(dashboard)/studio/page.tsx: usarCaixaUnica + ideiaDoLink + campanhaDaCaixa)
//   Cartoon → /kids-cartoon, com a ideia no rascunho que o template já relê (lib/ads/rascunhoDoVisitante.ts → lerRascunhoDoDesenho)
//   Ads     → /ads/new?utm_source=create_ads     (o mesmo destino do menu "Product ads"; app/(dashboard)/ads/new/page.tsx lê utm_*)
// MÓDULO PURO: sem e-mail, sem rede, sem preço.
import { CLIPES_NOVOS, FILMES_DO_MENU, CRIAR_ANUNCIO_HREF, clipeNovoAnuncio, clipeNovoPoster, clipeNovoVideo } from '@/lib/clipesNos2Lugares'
import { viaSignup } from '@/lib/homeGaleria'
import { KIDS_CARTOON_TEMPLATE_PATH, KIDS_IDEA_MAX_CHARS } from '@/lib/kidsCartoon/kidsCartoon'
import { WOLF_CARTOON_PREVIEW } from '@/lib/ui/homeFocusedShowcase2511' // KINEO-CARTOON-IGUAL-FILM-0812 — o lobinho da porta Cartoon

export const CREATE_TABS = ['film', 'cartoon', 'ads'] as const
export type CreateTab = (typeof CREATE_TABS)[number]
export const isCreateTab = (tab: string): tab is CreateTab => (CREATE_TABS as readonly string[]).includes(tab)
export const createTabHref = (tab: CreateTab): string => `/create/${tab}`
export const RECREATE_TAB_HREF = '/recreate'

/** A barra de abas, na ordem do fundador: Film · Cartoon · Ads · Recreate. */
export const CREATE_TAB_LINKS: readonly { id: CreateTab | 'recreate' | 'clip' | 'image'; label: string; href: string }[] = [
  { id: 'film', label: 'Film', href: createTabHref('film') },
  { id: 'clip', label: 'Clip', href: '/create/clip' }, // KINEO-CLIP-NA-MOLDURA-1011 — logo depois do Film (as duas abas que partem de uma ideia escrita); só com showClip
  { id: 'cartoon', label: 'Cartoon', href: createTabHref('cartoon') },
  { id: 'ads', label: 'Ads', href: createTabHref('ads') },
  { id: 'image', label: 'Image', href: '/create/image' },
  { id: 'recreate', label: 'Recreate', href: RECREATE_TAB_HREF },
]

/** Limite real de cada destino: Film = ideiaDoLink (lib/growth/ideiaDaPagina.ts, 2.000); Cartoon = KIDS_IDEA_MAX_CHARS (300). */
export const FILM_IDEA_MAX_CHARS = 2000
export const CARTOON_IDEA_MAX_CHARS = KIDS_IDEA_MAX_CHARS

/** Campanhas/origens que os destinos já leem (campanhaDaCaixa aceita [a-z0-9_-]{1,64}; cleanUtmQuery aceita [A-Za-z0-9._~-]{1,100}). */
export const CREATE_FILM_CAMPAIGN = 'create_film'
export const CREATE_ADS_UTM = 'create_ads'

/** Eventos de cliente (sem dado pessoal, sem o texto da ideia). O /api/events aceita todo nome que não é SERVER_ONLY. */
export const CREATE_EVENTS = {
  exampleFilmShown: 'example_film_shown', exampleFilmSound: 'example_film_sound',
  tabViewed: 'create_tab_viewed', exampleClicked: 'create_example_clicked', continueClicked: 'create_continue_clicked',
  episodeReadyShown: 'episode_ready_shown', episodeTextOpened: 'episode_text_opened', episodeCardReturned: 'episode_card_returned',
} as const

export interface CreateExample { id: string; title: string; idea: string | null; video: string; poster: string }

type Clipe = (typeof CLIPES_NOVOS)[number]
const galeria = (c: Clipe, idea: string | null): CreateExample => ({ id: c.id, title: c.title, idea, video: clipeNovoVideo(c), poster: clipeNovoPoster(c) })
// KINEO-TELAS-2-1311 — cada exemplo nasce na lista canônica de clipes. O tipo do produto é curadoria, não uma alegação sobre o motor que o gerou.
/** Nenhum exemplo traz prompt paralelo: o clique usa o título real como ideia. */
// KINEO-FILEIRA-VITRINE-0812 [dono 08/12 23:41: "fica um pouco estranha com 4 vídeos no final... Ou a gente coloca mais 4 vídeos ou a gente tira tudo.
// Ou a gente traz um modelo mais sofisticado"] — a fileira "Try one" vira vitrine: os 4 virais primeiro (com o número real deles), depois os outros
// filmes da lista canônica, na ordem da lista e sem número (cardSocialStats não tem post deles). Nenhum filme repete.
const FILMES_DA_FILEIRA: readonly Clipe[] = [
  ...FILMES_DO_MENU.map(id => CLIPES_NOVOS.find(c => c.id === id)).filter((c): c is Clipe => !!c && c.produto === 'film'),
  ...CLIPES_NOVOS.filter(c => c.produto === 'film' && !FILMES_DO_MENU.includes(c.id)),
]
export const CREATE_EXAMPLES: Readonly<Record<CreateTab, readonly CreateExample[]>> = {
  film: FILMES_DA_FILEIRA.map(c => galeria(c, c.title)), // KINEO-FILMES-VIRAIS-1511 — os virais, nesta ordem · KINEO-FILEIRA-VITRINE-0812 — e depois os outros filmes
  cartoon: CLIPES_NOVOS.filter(c => c.produto === 'cartoon').map(c => galeria(c, c.title)),
  ads: CLIPES_NOVOS.filter(clipeNovoAnuncio).map(c => galeria(c, null)),
}
// KINEO-CARTOON-IGUAL-FILM-0812 [CEO 09/12: "a fileira Try one do Cartoon fica com 4 cartões, como a do Film… de preferência o lobinho"] — só a fileira
// da caixa nova ganha o lobinho, o desenho aprovado que já abre a porta Cartoon da home (WOLF_CARTOON_PREVIEW, mesmo vídeo e pôster). Sem vídeo novo e
// sem mexer em CREATE_EXAMPLES.cartoon (a galeria de sempre, a oferta do desenho e o /free-ai-shorts seguem com os mesmos três).
export const CARTOON_LOBINHO: CreateExample = { id: 'wolf', title: 'The little wolf pup', idea: 'The little wolf pup', video: WOLF_CARTOON_PREVIEW.src, poster: WOLF_CARTOON_PREVIEW.poster }
export const CARTOONS_DA_FILEIRA: readonly CreateExample[] = [...CREATE_EXAMPLES.cartoon, CARTOON_LOBINHO]
/** O menor catálogo aprovado de hoje tem três desenhos. Nunca duplicar mídia para preencher uma linha. */
export const CREATE_EXAMPLES_MIN = 3

/** Film: o Studio na caixa única, já com a ideia (o mesmo caminho de hrefDaCaixa/voltaParaCaixa da home). */
export function filmContinueHref(idea: string, signedIn: boolean): string {
  const q = new URLSearchParams({ intent_campaign: CREATE_FILM_CAMPAIGN })
  const texto = idea.trim()
  if (texto) q.set('ideia', texto.slice(0, FILM_IDEA_MAX_CHARS))
  return viaSignup(`/studio?${q.toString()}`, signedIn)
}
/** Cartoon: o template de sempre. A ideia vai pelo rascunho que ele já relê (cartoonDraft), não pela URL (o template não lê URL). */
export function cartoonContinueHref(signedIn: boolean): string {
  return viaSignup(KIDS_CARTOON_TEMPLATE_PATH, signedIn)
}
/** Rascunho para guardarRascunhoDoDesenho: personagem, língua e duração vazios = o template mantém os padrões dele. */
export function cartoonDraft(idea: string): { character: string; idea: string; ideaId: null; language: string; duration: number } {
  return { character: '', idea: idea.trim().slice(0, CARTOON_IDEA_MAX_CHARS), ideaId: null, language: '', duration: 0 }
}
/** Ads: o mesmo destino do menu "Product ads", com a origem que o /ads/new já repassa ao montador. */
export function adsContinueHref(signedIn: boolean): string {
  return viaSignup(`${CRIAR_ANUNCIO_HREF}?${new URLSearchParams({ utm_source: CREATE_ADS_UTM }).toString()}`, signedIn)
}

/** Por que o botão está desabilitado (uma linha) — null = pronto. */
export function continueBlocker(tab: CreateTab, idea: string): string | null {
  if (tab === 'ads') return null
  const texto = idea.trim()
  if (!texto) return tab === 'film' ? 'Write your idea to continue.' : 'Write your story idea to continue.'
  if (tab === 'film' && /^https?:\/\//i.test(texto)) return 'Describe your idea in words, not a link.'
  return null
}

/** Texto de cada aba (inglês; sem motor, sem preço, sem urgência). */
export const CREATE_COPY: Readonly<Record<CreateTab, {
  eyebrow: string; title: string
  step1: string; step1Hint: string; placeholder: string | null
  step2: string; step2Text: string
  step3: string; button: string; note: string
  stageTag: string; galleryTitle: string; galleryHint: string; useLabel: string
}>> = {
  film: {
    eyebrow: 'Film', title: 'Create a film',
    step1: 'Your idea', step1Hint: 'What story would you like to tell?', placeholder: 'A ship found adrift with dinner still on the table…',
    step2: 'Details', step2Text: 'You choose length, voice and format on the next screen.',
    step3: 'Create', button: 'Continue', note: 'Nothing starts until you press Generate on the next screen.',
    stageTag: 'FILM EXAMPLE', galleryTitle: 'Film examples', galleryHint: 'Choose an idea. Nothing starts automatically.', useLabel: 'Use idea ↗',
  },
  cartoon: {
    eyebrow: 'Cartoon', title: 'Create a cartoon',
    step1: 'Story idea', step1Hint: 'What happens in your cartoon?', placeholder: 'A little dragon who is afraid of fire…',
    step2: 'Character', step2Text: 'You pick the character, language and length on the next screen.',
    step3: 'Create', button: 'Continue', note: 'Cartoons are made with a paid plan. The next screen shows your options.',
    stageTag: 'CARTOON EXAMPLE', galleryTitle: 'Made with Kineo cartoons', galleryHint: 'Choose an idea. Nothing starts automatically.', useLabel: 'Use idea ↗',
  },
  ads: {
    eyebrow: 'Ads', title: 'Make your ad',
    step1: 'Your product', step1Hint: 'On the next screen you send a photo or a link of your product.', placeholder: null,
    step2: 'Style', step2Text: 'You choose the format and the scene on the next screen.',
    step3: 'Make your ad', button: 'Make your ad', note: 'Nothing starts until you confirm on the next screen.',
    stageTag: 'AD EXAMPLE', galleryTitle: 'Ad examples', galleryHint: 'Ideas for your product. Nothing starts automatically.', useLabel: 'View ↗',
  },
}
