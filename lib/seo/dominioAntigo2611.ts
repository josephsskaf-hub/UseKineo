// KINEO-DOMINIO-ANTIGO-2611 [CEO 26/11 10:12; dono: "não quero desistir do Google"] — a conta do Google Ads 186-928-2523 foi suspensa por
// "Circumventing systems: Cloaking". Toda URL final da conta (6 anúncios em 4 campanhas e 6 sitelinks) está num domínio antigo, e todo pedido a esses
// domínios levava um 308 para outro domínio (www.usekineo.com): "Redirecting users or crawlers … to different domains" é o exemplo de cloaking que o
// próprio Google escreveu. A conta suspensa não deixa remover nem editar nada (dono e sessão Claude tentaram em 26/11).
//
// Regra (pura; o middleware só a aplica) — decisão da CEO 26/11 11:15, opção B, depois da revisora 2c5749dd:
// nos TRÊS hosts antigos, as 7 URLs finais da conta respondem SEMPRE 200, no próprio host, com a MESMA página de entrada
// (app/entrada-dominio-antigo-2611/route.ts: HTML estático que diz que o ShortsForgeAI agora é Kineo, com botões ABSOLUTOS para www.usekineo.com;
// sem formulário, modal, sessão, compra, script ou redirecionamento automático). A decisão usa só HOST, CAMINHO e MÉTODO: nunca cabeçalho do
// navegador, nunca user-agent. Tudo o mais no host antigo segue com o 308 de hoje para www.usekineo.com.
// Fora da regra (null; o middleware faz o de hoje): /api/stripe/webhook e /api/youtube/* (callback do OAuth registrado em shortsforgeai.vercel.app).
// Voltar: HOSTS_DO_DOMINIO_ANTIGO_2611 = new Set() (o middleware volta ao 308 de tudo).
//
// KINEO-DOMINIO-ANTIGO-COERENTE-1012 [CEO 11/12 13:58, prioridade 1: o dono quer voltar a anunciar no Google; dossiê
// docs/google-ads/DOSSIE-8A-CONTESTACAO-1012.md, parte 1, opção A] — um comportamento ÚNICO nos três hosts antigos, sem nenhum salto entre domínios
// para GET/HEAD: o comportamento misto (7 URLs com 200 e o resto com 308 para www) era a própria diferença que o revisor do Google vê.
//   · todo GET/HEAD = a MESMA página de entrada, 200, no próprio host (inclusive /blog, /login, /free, /llms.txt, /api/x, /x.mp4);
//   · GET/HEAD /robots.txt = 200 text/plain local ("User-agent: *" e "Allow: /", sem Sitemap de outro host);
//   · GET/HEAD /sitemap.xml = 404 local (o host antigo é noindex e não tem mapa);
//   · outro método (POST, PUT…) = o 308 de hoje (nenhum robô do Google Ads usa);
//   · fora da regra, como hoje: /api/stripe/webhook, /api/youtube/* e os assets da página (fontes e capas: fora do matcher do middleware).
// Continua decidido só por HOST, CAMINHO e MÉTODO. Voltar ao 308 de tudo depois de reativar a conta e apagar os anúncios antigos: esvaziar os hosts.
export const HOSTS_DO_DOMINIO_ANTIGO_2611: ReadonlySet<string> = new Set(['shortsforgeai.com', 'www.shortsforgeai.com', 'shortsforgeai.vercel.app'])

/** A rota interna da página de entrada. Só é servida por reescrita do middleware nos hosts antigos; pedida direto, em qualquer host, dá 404. */
export const ROTA_DA_ENTRADA_2611 = '/entrada-dominio-antigo-2611' as const

/** Os caminhos que já rodavam no próprio host antigo antes desta regra (middleware.ts: LEGACY_HOST_DIRECT_PATHS e LEGACY_HOST_DIRECT_PREFIXES). */
const CAMINHOS_QUE_JA_RODAVAM_NO_HOST_ANTIGO_2611 = (p: string) => p === '/api/stripe/webhook' || p.startsWith('/api/youtube/')

/** A LISTA ÚNICA das URLs finais da conta 186-928-2523, a mesma nos três hosts (lida na conta em 26/11; fotos em docs/google-ads/retirada-2611/).
 *  Fragmento (#how-it-works) não chega ao servidor: é "/". */
export const URLS_DA_CONTA_2611: ReadonlyArray<{ caminho: string; origem: string }> = [
  { caminho: '/', origem: 'anúncio da campanha "ShortsForgeAI - Search - US - Launch Test" (www); sitelinks "Watch Sample Shorts" e "How It Works" (vercel.app, /#how-it-works)' },
  { caminho: '/pricing', origem: 'anúncio da campanha "ShortsForgeAI - Search - Vendas" (vercel.app); sitelinks "See Pricing Plans" e "7-Day Money Back" (vercel.app)' },
  { caminho: '/ai-shorts/2-clicks', origem: 'caminho de EXIBIÇÃO do anúncio "Viral Shorts in 2 Clicks" (a página não existe; 404 também em www)' },
  { caminho: '/signup', origem: 'URL final dos 3 anúncios REPROVADOS da campanha "ShortsForgeAI - Conversao - US" (www)' },
  { caminho: '/start', origem: 'anúncio da campanha "ShortsForgeAI - Search - US - Free Trial" (shortsforgeai.com; o redirect do next.config para /signup pula os hosts antigos)' },
  { caminho: '/generate', origem: 'sitelink "Start Generating Free" (vercel.app/generate)' },
  { caminho: '/my-videos', origem: 'sitelink "My Videos Library" (vercel.app/my-videos)' },
]

/** [revisora 2c5749dd, V2] Nenhuma sessão no host antigo: o pedido chega ao app SEM os cookies sb-* (Supabase) e a resposta os apaga (Max-Age=0).
 *  Puro: recebe o cabeçalho Cookie, devolve o novo e os nomes a apagar. */
export function semSessaoNoHostAntigo2611(cabecalhoCookie: string | null): { cookie: string | null; apagar: string[] } {
  const partes = String(cabecalhoCookie ?? '').split(';').map((p) => p.trim()).filter(Boolean)
  const nome = (p: string) => p.split('=')[0].trim()
  const apagar = partes.filter((p) => nome(p).startsWith('sb-')).map(nome)
  const ficam = partes.filter((p) => !nome(p).startsWith('sb-'))
  return { cookie: ficam.length ? ficam.join('; ') : null, apagar: [...new Set(apagar)] }
}

export type DecisaoDominioAntigo2611 =
  | { acao: 'entrada' } // a página de entrada, 200, no próprio host
  | { acao: 'robots' } // KINEO-DOMINIO-ANTIGO-COERENTE-1012: /robots.txt 200 text/plain no próprio host
  | { acao: 'sem_sitemap' } // KINEO-DOMINIO-ANTIGO-COERENTE-1012: /sitemap.xml 404 no próprio host
  | { acao: 'redireciona' } // o 308 de hoje para www.usekineo.com (só método que não é GET/HEAD)

/** O robots.txt dos hosts antigos (KINEO-DOMINIO-ANTIGO-COERENTE-1012): tudo liberado, sem Sitemap (que apontaria para outro host). */
export const ROBOTS_DO_HOST_ANTIGO_1012 = 'User-agent: *\nAllow: /\n'

/** null = não é um host antigo, ou é um caminho que já rodava lá (o middleware segue como hoje). Lê só host, caminho e método. */
export function decidirDominioAntigo2611(a: { host: string; pathname: string; method: string }): DecisaoDominioAntigo2611 | null {
  if (!HOSTS_DO_DOMINIO_ANTIGO_2611.has(String(a.host ?? '').toLowerCase())) return null
  if (CAMINHOS_QUE_JA_RODAVAM_NO_HOST_ANTIGO_2611(a.pathname)) return null
  const metodo = String(a.method ?? '').toUpperCase()
  if (metodo !== 'GET' && metodo !== 'HEAD') return { acao: 'redireciona' }
  if (a.pathname === '/robots.txt') return { acao: 'robots' }
  if (a.pathname === '/sitemap.xml') return { acao: 'sem_sitemap' }
  return { acao: 'entrada' }
}
