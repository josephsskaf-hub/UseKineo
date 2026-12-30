// KINEO-REGIAO-PAGA-1011 [fundador 10/11: "3 ações para a gente conseguir vender mais… ações sem dinheiro"]
// A faixa "seu filme + Starter" para quem chega da prévia grátis (regras e porquê em lib/growth/regiaoPaga1011.ts).
//   GET ?surface=pricing|preview_limit → { show, scenes, idea, script, language, price, films, qa } + evento de servidor
//                                       region_preview_pricing_shown (só quando show).
//   GET ?go=1&surface=…                → evento region_preview_pricing_clicked e 303 para o checkout de sempre do Starter mensal.
// Modos (regiaoPagaMode): 'real' = conta de região elegível · 'qa' = SÓ a allowlist exata da casa (conferência: a própria
// última prévia, ou a amostra marcada "QA sample") · 'hide' = o resto. SÓ LEITURA do banco. Nenhum fornecedor, nenhum
// débito, nenhum preço novo.
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js' // KINEO-REGIAO-FILME-199-1011
import { createClient } from '@/lib/supabase/server'
import { CONTA_SEM_LEITURA } from '@/lib/growth/checkoutConta2612'
import { editorAttemptId, editorParam } from '@/lib/create/editorAttempt'
import { writeServerEvent } from '@/lib/serverEvents'
import { releaseVisible } from '@/lib/recreate/access'
import { PREVIA_CENAS_PUBLIC, PREVIA_EVENTS, previaEligible, previaIdentityFields, type PreviaProfile } from '@/lib/scenePreview'
import { STARTER_MO } from '@/lib/marketingPrice'
import { formatCheckoutMoney, getTierPrice } from '@/lib/checkoutPricing'
import { MONTHLY_FIRST_MONTH_3H_LIVE, monthlyFirstMonthMinor, monthlyFirstMonthWindow } from '@/lib/billing/monthlyFirstMonthOffer'
import { firstMonthAlreadyUsed } from '@/lib/billing/monthlyFirstMonthUsed'
import { STARTER_CREDITS, SEEDANCE_SHORT_FILM_CREDITS } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import {
  REGIAO_PAGA_1011_RELEASE,
  REGIAO_PAGA_CAMPAIGN,
  REGIAO_PAGA_CHECKOUT_HREF,
  REGIAO_PAGA_EVENTS,
  REGIAO_PAGA_QA_SAMPLE,
  REGIAO_PAGA_STRIP_API,
  regiaoPagaFilms,
  regiaoPagaMode,
  regiaoPagaScenes,
  regiaoPagaShow,
  regiaoPagaSurface,
} from '@/lib/growth/regiaoPaga1011'
// KINEO-REGIAO-FILME-199-1011 [fundador 10/11: "1.99 1 filme!"] — a oferta do filme avulso de 15 s dentro desta faixa
// (só surface 'pricing'). Interruptor 'off' = nenhuma leitura a mais, nenhum campo a mais: a resposta de sempre.
import { REGIAO_FILME_199_CHECKOUT_HREF, REGIAO_FILME_199_EVENTS, REGIAO_FILME_199_RELEASE, REGIAO_FILME_199_CAMPAIGN, REGIAO_FILME_199_CANCEL_PATH, regiaoFilme199Eligible, regiaoFilme199Mode, type RegiaoFilme199Mode, type RegiaoFilme199Offer, type RegiaoFilme199Profile } from '@/lib/growth/regiaoFilme199'
import { REGIAO_FILME_199_SECONDS, regiaoFilme199Credits, regiaoFilme199PriceLabel } from '@/lib/checkoutPricing'
import { lerProvaRegiaoFilme199 } from '@/lib/stripe/regiaoFilme199Checkout' // KINEO-REGIAO-FILME-199-TRAVA-1111 — a prova de servidor, a MESMA do checkout

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

const NO_STORE = { 'Cache-Control': 'no-store' }
const HIDE = () => NextResponse.json({ show: false }, { headers: NO_STORE })

type AdminDb = SupabaseClient
/** KINEO-REGIAO-FILME-199-1011 — quem vê a oferta do filme avulso: país do PERFIL (signup_country → last_country), has_paid
 *  comprovado e nenhuma compra anterior do SKU (evento de servidor). Qualquer leitura que falha = não elegível. */
async function film199ModeFor(db: AdminDb, userId: string, house: boolean): Promise<RegiaoFilme199Mode> {
  if (REGIAO_FILME_199_RELEASE === 'off') return 'hide'
  const { data: row, error } = await db.from('profiles').select('trial_status, has_paid, plan, signup_country, last_country').eq('id', userId).maybeSingle()
  const prova = await lerProvaRegiaoFilme199(db, userId) // KINEO-REGIAO-FILME-199-TRAVA-1111 — o perfil sozinho é editável pelo navegador
  const eligible = !error && regiaoFilme199Eligible(row as RegiaoFilme199Profile | null, prova)
  return regiaoFilme199Mode({ release: REGIAO_FILME_199_RELEASE, house, eligible })
}

export async function GET(req: NextRequest) {
  const go = req.nextUrl.searchParams.get('go') === '1'
  const surface = regiaoPagaSurface(req.nextUrl.searchParams.get('surface'))
  // SEM-TELA-NO-MEIO-2812 — o botão pede só o endereço e abre o pagamento num toque, como os planos; o link puro continua levando.
  const segue = (href: string) => req.nextUrl.searchParams.get('respond') === 'json'
    ? NextResponse.json({ url: href }, { headers: NO_STORE })
    : NextResponse.redirect(new URL(href, req.url), 303)
  const { data: { user } } = await createClient().auth.getUser()
  const back = (error?: string) => {
    const target = new URL('/pricing', req.url)
    if (REGIAO_PAGA_1011_RELEASE !== 'off') {
      const id = previaIdentityFields(req.nextUrl.searchParams.get('preview')).previewId
      target.searchParams.set('from', 'scene_preview')
      if (id) target.searchParams.set('preview', id)
      if (!user) {
        const login = new URL('/login?reason=checkout', req.url)
        login.searchParams.set('redirect', target.pathname + target.search)
        return segue(login.pathname + login.search)
      }
      if (error) target.searchParams.set('checkout_error', error)
    }
    return segue(target.pathname + target.search)
  }
  if (!user || REGIAO_PAGA_1011_RELEASE === 'off') return go ? back() : HIDE()

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return go ? back(CONTA_SEM_LEITURA) : HIDE()
  const db = createAdminClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: profile, error: profileError } = await db.from('profiles').select('trial_status, has_paid, plan, video_credits').eq('id', user.id).maybeSingle()
  if (profileError || !profile) return go ? back(CONTA_SEM_LEITURA) : HIDE()
  const eligible = previaEligible(profile as PreviaProfile | null)
  // A casa = a allowlist EXATA, sempre com 'internal' — nunca com o valor do interruptor.
  const house = releaseVisible(user.email, 'internal')
  const mode = regiaoPagaMode({ release: REGIAO_PAGA_1011_RELEASE, house, eligible, previaPublic: PREVIA_CENAS_PUBLIC })
  if (mode === 'hide') return go ? back() : HIDE()
  const qa = mode === 'qa'

  // KINEO-REGIAO-FILME-199-1011 — o clique no filme avulso (offer=film199): re-decide no servidor; conferência da
  // casa grava o clique marcado qa e volta à faixa (nunca cobra); cliente elegível segue ao checkout do SKU (que decide de novo).
  if (go && surface === 'pricing' && req.nextUrl.searchParams.get('offer') === 'film199') {
    const film199 = await film199ModeFor(db, user.id, house)
    if (film199 === 'hide') return back()
    await writeServerEvent({ name: REGIAO_FILME_199_EVENTS.clicked, userId: user.id, path: REGIAO_PAGA_STRIP_API, metadata: { campaign: REGIAO_FILME_199_CAMPAIGN, surface, qa: film199 === 'qa' }, sessionId: `regiao199:${user.id}`, dedupeMinutes: 1 })
    return segue(film199 === 'qa' ? REGIAO_FILME_199_CANCEL_PATH : REGIAO_FILME_199_CHECKOUT_HREF)
  }

  if (go) {
    await writeServerEvent({ name: REGIAO_PAGA_EVENTS.clicked, userId: user.id, path: REGIAO_PAGA_STRIP_API, metadata: { campaign: REGIAO_PAGA_CAMPAIGN, tier: 'starter', surface, qa }, sessionId: `regiao:${user.id}`, dedupeMinutes: 1 })
    const attempt = editorAttemptId(req.nextUrl.searchParams)
    if (attempt) return segue(REGIAO_PAGA_CHECKOUT_HREF + '&' + editorParam + '=' + attempt)
    return segue(REGIAO_PAGA_CHECKOUT_HREF)
  }

  const selected = req.nextUrl.searchParams.get('preview')
  if (selected !== null && !previaIdentityFields(selected).previewId) return HIDE()
  const history = db.from('events').select('metadata').eq('user_id', user.id).eq('name', PREVIA_EVENTS.shown)
  const { data: rows } = await (selected ? history.eq('metadata->>reservation', selected) : history).order('created_at', { ascending: false }).limit(1)
  const meta = (rows?.[0] as { metadata?: { scenes?: unknown; idea?: unknown; script?: unknown; language?: unknown; reservation?: unknown } } | undefined)?.metadata ?? null
  const own = regiaoPagaScenes(meta?.scenes, url)
  const sample = qa && own.length === 0
  const scenes = sample ? REGIAO_PAGA_QA_SAMPLE.scenes : own
  if (mode === 'real' && !regiaoPagaShow({ visible: true, eligible, scenes })) return HIDE()
  if (scenes.length === 0) return HIDE()

  const films = regiaoPagaFilms(STARTER_CREDITS, SEEDANCE_SHORT_FILM_CREDITS)
  await writeServerEvent({ name: REGIAO_PAGA_EVENTS.shown, userId: user.id, path: REGIAO_PAGA_STRIP_API, metadata: { campaign: REGIAO_PAGA_CAMPAIGN, scenes: scenes.length, films, surface, qa, sample } })
  // KINEO-REGIAO-FILME-199-1011 — a oferta só entra na faixa do /pricing; preço e créditos da fonte única (lib/checkoutPricing).
  const film199Mode: RegiaoFilme199Mode = surface === 'pricing' ? await film199ModeFor(db, user.id, house) : 'hide'
  const film199: RegiaoFilme199Offer | null = film199Mode === 'hide' ? null : { price: regiaoFilme199PriceLabel(), credits: regiaoFilme199Credits(), seconds: REGIAO_FILME_199_SECONDS, go: `${REGIAO_PAGA_STRIP_API}?go=1&surface=pricing&offer=film199`, qa: film199Mode === 'qa', balance: typeof (profile as { video_credits?: unknown } | null)?.video_credits === 'number' ? (profile as { video_credits: number }).video_credits : null }
  if (film199) await writeServerEvent({ name: REGIAO_FILME_199_EVENTS.shown, userId: user.id, path: REGIAO_PAGA_STRIP_API, metadata: { campaign: REGIAO_FILME_199_CAMPAIGN, surface, qa: film199.qa, credits: film199.credits, price: film199.price } })
  const { previewId } = previaIdentityFields(sample ? null : meta?.reservation)
  // JANEIRO 2027 — o botão abre o Starter mensal direto: com a oferta aberta para esta conta, a faixa diz o que ele cobra hoje. Mesma régua do checkout.
  const mes = monthlyFirstMonthWindow({ live: MONTHLY_FIRST_MONTH_3H_LIVE, signedIn: true, accountCreatedAt: user.created_at, hasPaid: (profile as { has_paid?: boolean | null }).has_paid ?? null, nowMs: Date.now() })
  const firstMonth = mes?.campaign === 'january' && !(await firstMonthAlreadyUsed(db, user.id)) ? formatCheckoutMoney('usd', monthlyFirstMonthMinor(getTierPrice('starter', 'usd'), mes.percentOff)) : null
  return NextResponse.json({
    ...(film199 ? { film199 } : {}),
    ...(previewId ? { previewId } : {}),
    show: true,
    ownerId: user.id,
    qa,
    scenes,
    idea: sample ? REGIAO_PAGA_QA_SAMPLE.idea : typeof meta?.idea === 'string' ? meta.idea.slice(0, 140) : '',
    // O roteiro volta para o navegador guardar a retomada (a mesma chave da prévia) — nunca na amostra.
    script: !sample && typeof meta?.script === 'string' ? meta.script.slice(0, 5000) : '',
    language: !sample && typeof meta?.language === 'string' ? meta.language.slice(0, 5) : 'en',
    price: STARTER_MO,
    ...(firstMonth ? { firstMonth } : {}),
    films,
    go: `${REGIAO_PAGA_STRIP_API}?go=1&surface=${surface}${previewId ? '&preview=' + previewId : ''}`,
  }, { headers: NO_STORE })
}
