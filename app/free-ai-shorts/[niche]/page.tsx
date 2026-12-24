import FilmBreadcrumb from '@/components/seo/FilmBreadcrumb'
import ArrivalFold from '@/components/seo/ArrivalFold'
import { BuyerBatch2Lead, BuyerBatch2Details } from '@/components/seo/BuyerQuestions2111'
// #478 — Programmatic SEO landing pages per niche. Targets long-tail, high-intent
// searches like "free AI [finance] shorts generator" / "faceless [history] video
// maker". Statically generated + in the sitemap so Google indexes them. Each page
// is real content (unique H1, intro, example ideas, how-it-works) + a CTA to
// /signup with niche-tagged UTMs so the funnel dashboard attributes the traffic.
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Footer from '@/components/Footer'
import { CitationDirectAnswer, CitationDetails } from '@/components/seo/TrafficCitation2310'
import CitationFilmFacts0312 from '@/components/seo/CitationFilmFacts0312'
import ChatgptCitaAnswer0712 from '@/components/seo/ChatgptCitaAnswer0712'
import { CITATION_FORMAT_CSS } from '@/lib/growth/citationFormatHero2411'
import FirstFilmIdea1012 from '@/components/seo/FirstFilmIdea1012'
import OrganicCtaLink from '@/components/OrganicCtaLink'
// KINEO-STARTER-NAS-30-2026-08-17 — ver a nota extensa no hero. Client
// component importado por página server-rendered: padrão suportado pelo App
// Router, e é exatamente como `/free-ai-shorts-generator` (a página que
// converte) já o usa.
import TopicGeneratorForm from '@/app/youtube-shorts-from-topic/TopicGeneratorForm'
import LocalBusinessAdBrief from './LocalBusinessAdBrief'
import CartoonLandingOffer from './CartoonLandingOffer'
import Dobra from '@/components/seo/Dobra'
import FilmeDaCena from '@/components/seo/FilmeDaCena'
import { capaDaIdeia, trechoDaIdeia } from '@/components/fluxoA/ideiasProntas'
import TrechosDaCasa from '@/components/seo/TrechosDaCasa'
import { DESENHOS } from '@/lib/home/vitrineKineo'
import { capaZero, cenaZero, videoZero } from '@/lib/home/homeZeroCenas'
import { CREATE_EXAMPLES } from '@/lib/create/tabs'
import { SCRIPT_VERTICAL_SLUGS } from '@/lib/scriptLibrary'
import { getFreeTierOffer, swapFreeTierCopy as ft, TRIAL_GRANT_CREDITS_COPY, FREE_FILM_LABEL } from '@/lib/freeTierOffer'
import { buildPromptedSignupHref } from '@/lib/growth/publicCreationIntent'
import BuyCreatorCta from '@/components/BuyCreatorCta' // KINEO-PAGINAS-QUE-VENDEM-2026-10-12
import { ENGINES } from '@/lib/growth/enginePageCatalog'
import { enginePaused } from '@/lib/engineLaunch'
// KINEO-PRICING-V6-2026-08-19 — preço derivado de TIER_PRICES via
// lib/marketingPrice.ts. Digitado à mão ele já sobreviveu a duas mudanças
// de tabela publicando um valor que o checkout não cobrava mais.
import { STARTER_MONTH } from '@/lib/marketingPrice'
import { CARD_ENTRY_COPY } from '@/lib/entryPolicy'
// KINEO-GEO-RODADA2-2026-10-08 — nos nichos com filme REAL da casa: o filme, a ideia que o fez e o CTA com essa ideia.
import NicheHouseFilm from '@/components/NicheHouseFilm'
import { nicheHouseFilm } from '@/lib/seo/houseFilmIdeas'
import { STATE_EDITION } from '@/lib/seo/stateOfAiShortsEdition'
import { stateNicheRankForPath } from '@/lib/seo/stateOfAiShorts'
// KINEO-PAGINAS-LOTE1-2026-10-12 — 7 nichos novos (desenho 3D, what-if, oceano, desastres, natureza, mistérios antigos, fatos
// sinistros) com texto útil próprio, FAQ e filme real da casa; os dados vivem em lib/seo/paginasLote1.ts.
import { LOTE1_NICHES, lote1NicheFilm } from '@/lib/seo/paginasLote1'
import { IA0111_NICHES } from '@/lib/seo/paginasIa0111' // KINEO-PAGINAS-IA-0111 — 8 nichos novos com resposta direta, guia e FAQ próprios
import { PaginaClaraCards, PaginaClaraTopo, PaginaClaraVitrine } from '@/components/seo/PaginaClara' // KINEO-PAGINAS-IA-CLARAS-2110 — o menu do topo, os 4 cards e a vitrine atual da home
import { PAGINA_CLARA_CLASSE, PAGINA_CLARA_FUNDO, VITRINE_TITULO } from '@/lib/seo/paginasIaClaras2110' // KINEO-PAGINAS-IA-CLARAS-2110

// [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier (flag OFF = copy atual).
const OFFER = getFreeTierOffer()

export const dynamic = 'force-static'
export const dynamicParams = false

type Niche = { label: string; h1: string; intro: string; ideas: string[] }

const NICHES: Record<string, Niche> = {
  money: {
    label: 'Money & Finance',
    h1: 'Free AI Money & Finance Shorts Generator',
    intro:
      'Turn any money or finance idea into a ready-to-post YouTube Short in about 6 minutes. The AI writes the script, records the voiceover, adds captions and generates every scene — no filming, no editing, no face on camera.',
    ideas: [
      '$200 a month makes you a millionaire — here’s the exact math',
      'The money habit 90% of millionaires share',
      'Why your savings account is quietly making you poorer',
      '3 assets the rich buy that the middle class ignores',
      'The $850,000 mistake most people make in their 30s',
    ],
  },
  // KINEO-SEO-FAITH-2026-08-13 — a 29ª página, e a ÚNICA das 29 escolhida pelo
  // que os usuários JÁ FAZEM em vez de por palavra-chave.
  //
  // Levantamento de 21 dias em `videos.topic` (13/08): entre os assuntos mais
  // repetidos do produto, **faith/devocional é o gênero que mais aparece** —
  // "God knows you're tired", Psalm 34:18, Luke 1:37, "Comment AMEN", e um
  // usuário rodando uma série chamada *Faith Boost Daily*. São contas com
  // cadência, não curiosos: o mesmo perfil volta e gera episódio atrás de
  // episódio.
  //
  // E a casa não tinha uma palavra sobre isso em lugar nenhum: as verticais
  // declaradas no CLAUDE.md são billionaire / mystery / countries / finance /
  // quick learning, e as 28 páginas programáticas anteriores cobriam de
  // `gaming` a `cars` sem tocar em fé. Estávamos vendendo para quem imaginamos
  // e sendo usados por quem apareceu.
  //
  // Por que isto é aquisição e não enfeite: os dois maiores nichos faceless do
  // YouTube US são finance e devocional, e o segundo tem a cadência mais alta
  // (post diário, às vezes 2x/dia) — exatamente o comportamento que consome
  // crédito e sustenta assinatura. Ideias e H1 usam a linguagem do formato
  // ("daily devotional", "Bible verse", "comment AMEN"), não a nossa.
  faith: {
    label: 'Faith & Devotional',
    h1: 'Free AI Faith & Devotional Shorts Generator',
    intro:
      'Turn a Bible verse or a devotional thought into a ready-to-post YouTube Short in about 6 minutes. The AI writes the script, records the voiceover, adds captions and generates every scene — faceless, and consistent enough to post every single day.',
    ideas: [
      'The verse for anyone who is tired of pretending they are fine',
      'What Psalm 34:18 actually promises the brokenhearted',
      '3 minutes of scripture for when the answer is still no',
      'A morning devotional for the day you almost gave up',
      'Why "nothing is impossible with God" is not a slogan — Luke 1:37 in context',
    ],
  },
  mystery: {
    label: 'Mystery & Unsolved',
    h1: 'Free AI Mystery Shorts Generator',
    intro:
      'Turn any unsolved case or eerie mystery into a binge-worthy YouTube Short in about 6 minutes. The AI writes the script, voices it, adds captions and generates every scene — fully faceless.',
    ideas: [
      'The disappearance nobody solved in 70 years',
      'The signal from space scientists still can’t explain',
      'The island the government bans humans from',
      'The photo that was never supposed to exist',
      'The town that vanished overnight',
    ],
  },
  history: {
    label: 'History',
    h1: 'Free AI History Shorts Generator',
    intro:
      'Turn any historical event into a gripping YouTube Short in about 6 minutes — script, voiceover, captions and every scene generated automatically. No editing skills needed.',
    ideas: [
      'Why ancient Rome collapsed in 5 steps',
      'The empire that fell in a single day',
      'The invention that accidentally changed the world',
      'The war that lasted 38 minutes',
      'What daily life was really like 2,000 years ago',
    ],
  },
  motivation: {
    label: 'Motivation & Mindset',
    h1: 'Free AI Motivation Shorts Generator',
    intro:
      'Turn any mindset or discipline idea into a punchy, shareable YouTube Short in about 6 minutes. The AI handles the script, voiceover, captions and visuals — you just pick the idea.',
    ideas: [
      'The 5am habit that rewires your brain',
      'Why discipline beats motivation every time',
      'The 1% rule that compounds into everything',
      'How top performers think differently',
      'The uncomfortable truth about success',
    ],
  },
  facts: {
    label: 'Mind-Blowing Facts',
    h1: 'Free AI Facts Shorts Generator',
    intro:
      'Turn any surprising fact into a scroll-stopping YouTube Short in about 6 minutes. The AI writes, voices, captions and generates every scene — completely faceless.',
    ideas: [
      'The everyday object that’s secretly 1,000 years old',
      'Your body does this 100,000 times a day without you noticing',
      'The animal that’s technically immortal',
      'Why the ocean floor is more mysterious than space',
      'The number that breaks human intuition',
    ],
  },
  ai: {
    label: 'AI & Tech',
    h1: 'Free AI Tech Shorts Generator',
    intro:
      'Turn any AI or tech topic into a timely YouTube Short in about 6 minutes. Script, voiceover, captions and every scene are generated for you — post daily without touching an editor.',
    ideas: [
      'The AI tool replacing 10 jobs right now',
      '5 AI tools that feel illegal to know',
      'How AI will change your job in 2 years',
      'The free AI that does what used to cost $5,000',
      'What most people still don’t understand about AI',
    ],
  },
  geography: {
    label: 'Countries & Places',
    h1: 'Free AI Geography Shorts Generator',
    intro:
      'Turn any country, city or place into a fascinating YouTube Short in about 6 minutes. The AI writes the script, adds the voiceover and captions and generates every scene — no filming required.',
    ideas: [
      'The country where it’s illegal to die',
      'The city built on top of another city',
      'The island where snakes outnumber people',
      'The place where the sun never sets',
      'The tiny country richer than most continents',
    ],
  },
  space: {
    label: 'Space',
    h1: 'Free AI Space Shorts Generator',
    intro:
      'Turn any space topic into a mind-bending YouTube Short in about 6 minutes. The AI writes, voices, captions and generates every scene — fully faceless, ready to post.',
    ideas: [
      'What NASA found on Mars they never announced',
      'The sound a black hole actually makes',
      'Why a day on Venus is longer than its year',
      'The object moving too fast to explain',
      'What’s really at the edge of the universe',
    ],
  },
  truecrime: {
    label: 'True Crime',
    h1: 'Free AI True Crime Shorts Generator',
    intro:
      'Turn any unsolved case or cold case into a gripping, binge-worthy YouTube Short in about 6 minutes. The AI writes the script, records the voiceover, adds captions and generates every scene — no filming, no editing, completely faceless.',
    ideas: [
      'The cold case solved by a single typo',
      'The killer who mailed the police his own confession',
      'The 911 call that proved she did it',
      'The murder that stayed unsolved for 40 years — until a DNA test',
      'The witness who described a face that didn’t exist',
    ],
  },
  psychology: {
    label: 'Psychology Facts',
    h1: 'Free AI Psychology Shorts Generator',
    intro:
      'Turn any mind trick or behavior insight into a scroll-stopping YouTube Short in about 6 minutes. The AI writes the script, voices it, adds captions and generates every scene — fully faceless.',
    ideas: [
      'Say this one sentence and people instantly trust you',
      'The reason your brain remembers embarrassment forever',
      'Why silence makes people tell you everything',
      'The 7-second trick that ends almost any argument',
      'The dark psychology trick used in every supermarket',
    ],
  },
  sports: {
    label: 'Sports Legends',
    h1: 'Free AI Sports Legends Shorts Generator',
    intro:
      'Turn any iconic moment or legendary athlete into an electric YouTube Short in about 6 minutes. The AI writes the script, records the voiceover, adds captions and generates every scene — no editing skills needed, completely faceless.',
    ideas: [
      'The shot that ended a career in one second',
      'The athlete who was told he’d never walk again',
      'The 13 seconds that rewrote sports history',
      'The record nobody has touched in 50 years',
      'The play coaches still can’t explain',
    ],
  },
  science: {
    label: 'Science Facts',
    h1: 'Free AI Science Shorts Generator',
    intro:
      'Turn any mind-blowing science fact into a jaw-dropping YouTube Short in about 6 minutes. The AI writes, voices, captions and generates every scene — no filming required.',
    ideas: [
      'There’s enough gold in the ocean to make everyone rich — here’s the catch',
      'A teaspoon of a neutron star weighs 6 billion tons',
      'Your atoms are older than the sun',
      'The experiment that proved reality isn’t real until you look',
      'Why time runs faster at your head than your feet',
    ],
  },
  conspiracy: {
    label: 'Conspiracies & Cover-ups',
    h1: 'Free AI Conspiracy Shorts Generator',
    intro:
      'Turn any conspiracy or alleged cover-up into a suspenseful YouTube Short in about 6 minutes. The AI writes the script, voices it, adds captions and generates every scene — fully faceless, ready to post.',
    ideas: [
      'The “accident” that destroyed the evidence days before the trial',
      'The document declassified 50 years too late',
      'The town that doesn’t officially exist on any map',
      'The whistleblower who vanished a week before testifying',
      'The patent the government buried for 30 years',
    ],
  },
  luxury: {
    label: 'Luxury & Billionaire',
    h1: 'Free AI Luxury & Billionaire Shorts Generator',
    intro:
      'Turn any luxury or billionaire topic into an aspirational, scroll-stopping YouTube Short in about 6 minutes. The AI writes the script, records the voiceover, adds captions and generates every scene — no filming, no editing, completely faceless.',
    ideas: [
      'What a $500 million yacht actually costs to run per day',
      'The hotel room that costs more per night than a house',
      'How billionaires legally pay almost zero tax',
      'The watch worth more than a private jet',
      'Inside the $2 billion home nobody is allowed to enter',
    ],
  },
  stoicism: {
    label: 'Stoicism & Philosophy',
    h1: 'Free AI Stoicism Shorts Generator',
    intro:
      'Turn any Stoic idea or life lesson into a calm, powerful YouTube Short in about 6 minutes. The AI writes the script, records the voiceover, adds captions and generates every scene \u2014 no filming, no editing, completely faceless.',
    ideas: [
      'The Stoic rule that kills anxiety in 10 seconds',
      'Marcus Aurelius\u2019 morning routine that still works today',
      'Why caring less makes people respect you more',
      'The one question Stoics ask before reacting',
      'How to stay calm when everything falls apart',
    ],
  },
  crypto: {
    label: 'Crypto & Investing',
    h1: 'Free AI Crypto Shorts Generator',
    intro:
      'Turn any crypto or investing topic into a timely, scroll-stopping YouTube Short in about 6 minutes. The AI writes the script, voices it, adds captions and generates every scene \u2014 fully faceless, ready to post daily.',
    ideas: [
      'The $100 Bitcoin bet that turned into a fortune',
      'Why most people buy crypto at exactly the wrong time',
      'The investing mistake that quietly wipes out beginners',
      '3 assets that quietly beat Bitcoin last year',
      'What the rich understand about money that you don\u2019t',
    ],
  },
  business: {
    label: 'Business & Entrepreneurship',
    h1: 'Free AI Business Shorts Generator',
    intro:
      'Turn any business or startup lesson into a sharp YouTube Short in about 6 minutes. The AI writes the script, records the voiceover, adds captions and generates every scene \u2014 no editing skills needed.',
    ideas: [
      'The business that made millions with almost no employees',
      'Why 90% of startups die in the first year',
      'The pricing trick that doubled their revenue overnight',
      'How this founder turned $500 into a 7-figure brand',
      'The one skill that separates rich founders from broke ones',
    ],
  },
  fitness: {
    label: 'Fitness & Gym Motivation',
    h1: 'Free AI Fitness Shorts Generator',
    intro:
      'Turn any fitness or discipline idea into a high-energy YouTube Short in about 6 minutes. The AI writes, voices, captions and generates every scene \u2014 completely faceless.',
    ideas: [
      'The 20-minute habit that changes your body in 30 days',
      'Why most people never see gym results \u2014 and the fix',
      'The mindset shift that makes discipline automatic',
      '3 mistakes quietly killing your gains',
      'What your body does after 100 days of training',
    ],
  },
  relationships: {
    label: 'Relationships & Dating',
    h1: 'Free AI Relationship Shorts Generator',
    intro:
      'Turn any relationship or dating insight into a scroll-stopping YouTube Short in about 6 minutes. The AI writes the script, voices it, adds captions and generates every scene \u2014 fully faceless.',
    ideas: [
      'The one text that instantly changes how they see you',
      'Why the person who cares less holds the power',
      'The green flag almost everyone ignores',
      'What silence tells you about how someone really feels',
      'The psychology trick that builds instant attraction',
    ],
  },
  horror: {
    label: 'Scary Stories & Horror',
    h1: 'AI Horror Shorts Generator',
    intro:
      'Turn any scary story or creepy legend into a binge-worthy YouTube Short in about 6 minutes. The AI writes the script, records the voiceover, adds captions and generates every scene \u2014 completely faceless.',
    ideas: [
      'The 3am rule you should never break',
      'The last text she sent before she vanished',
      'The house that no delivery driver will return to',
      'The voicemail that played 20 years after he died',
      'The urban legend that turned out to be real',
    ],
  },
  celebrity: {
    label: 'Celebrity & Fame',
    h1: 'Free AI Celebrity Shorts Generator',
    intro:
      'Turn any celebrity story or fame topic into a scroll-stopping YouTube Short in about 6 minutes. The AI writes, voices, captions and generates every scene \u2014 no filming required.',
    ideas: [
      'The star who went from broke to a billion dollars',
      'The contract clause that ended a career overnight',
      'The role that was secretly turned down 7 times',
      'What fame does to the brain that nobody talks about',
      'The celebrity feud that was fake the whole time',
    ],
  },
  animals: {
    label: 'Animals & Nature',
    h1: 'Free AI Animal Shorts Generator',
    intro:
      'Turn any animal or nature fact into a jaw-dropping YouTube Short in about 6 minutes. The AI writes the script, adds the voiceover and captions and generates every scene \u2014 fully faceless, ready to post.',
    ideas: [
      'The animal that can survive being frozen solid',
      'Why octopuses might be the closest thing to aliens',
      'The tiny creature that could outlive the sun',
      'The predator that hunts using electricity',
      'The bird smarter than a 7-year-old child',
    ],
  },
  health: {
    label: 'Health & Longevity',
    h1: 'Free AI Health Shorts Generator',
    intro:
      'Turn any health or longevity tip into a clean, credible YouTube Short in about 6 minutes. The AI writes the script, records the voiceover, adds captions and generates every scene \u2014 no filming, no editing, completely faceless.',
    ideas: [
      'The 30-second habit that adds years to your life',
      'What happens to your body when you walk daily',
      'The nutrient 90% of people are quietly missing',
      'Why your sleep matters more than your diet',
      'The morning routine backed by longevity science',
    ],
  },
  cars: {
    label: 'Cars & Supercars',
    h1: 'Free AI Car Shorts Generator',
    intro:
      'Turn any car or supercar topic into a high-octane YouTube Short in about 6 minutes. The AI writes, voices, captions and generates every scene \u2014 fully faceless, ready to post.',
    ideas: [
      'The $3 million car only 10 people can buy',
      'Why this engine should be illegal',
      'The car that depreciates faster than anything',
      'What the fastest car on Earth actually costs to own',
      'The hidden feature supercar owners never use',
    ],
  },
  gaming: {
    label: 'Gaming',
    h1: 'Free AI Gaming Shorts Generator',
    intro:
      'Turn any gaming story or fact into a fast-paced YouTube Short in about 6 minutes. The AI writes the script, adds the voiceover and captions and generates every scene \u2014 no editing skills needed.',
    ideas: [
      'The game that was never supposed to exist',
      'The speedrun record thought to be impossible',
      'The easter egg hidden for 15 years',
      'Why this game bankrupted its studio',
      'The glitch that became a feature',
    ],
  },
  movies: {
    label: 'Movie & Film Facts',
    h1: 'Free AI Movie Shorts Generator',
    intro:
      'Turn any movie fact or behind-the-scenes story into a scroll-stopping YouTube Short in about 6 minutes. The AI writes, voices, captions and generates every scene \u2014 completely faceless.',
    ideas: [
      'The movie scene that was completely unscripted',
      'The role that was recast at the last minute',
      'Why this blockbuster almost never got made',
      'The hidden detail nobody noticed for years',
      'The ending that was secretly changed',
    ],
  },
  food: {
    label: 'Food & Cooking Facts',
    h1: 'Free AI Food Shorts Generator',
    intro:
      'Turn any food fact or cooking secret into a mouth-watering YouTube Short in about 6 minutes. The AI writes the script, records the voiceover, adds captions and generates every scene \u2014 fully faceless.',
    ideas: [
      'The food that never actually expires',
      'Why restaurants add this one secret ingredient',
      'The dish that started as a mistake',
      'What your favorite snack is really made of',
      'The cooking myth almost everyone believes',
    ],
  },
  travel: {
    label: 'Travel & Places',
    h1: 'Free AI Travel Shorts Generator',
    intro:
      'Turn any travel destination or hidden place into a wanderlust-inducing YouTube Short in about 6 minutes. The AI writes, voices, captions and generates every scene \u2014 no filming required.',
    ideas: [
      'The place tourists are banned from entering',
      'The town that only exists for one month a year',
      'The hidden beach locals keep secret',
      'The country you can visit for almost nothing',
      'The most isolated place humans still live',
    ],
  },
  // KINEO-SEO-LOCALBUSINESS-2026-08-17 — a 30ª página, escolhida pelo MESMO
  // método que a 29ª (faith): o que os usuários já fazem em `videos.topic`, não
  // volume de palavra-chave. E o resultado desta vez contraria a premissa da
  // casa inteira.
  //
  // MEDIDO (30 dias, contas internas fora, `videos.topic` classificado por
  // palavra e conferido contra `checkout_abandoned`):
  //
  //   segmento         pessoas   chegou na Stripe   pagou
  //   faith .............. 23        30,4%            0
  //   money .............. 41        29,3%            2
  //   vanishings ......... 52        23,1%            1
  //   NEGÓCIO LOCAL ...... 27        22,2%            1     ← nenhuma página
  //   sem rótulo ........ 233        14,2%            4
  //
  // Duas leituras, e a segunda é a que decide:
  //
  //  1. TODO segmento nomeado bate o "sem rótulo" (14,2%) em chegar na página de
  //     pagamento. Nomear o nicho não é enfeite de SEO — é o que separa quem
  //     tenta comprar de quem passeia.
  //
  //  2. Negócio local é HOJE o 3º maior segmento nomeado em PESSOAS (27, mais
  //     que faith quando faith ganhou a página dela) e é o único sem uma linha
  //     de copy em nenhum lugar do produto. São donos de clínica, imobiliária,
  //     buffet de casamento, escritório de advocacia, academia, fábrica de
  //     estrutura de aço — chegando num site que fala EXCLUSIVAMENTE a língua de
  //     "canal faceless no YouTube". Eles vêm APESAR do nosso marketing, não por
  //     causa dele. É a definição de demanda não atendida.
  //
  // POR QUE ISSO É DINHEIRO E NÃO SÓ TRÁFEGO, e é aqui que o não-óbvio mora:
  // a cadência deles é ~1 vídeo/pessoa contra 3,2 do faith — pelo funil de
  // créditos, é o pior segmento da lista. Mas dono de negócio não compra
  // crédito, compra PREVISIBILIDADE: um vídeo de serviço por mês, todo mês, é
  // assinatura que não estoura teto e não pede desconto. O criador de canal
  // queima 40 créditos numa tarde e vai embora (18 casos hoje, 0 conversões); a
  // clínica gera um vídeo, posta, e continua pagando. Segmento de MENOR consumo
  // e MAIOR margem — o oposto do que o placar de créditos premia.
  //
  // A copy segue a regra da 29ª: linguagem DO FORMATO, não a nossa. Nada de
  // "faceless" nem "channel" aqui — quem procura isso digita "video ad", "promo
  // video", "social media video for my business".
  localbusiness: {
    label: 'Local Business & Services',
    h1: 'Free AI Video Ad Maker for Local Businesses',
    intro:
      'Turn what your business actually does into a ready-to-post vertical video, in about 6 minutes. The AI writes the script, records the voiceover, adds captions and generates every scene — no film crew, no agency retainer, and nobody from your team on camera. Post it to Instagram Reels, TikTok, YouTube Shorts or a Google Business profile.',
    ideas: [
      'The one question every customer asks before booking us — answered in 30 seconds',
      '3 things to check before you hire anyone in this trade',
      'What our service actually costs, and why nobody puts it on their website',
      'A day in our shop, from open to close',
      'The mistake that costs local customers the most money every year',
    ],
  },
}

// KINEO-PAGINAS-LOTE1-2026-10-12 — os nichos do lote 1 entram no MESMO registro: sitemap, rodapé "More:" das irmãs e
// generateStaticParams derivam daqui (o card do hub vem de LOTE1_NICHES[slug].hubCard em app/free-ai-shorts/page.tsx).
for (const [slug, n] of Object.entries(LOTE1_NICHES)) {
  if (!NICHES[slug]) NICHES[slug] = { label: n.label, h1: n.h1, intro: n.intro, ideas: n.ideas }
}
// KINEO-PAGINAS-IA-0111 — os 8 nichos da rodada "dobrar o canal que já paga" (mitologia, bilionários, história militar, lendas
// urbanas, dinossauros, sobrevivência, invenções, lugares abandonados) entram no MESMO registro, pelo mesmo caminho do lote 1:
// sitemap, rodapé "More:", generateStaticParams e o card do hub derivam daqui. Texto e FAQ em lib/seo/paginasIa0111.ts.
for (const [slug, n] of Object.entries(IA0111_NICHES)) {
  if (!NICHES[slug]) NICHES[slug] = { label: n.label, h1: n.h1, intro: n.intro, ideas: n.ideas }
}

export const NICHE_SLUGS = Object.keys(NICHES)

export function generateStaticParams() {
  return NICHE_SLUGS.map((niche) => ({ niche }))
}

export function generateMetadata({ params }: { params: { niche: string } }): Metadata {
  const n = NICHES[params.niche]
  if (!n) return {}
  // KINEO-PAGINAS-LOTE1-2026-10-12 — os nichos do lote 1 têm título e descrição escritos para a busca que miram.
  const lote1 = Object.prototype.hasOwnProperty.call(LOTE1_NICHES, params.niche) ? LOTE1_NICHES[params.niche] : null
  const title = params.niche === 'cartoon'
    ? 'Kineo AI Text-to-Cartoon Shorts Generator'
    : lote1 ? lote1.metaTitle : `${n.h1} — Kineo`
  const description = params.niche === 'horror'
    ? 'Turn a horror idea or creepy legend into a faceless vertical Short with narration, captions and generated scenes. Review your idea in Film before generating.'
    : lote1 ? lote1.metaDescription : `${n.intro} ${ft(OFFER, 'Create up to 3 watermarked Fast videos every 24h with no card.', OFFER.copy.headline)} Starter is ${STARTER_MONTH}.`
  const url = `https://www.usekineo.com/free-ai-shorts/${params.niche}`
  return {
    metadataBase: new URL('https://www.usekineo.com'),
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website' },
    twitter: { card: 'summary_large_image', title, description },
  }
}

const CARD = { background: '#FFFFFF', border: '1px solid rgba(14,17,22,0.08)' }
const raposinha = cenaZero('raposinha')!
/** A abertura do desenho: Lumi, o mesmo filme da abertura da home. */
const cartoonFilm = { wide: videoZero('raposinha'), wideStill: capaZero('raposinha'), tall: videoZero('raposinha', true), tallStill: capaZero('raposinha', true), focus: raposinha.foco, tallFocus: raposinha.focoCelular }
const cartoonClips = ['leo', 'fynn', 'mia', 'ollie'].map(id => DESENHOS.find(d => d.id === id)!).map(({ id, title, poster, trecho }) => ({ id, title, poster, trecho }))
const lumi = CREATE_EXAMPLES.cartoon.find(example => example.id === 'raposa-lanterna')
// O mesmo filme de Lumi na versão de 720 de largura.
const cartoonExample = lumi ? { ...lumi, video: trechoDaIdeia('lumi'), poster: capaDaIdeia('lumi') } : CREATE_EXAMPLES.cartoon[0]

export default function NicheLandingPage({ params }: { params: { niche: string } }) {
  const n = NICHES[params.niche]
  if (!n) notFound()

  const campaign = `push63_niche_${params.niche}`
  const isHorror = params.niche === 'horror'
  const starterId = `niche-starter-${params.niche}`
  const signupUrlForIdea = (idea: string) => buildPromptedSignupHref({
    prompt: idea,
    campaign,
    creationIntent: OFFER.reverseTrial ? 'trial_best' : 'fast',
  })
  const primaryIdea = n.ideas[0]
  // KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — o link grátis do hero, UM só (vai de secundário ao lado da compra, ou de principal
  // com o Seedance pausado): continua presa a uma ideia real, como a lista e o fim.
  const heroFreeHref = signupUrlForIdea(primaryIdea)
  const isLocalBusiness = params.niche === 'localbusiness'
  const isCartoon = params.niche === 'cartoon'
  // KINEO-GEO-RODADA2-2026-10-08 — null = o nicho não tem filme real da casa (a página fica exatamente como estava).
  // KINEO-PAGINAS-LOTE1-2026-10-12 — nichos do lote 1: o filme da casa sai de lib/seo/paginasLote1.ts (mesma vitrine, mesmo
  // resolveHouseFilm), com a nota honesta quando o filme não é do tema exato.
  const lote1 = Object.prototype.hasOwnProperty.call(LOTE1_NICHES, params.niche) ? LOTE1_NICHES[params.niche] : null
  const lote1Film = lote1 ? lote1NicheFilm(params.niche) : null
  const houseFilm = nicheHouseFilm(params.niche) ?? lote1Film
  const lote1FaqJsonLd = lote1
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: lote1.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      }
    : null
  const ia0111 = Object.prototype.hasOwnProperty.call(IA0111_NICHES, params.niche) ? IA0111_NICHES[params.niche] : null // KINEO-PAGINAS-IA-0111
  const steps = isLocalBusiness
    ? [
        { n: '1', t: 'Describe the real offer', d: 'Add the business, service, customer, differentiator and next step. Short factual phrases work best.' },
        { n: '2', t: 'Review the exact script', d: 'The browser assembles an editable draft without calling AI, creating an account or starting a video.' },
        { n: '3', t: 'Continue when it is true', d: 'The approved draft reaches the editor in verbatim mode. You still review the setup before generation.' },
      ]
    : isCartoon ? [
        { n: '1', t: 'Write an idea', d: 'Describe your character and what happens, or pick a story idea above.' },
        { n: '2', t: 'Review your story', d: 'Open the editor you want, then review the story and settings before generating.' },
        { n: '3', t: 'Download & post', d: 'Download a vertical 9:16 MP4 to post on YouTube Shorts, TikTok or Reels.' },
      ] : [
        { n: '1', t: 'Pick an idea', d: `Type any ${n.label.toLowerCase()} topic — or use one of the ready-made viral ideas below.` },
        { n: '2', t: 'AI builds the video', d: 'The script, voiceover, on-screen captions and every scene are generated automatically.' },
        { n: '3', t: 'Download & post', d: 'Get a vertical 9:16 MP4 in a few minutes, ready for YouTube Shorts, TikTok or Reels.' },
      ]

  const heading = (<h1 style={{ fontSize: 'clamp(1.8rem, 5vw, 2.6rem)', fontWeight: 650, lineHeight: 1.15, margin: 0 }}>
              {n.h1}
            </h1>)
  const directAnswer = params.niche === 'horror' ? <CitationDirectAnswer page="horror" /> : <p style={{ fontSize: '1.02rem', color: 'var(--kpl-body)', lineHeight: 1.6, margin: '16px auto 0', maxWidth: 620 }}>
            {n.intro}
          </p>
  const topicForm = (
    <TopicGeneratorForm
              campaign={campaign}
              source={campaign}
              formId={starterId}
              creationIntent={OFFER.reverseTrial ? 'trial_best' : 'fast'}
              examples={n.ideas.slice(0, 3)}
              copy={{
                label: isHorror ? 'What should your horror Short be about?' : `What should your free ${n.label} Short be about?`,
                placeholder: `Type any ${n.label.toLowerCase()} topic or paste your script`,
                submit: isHorror ? 'Prepare my horror Short' : 'Create my free Short',
                examplesLabel: `${n.label} ideas`,
                note: isHorror ? 'Your idea stays attached through signup. Review the script, duration and available options before generating.' : ft(
                  OFFER,
                  'Your idea is carried into signup so the first Fast video can start without a card.',
                  // KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — a frase antiga do recuo para o motor rápido prometia o Kineo 1, fora da entrada desde 29/09.
                  `Your idea stays attached through signup and becomes your ${FREE_FILM_LABEL}, watermarked, no card.`,
                ),
              }}
            />
  )

  // O corpo da página de desenho: poucas coisas por vez, no desenho da home. Todo o texto fica no HTML do servidor.
  const cartoonBody = isCartoon && lote1 ? <>
    <section className="cena-bloco" aria-labelledby="cartoon-steps">
      <h2 id="cartoon-steps">How it works</h2>
      <ol className="cena-passos">
        {steps.map((s) => <li key={s.n}><span aria-hidden="true">{s.n}</span><div><h3>{s.t}</h3><p>{s.d}</p></div></li>)}
      </ol>
    </section>

    <section className="cena-bloco" aria-labelledby="cartoon-made">
      <h2 id="cartoon-made">{VITRINE_TITULO}</h2>
      <TrechosDaCasa filmes={cartoonClips} />
    </section>

    <section className="cena-bloco" data-kineo="lote1-guide">
      {lote1FaqJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(lote1FaqJsonLd).replace(/</g, '\\u003c') }} />}
      {lote1.answer && <div data-kineo="lote1-answer">
        <h2>{lote1.answer.q}</h2>
        <p className="cena-lead">{lote1.answer.a}</p>
        <table className="cena-tabela">
          <tbody>{lote1.answer.rows.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody>
        </table>
        <p className="cena-nota">Reviewed <time dateTime={lote1.answer.reviewedIso}>{lote1.answer.reviewed}</time>.</p>
      </div>}
      {isCartoon && <ChatgptCitaAnswer0712 path="/free-ai-shorts/cartoon" align="left" />}
    </section>

    <section className="cena-bloco" aria-labelledby="cartoon-questions">
      <h2 id="cartoon-questions">{n.label} Shorts: questions</h2>
      <div className="cena-lista">
        {lote1.faq.map((f) => <Dobra key={f.q} titulo={<h3>{f.q}</h3>}><p>{f.a}</p></Dobra>)}
        <Dobra titulo={<h2 id="why-cartoon-shorts">Why creators use Kineo for cartoon Shorts</h2>}>
          <p>Open with a hook or paste your narration. Kineo turns the story beats into vertical cartoon scenes, adds an AI voiceover, and times captions to the narration. Review the pacing, captions and character continuity before downloading the MP4.</p>
          <p>{n.intro}</p>
        </Dobra>
        {lote1.sections.map((s) => <Dobra key={s.h2} titulo={<h2>{s.h2}</h2>}>{s.paragraphs.map((p) => <p key={p.slice(0, 40)}>{p}</p>)}</Dobra>)}
        <Dobra titulo={<h3>More: </h3>}>
          <nav className="cena-links" aria-label="More">{NICHE_SLUGS.filter((s) => s !== params.niche).map((s) => <Link key={s} href={`/free-ai-shorts/${s}`}>{NICHES[s].label}</Link>)}</nav>
        </Dobra>
      </div>
      {SCRIPT_VERTICAL_SLUGS.includes(params.niche) && <p>
        Want to see finished scripts first?{' '}
        <Link href={`/scripts/${params.niche}`}>Read free {n.label} Shorts scripts →</Link>
      </p>}
    </section>

    <div className="cena-bloco cena-duas"><PaginaClaraCards /></div>

    <section className="cena-fim">
      <FilmeDaCena nome="menina" />
      <Link href="#cartoon-idea" className="cena-vai">Write a cartoon idea and choose an editor →</Link>
    </section>
  </> : null

  return (
    <main className={PAGINA_CLARA_CLASSE + (isHorror ? ' kpl-citation-format-2411' : '')} data-cartoon-landing={isCartoon ? '' : undefined} style={{ minHeight: '100vh', background: isHorror ? 'var(--cfh-bg)' : PAGINA_CLARA_FUNDO, color: isHorror ? 'var(--kpl-text)' : 'var(--kpl-text)', fontFamily: 'var(--font-sans), Arial, sans-serif' }}>
      {(isCartoon || isHorror) && <FilmBreadcrumb name={n.h1} path={`/free-ai-shorts/${params.niche}`} />}
      {isCartoon && <style>{'.kpl[data-cartoon-landing] .kpc-caixa{display:none}'}</style>}
      <PaginaClaraTopo primaryAction={isCartoon ? { href: '#cartoon-idea', label: 'Make a cartoon' } : undefined} />{/* KINEO-PAGINAS-IA-CLARAS-2110 */}
      {isHorror && <style data-citation-format-theme="2411" dangerouslySetInnerHTML={{ __html: CITATION_FORMAT_CSS }} />}
      {isHorror && <style>{'.kpl-citation-format-2411 .kpc-caixa{display:none!important}'}</style>}
      {isCartoon && (
        <CartoonLandingOffer
          ideas={n.ideas}
          example={cartoonExample}
          heading={<h1 id="cartoon-hero-title">{n.h1}</h1>}
          film={cartoonFilm}
        />
      )}
      {isCartoon ? cartoonBody : <div style={{ maxWidth: 780, margin: '0 auto', padding: '28px 18px 64px' }}>
        <Link href="/" style={{ color: 'var(--kpl-accent)', fontWeight: 800, textDecoration: 'none', fontSize: '1.05rem' }}>
          Kineo
        </Link>

        {/* Hero */}
        <section style={{ marginTop: isLocalBusiness ? 36 : 12, textAlign: 'center' }}>
          {isLocalBusiness ? heading : (
            <ArrivalFold heading={heading} form={isHorror ? <FirstFilmIdea1012 campaign={campaign} example="Every night, the last train stops at a station missing from the map. Tonight, someone is waiting for me." /> : topicForm} plans={<Link href="/pricing">See plans &amp; credits</Link>} />
          )}
          {isLocalBusiness && directAnswer}
          {isHorror && <CitationFilmFacts0312 />}
          <PaginaClaraCards />{/* KINEO-PAGINAS-IA-CLARAS-2110 — os 4 cards da home logo abaixo do título e da 1ª frase (a resposta citável continua sendo o 1º parágrafo depois do H1) */}
          <p style={{ fontSize: '0.85rem', color: 'var(--kpl-muted)', margin: '10px 0 0' }}>
            Script • Voiceover • Captions • AI-generated scenes • {isHorror ? 'Generation time varies by film and queue.' : <>Ready in about 6 minutes · <b style={{ color: 'var(--kpl-accent)' }}>{ft(OFFER, 'up to 3 watermarked Fast videos / 24h', OFFER.copy.chipLower)}</b>, no card</>}
          </p>
          {/* KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — compra direta do Creator na primeira dobra dos 30 nichos; o botão grátis de
              sempre (ou o roteiro de anúncio, no localbusiness) vira o secundário, ao lado. Seedance pausado = hero de antes. */}
          {!enginePaused(ENGINES.seedance.param) ? (
            <BuyCreatorCta
              page={`niche_${params.niche}`}
              secondary={isLocalBusiness ? (
                <Link
                  href="#business-ad-builder"
                  style={{ display: 'inline-block', border: '1px solid var(--kpl-line-2)', color: 'var(--kpl-text)', fontWeight: 800, padding: '14px 22px', borderRadius: 14, textDecoration: 'none' }}
                >
                  Build my business ad script →
                </Link>
              ) : (
                <OrganicCtaLink
                  href={heroFreeHref}
                  source={campaign}
                  placement="hero"
                  style={{ display: 'inline-block', border: '1px solid var(--kpl-line-2)', color: 'var(--kpl-text)', fontWeight: 800, padding: '14px 22px', borderRadius: 14, textDecoration: 'none' }}
                >
                  {isHorror ? 'Prepare a horror Short →' : ft(OFFER, `Generate a free ${n.label} Fast video →`, `Make my best ${n.label} film free →`)}
                </OrganicCtaLink>
              )}
            />
          ) : isLocalBusiness ? (
            <Link
              href="#business-ad-builder"
              style={{ display: 'inline-block', marginTop: 22, background: 'var(--kpl-accent)', color: 'var(--kpl-on-accent)', fontWeight: 750, padding: '15px 32px', borderRadius: 14, textDecoration: 'none', fontSize: '1.05rem' }}
            >
              Build my business ad script →
            </Link>
          ) : (
            <OrganicCtaLink
              href={heroFreeHref}
              source={campaign}
              placement="hero"
              style={{ display: 'inline-block', marginTop: 22, background: 'var(--kpl-accent)', color: 'var(--kpl-on-accent)', fontWeight: 750, padding: '15px 32px', borderRadius: 14, textDecoration: 'none', fontSize: '1.05rem' }}
            >
              {isHorror ? 'Prepare a horror Short →' : ft(OFFER, `Generate a free ${n.label} Fast video →`, `Make my best ${n.label} film free →`)}
            </OrganicCtaLink>
          )}

          {/* ═══════════════════════════════════════════════════════════════
              KINEO-STARTER-NAS-30-2026-08-17 — A FAMÍLIA DE 30 PÁGINAS ERA
              BROCHURA; A PÁGINA-HUB ERA PRODUTO. ESTA LINHA IGUALA AS DUAS.
              ═══════════════════════════════════════════════════════════════
              MEDIDO (30 dias, `events`, contas internas fora):

                /free-ai-shorts-generator (1 página)  → 24 sessões
                /free-ai-shorts/* (as 30 de nicho)    → ~14 sessões

              A página-hub SOZINHA traz mais gente do que a família inteira que
              ela alimenta. Mas o número que decide não é esse, é a natureza
              dos eventos: o hub emite `organic_topic_submitted` e
              `organic_topic_example_started`; as 30 de nicho emitem
              **APENAS** `landing_session_started` e `organic_cta_clicked`, em
              12 das 30 (18 páginas com ZERO sessão em 30 dias).

              Ou seja: as páginas de nicho só sabiam MANDAR EMBORA (clique num
              link que leva ao /signup). O hub deixava a pessoa COMEÇAR ali
              mesmo. O componente que faz essa diferença é este
              `TopicGeneratorForm` — o próprio arquivo dele se descreve como
              "a máquina de ativação de 68% (push69/push70)" — e ele nunca foi
              importado aqui.

              POR QUE ISTO É A INVERSÃO QUE INTERESSA: a sprint das 10h de hoje
              mediu que TODO segmento nomeado chega na Stripe mais que o "sem
              rótulo" (22–30% contra 14,2%) e concluiu que nomear o nicho é
              conversão. Se isso é verdade, a página de nicho deveria ser a
              superfície MAIS forte da casa — ela tem a intenção E o nome. Ela
              era a mais fraca porque foi construída sem o mecanismo. Uma
              edição neste template alcança as 30 de uma vez.

              `examples` vem de `n.ideas` — cada página semeia o starter com os
              temas do PRÓPRIO nicho, que já estavam escritos logo abaixo e só
              existiam como link.

              ⚠️ LIMITE HONESTO, dito aqui para ninguém ler o número errado: o
              widget navega com `prompt` + `create_intent` + `intent_campaign`,
              e NÃO com `utm_source=seo` (os links desta página levam utm; ele
              não). Quem for medir esta mudança conta por
              `intent_campaign = push63_niche_<slug>`, que é mais específico
              que `utm_source=seo` — não por utm. Não alterei o componente
              compartilhado para acrescentar utm: ele é usado por outras 17
              páginas e mexer nele no fim da janela é exatamente o caminho do
              `b6fef68`.
          */}
          {isLocalBusiness ? (
            <LocalBusinessAdBrief />
          ) : (
            isHorror ? topicForm : null
          )}
        </section>

        {isHorror && <BuyerBatch2Lead page="horror" />}

        {/* KINEO-PAGINAS-IA-CLARAS-2110 — o filme velho da casa (NicheHouseFilm) saiu da tela; entra a vitrine atual (a mesma da /claude-connector). */}
        <PaginaClaraVitrine hideEngineBadges />
        {!isLocalBusiness && directAnswer}
        {params.niche === 'horror' && <BuyerBatch2Details page="horror" standaloneFaq />}
        {params.niche === 'horror' ? <CitationDetails page="horror" /> : null}

        {/* How it works */}
        <section style={{ marginTop: 48 }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 650, textAlign: 'center', margin: '0 0 18px' }}>How it works</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            {steps.map((s) => (
              <div key={s.n} style={{ ...CARD, borderRadius: 14, padding: 16 }}>
                <div style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--kpl-accent-soft)', color: 'var(--kpl-accent)', fontWeight: 750, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>{s.n}</div>
                <div style={{ fontWeight: 800, marginBottom: 4 }}>{s.t}</div>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--kpl-muted)', lineHeight: 1.5 }}>{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* KINEO-PAGINAS-LOTE1-2026-10-12 — o texto útil e a FAQ própria dos nichos do lote 1 (os 30 de antes não mudam). */}
        {lote1 && (
          <section data-kineo="lote1-guide" style={{ marginTop: 48 }}>
            {lote1FaqJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(lote1FaqJsonLd).replace(/</g, '\\u003c') }} />}
            {/* KINEO-CITACOES-FLUXO-D10 — resposta citável (pergunta + 2 frases + tabela), só nos nichos que têm `answer`. */}
            {lote1.answer && (
              <div data-kineo="lote1-answer" style={{ ...CARD, borderRadius: 12, padding: '16px 18px', marginBottom: 32 }}>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: '0 0 8px' }}>{lote1.answer.q}</h2>
                <p style={{ color: 'var(--kpl-body)', fontSize: '0.98rem', lineHeight: 1.65, margin: '0 0 12px' }}>{lote1.answer.a}</p>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92rem' }}>
                    <tbody>
                      {lote1.answer.rows.map(([k, v]) => (
                        <tr key={k} style={{ borderTop: '1px solid var(--kpl-muted)' }}>
                          <th scope="row" style={{ textAlign: 'left', padding: '8px 12px 8px 0', fontWeight: 700, verticalAlign: 'top' }}>{k}</th>
                          <td style={{ padding: '8px 0', color: 'var(--kpl-body)', lineHeight: 1.5 }}>{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p style={{ color: 'var(--kpl-muted)', fontSize: '0.8rem', margin: '10px 0 0' }}>Reviewed <time dateTime={lote1.answer.reviewedIso}>{lote1.answer.reviewed}</time>.</p>
              </div>
            )}
            {lote1.sections.map((s) => (
              <div key={s.h2} style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 650, margin: '0 0 12px' }}>{s.h2}</h2>
                {s.paragraphs.map((p) => (
                  <p key={p.slice(0, 40)} style={{ color: 'var(--kpl-body)', fontSize: '0.98rem', lineHeight: 1.7, margin: '0 0 12px' }}>{p}</p>
                ))}
              </div>
            ))}
            <h2 style={{ fontSize: '1.3rem', fontWeight: 650, margin: '8px 0 14px' }}>{n.label} Shorts: questions</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {lote1.faq.map((f) => (
                <div key={f.q} style={{ ...CARD, borderRadius: 12, padding: '14px 16px' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: '0 0 6px' }}>{f.q}</h3>
                  <p style={{ margin: 0, color: 'var(--kpl-body)', fontSize: '0.92rem', lineHeight: 1.6 }}>{f.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* KINEO-PAGINAS-IA-0111 — guia e FAQ próprios dos 8 nichos de 01/11 (bloco separado: o do lote 1 fica intacto). */}
        {ia0111 && (
          <section data-kineo="ia0111-guide" style={{ marginTop: 48 }}>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: ia0111.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
            }).replace(/</g, '\\u003c') }} />
            {ia0111.sections.map((s) => (
              <div key={s.h2} style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 650, margin: '0 0 12px' }}>{s.h2}</h2>
                {s.paragraphs.map((p) => (
                  <p key={p.slice(0, 40)} style={{ color: 'var(--kpl-body)', fontSize: '0.98rem', lineHeight: 1.7, margin: '0 0 12px' }}>{p}</p>
                ))}
              </div>
            ))}
            <h2 style={{ fontSize: '1.3rem', fontWeight: 650, margin: '8px 0 14px' }}>{n.label} Shorts: questions</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {ia0111.faq.map((f) => (
                <div key={f.q} style={{ ...CARD, borderRadius: 12, padding: '14px 16px' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: '0 0 6px' }}>{f.q}</h3>
                  <p style={{ margin: 0, color: 'var(--kpl-body)', fontSize: '0.92rem', lineHeight: 1.6 }}>{f.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Niche ideas */}
        {!isLocalBusiness && <section style={{ marginTop: 48 }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 650, textAlign: 'center', margin: '0 0 18px' }}>
            Viral {n.label} ideas to start with
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {n.ideas.map((idea) => (
              <OrganicCtaLink key={idea} href={signupUrlForIdea(idea)} source={campaign} placement="idea" style={{ ...CARD, borderRadius: 12, padding: '14px 16px', textDecoration: 'none', color: 'var(--kpl-text)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{idea}</span>
                <span style={{ color: 'var(--kpl-accent)', fontWeight: 750, whiteSpace: 'nowrap' }}>Make it →</span>
              </OrganicCtaLink>
            ))}
          </div>
        </section>}

        {/* Final CTA */}
        <section style={{ marginTop: 48, textAlign: 'center', ...CARD, borderRadius: 18, padding: '28px 20px' }}>
          {/* KINEO-GRANT-COPY-UNICA-2026-08-17 — o número vinha digitado à mão e
              ficou em 40 quando o grant virou 50 hoje: este H2 é o mesmo em 30
              páginas, então era o erro multiplicado por 30. Agora deriva. */}
          <h2 style={{ fontSize: '1.4rem', fontWeight: 650, margin: 0 }}>{isHorror ? 'Prepare your horror Short' : ft(OFFER, `Make a ${n.label} Fast video free`, `Start free — ${TRIAL_GRANT_CREDITS_COPY} free credits for ${n.label} Shorts`)}</h2>
          <p style={{ color: 'var(--kpl-body)', margin: '8px 0 18px', fontSize: '0.95rem' }}>{isHorror ? 'New accounts in supported countries can check trial availability in Studio.' : ft(OFFER, 'Up to 3 watermarked Fast videos every 24h. No card.', OFFER.copy.headline)} Starter is {STARTER_MONTH} when you want clean exports.</p>
          {isLocalBusiness ? (
            <Link href="#business-ad-builder" style={{ display: 'inline-block', background: 'var(--kpl-accent)', color: 'var(--kpl-on-accent)', fontWeight: 750, padding: '14px 30px', borderRadius: 12, textDecoration: 'none', fontSize: '1.02rem' }}>
              Build my ad script →
            </Link>
          ) : (
            <OrganicCtaLink
              href={signupUrlForIdea(primaryIdea)}
              source={campaign}
              placement="final"
              style={{ display: 'inline-block', background: 'var(--kpl-accent)', color: 'var(--kpl-on-accent)', fontWeight: 750, padding: '14px 30px', borderRadius: 12, textDecoration: 'none', fontSize: '1.02rem' }}
            >
              {isHorror ? 'Review a horror idea →' : CARD_ENTRY_COPY.ctaLong}
            </OrganicCtaLink>
          )}
        </section>

        {/* KINEO-SCRIPT-LIBRARY-2026-08-03 — reverse link into the script
            library. The library's vertical slugs are deliberately the SAME
            slugs as these niches, so when a matching shelf exists this page
            can hand the visitor the real scripts instead of only the tool —
            and, in the other direction, it gives /scripts/[vertical] an inbound
            link from a page that is already indexed. */}
        {SCRIPT_VERTICAL_SLUGS.includes(params.niche) && (
          <section style={{ marginTop: 40, textAlign: 'center' }}>
            <p style={{ fontSize: '0.9rem', color: 'var(--kpl-body)', margin: 0, lineHeight: 1.6 }}>
              Want to see finished scripts first?{' '}
              <Link href={`/scripts/${params.niche}`} style={{ color: 'var(--kpl-accent)', textDecoration: 'none', fontWeight: 800 }}>
                Read free {n.label} Shorts scripts →
              </Link>
            </p>
          </section>
        )}

        {/* KINEO-PAGINAS-LOTE1-2026-10-12 — a irmã em espanhol do nicho nº 1 (horror) e a página de curta-metragem, ligadas daqui. */}
        {params.niche === 'horror' && (
          <p style={{ marginTop: 32, textAlign: 'center', fontSize: '0.9rem', color: 'var(--kpl-body)' }}>
            En español:{' '}
            <Link href="/generador-de-videos-de-terror" style={{ color: 'var(--kpl-accent)', textDecoration: 'none', fontWeight: 800 }}>Generador de videos de terror con IA →</Link>
          </p>
        )}
        {(params.niche === 'horror' || params.niche === 'ocean') && (
          <p style={{ marginTop: 12, textAlign: 'center', fontSize: '0.9rem', color: 'var(--kpl-body)' }}>
            Want a longer story with a narrator?{' '}
            <Link href="/ai-short-film-generator" style={{ color: 'var(--kpl-accent)', textDecoration: 'none', fontWeight: 800 }}>AI short film generator →</Link>
          </p>
        )}

        <nav style={{ marginTop: 40, textAlign: 'center', fontSize: '0.8rem', color: 'var(--kpl-muted)' }}>
          <span>More: </span>
          {NICHE_SLUGS.filter((s) => s !== params.niche).map((s, i) => (
            <span key={s}>
              {i > 0 && ' · '}
              <Link href={`/free-ai-shorts/${s}`} style={{ color: 'var(--kpl-muted)', textDecoration: 'none' }}>{NICHES[s].label}</Link>
            </span>
          ))}
        </nav>
      </div>}
      <Footer />
    </main>
  )
}
