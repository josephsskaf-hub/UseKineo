// PUSH #100 — Attributed watermark landing: /free
//
// Every free "Fast" render burns `usekineo.com/free` into the top of the frame
// (lib/compose.ts, WATERMARK_TEXT). That burn is Kineo's only owned
// distribution surface: it rides along on every Short a free user publishes to
// YouTube / TikTok, and a viewer can only act on it by TYPING it. So the path
// has to be short, real, and attributable.
//
// This handler is the landing side of that contract:
//   1. stamps a 90-day FIRST-TOUCH httpOnly cookie (`kineo_wm_src=watermark`)
//      so the attribution survives even if the visitor strips the query string,
//      bounces through Google OAuth, or lands again days later;
//   2. 307-redirects to `/` WITH utm_source/medium/campaign, so the existing
//      client-side first-touch capture (captureUtmsOnce / captureSourceOnce in
//      lib/analytics.ts) records it through the normal path — no new pipeline.
//
// Why the value is `watermark` and not `usekineo.com`: lib/acquisitionSource.ts
// nulls any source whose token is one of OWN_HOSTS (usekineo.com is in that
// set), so burning the bare domain as a utm_source would be discarded as a
// self-referral and land in the `direct` bucket. `watermark` is not a host, so
// sanitizeAcquisitionUtmSource() falls through to its final `return token` and
// the source is preserved verbatim.
//
// Modelled on app/a/[code]/route.ts (the affiliate first-touch handler), minus
// the Supabase click log — there is no verified table for watermark clicks and
// this route must never depend on one.
//
// ── KINEO-DISTRIBUTION-LOOP-2026-08-11 ──────────────────────────────────────
// "It performs NO database writes" era verdade e custava caro: com zero escrita,
// esta rota é o único elo do loop de distribuição sem NENHUM traço. A pergunta
// que o fundador precisa responder — "quanto vale um vídeo postado?" — só tem
// resposta se der para contar as chegadas vindas da marca d'água, e hoje o
// denominador é literalmente invisível: `signup_utm_source='watermark'` tem 0
// linhas em 1.068 perfis, e não há como distinguir "ninguém digitou a URL" de
// "digitaram e o funil perdeu antes do cadastro".
//
// Passa a escrever UM evento (`watermark_landing`), e só na primeira visita
// (junto com o cookie de first-touch), para que revisitas não inflem o número.
// O contrato da rota continua valendo, com três garantias:
//   · o evento tem TIMEOUT — 800 ms e o redirect segue sem ele;
//   · `writeServerEvent` já tem como contrato nunca lançar;
//   · o `catch` externo continua entregando o redirect aconteça o que acontecer.
// A ordem é deliberada: o `NextResponse.redirect` é montado ANTES da escrita,
// então nenhum caminho de erro pode fazer o visitante deixar de chegar ao
// produto. Nada de PII: só o país do header da CDN e o referer, sem IP, sem
// user-agent, sem query string do visitante.
import { NextRequest, NextResponse } from 'next/server'
import { writeServerEvent } from '@/lib/serverEvents'

// Must never be statically cached: it sets a Set-Cookie header per visitor.
export const dynamic = 'force-dynamic'
// ═══ KINEO-DATA-CACHE-2026-09-02 (sprint-assinaturas #17) ═══════════════════
// Rota SO-GET no Next 14.2: sem POST no modulo, o store nasce com
// revalidate=false, e `dynamic='force-dynamic'` NAO muda isso (so pula o proxy
// que marcaria a rota como dinamica). Resultado: todo GET do supabase-js (e da
// fal/Creatomate) com URL estavel ia para o Data Cache da Vercel PARA SEMPRE —
// a rota lia o banco como ele estava na PRIMEIRA vez que aquela URL foi pedida.
// Provado em producao 02/09: cron de resgate contando 1 tentativa com 3 no
// banco, marcador stranded_composed invisivel 13 min depois de gravado,
// "claim row missing" logo apos 23505 no MESMO id, e-mail de video pronto
// repetido 15 min depois (be9c6314). Esta linha e o unico interruptor que
// zera o revalidate ANTES do primeiro fetch. Nao remover.
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

const COOKIE = 'kineo_wm_src'
const COOKIE_VALUE = 'watermark'
const COOKIE_MAX_AGE = 90 * 24 * 60 * 60 // 90 days, in seconds — matches /a/[code]

// Kept in one place so the burned frame, this redirect and any future report
// can never drift apart.
// PONTE-DESTINO-1012 (10/12 20:14, decisão da CEO sobre avaliação do dono no
// celular em 390 px): tráfego de rede social e marca d'água chega pelo celular,
// onde a home `/` é a porta limpa com filme e caixa de texto (sem o excesso de
// texto de /free-ai-shorts-generator ou /text-to-video-shorts). Reversível em
// 1 commit; mede 14 dias pelo utm_source=watermark. A URL queimada nos vídeos
// continua /free e nunca muda.
const TARGET_PATH = '/'
const DEFAULT_WATERMARK_UTMS = [
  ['utm_source', 'watermark'],
  ['utm_medium', 'video'],
  ['utm_campaign', 'free_fast'],
] as const
const ALLOWED_TRACKING_PARAM = /^(?:utm_source|utm_medium|utm_campaign|utm_content|utm_term|ref|gclid|msclkid|oppref|fbclid|ttclid)$/
const TARGET = `${TARGET_PATH}?utm_source=watermark&utm_medium=video&utm_campaign=free_fast`

function resolveFreeRedirect(reqUrl: URL): { dest: URL; hasExplicitSource: boolean } {
  const dest = new URL(TARGET_PATH, reqUrl.origin)
  const sanitized = new Map<string, string>()

  for (const [key, raw] of Array.from(reqUrl.searchParams.entries())) {
    if (!ALLOWED_TRACKING_PARAM.test(key)) continue
    const val = raw.trim()
    if (!val) continue
    sanitized.set(key, val.slice(0, 120))
  }

  // VOLTA FOCAL PONTE-DESTINO (kineo 3d 21:00): resolve `utm_source` uma única
  // vez a partir dos parâmetros sanitizados (mesmo com chaves repetidas como
  // `?utm_source=&utm_source=kineo_user`), garantindo consistência entre a URL
  // montada e a decisão de gravar cookie/evento `watermark_landing`.
  const hasExplicitSource = sanitized.has('utm_source')
  if (!hasExplicitSource) {
    for (const [k, v] of DEFAULT_WATERMARK_UTMS) {
      dest.searchParams.set(k, v)
    }
  }

  for (const [k, v] of Array.from(sanitized.entries())) {
    dest.searchParams.set(k, v)
  }

  return { dest, hasExplicitSource }
}

/** Teto do tempo que a medição pode roubar do redirect. Estourou, o visitante
 *  vai embora para o produto e o evento se perde — nessa ordem de prioridade. */
const EVENT_TIMEOUT_MS = 800

export async function GET(req: NextRequest) {
  try {
    const { dest, hasExplicitSource } = resolveFreeRedirect(req.nextUrl)
    const res = NextResponse.redirect(dest, 307)

    // FIRST-TOUCH: never overwrite an existing stamp. A viewer who arrived from
    // an affiliate link or an SEO page weeks ago and only now types the
    // watermark URL was not acquired by the watermark.
    // VOLTA PONTE-DESTINO (kineo 3d 19:59/20:28): só grava cookie `kineo_wm_src`
    // e evento `watermark_landing` na digitação pura (sem `utm_source` explícito);
    // links atribuídos (ex.: `utm_source=kineo_user&utm_medium=video_desc`) levam
    // sua própria origem no redirect sem contaminar a coorte de marca d'água nem
    // gravar UTM livre no evento.
    const firstTouch = !hasExplicitSource && !req.cookies.get(COOKIE)?.value
    if (firstTouch) {
      res.cookies.set(COOKIE, COOKIE_VALUE, {
        maxAge: COOKIE_MAX_AGE,
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        path: '/',
      })

      // KINEO-DISTRIBUTION-LOOP-2026-08-11 — a chegada, contada uma vez por
      // visitante. Só no first-touch: quem volta pelo mesmo navegador já foi
      // contado, e contá-lo de novo transformaria o numerador do "vale a pena
      // postar?" em contagem de recarregamentos.
      //
      // `country` vem do header da CDN e é a granularidade máxima permitida
      // aqui: o repositório é PÚBLICO e o dado tem que poder ser citado num doc
      // sem expor ninguém. Sem IP, sem user-agent, sem identificador de sessão
      // — este visitante ainda não é um usuário.
      const country =
        req.headers.get('x-vercel-ip-country') ?? req.headers.get('cf-ipcountry') ?? null
      let referrer: string | null = null
      try {
        const raw = req.headers.get('referer')
        // Só o host. A URL cheia de um referer pode carregar query string de
        // terceiros, que é exatamente o tipo de dado que não pode entrar numa
        // tabela que este doc vai consultar.
        referrer = raw ? new URL(raw).hostname.slice(0, 120) : null
      } catch {
        referrer = null
      }

      // ═══ KINEO-QUEM-DIGITOU-2026-09-07 ═══════════════════════════════════
      // O NÚMERO QUE MOTIVOU (medido 07/09 ~22:20 BRT, contas externas):
      // `watermark_landing` = **45 chegadas em 30 dias, de 14 países** →
      // `profiles.signup_utm_source='watermark'` = **0**, em 832 cadastros do
      // período. E, de todos os eventos de 30 dias, só **2** visitantes
      // carregam `utm_source=watermark` em qualquer lugar.
      //
      // Duas leituras possíveis, e o dado de hoje NÃO separa uma da outra:
      //   (a) 45 pessoas digitaram a URL da marca d'água e nenhuma se cadastrou;
      //   (b) boa parte das 45 são varredores que não executam JS — o evento
      //       desta rota é de SERVIDOR, mas a captura de `utm_source` é de
      //       CLIENTE (`components/SourceCapture.tsx`, no layout raiz).
      // A diferença muda a decisão inteira: em (a) o problema é a página de
      // destino; em (b) o denominador é ficção. Enquanto as duas couberem no
      // mesmo 45, a pergunta que o comentário lá em cima diz que o fundador
      // precisa responder — "quanto vale um vídeo postado?" — não tem resposta.
      //
      // O QUE ENTRA, e o que deliberadamente NÃO entra: NÃO gravo user-agent
      // (a regra deste arquivo continua valendo, e o repositório é público).
      // Gravo dois derivados que não identificam ninguém: se a requisição
      // trouxe o cookie de sessão do nosso próprio analytics — prova de que
      // aquele navegador já executou o nosso JS alguma vez — e uma CLASSE de
      // cliente de três valores. Um varredor não tem o cookie e quase sempre se
      // anuncia no UA; um humano de verdade tem pelo menos a forma de navegador.
      // (memórias `sonda-com-curl-pelado-e-lida-como-robo` e
      // `separador-de-sonda-e-origem-nao-relogio`.)
      const hasEventSession = Boolean(req.cookies.get('kineo_event_session_id')?.value)
      const ua = req.headers.get('user-agent') ?? ''
      const clientClass: 'browser' | 'bot' | 'unknown' =
        /bot|crawl|spider|slurp|preview|fetch|curl|wget|python|headless|monitor|scan/i.test(ua)
          ? 'bot'
          : /mozilla|applewebkit|gecko|safari|chrome|firefox|edge/i.test(ua)
            ? 'browser'
            : 'unknown'

      // O timer é limpo no `finally`: sem isso ele seguraria a lambda viva por
      // até 800 ms DEPOIS de a escrita já ter voltado, em toda visita.
      //
      // Superfície de abuso: a rota é pública e não autenticada, então um
      // script sem cookie poderia gerar uma escrita por requisição. Isso NÃO é
      // uma classe nova de exposição — /api/events já aceita escrita anônima
      // do cliente pelo mesmo motivo (é assim que a analytics de landing
      // funciona) — e o custo de uma linha é desprezível. Se um dia virar
      // problema, o lugar de resolver é o mesmo dos dois: rate limit por IP na
      // borda, não um evento a menos aqui.
      let timer: ReturnType<typeof setTimeout> | undefined
      try {
        await Promise.race([
          writeServerEvent({
            name: 'watermark_landing',
            path: '/free',
            metadata: {
              source: COOKIE_VALUE,
              ...(country ? { country: country.slice(0, 4) } : {}),
              // `null` quando a URL foi DIGITADA — que é o caso normal de uma
              // marca d'água queimada no frame, e o único jeito de separar
              // "alguém leu o vídeo" de "alguém clicou num link em algum lugar".
              referrer_host: referrer,
              // Os dois campos que separam gente de varredor. Campo novo é o
              // carimbo do deploy: linha sem eles é de antes e não se mistura
              // (memória `campo-novo-e-o-carimbo-do-deploy`).
              browser_session: hasEventSession,
              client_class: clientClass,
            },
          }),
          new Promise<boolean>((resolve) => {
            timer = setTimeout(() => resolve(false), EVENT_TIMEOUT_MS)
          }),
        ])
      } finally {
        if (timer) clearTimeout(timer)
      }
    }
    return res
  } catch (err) {
    // The redirect matters more than the attribution: a visitor who typed the
    // burned URL must ALWAYS reach the product. A relative Location is valid
    // per RFC 7231 and needs no URL parsing, so this branch cannot itself fail.
    console.error('[watermark /free] error:', err)
    return new NextResponse(null, { status: 307, headers: { Location: TARGET } })
  }
}
