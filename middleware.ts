import { CHECKOUT_POST_IGUAL_1012 } from '@/lib/growth/checkoutPostRelease1012'
import { checkoutReadResponse, prepareCheckoutCookie } from '@/lib/growth/checkoutRead1012'
import { checkoutGatePlan } from '@/lib/growth/checkoutGatePlan0312'
import { BULK_PACKS_PUBLIC, BULK_PACK_REPLACEMENT_PATH } from '@/lib/bulkPacksPublic'
import { citationFormatPreviewPath } from '@/lib/growth/citationPagesRelease'
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server'
import { registrarLeituraDeRoboIa } from '@/lib/seo/aiFetchLog' // KINEO-ROBO-IA-1011
import { recordArrival } from '@/lib/growth/arrivalSeen'
import { filmFormHeader, acceptFilmPost } from '@/lib/create/filmForm'
import { updateSession } from '@/lib/supabase/middleware'
import {
  HOME_VISITOR_COOKIE,
  HOME_VISITOR_COOKIE_MAX_AGE_SECONDS,
  shouldMintHomeVisitorCookie,
} from '@/lib/growth/homeClipsFirst'
import {
  CHECKOUT_GATE_HEADERS,
  checkoutGateHtml,
  checkoutGatePageReason,
  checkoutGateStatus,
  decideCheckoutGate,
  isDeclaredPrefetch,
} from '@/lib/growth/checkoutRobotGate' // KINEO-CHECKOUT-ROBO-1510
import { caminhoForaDasLinguas } from '@/lib/seo/linguasPublicas0311' // KINEO-5-LINGUAS-0311
import { createEntryForSignupHref } from '@/lib/create/entry'
import { destinoDoVisitanteQueEscreve } from '@/lib/growth/visitanteEscreveAntes' // KINEO-ESCREVE-ANTES-DO-LOGIN-0411
import {
  SITE_NOVO_VISITOR_COOKIE,
  SITE_NOVO_VISITOR_COOKIE_MAX_AGE_SECONDS,
  shouldMintSiteNovoCookie,
} from '@/lib/siteNovoSplit0812'
import { decidirDominioAntigo2611, ROBOTS_DO_HOST_ANTIGO_1012, ROTA_DA_ENTRADA_2611, semSessaoNoHostAntigo2611 } from '@/lib/seo/dominioAntigo2611' // KINEO-DOMINIO-ANTIGO-2611

const LEGACY_PUBLIC_HOSTS = new Set([
  'shortsforgeai.com',
  'www.shortsforgeai.com',
  'shortsforgeai.vercel.app',
])

// Stripe treats redirects as failed webhook deliveries. Keep the old live
// endpoint executable while Stripe retries events created before the account
// endpoint was moved to www.usekineo.com. Signature verification still happens
// inside the route, so this exception does not weaken webhook authentication.
const LEGACY_HOST_DIRECT_PATHS = new Set(['/api/stripe/webhook'])

// KINEO-YTCONNECT-2026-07-26 — the Google OAuth client for this project still
// has https://shortsforgeai.vercel.app/api/youtube/callback registered as a
// redirect URI, and that host is in LEGACY_PUBLIC_HOSTS above. So a callback
// that lands there gets a cross-origin 308 carrying Google's one-time `code`
// through an extra hop; if any layer drops the query string the code is gone
// and the connect attempt dies with no error anyone can see — which is exactly
// the failure mode this whole flow just spent months in (channels = 0).
// Letting /api/youtube/* execute in place is safe: every one of those routes
// authenticates from the Supabase session cookie or from the signed OAuth
// state, so skipping the host redirect does not skip any authorization.
const LEGACY_HOST_DIRECT_PREFIXES = ['/api/youtube/']

function runsOnLegacyHost(pathname: string): boolean {
  if (LEGACY_HOST_DIRECT_PATHS.has(pathname)) return true
  return LEGACY_HOST_DIRECT_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

export async function middleware(request: NextRequest, event: NextFetchEvent) {
  // KINEO-ROBO-IA-1011 [D1 do CEO 09/11] — registra a leitura de robô de IA (Claude-User etc.) sem atrasar a página:
  // só para user-agent da lista, trabalho entregue ao waitUntil, 1 linha por robô+página+período. Regra: lib/seo/aiFetchLog.ts.
  registrarLeituraDeRoboIa(request, (p) => event.waitUntil(p))
  // Keep one permanent public origin. The production Vercel hostname was
  // serving a full 200 copy of every page, while the former brand domains
  // were configured as temporary redirects. This application-level 308
  // consolidates any legacy host request that reaches Next.js and preserves
  // the original path and query string.
  const forwardedHost = request.headers.get('x-forwarded-host')
  const rawHost = (forwardedHost ?? request.headers.get('host') ?? '')
    .split(',')[0]
    .trim()
    .toLowerCase()
  const hostname = rawHost.split(':')[0]

  // KINEO-DOMINIO-ANTIGO-2611 + COERENTE-1012 — nos hosts antigos, todo GET/HEAD responde no próprio host: a página de entrada (200), /robots.txt (200)
  // e /sitemap.xml (404). Só host, caminho e método decidem; nunca cabeçalho do navegador nem user-agent. Outro método segue com o 308 abaixo.
  // Regra: lib/seo/dominioAntigo2611.ts.
  // A rota interna da página não existe para ninguém pedido direto: 404 em qualquer host.
  if (request.nextUrl.pathname === ROTA_DA_ENTRADA_2611) return new NextResponse(null, { status: 404 })
  const dominioAntigo2611 = runsOnLegacyHost(request.nextUrl.pathname) ? null : decidirDominioAntigo2611({
    host: hostname,
    pathname: request.nextUrl.pathname,
    method: request.method,
  })
  // [revisora 2c5749dd, V2] a página de entrada sai AQUI, antes do updateSession: o pedido segue SEM os cookies sb-* e a resposta os apaga.
  // Nenhuma sessão é renovada, lida ou criada no host antigo.
  if (dominioAntigo2611?.acao === 'entrada') {
    const semSessao = semSessaoNoHostAntigo2611(request.headers.get('cookie'))
    const cabecalhosSemSessao = new Headers(request.headers)
    if (semSessao.cookie) cabecalhosSemSessao.set('cookie', semSessao.cookie)
    else cabecalhosSemSessao.delete('cookie')
    const entradaUrl = request.nextUrl.clone()
    entradaUrl.pathname = ROTA_DA_ENTRADA_2611
    const respostaDoHostAntigo = NextResponse.rewrite(entradaUrl, { request: { headers: cabecalhosSemSessao } })
    for (const nome of semSessao.apagar) respostaDoHostAntigo.cookies.set(nome, '', { path: '/', maxAge: 0 })
    return respostaDoHostAntigo
  }
  // KINEO-DOMINIO-ANTIGO-COERENTE-1012 — robots.txt e sitemap.xml respondem no próprio host antigo, sem 308 para outro domínio e sem sessão.
  if (dominioAntigo2611?.acao === 'robots') {
    return new NextResponse(request.method === 'HEAD' ? null : ROBOTS_DO_HOST_ANTIGO_1012, {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
    })
  }
  if (dominioAntigo2611?.acao === 'sem_sitemap') {
    return new NextResponse(request.method === 'HEAD' ? null : 'Not found\n', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
    })
  }

  if (
    LEGACY_PUBLIC_HOSTS.has(hostname) &&
    !runsOnLegacyHost(request.nextUrl.pathname)
  ) {
    const canonicalUrl = request.nextUrl.clone()
    canonicalUrl.protocol = 'https:'
    canonicalUrl.host = 'www.usekineo.com'
    return NextResponse.redirect(canonicalUrl, 308)
  }

  // Send a real HTTP Location before the agency page can start streaming.
  if (!BULK_PACKS_PUBLIC && request.nextUrl.pathname === '/ai-shorts-for-agencies' &&
      (request.method === 'GET' || request.method === 'HEAD')) {
    const destination = request.nextUrl.clone()
    destination.pathname = BULK_PACK_REPLACEMENT_PATH
    destination.searchParams.set('from', 'agencies')
    destination.hash = 'plan'
    return NextResponse.redirect(destination, 307)
  }

  if (request.nextUrl.pathname === '/start' || request.nextUrl.pathname === '/ai-shorts/2-clicks') {
    const destination = request.nextUrl.clone()
    if (destination.pathname === '/start') {
      destination.pathname = '/signup'
      if (!destination.searchParams.has('utm_source')) destination.searchParams.set('utm_source', 'start')
    } else {
      destination.pathname = '/create/film'
    }
    return NextResponse.redirect(destination, 308)
  }

  const citationPreviewPath = citationFormatPreviewPath(request.nextUrl.pathname)
  if (citationPreviewPath) {
    const previewUrl = request.nextUrl.clone()
    previewUrl.pathname = citationPreviewPath
    return NextResponse.rewrite(previewUrl, {
      headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    })
  }

  // KINEO-SAIR-DA-CONTA-1510 — a rota de saída NÃO passa pelo updateSession: renovar a sessão aqui podia devolver um
  // cookie sb-* novo no mesmo pedido em que app/auth/signout/route.ts apaga todos. Ela mesma revoga e apaga.
  // Texto igual a SAIR_DA_CONTA_ROTA (lib/auth/sairDaConta.ts) — o guardião test-sair-da-conta-1510 confere a igualdade.
  if (request.nextUrl.pathname === '/auth/signout') return NextResponse.next()

  // Only the route can quote the current account. HEAD needs just the cookie.
  if (request.nextUrl.pathname === '/api/stripe/checkout') {
    if (CHECKOUT_POST_IGUAL_1012 && (request.method === 'HEAD' || (request.method === 'GET' && isDeclaredPrefetch(request.headers)))) return checkoutReadResponse(request)
    if (CHECKOUT_POST_IGUAL_1012 && request.method === 'GET') return NextResponse.next()
    const gate = decideCheckoutGate({
      method: request.method,
      pathname: request.nextUrl.pathname,
      searchParams: request.nextUrl.searchParams,
      headers: request.headers,
      cookieNames: request.cookies.getAll().map((c) => c.name),
    })
    if (gate.action !== 'pass') {
      return new NextResponse(request.method.toUpperCase() === 'HEAD' ? null : checkoutGateHtml(checkoutGatePageReason(gate), checkoutGatePlan(request.nextUrl.searchParams)), {
        status: checkoutGateStatus(gate),
        headers: CHECKOUT_GATE_HEADERS,
      })
    }
  }

  // KINEO-AFILIADO-REF-2026-09-08 (tarefa 9) — `?ref=CODE` NUNCA gravou clique nem
  // cookie: só `/a/CODE` grava. Os rascunhos da casa e afiliados antigos usam o
  // primeiro formato → 27 cliques na história, 0 atribuições. Agora `?ref=` com
  // cara de código de afiliado (8 caracteres A-Z0-9) redireciona para `/a/CODE`,
  // que faz o trabalho de sempre. Nada mais no `ref` é tocado (Product Hunt manda
  // `?ref=producthunt`, que não casa com o formato).
  // CONVITE-2512 — o código do convite de um amigo tem o mesmo formato, e este desvio o engolia: o amigo caía noutra página, sem o convite, e o link de
  // um filme (`/v/ID?…&ref=CODE`) não abria o filme. O filme agora abre sempre; nos outros endereços quem separa afiliado de amigo é `/a/CODE`, que lê
  // o banco e devolve o amigo à home com `convite=1`, para não dar a volta de novo.
  const ref = request.nextUrl.searchParams.get('ref')
  if (ref && /^[A-Z0-9]{8}$/.test(ref) && request.method === 'GET' && !/^\/(?:a|v|api)\//.test(request.nextUrl.pathname) && request.nextUrl.searchParams.get('convite') !== '1') {
    const dest = request.nextUrl.clone()
    dest.pathname = '/a/' + ref
    dest.search = ''
    return NextResponse.redirect(dest, 307)
  }

  // KINEO-ESCREVE-ANTES-DO-LOGIN-0411 [fundador 04/11: "1a"] — cartão de filme da home, sem sessão: escreve primeiro no Studio; o login vem no Generate.
  if (request.method === 'GET' && request.nextUrl.pathname === '/signup' && !request.cookies.getAll().some((c) => c.name.startsWith('sb-') && c.name.includes('auth-token') && !c.name.endsWith('code-verifier'))) { // KINEO-COOKIE-VERIFICADOR-1511 [dono 15/11 "você conserta"] — sb-<ref>-auth-token-code-verifier fica de um login do Google COMEÇADO e não terminado: não é sessão; contava como sessão e o visitante caía no cadastro
    const destinoEscreve = destinoDoVisitanteQueEscreve(request.nextUrl.pathname, request.nextUrl.searchParams.get('redirect'))
    if (destinoEscreve) {
      const entrada = request.nextUrl.pathname + request.nextUrl.search
      const editor = createEntryForSignupHref(entrada, false)
      return NextResponse.redirect(new URL(/^\/(?:create|recreate)(?:\/|\?|$)/.test(editor) ? editor : destinoEscreve, request.url), 307)
    }
  }

  // Snapshot before either visitor cookie is minted on the request.
  const hadVisitor = Boolean(request.cookies.get(SITE_NOVO_VISITOR_COOKIE)?.value || request.cookies.get(HOME_VISITOR_COOKIE)?.value)
  function finish(response: NextResponse) {
    if (response.ok) recordArrival(request, event, hostname, hadVisitor)
    return response
  }

  // KINEO-5-LINGUAS-0311 [TRAVA 8.2 — "vai" do fundador 03/11] — a versão de página numa língua fora das 5 (en/de/es/pt/fr) segue
  // no ar, mas pede ao Bing/Google para sair do índice e seguir os links. Regra e porquê: lib/seo/linguasPublicas0311.ts. Ramo
  // próprio, antes do cookie da home: a home ('/') nunca é página de língua de fora, então o sorteio do A/B não muda.
  if (caminhoForaDasLinguas(request.nextUrl.pathname)) {
    const linguaResponse = await updateSession(request)
    linguaResponse.headers.set('X-Robots-Tag', 'noindex, follow')
    return finish(linguaResponse)
  }

  // KINEO-HOME-CLIPS-FIRST-2026-10-05 — id first-party do visitante para o A/B da home (lib/growth/homeClipsFirst.ts).
  // Só na home, só GET, só gente, só com HOME_CLIPS_FIRST ligado e só se ainda não existe: com 'off' nada muda.
  // Vai também no REQUEST para a home ler o mesmo id já na primeira visita (sem isso a 1ª visita não teria sorteio).
  const mintedVisitorId = shouldMintHomeVisitorCookie({
    pathname: request.nextUrl.pathname,
    method: request.method,
    // KINEO-ADS-PARIDADE-3011: o user-agent não entra (a função já o ignorava); a home é igual para robô e pessoa.
    existing: request.cookies.get(HOME_VISITOR_COOKIE)?.value,
  })
    ? crypto.randomUUID()
    : null
  const mintedSiteNovoId = shouldMintSiteNovoCookie({
    method: request.method,
    pathname: request.nextUrl.pathname,
    accept: request.headers.get('accept'),
    purpose: request.headers.get('purpose') ?? request.headers.get('sec-purpose'),
    existing: request.cookies.get(SITE_NOVO_VISITOR_COOKIE)?.value,
  })
    ? crypto.randomUUID()
    : null
  // Native form without JS. No redirect, cookie or query carrying the script.
  if (request.nextUrl.pathname === '/create/film') {
    if (request.method === 'POST') {
      const response = await acceptFilmPost(request)
      if (response) return response
    } else if (request.headers.has(filmFormHeader)) {
      // A client cannot inject a draft via a GET.
      request.headers.delete(filmFormHeader)
    }
  }
  // The native plan form can be submitted before hydration, even without JS.
  const pricingDocument = request.method === 'GET' && request.nextUrl.pathname === '/pricing' &&
    request.headers.get('accept')?.includes('text/html') && !request.headers.has('next-router-prefetch') && !isDeclaredPrefetch(request.headers)
  if (!mintedVisitorId && !mintedSiteNovoId && !pricingDocument) return finish(await updateSession(request))
  if (mintedVisitorId) request.cookies.set(HOME_VISITOR_COOKIE, mintedVisitorId)
  if (mintedSiteNovoId) request.cookies.set(SITE_NOVO_VISITOR_COOKIE, mintedSiteNovoId)
  const response = await updateSession(request)
  if (mintedVisitorId) {
    response.cookies.set(HOME_VISITOR_COOKIE, mintedVisitorId, {
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: HOME_VISITOR_COOKIE_MAX_AGE_SECONDS,
    })
  }
  if (mintedSiteNovoId) {
    response.cookies.set(SITE_NOVO_VISITOR_COOKIE, mintedSiteNovoId, {
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: SITE_NOVO_VISITOR_COOKIE_MAX_AGE_SECONDS,
    })
  }
  if (pricingDocument) prepareCheckoutCookie(request, response.headers)
  return finish(response)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|api/interface-reserva/[a-z]{2}$|estilos/(?:home|entrada|rodape)\\.css$|fonts/manrope-v23/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
