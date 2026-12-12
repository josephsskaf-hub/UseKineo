import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  AI_ASSISTANT_LIKELY_SOURCE,
  internalSurfaceLabel,
  sanitizeAcquisitionReferrer,
  sanitizeAcquisitionUtmSource,
} from '@/lib/acquisitionSource'
// KINEO-REVERSE-TRIAL-P1-2026-08-06 — ativação do reverse trial. Esta rota é
// o único touchpoint server-side que TODOS os fluxos de signup já chamam
// (signup page, login page, mount do /generate), por isso a ativação mora
// aqui. Com KINEO_REVERSE_TRIAL_ENABLED OFF é um no-op absoluto.
import { maybeActivateReverseTrial } from '@/lib/reverseTrial'
import { paisDoRequest } from '@/lib/freeFilmPolicy'
// KINEO-TRIAL-ABUSE-PMP-2026-08-07 — o hash de device/IP é calculado AQUI, na
// borda, e só o hash desce para lib/reverseTrial.ts. O IP cru não é gravado em
// lugar nenhum e não entra no escopo do módulo que fala com o banco.
import { trialFingerprintFromHeaders } from '@/lib/trialFingerprint'
// KINEO-GOOGLE-ADS-TESTE-0111 — o cadastro lê o clique pago do anúncio (ver o bloco junto do patch).
import { PAID_CLICK_COOKIE, parsePaidClick } from '@/lib/growth/paidClickAttribution'
import { signupFillFromPaidClick } from '@/lib/growth/googleAdsTeste0111'
import {
  CHATGPT_BUSINESS_AGENT_CAMPAIGN,
  CHATGPT_BUSINESS_AGENT_SOURCE,
  isChatgptBusinessAgentLanding,
} from '@/lib/growth/landingUtmAllowlist'

// #383 — best-effort signup attribution.
//
// Records, on the user's profiles row:
//   - gclid         (from the client's first-touch sessionStorage, via body)
//   - utm_source    (same)
//   - signup_country(from Vercel's x-vercel-ip-country request header)
//
// CRITICAL: this route must NEVER break the signup flow. It is called
// fire-and-forget (not awaited) from both signup paths. It always returns a
// 200-ish JSON, never throws, and only FILLS columns that are still null
// (first-touch wins — a reload/return visit can never overwrite the original
// attribution, and organic signups simply stay null).
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    // No session yet (e.g. email-confirmation flow before sign-in) — nothing to
    // attribute. Not an error for the caller; signup proceeds untouched.
    if (!user) {
      return NextResponse.json({ ok: false, reason: 'no-session' })
    }

    // KINEO-REVERSE-TRIAL-P1-2026-08-06 — ativação do reverse trial (flag OFF
    // = no-op). Guardas internas: só perfil NOVO (<24h), 1 trial por conta
    // para sempre (trial_status não-nulo nunca reativa), domínio descartável
    // bloqueado, conta paga pulada. Best-effort: nunca quebra o signup.
    try {
      await maybeActivateReverseTrial({
        userId: user.id,
        email: user.email ?? null,
        userCreatedAt: user.created_at ?? null,
        // KINEO-TRIAL-ABUSE-PMP-2026-08-07 — guarda 7: N trials por
        // fingerprint em 30 dias. Devolve null sem o salt de ambiente ou sem
        // IP utilizável, e null = concede (fail-open por ordem do fundador).
        fingerprintHash: trialFingerprintFromHeaders(req.headers),
        country: paisDoRequest(req.headers), // KINEO-FILME-GRATIS-POR-PAIS-2026-09-29
      })
    } catch (e) {
      console.error('[track-signup-source] reverse-trial non-fatal:', e instanceof Error ? e.message : String(e))
    }

    // Parse gclid / utm_source from the body (best-effort; tolerate no/invalid body).
    let gclid: string | null = null
    let utm_source: string | null = null
    // KINEO-SOURCE-TRACK-2026-07-06 — Block 3.3 first-touch acquisition source.
    let signup_utm_source: string | null = null
    let signup_utm_medium: string | null = null
    let signup_utm_campaign: string | null = null
    let signup_referrer: string | null = null
    // KINEO-ATTRIBUTION-SURFACE-2026-08-12 — a tela NOSSA onde o clique começou.
    // Coluna separada de propósito: `signup_utm_source` responde "de onde a
    // pessoa veio" e `signup_surface` responde "em que tela nossa ela clicou".
    // Misturar as duas foi o que apagou a origem externa de 42 perfis.
    let signup_surface: string | null = null
    // KINEO-ORIGEM-IA-LOJAS-1610 — estimativa; só aceita o valor exato 'ai_assistant_likely'.
    let signup_source_guess: string | null = null
    const clean = (v: unknown, max: number): string | null =>
      typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null
    try {
      const body = await req.json()
      gclid = clean(body?.gclid, 255)
      utm_source = sanitizeAcquisitionUtmSource(clean(body?.utm_source, 255))
      signup_utm_source = sanitizeAcquisitionUtmSource(clean(body?.signup_utm_source, 255))
      signup_utm_medium = clean(body?.signup_utm_medium, 255)
      signup_utm_campaign = clean(body?.signup_utm_campaign, 255)
      signup_referrer = sanitizeAcquisitionReferrer(clean(body?.signup_referrer, 300), req.nextUrl.hostname)
      // Aceita tanto o campo novo quanto um `signup_utm_source` que ainda chegue
      // com rótulo interno: durante a transição existem abas abertas com o
      // bundle ANTIGO, que continuam mandando 'sticky_cta' em signup_utm_source.
      // `sanitizeAcquisitionUtmSource` já devolve null para esses (a coluna de
      // origem fica limpa); esta linha impede que a informação se perca junto.
      signup_surface =
        internalSurfaceLabel(clean(body?.signup_surface, 80)) ??
        internalSurfaceLabel(clean(body?.signup_utm_source, 80))
      const guess = clean(body?.signup_source_guess, 40)
      signup_source_guess = guess === AI_ASSISTANT_LIKELY_SOURCE ? guess : null
    } catch {
      /* no/invalid JSON body — keep nulls */
    }

    const cleanAgentAttribution = () => {
      if (signup_utm_campaign?.toLowerCase() === CHATGPT_BUSINESS_AGENT_CAMPAIGN) {
        signup_utm_campaign = CHATGPT_BUSINESS_AGENT_CAMPAIGN
      }
      if (isChatgptBusinessAgentLanding(signup_utm_source, signup_utm_campaign)) return
      if (utm_source === CHATGPT_BUSINESS_AGENT_SOURCE) utm_source = null
      if (signup_utm_source === CHATGPT_BUSINESS_AGENT_SOURCE) signup_utm_source = null
      if (signup_utm_campaign === CHATGPT_BUSINESS_AGENT_CAMPAIGN) signup_utm_campaign = null
    }
    cleanAgentAttribution()

    // Cookie fallback (KINEO-SOURCE-TRACK-2026-07-06): if the client posted no
    // source fields (e.g. a bare call), recover them from the first-party
    // `kineo_src` cookie the client set on first landing. Survives OAuth.
    if (!signup_utm_source && !signup_utm_medium && !signup_utm_campaign && !signup_referrer) {
      try {
        const raw = req.cookies.get('kineo_src')?.value
        if (raw) {
          const c = JSON.parse(decodeURIComponent(raw)) as {
            utm_source?: string
            utm_medium?: string
            utm_campaign?: string
            referrer?: string
          }
          signup_utm_source = sanitizeAcquisitionUtmSource(clean(c.utm_source, 255))
          signup_utm_medium = clean(c.utm_medium, 255)
          signup_utm_campaign = clean(c.utm_campaign, 255)
          signup_referrer = sanitizeAcquisitionReferrer(clean(c.referrer, 300), req.nextUrl.hostname)
        }
      } catch {
        /* malformed cookie — keep nulls */
      }
    }

    cleanAgentAttribution()

    // KINEO-ATTRIBUTION-SURFACE-2026-08-12 — fallback do cookie de superfície.
    // Independente do `kineo_src` acima (chaves separadas, ver lib/analytics.ts):
    // uma pessoa que chegou do TAAFT tem `kineo_src` preenchido e NÃO entraria
    // no fallback daquele bloco, mas a superfície dela ainda precisa ser lida.
    if (!signup_surface) {
      signup_surface = internalSurfaceLabel(req.cookies.get('kineo_surface')?.value ?? null)
    }

    // KINEO-ORIGEM-IA-LOJAS-1610 — fallback do cookie da estimativa (chave própria, ver lib/analytics.ts).
    if (!signup_source_guess) {
      const cookieGuess = req.cookies.get('kineo_src_guess')?.value ?? null
      signup_source_guess = cookieGuess === AI_ASSISTANT_LIKELY_SOURCE ? cookieGuess : null
    }

    // Country comes from Vercel's edge geo header (already received in prod).
    const signup_country = req.headers.get('x-vercel-ip-country') || null

    // First-touch only: read current values and patch ONLY the columns that are
    // still null AND for which we now have a value. Never overwrite, never null-out.
    const { data: profile } = await supabase
      .from('profiles')
      .select(
        'gclid, utm_source, signup_country, signup_utm_source, signup_utm_medium, signup_utm_campaign, signup_referrer, signup_surface'
      )
      .eq('id', user.id)
      .single()

    const patch: Record<string, string> = {}
    if (!profile?.gclid && gclid) patch.gclid = gclid
    if (!profile?.signup_country && signup_country) patch.signup_country = signup_country
    // KINEO-SOURCE-TRACK-2026-07-06 — Block 3.3: first-touch source columns,
    // only ever filled when still null (a reload/return visit never overwrites).
    // KINEO-ORIGEM-IA-LOJAS-1610 — a ESTIMATIVA 'ai_assistant_likely' é a única coisa que uma origem conhecida pode
    // substituir (atestado > inferência); origem conhecida nunca é sobrescrita.
    const acceptsAgentFirstTouch = !profile?.signup_referrer &&
      (!profile?.signup_utm_campaign || profile.signup_utm_campaign === CHATGPT_BUSINESS_AGENT_CAMPAIGN)
    if (
      (!profile?.signup_utm_source || profile.signup_utm_source === AI_ASSISTANT_LIKELY_SOURCE) &&
      signup_utm_source && signup_utm_source !== AI_ASSISTANT_LIKELY_SOURCE &&
      (signup_utm_source !== CHATGPT_BUSINESS_AGENT_SOURCE || acceptsAgentFirstTouch)
    ) patch.signup_utm_source = signup_utm_source
    const firstSource = patch.signup_utm_source ?? profile?.signup_utm_source
    if (!profile?.utm_source && utm_source &&
        (utm_source !== CHATGPT_BUSINESS_AGENT_SOURCE || firstSource === CHATGPT_BUSINESS_AGENT_SOURCE)) {
      patch.utm_source = utm_source
    }
    if (!profile?.signup_utm_medium && signup_utm_medium) patch.signup_utm_medium = signup_utm_medium
    if (!profile?.signup_utm_campaign && signup_utm_campaign &&
        (signup_utm_campaign !== CHATGPT_BUSINESS_AGENT_CAMPAIGN ||
          firstSource === CHATGPT_BUSINESS_AGENT_SOURCE)) {
      patch.signup_utm_campaign = signup_utm_campaign
    }
    if (!profile?.signup_referrer && signup_referrer) patch.signup_referrer = signup_referrer
    // KINEO-ATTRIBUTION-SURFACE-2026-08-12 — mesma regra de first-touch das
    // demais: só preenche quando ainda está nula, nunca sobrescreve.
    if (!profile?.signup_surface && signup_surface) patch.signup_surface = signup_surface

    // KINEO-GOOGLE-ADS-TESTE-0111 — o cadastro também lê o clique pago (cookie kineo_paid_click, 90 dias), que até aqui só a
    // rota de checkout lia. Fecha dois buracos do teste no Google Search: quem já tinha um primeiro toque SEM utm (referrer
    // orgânico) e agora veio do anúncio não entrava em nenhum grupo gs_*, e quem confirma o e-mail numa aba nova perdia o
    // gclid. Só PREENCHE coluna que continuaria nula; utm conhecido de outro canal nunca é trocado (regra no módulo).
    try {
      const paidFill = signupFillFromPaidClick({
        profile,
        pedido: {
          signup_utm_source: patch.signup_utm_source ?? signup_utm_source,
          signup_utm_medium: patch.signup_utm_medium ?? signup_utm_medium,
          signup_utm_campaign: patch.signup_utm_campaign ?? signup_utm_campaign,
          gclid: patch.gclid ?? gclid,
        },
        click: parsePaidClick(req.cookies.get(PAID_CLICK_COOKIE)?.value, Date.now()),
      })
      for (const [k, v] of Object.entries(paidFill)) if (v) patch[k] = v
    } catch {
      /* clique pago adulterado ou ilegível — segue sem ele */
    }

    // WATERMARK-COOKIE-READER-1012 — `app/free/route.ts` grava o cookie httpOnly
    // `kineo_wm_src=watermark` (90 dias) para sobreviver a ITP/OAuth/revisita, mas
    // até hoje nenhum leitor lia esse cookie no cadastro. Precedência explícita:
    //   1. origem já gravada no perfil (inclusive parcial: medium/campaign) ou no pedido/kineo_src;
    //   2. clique pago válido (`kineo_paid_click`, acima — mídia paga vence fallback orgânico);
    //   3. fallback de marca-d'água (`kineo_wm_src === 'watermark'`, literal fechado, zero PII);
    //   4. estimativa `ai_assistant_likely` (abaixo).
    // Só preenche quando não há origem conhecida nem clique pago válido (zero mistura de canais).
    const hasWatermarkCookie = req.cookies.get('kineo_wm_src')?.value === 'watermark'
    const profileHasKnownOrigin = Boolean(
      (profile?.signup_utm_source && profile.signup_utm_source !== AI_ASSISTANT_LIKELY_SOURCE) ||
      profile?.signup_utm_medium ||
      profile?.signup_utm_campaign ||
      profile?.utm_source ||
      profile?.signup_referrer ||
      profile?.gclid
    )
    const requestHasKnownOrigin = Boolean(
      signup_utm_source || signup_utm_medium || signup_utm_campaign || signup_referrer || utm_source || gclid
    )
    let hasPaidClickOrigin = false
    try {
      hasPaidClickOrigin = Boolean(parsePaidClick(req.cookies.get(PAID_CLICK_COOKIE)?.value, Date.now()))
    } catch {
      hasPaidClickOrigin = false
    }
    if (hasWatermarkCookie && !profileHasKnownOrigin && !requestHasKnownOrigin && !hasPaidClickOrigin) {
      patch.signup_utm_source = 'watermark'
      const firstSource = patch.signup_utm_source ?? profile?.signup_utm_source
    if (!profile?.utm_source && utm_source &&
        (utm_source !== CHATGPT_BUSINESS_AGENT_SOURCE || firstSource === CHATGPT_BUSINESS_AGENT_SOURCE)) {
      patch.utm_source = utm_source
    }
    if (!profile?.signup_utm_medium) patch.signup_utm_medium = 'video'
      if (!profile?.signup_utm_campaign) patch.signup_utm_campaign = 'free_fast'
    }

    // KINEO-ORIGEM-IA-LOJAS-1610 — ESTIMATIVA 'ai_assistant_likely' (pouso sem referrer e sem utm direto numa página de
    // conteúdo; regra em lib/acquisitionSource.ts). Mesma coluna que o painel já lê (`signup_utm_source`), mas SÓ quando
    // não existe NENHUMA origem conhecida — nem no perfil, nem neste pedido, nem gclid. Nunca sobrescreve.
    const sourceGuess = signup_source_guess === AI_ASSISTANT_LIKELY_SOURCE ? signup_source_guess : null
    const noKnownOrigin =
      !profile?.signup_utm_source && !profile?.utm_source && !profile?.signup_referrer && !profile?.gclid &&
      !signup_utm_source && !utm_source && !signup_referrer && !gclid
    if (sourceGuess && noKnownOrigin && !patch.signup_utm_source) patch.signup_utm_source = sourceGuess

    if (Object.keys(patch).length > 0) {
      await supabase.from('profiles').update(patch).eq('id', user.id)
    }

    return NextResponse.json({ ok: true, written: Object.keys(patch) })
  } catch (err) {
    // Swallow everything — attribution failures must never surface to the user
    // or break signup. Log for observability only.
    console.error('[track-signup-source] non-fatal:', err instanceof Error ? err.message : String(err))
    return NextResponse.json({ ok: false, reason: 'error' })
  }
}
