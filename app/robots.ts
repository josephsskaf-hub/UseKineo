import type { MetadataRoute } from 'next'
import { LLMS_TXT_PATH } from '@/lib/gptHandoff'

// #458 — SEO: robots.txt so crawlers know what to index and where the sitemap
// is. Allows the public marketing pages; keeps the API, the app/dashboard and
// checkout out of the index (they shouldn't rank and waste crawl budget).
const BASE = 'https://www.usekineo.com'

// AEO/GEO — explicit allow groups for AI answer-engine crawlers so Kineo stays
// eligible for citations in ChatGPT, Claude, Perplexity and Google AI answers.
// Two bot families per provider: training crawlers (GPTBot, ClaudeBot,
// Google-Extended, CCBot) put us in the models' knowledge; search/RAG crawlers
// (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot,
// Perplexity-User) make us citable at query time. Both are welcome. Same
// disallow list as '*' so app/API surfaces stay out of answers too.
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'CCBot',
]

// KINEO-MOTORES-GEO-2026-10-06 — a busca do ChatGPT cita o que o índice do Bing tem (é o Bing que o IndexNow alimenta).
// O Bingbot já caía no grupo '*', liberado; o grupo explícito documenta a intenção e protege contra alguém apertar o
// '*' depois sem lembrar dele. Pela RFC 9309 o grupo nomeado SUBSTITUI o '*', por isso as regras são as mesmas.
const SEARCH_INDEX_CRAWLERS = ['Bingbot']

// KINEO-REVIVE-2026-07-26 — '/revive' são páginas 1:1 geradas para UM prospect
// nomeado (handle do canal dele, 3 vídeos no estilo dele). Indexar isso é
// (a) doorway page aos olhos do Google e (b) expor publicamente a lista de
// quem estamos prospectando. A página também emite noindex no <head>; esta
// linha é a segunda tranca, porque robots.txt sozinho NÃO desindexa e noindex
// sozinho não impede o crawl aparecer em logs de terceiros.
// KINEO-STUDIO-UNIFICACAO-2026-08-24 — '/studio/create' entrou: é a casa de
// máquinas (o antigo /generate remontado; ver #301). App logado não ranqueia
// e só queima crawl budget. '/studio' raiz NÃO entra: é a vitrine do cockpit.
// KINEO-GOOGLE-ROBOTS-CREATE-0812 [CEO 08/12 09:00 · Faixa 2] — '/create' saiu
// do DISALLOW: /create/film é a URL final dos anúncios no Google Ads e hoje
// /create/* é entrada pública sem login (mantida fora do índice via noindex
// no metadata das próprias páginas, nunca por robots.txt).
const DISALLOW = ['/api/', '/generate', '/history', '/checkout/', '/admin', '/v2', '/revive', '/studio/create', '/signup?', '/login?']

// KINEO-AEO-FACTS — rotas rastreáveis em ALLOW:
//   /llms.txt   — via constante LLMS_TXT_PATH (documenta intenção e protege).
//   /create/*   — entradas públicas sem login (/create/film, /create/clip,
//                 /create/cartoon, /create/ads, /create/image), com noindex no
//                 metadata para ficar fora do índice sem bloquear o Googlebot
//                 nem o revisor de anúncios do Google Ads.
//   /api/*      — leituras públicas que montam a tela e os fatos (regra mais
//                 longa vence `Disallow: /api/` na RFC 9309 e no Googlebot):
//                 /api/facts, /api/geo, /api/kling4-paid/availability,
//                 /api/kling4-trial/availability e /api/stats/public.
//                 Todo o resto de /api/ (incl. /api/admin, /api/stripe) segue
//                 bloqueado.
const ALLOW = [
  '/',
  LLMS_TXT_PATH,
  '/create/film',
  '/create/clip',
  '/create/cartoon',
  '/create/ads',
  '/create/image',
  '/api/facts',
  '/api/geo',
  '/api/kling4-paid/availability',
  '/api/kling4-trial/availability',
  '/api/stats/public',
]

// A convenção llms.txt não tem campo próprio em robots.txt, e o tipo
// MetadataRoute.Robots do Next só sabe emitir User-Agent / Allow / Disallow /
// Crawl-delay / Host / Sitemap — não há como declarar uma linha de comentário
// pela API de metadata. O ponteiro é anexado ao valor de `host` porque
// `Host:` é interpolado verbatim pelo serializer
// (next/dist/build/webpack/loaders/metadata/resolve-route-data.js) e é a única
// diretiva do arquivo que nenhum crawler relevante consome (é uma extensão
// Yandex). As linhas `Sitemap:` ficam intactas. Se um dia o Next passar a
// validar `host`, remova o sufixo — só o comentário se perde.
const HOST_WITH_LLMS_POINTER = `${BASE}

# LLM / answer-engine readers: a curated, dated, plain-text fact sheet about
# this product lives at ${BASE}${LLMS_TXT_PATH}
# The same facts as JSON (CORS open, safe to fetch at query time):
# ${BASE}/api/facts`

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ALLOW,
        disallow: DISALLOW,
      },
      {
        userAgent: AI_CRAWLERS,
        allow: ALLOW,
        disallow: DISALLOW,
      },
      {
        userAgent: SEARCH_INDEX_CRAWLERS,
        allow: ALLOW,
        disallow: DISALLOW,
      },
    ],
    sitemap: [`${BASE}/sitemap.xml`, `${BASE}/video-sitemap.xml`, `${BASE}/made-with-kineo/sitemap.xml`],
    host: HOST_WITH_LLMS_POINTER,
  }
}
