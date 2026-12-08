import { readAll } from '@/lib/supabase/readAll'
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { emailFooterHtml, emailFooterText, unsubscribeHeaders } from '@/lib/emailSuppression'
import { packPriceLabel, PACK_CREDITS } from '@/lib/checkoutPricing'
import { readBlockedUserIds } from '@/lib/admin/filmNotesRead'

// ═══ KINEO-AVULSO-PARA-QUEM-RECUSOU-2026-08-21 ═════════════════════════════
//
// A LISTA: quem chegou no CHECKOUT nos últimos 7 dias, viu o preço e não
// comprou. Medido hoje: 11 pessoas em 72h, duas delas tentaram DUAS vezes, e
// quase todas ainda têm crédito parado na conta. É a lista com a intenção mais
// provada que existe neste banco — não é gente que "talvez se interesse", é
// gente que abriu a carteira e fechou.
//
// POR QUE ISTO NÃO É O CREATOR20 DE NOVO:
// O CREATOR20 mandou 20% de desconto para 34 pessoas frias e deu ZERO — 2
// visitas, 0 vídeos, 0 checkouts, 0 vendas. A lição não foi "e-mail não
// funciona"; foi que DESCONTO não responde a objeção de COMPROMISSO. Quem não
// quis assinar não estava dizendo "$15 é caro", estava dizendo "não sei se vou
// usar isso todo mês".
//
// Aqui a oferta é OUTRO PRODUTO, não outro preço: $4.90, uma vez, sem
// assinatura, e o vídeo que a pessoa JÁ FEZ sai limpo. Isso responde
// exatamente a objeção que ela teve. E o produto não existia quando ela
// desistiu — então não é insistir, é trazer novidade real.
//
// E POR QUE ISSO AJUDA A VENDER ASSINATURA, não atrapalha: quem paga uma vez
// vira cliente com cartão registrado, e cliente que já pagou converte para
// recorrente muito melhor do que quem nunca pagou nada. O $4.90 é a porta,
// não o teto.
//
// ⚠ COMO ISTO É DISPARADO SEM NINGUÉM DIGITAR SEGREDO: o cron da Vercel chama
// esta rota com o CRON_SECRET que a própria plataforma injeta. Mas ela só
// ENVIA se existir a linha de armação no banco (ver ARM_EVENT) — que é
// gravada pelo service_role depois do fundador aprovar. Sem a armação, toda
// passada é DRY-RUN e não sai um único e-mail. Segredo nunca circula, e o
// fundador continua sendo quem dá o ok.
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
export const maxDuration = 60

// ⚠️ KINEO-REENVIO-8X-2026-08-21 — ESTA CAMPANHA ESTÁ DESARMADA NO CRON.
// Em vercel.json o `?confirm=SEND` foi REMOVIDO da URL e a cadência caiu de
// */20 para diária (0 15 * * *). Sem `confirm=SEND` a rota roda em DRY_RUN:
// continua relatando quem seria elegível e não manda um único e-mail.
//
// (O comentário morava no próprio vercel.json e QUEBROU O DEPLOY: o schema de
// `crons` da Vercel recusa qualquer propriedade além de `path` e `schedule` —
// "Invalid vercel.json - crons[26] should NOT have additional property".
// Pior ainda, o build falhado deixou o cron ANTIGO vivo em produção por mais
// uma rodada. Lição: arquivo de configuração validado por schema não é lugar
// de documentação; a documentação mora no código que ele aponta — aqui.)
//
// PARA REARMAR, depois de validar o conserto da deduplicação em DRY_RUN:
//   1. repor `?confirm=SEND` no path em vercel.json
//   2. gravar a linha `campaign_armed_oneoff_unlock` (as duas chaves)
//   3. conferir na primeira rodada que `skipped_already_sent` > 0
const STAMP = 'oneoff_unlock_emailed'
/** A linha que ARMA o disparo. Sem ela, a rota só relata. */
const ARM_EVENT = 'campaign_armed_oneoff_unlock'
const MAX_PER_RUN = 25
const APP = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.usekineo.com'

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  return req.headers.get('authorization') === `Bearer ${secret}`
}

function isInternalOrJunk(email: string): boolean {
  const e = email.toLowerCase()
  return (
    e.startsWith('josephsskaf') || e.startsWith('josephskaf') ||
    e.endsWith('@shortsforgeai.com') || e.startsWith('test') ||
    e.includes('mailinator') || e.startsWith('smoketest')
  )
}

function buildEmail(userId: string, credits: number, videos: number) {
  const preco = packPriceLabel()
  // Vai direto para o checkout do pacote avulso. `return=wm` faz a volta cair
  // no /generate com o unlock, que é o comportamento verificado do SKU.
  const url = `${APP}/api/stripe/checkout?pack=starter&return=wm&utm_source=lifecycle&utm_medium=email&utm_campaign=oneoff_unlock`
  const verVideos = `${APP}/history?utm_source=lifecycle&utm_medium=email&utm_campaign=oneoff_unlock`

  const text = `Hey,

You looked at Kineo's plans and decided not to subscribe. That is fair — a monthly plan is a commitment, and you had made ${videos === 1 ? 'one video' : `${videos} videos`}, not a habit yet.

So here is something that did not exist when you looked: you can now pay for ONE video instead of a month.

${preco}, one time, no subscription. Your video gets rebuilt without the watermark and you keep ${PACK_CREDITS.starter} credits on top.

Buy just this one: ${url}

Your videos are still here: ${verVideos}
${credits > 0 ? `You also still have ${credits} credits sitting in the account.` : ''}

If a monthly plan makes more sense later, it will be there. No pressure either way.

Joseph
usekineo.com`

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111;line-height:1.6;max-width:480px;">
  <p>Hey,</p>
  <p>You looked at Kineo's plans and decided not to subscribe. That is fair — a monthly plan is a commitment, and you had made ${videos === 1 ? 'one video' : `${videos} videos`}, not a habit yet.</p>
  <p><strong>So here is something that did not exist when you looked:</strong> you can now pay for ONE video instead of a month.</p>
  <p><strong>${preco}, one time, no subscription.</strong> Your video gets rebuilt without the watermark and you keep ${PACK_CREDITS.starter} credits on top.</p>
  <p style="margin:24px 0"><a href="${url}" style="display:inline-block;background:#2997ff;color:#fff;text-decoration:none;font-weight:bold;font-size:15px;padding:12px 26px;border-radius:10px;">Buy just this one video — ${preco} →</a></p>
  <p style="font-size:13px;color:#555">Your videos are still <a href="${verVideos}" style="color:#2997ff">right here</a>.${credits > 0 ? ` You also still have <strong>${credits} credits</strong> in the account.` : ''}</p>
  <p>If a monthly plan makes more sense later, it will be there. No pressure either way.</p>
  <p style="margin:0 0 2px">Joseph</p>
  <p style="margin:0"><a href="https://www.usekineo.com" style="color:#2997ff">usekineo.com</a></p>
</div>${emailFooterHtml(userId)}`

  return { text: `${text}${emailFooterText(userId)}`, html }
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const resendKey = process.env.RESEND_API_KEY
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const svc = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!resendKey || !url || !svc) return NextResponse.json({ error: 'env missing' }, { status: 503 })

  const admin = createAdminClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } })

  // Quem viu o preço nos últimos 7 dias. Janela curta de propósito: "você
  // olhou e não assinou" só tem sentido enquanto a memória é fresca.
  const { data: checkouts } = await admin
    .from('events')
    .select('user_id')
    .eq('name', 'checkout_started')
    .gte('created_at', new Date(Date.now() - 7 * 24 * 3600_000).toISOString())
    .limit(500)

  const ids = [...new Set((checkouts ?? []).map((c) => c.user_id as string).filter(Boolean))]
  if (ids.length === 0) return NextResponse.json({ mode: 'DRY_RUN', eligible: 0, note: 'ninguem no checkout em 7d' })

  const [{ data: profs }, { data: stamps, error: stampsErro }, { data: vids }] = await Promise.all([
    readAll(() => admin.from('profiles').select('id, email, email_opted_out, video_credits, is_pro').in('id', ids), { route: '/api/cron/send-oneoff-unlock', table: 'profiles' }),
    // ⚠️ SEM `.in('user_id', ids)` — E ISSO É A CORREÇÃO, NÃO UM DESCUIDO.
    // Ver KINEO-REENVIO-8X abaixo: com centenas de UUIDs, o `.in()` monta uma
    // query string gigante e o PostgREST devolve ERRO em vez de linhas. Como o
    // código antigo lia só `data` e ignorava `error`, `stamps` vinha null, o
    // Set de deduplicação nascia VAZIO, e a campanha reenviava para todo mundo
    // a cada passada. Ler a tabela inteira do carimbo é barato (uma campanha
    // tem centenas de linhas, não milhões) e não tem limite de URL.
    readAll(() => admin.from('events').select('user_id').eq('name', STAMP), { route: '/api/cron/send-oneoff-unlock', table: 'events' }),
    readAll(() => admin.from('videos').select('user_id').eq('status', 'completed').in('user_id', ids), { route: '/api/cron/send-oneoff-unlock', table: 'videos' }),
  ])

  // ═══ KINEO-REENVIO-8X-2026-08-21 — FAIL-CLOSED NA DEDUPLICAÇÃO ═══════════
  // O QUE ACONTECEU, medido no `events` de hoje: 29 pessoas receberam ESTE
  // e-mail 8 VEZES, entre 16:40 e 19:00, uma a cada 20 minutos — exatamente a
  // cadência do cron. 204 disparos onde deviam ter saído 29.
  //
  // A trava de deduplicação EXISTIA (o `jaRecebeu` logo abaixo) e mesmo assim
  // não segurou, porque ela FALHAVA ABERTO: quando a consulta dos carimbos não
  // devolvia nada — por erro, não por ausência — o conjunto de "quem já
  // recebeu" ficava vazio, e um conjunto vazio significa, para o laço abaixo,
  // "ninguém recebeu ainda, manda para todos". O pior desenho possível: o
  // modo de falha da trava é o comportamento que ela existe para impedir.
  //
  // A LIÇÃO, que vale para toda rota que manda e-mail para cliente de verdade:
  // NÃO EXISTE `?? []` INOCENTE NUMA GUARDA. `(stamps ?? [])` lê como
  // "cuidado, pode vir vazio" e na prática significa "se der erro, ignore a
  // guarda". Toda consulta que decide SE MANDA precisa distinguir os três
  // casos — deu certo e veio vazio · deu certo e veio cheio · DEU ERRO — e o
  // terceiro tem que abortar. É o mesmo padrão do `entitlementsResolved` no
  // TrialDowngradeModal: veredito não resolvido não vira ação.
  //
  // E o dano aqui não é abstrato: os 29 são os leads MAIS QUENTES do banco
  // (viram preço, fizeram vídeo, não assinaram). Oito e-mails iguais em duas
  // horas não só não vendem — treinam o provedor a mandar TODO e-mail nosso
  // para spam, inclusive os de entrega ("seu vídeo está pronto").
  if (stampsErro) {
    console.error('[oneoff-unlock] ABORTADO — nao consegui ler os carimbos:', stampsErro.message)
    return NextResponse.json(
      { mode: 'ABORTED', reason: 'dedupe_unreadable', detail: stampsErro.message },
      { status: 503 },
    )
  }
    // Leitura completa pelo readAll; qualquer falha de página aborta o envio.
  const jaRecebeu = new Set((stamps ?? []).map((s) => s.user_id as string))
  const contagem = new Map<string, number>()
  for (const v of vids ?? []) {
    const u = v.user_id as string
    contagem.set(u, (contagem.get(u) ?? 0) + 1)
  }

  const blockedUsers = await readBlockedUserIds(admin, ids)
  const alvos: Array<{ id: string; email: string; credits: number; videos: number }> = []
  for (const p of profs ?? []) {
    const id = p.id as string
    if (jaRecebeu.has(id) || blockedUsers.has(id)) continue
    // Quem JÁ assinou não recebe: seria oferecer um avulso a quem já tem tudo.
    if (p.is_pro === true) continue
    const email = (p.email ?? '') as string
    if (!email || p.email_opted_out || isInternalOrJunk(email)) continue
    const nVideos = contagem.get(id) ?? 0
    // Sem vídeo feito não há o que desbloquear — a oferta seria sem sentido e a
    // frase "seu vídeo sai limpo" viraria mentira.
    if (nVideos === 0) continue
    alvos.push({ id, email, credits: (p.video_credits as number) ?? 0, videos: nVideos })
  }

  // A ARMAÇÃO. `confirm=SEND` na URL NÃO basta: exige também a linha no banco,
  // gravada só depois da aprovação do fundador. Duas chaves para uma porta que
  // manda e-mail para cliente de verdade.
  const { data: armado } = await admin
    .from('events')
    .select('id')
    .eq('name', ARM_EVENT)
    .gte('created_at', new Date(Date.now() - 24 * 3600_000).toISOString())
    .limit(1)
  const podeEnviar = req.nextUrl.searchParams.get('confirm') === 'SEND' && (armado?.length ?? 0) > 0

  if (!podeEnviar) {
    return NextResponse.json({
      mode: 'DRY_RUN',
      cohort: 'viu o preco em 7d · nunca assinou · tem pelo menos 1 video · nunca recebeu esta campanha',
      eligible: alvos.length,
      armed: (armado?.length ?? 0) > 0,
      sample: alvos.slice(0, 20).map((a) => `${a.email} (${a.videos} video(s) · ${a.credits}cr)`),
      hint: 'precisa de confirm=SEND E da linha de armacao no banco',
    })
  }

  let sent = 0
  const results: Array<{ email: string; outcome: string }> = []
  for (const a of alvos.slice(0, MAX_PER_RUN)) {
    const { text, html } = buildEmail(a.id, a.credits, a.videos)
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'Joseph at Kineo <joseph@usekineo.com>',
          to: [a.email],
          reply_to: 'joseph@usekineo.com',
          subject: `Pay for one video instead of a month (${packPriceLabel()})`,
          text,
          html,
          headers: unsubscribeHeaders(a.id),
        }),
      })
      if (res.ok) {
        await admin.from('events').insert({
          user_id: a.id,
          name: STAMP,
          metadata: { credits: a.credits, videos: a.videos },
        })
        sent++
        results.push({ email: a.email, outcome: 'sent' })
      } else results.push({ email: a.email, outcome: `failed_${res.status}` })
    } catch {
      results.push({ email: a.email, outcome: 'threw' })
    }
    await new Promise((r) => setTimeout(r, 500))
  }

  console.log(`[oneoff-unlock] sent=${sent} of ${alvos.length}`)
  return NextResponse.json({ mode: 'SENT', sent, eligible: alvos.length, results })
}
