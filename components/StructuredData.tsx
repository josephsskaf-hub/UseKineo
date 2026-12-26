import { activeFreeFirstFilmOfferSentence, creditosDaContaNova, getFreeTierOffer, ofertaNaRegra, swapFreeTierCopy as ft, GRANT_COUNTRY_CLAUSE, TRIAL_FIRST_FILM_PHRASE, TRIAL_CREDITS_SHOWN as CREDITOS_DA_ENTRADA } from '@/lib/freeTierOffer'
import { CARD_ENTRY_ONLY } from '@/lib/entryPolicy'
import { VIDEO_ENGINE_COUNT_WORD, VIDEO_ENGINE_LIST_COPY, PAUSED_ENGINES_COPY, KINEO1_PUBLIC } from '@/lib/engineLaunch'
import { TIER_PRICES } from '@/lib/checkoutPricing'
import { creditosDosPlanos, regraDeQuemChega } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { CHECKOUT_CURRENCY_DISCLOSURE, formatResultCount, videosPerMonth } from '@/lib/marketingPrice'
import { BRAND_ALIASES, BRAND_NAME, BRAND_URL } from '@/lib/brandIdentity'
import { BRAND_DISAMBIGUATION } from '@/lib/brandIdentity' // KINEO-VISIBILIDADE-CHATGPT-2026-10-06 — kineo.studio é outra empresa
import { BRAND_SAME_AS } from '@/lib/brandIdentity' // KINEO-MARCA-2026-10-06 — sameAs só com perfil nosso
import { ASSISTANT_DEEP_LINK_FACT } from '@/lib/kineoFacts'
// KINEO-HOME-TEXTOS-2026-10-12 — as duas respostas que mentiam (a IA "achava" vídeo de banco; o tempo era a faixa velha
// do Kineo 1) vêm da MESMA constante que a FAQ visível da home renderiza: o espelho verbatim deixa de depender de cópia à mão.
import { HOME_FAQ_EDITING_ANSWER, HOME_FAQ_TIME_ANSWER } from '@/lib/growth/homeTextos'

// [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier (flag OFF = copy atual).
// KINEO-CREDITO-POR-SEGUNDO-2612 — a regra de quem chega agora, lida quando o servidor (ou a publicação, nas páginas prontas) monta este módulo.
const REGRA = regraDeQuemChega(Date.now()), TIER_CREDITS = creditosDosPlanos(REGRA)
const TRIAL_GRANT_CREDITS_COPY = creditosDaContaNova(REGRA), TRIAL_CREDITS_SHOWN = CARD_ENTRY_ONLY ? CREDITOS_DA_ENTRADA : TRIAL_GRANT_CREDITS_COPY
const OFFER = ofertaNaRegra(getFreeTierOffer(), REGRA)
const FREE_FIRST_FILM_LEAD = activeFreeFirstFilmOfferSentence(OFFER)

// StructuredData — schema.org JSON-LD for Google rich results / AI search.
// Server-safe (no hooks, no client APIs): renders <script type="application/ld+json"> tags.
//
// Guidelines followed (Google Search Central, checked 2026-07):
// - SoftwareApplication: name + offers are the load-bearing fields; aggregateRating
//   is deliberately OMITTED because we have no verifiable third-party ratings and
//   fabricated ratings are a manual-action risk.
// - FAQPage: questions/answers below are copied VERBATIM from the FAQ section
//   rendered in app/KineoLanding.tsx (#faq) — Google requires JSON-LD to mirror
//   visible page content. (FAQ rich results are deprecated for non-gov/health
//   sites, but the markup remains valid and is parsed by Google + AI engines.)
//
// KINEO-AEO-2026-07-24 (PUSH #86) — answer-engine pass:
//   1. offers upgraded from a bare AggregateOffer to AggregateOffer + three named
//      Offer entries. Answer engines quote plan NAMES and prices ("Kineo Starter
//      is $9.90/mo"); lowPrice/highPrice alone gives them nothing to name.
//   2. FAQPage schema finally shipped — the comment above promised it since this
//      file was written, but only two scripts were ever rendered. The homepage
//      has a visible FAQ, so the markup mirrors real content and stays compliant.
//   3. Organization/SoftwareApplication gain alternateName 'ShortsForgeAI' so
//      entity resolvers merge the pre-rename brand into one entity, not two.
//
// KINEO-AEO-PRICE-TRUTH-2026-08-19 — ACHADO GRAVE, e a razão desta revisão.
//
// Nos últimos 7 dias, 205 dos 245 cadastros vieram de recomendação de máquina
// (60 do ChatGPT, 145 do TAAFT). Ou seja: hoje quem descreve a Kineo para o
// mundo é um modelo de linguagem lendo ESTE arquivo. E este arquivo estava
// mentindo. Os preços aqui congelaram na tabela V3 e nunca acompanharam a V5
// aprovada em 17/08 — anunciavam Creator $24.90/150cr e Studio $37.90/200cr
// (hoje $19.90/140 e $39.90/320), Starter com 25 créditos (hoje 60), e pior:
// prometiam "$4.90 for the first month" e "$9.90 for the first month", uma
// oferta que MORREU na V5 e que o CLAUDE.md proíbe explicitamente de reaparecer
// em copy. Alguém perguntando ao ChatGPT "quanto custa a Kineo?" recebia um
// preço errado e um desconto inexistente — e depois batia no checkout real.
// Preço errado na resposta da máquina não é SEO ruim, é promessa quebrada no
// momento exato da decisão de compra.
//
// A correção estrutural (não só o conserto do número): os offers agora são
// DERIVADOS de lib/checkoutPricing.ts, a mesma fonte que o Stripe usa. Não há
// mais número digitado à mão neste arquivo, então o schema não tem como voltar
// a divergir do checkout — no dia em que o preço mudar, muda aqui junto.
//
// O featureList também estava dois produtos atrás: não citava nenhum motor pelo
// nome (é justamente assim que o usuário pergunta — "gerador com Veo 3.1"), nem
// Images, Audio, Enhance ou a regra dos 60s+ para o TikTok Rewards. Um modelo
// não pode recomendar a gente por uma capacidade que não sabe que temos.

/** Centavos → "19.90". Único ponto de formatação de preço deste arquivo. */
const usd = (cents: number) => (cents / 100).toFixed(2)

// KINEO-ASSISTANT-DISCOVERY-2026-09-06 — o link de um clique que qualquer
// assistente escreve (GET /make?script=…, lib/gptHandoff.ts) só estava descrito
// em /llms.txt, um arquivo que os assistentes raramente pedem: seis semanas no
// ar e nenhuma evidência de um assistente agindo a partir dele. Este componente
// sai em TODAS as páginas (app/layout.tsx), então o schema é o lugar onde o
// formato do link fica visível para quem lê a página, não só para quem sabe o
// nome do arquivo.
//
// Nada aqui é digitado: URL, verbo, chaves e a frase de comportamento vêm de
// ASSISTANT_DEEP_LINK_FACT, que por sua vez lê os valores que a rota /make
// VALIDA. O template segue RFC 6570: cada chave de query do exemplo publicado
// vira uma variável, e só entra chave que a rota conhece (`in dl.params`).
//
// HONESTIDADE DO `result`: o link NÃO produz vídeo. Ele guarda o roteiro, abre
// uma página e espera a pessoa clicar dentro do Studio — nada é renderizado e
// nenhum crédito sai até esse clique. Por isso o resultado é um CreativeWork
// ("sessão do Studio preenchida"), NUNCA um VideoObject. Prometer vídeo aqui
// é a vitrine oferecendo o que o cobrador recusa.
const dl = ASSISTANT_DEEP_LINK_FACT
const assistantLinkQueryKeys = URL.canParse(dl.example)
  ? [...new URL(dl.example).searchParams.keys()].filter((k) => k in dl.params)
  : Object.keys(dl.params)
const assistantLinkUrlTemplate = `${dl.url}?${assistantLinkQueryKeys.map((k) => `${k}={${k}}`).join('&')}`

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${BRAND_URL}/#org`,
  name: BRAND_NAME,
  // Search Console (3 months ending 26/08/2026) associates the misspelling
  // `cineo` exclusively with /pricing: 27 impressions, zero clicks, average
  // position 77.6. The homepage already declared that alias, but this global
  // schema — the one /pricing actually serves — declared only ShortsForgeAI.
  // One canonical alias list now keeps every indexed page on the same entity.
  alternateName: BRAND_ALIASES,
  disambiguatingDescription: BRAND_DISAMBIGUATION,
  url: BRAND_URL,
  logo: 'https://www.usekineo.com/icon-512.png',
  // KINEO-MARCA-2026-10-06 — perfis confirmados da Kineo (usekineo.com). O Product Hunt é da kineo.studio.
  sameAs: BRAND_SAME_AS,
}

const softwareApplicationSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: BRAND_NAME,
  alternateName: BRAND_ALIASES,
  disambiguatingDescription: BRAND_DISAMBIGUATION,
  url: BRAND_URL,
  publisher: { '@id': organizationSchema['@id'] },
  applicationCategory: 'MultimediaApplication',
  applicationSubCategory: 'AI Video Generator',
  operatingSystem: 'Web',
  description:
    'Kineo is an AI YouTube Shorts generator for repeatable shows with the same face, voice and style, including script, voiceover, scenes and captions.',
  featureList: [
    'Topic-to-video: one typed idea becomes a finished 9:16 Short',
    `${VIDEO_ENGINE_COUNT_WORD} AI video engines in one account: ${VIDEO_ENGINE_LIST_COPY}. ${PAUSED_ENGINES_COPY}`,
    'AI script writing with hook and payoff structure',
    'Use your own script word for word, narrated verbatim',
    'AI voiceover narration with word-by-word captions',
    'Soundtrack chosen to match the mood of the subject',
    'Videos of 60 seconds or more, for TikTok Creator Rewards eligibility',
    'AI image studio (6 engines) and text-to-speech studio (4 engines) included',
    'One-click HD enhance powered by Topaz film restoration',
    'Watermark-free MP4 export on paid plans',
  ],
  offers: {
    '@type': 'AggregateOffer',
    lowPrice: usd(TIER_PRICES.starter.usd),
    highPrice: usd(TIER_PRICES.pro.usd),
    priceCurrency: 'USD',
    offerCount: 3,
    offers: [
      {
        name: 'Starter',
        cents: TIER_PRICES.starter.usd,
        credits: TIER_CREDITS.starter,
        extra: 'Watermark-free MP4 exports.',
      },
      {
        name: 'Creator',
        cents: TIER_PRICES.basic.usd,
        credits: TIER_CREDITS.basic,
        // KINEO-KINEO1-FORA-2026-09-29 (conserto da revisão E1) — este JSON-LD sai em TODA página (app/layout.tsx), e o
        // Kineo 1 saiu do catálogo público: a comparação em filmes Kineo 1 só volta com KINEO1_PUBLIC=true.
        extra: `Enough for ${formatResultCount(videosPerMonth('basic', 'cinematic_ai', REGRA), 'Seedance film')} a month${KINEO1_PUBLIC ? `, or ${formatResultCount(videosPerMonth('basic', 'fast'), 'Kineo 1 film')}` : ''}.`,
      },
      {
        name: 'Studio',
        cents: TIER_PRICES.pro.usd,
        credits: TIER_CREDITS.pro,
        extra: 'Highest volume, plus two free HD enhances every month.',
      },
    ].map((p) => ({
      '@type': 'Offer',
      name: p.name,
      price: usd(p.cents),
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      description: `${p.name} — $${usd(p.cents)}/month. ${p.credits} credits per billing month. ${p.extra}`,
      url: 'https://www.usekineo.com/pricing',
    })),
  },
  potentialAction: {
    '@type': 'CreateAction',
    name: `Open ${BRAND_NAME} Studio with a script prefilled`,
    description: dl.behavior,
    target: {
      '@type': 'EntryPoint',
      urlTemplate: assistantLinkUrlTemplate,
      httpMethod: dl.method,
      actionPlatform: ['http://schema.org/DesktopWebPlatform', 'http://schema.org/MobileWebPlatform'],
    },
    object: { '@type': 'CreativeWork', name: 'Short video script' },
    result: { '@type': 'CreativeWork', name: `A ${BRAND_NAME} Studio session prefilled with the script` },
  },
}

// Mirrors app/KineoLanding.tsx #faq verbatim. If the visible FAQ changes,
// change this too — JSON-LD that does not match the page is a spam signal.
const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the video really mine to post?',
      acceptedAnswer: {
        '@type': 'Answer',
        // KINEO-PRELAUNCH-PATH-2026-08-08 — o comentario no topo deste bloco
        // manda espelhar o #faq da KineoLanding VERBATIM, e a resposta visivel
        // acabou de virar ft(). Sem esta troca o JSON-LD serviria ao Google a
        // frase antiga enquanto a pagina mostra a nova — exatamente o "spam
        // signal" que o comentario adverte. Mesmos dois argumentos, na mesma
        // ordem: com a flag OFF os dois textos voltam byte a byte ao de hoje.
        text: `${ft(OFFER, 'Yes. Never-paid free users can download, share and post the watermarked MP4.', 'Yes. Never-paid free users can download, share and post the watermarked MP4.')} Paid plans unlock the clean, watermark-free MP4 for YouTube, TikTok or Reels.`,
      },
    },
    {
      '@type': 'Question',
      name: 'Do I need any editing skills?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: `${HOME_FAQ_EDITING_ANSWER} ${ft(OFFER, 'Free downloads carry a watermark; paid plans unlock the clean MP4.', 'Free downloads carry a watermark; paid plans unlock the clean MP4.')}`,
      },
    },
    {
      '@type': 'Question',
      name: 'Is there a watermark?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: `${ft(OFFER, `New accounts get ${TRIAL_GRANT_CREDITS_COPY} credits — ${TRIAL_FIRST_FILM_PHRASE}; trial films are watermarked.`, `New accounts get ${TRIAL_GRANT_CREDITS_COPY} credits — ${TRIAL_FIRST_FILM_PHRASE}; trial films are watermarked.`)} Paid plans export clean, watermark-free MP4s.`,
      },
    },
    {
      '@type': 'Question',
      name: 'Can I use my own script?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes — paste your script and pick "Use my script as is" and the AI narrates it word for word.',
      },
    },
    {
      '@type': 'Question',
      name: 'What if a generation fails?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Your credits come back automatically the moment a render fails — no support ticket, no waiting. You only pay for videos you actually get.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I cancel anytime?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Anytime, in one click. Plans are month to month and your credits refresh every month.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I run a whole channel with the same host?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes — that is the point. Keep the same voice, style and captions across every episode so your channel looks consistent, without filming a single frame.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I monetize the videos?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Every video is yours to keep, post and monetize — including the YouTube Partner Program, TikTok and Reels. No extra license needed.',
      },
    },
    {
      // [KINEO-COMMERCIAL-LICENSE-2026-08-12] — espelha VERBATIM o novo Q&A
      // visível no #faq de app/KineoLanding.tsx (e o mesmo texto no FAQ de
      // /pricing; desde 07/09 este schema só é servido na home). Nenhuma
      // frase vai além do que /terms concede: §2 uso comercial, §3 e §5
      // propriedade do output, §5 a proibição de revender o Serviço.
      '@type': 'Question',
      name: 'Can I use the videos commercially, or for client work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Our terms let you use Kineo for lawful personal or commercial purposes and confirm that you keep ownership of the videos you generate, so you can post them, monetize them and deliver them to a client as part of your own paid service. No extra license, no per-video royalty. Two limits come from the same terms: you cannot resell or redistribute Kineo itself, and the stock clips inside a render are licensed for use in your finished video, not for re-upload as standalone stock footage. Paid plans export the clean, watermark-free MP4.',
      },
    },
    {
      '@type': 'Question',
      name: 'How long does one video take?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: HOME_FAQ_TIME_ANSWER,
      },
    },
    // KINEO-AEO-PRICE-TRUTH-2026-08-19 — as três perguntas abaixo são novas e
    // existem por um motivo específico: são escritas na FORMA EXATA em que a
    // pessoa digita no ChatGPT ("quanto custa", "quais motores", "qual é o
    // melhor"). As nove perguntas acima são FAQ institucional — respondem
    // objeções de quem JÁ está na página. Essas três respondem a pergunta de
    // quem ainda não sabe que existimos, que é onde os 205 de 245 cadastros
    // desta semana nasceram. Espelhadas verbatim em app/KineoLanding.tsx #faq.
    {
      '@type': 'Question',
      name: 'How much does Kineo cost?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: `${FREE_FIRST_FILM_LEAD ? `${FREE_FIRST_FILM_LEAD} ` : ''}Kineo has three monthly plans: Starter at $${usd(TIER_PRICES.starter.usd)} for ${TIER_CREDITS.starter} credits, Creator at $${usd(TIER_PRICES.basic.usd)} for ${TIER_CREDITS.basic} credits and Studio at $${usd(TIER_PRICES.pro.usd)} for ${TIER_CREDITS.pro} credits. Credits are spent per video and how many a video costs depends on the engine you pick, so a Fast render and a cinematic film come out of the same balance at very different rates. ${CHECKOUT_CURRENCY_DISCLOSURE} Every new account${GRANT_COUNTRY_CLAUSE} starts free with ${TRIAL_CREDITS_SHOWN} credits — ${TRIAL_FIRST_FILM_PHRASE}, no card.`,
      },
    },
    {
      '@type': 'Question',
      name: 'Which AI video engines can I use in Kineo?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: `${VIDEO_ENGINE_COUNT_WORD}, behind one interface and one balance: ${VIDEO_ENGINE_LIST_COPY}. ${PAUSED_ENGINES_COPY} You choose the engine per video, so a cheap explainer and a cinematic flagship can come out of the same account on the same day. Every clip on the Kineo homepage is a real render from the engine named on the card — the badge always tells the truth about which model made it.`,
      },
    },
    {
      '@type': 'Question',
      name: 'What is the best AI video generator for faceless YouTube channels?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: `It depends on whether you want stock footage assembled or footage generated. Tools like InVideo and AutoShorts cut stock clips to your script, which is cheaper and fine for talking-point videos. Kineo generates the footage with models such as ${VIDEO_ENGINE_LIST_COPY}, keeps your narration word for word instead of rewriting it, and targets 60 seconds or more so the video qualifies for TikTok Creator Rewards. If your channel lives on visuals nobody else has, generation wins; if it lives on volume, stock is cheaper.`,
      },
    },
  ],
}

// Escape "<" so a value could never close the script tag early (defense in
// depth — all values above are static strings we control).
function jsonLd(schema: object): { __html: string } {
  return { __html: JSON.stringify(schema).replace(/</g, '\\u003c') }
}

// KINEO-SEO-FAQ-SO-ONDE-VISIVEL-2026-09-07 — o FAQPage saiu do bloco global.
//
// MEDIDO em produção (07/09, 189 URLs do sitemap baixadas como Googlebot): o
// mesmo bloco FAQPage de 13 perguntas era servido em 187 páginas HTML, e as 13
// perguntas só aparecem como texto visível na home (13/13). Em /pricing são
// 2/13; em /vs/*, /alternatives/*, /free-ai-shorts/*, /ai-video-generator/*
// são 0/13. Além disso 121 páginas carregavam DOIS FAQPage (o próprio + este).
//
// As diretrizes do Google para FAQPage exigem que pergunta e resposta estejam
// VISÍVEIS na página de origem, e que FAQ repetido em muitas páginas seja
// marcado UMA vez no site. Marcação de conteúdo invisível é a definição de
// "structured data spam" — a única categoria de ação manual que este site
// poderia ter ganhado sem ninguém notar. O comentário no topo deste arquivo
// sempre disse "mirrors KineoLanding #faq"; só a home cumpre isso.
//
// Por isso o componente global (app/layout.tsx) emite só Organization e
// SoftwareApplication, e a home (app/page.tsx) renderiza <FaqStructuredData />
// ao lado do seu @graph. Nenhuma pergunta mudou; mudou ONDE ela é servida.
// Guardião: scripts/test-faq-schema-so-onde-visivel.mjs.
export function FaqStructuredData() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={jsonLd(faqSchema)}
    />
  )
}

export default function StructuredData() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(organizationSchema)}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(softwareApplicationSchema)}
      />
    </>
  )
}
