// KINEO-REFUND-CRON-2026-07-27 — o refund sweep sai da carona.
//
// POR QUE ESTA ROTA EXISTE
// ────────────────────────
// `sweepStuckRenderDebits()` e `sweepStaleAnimateClaims()` moravam DENTRO de
// app/api/cron/send-reminders/route.ts. O comentário de lá explicava o motivo:
// "Vercel Hobby silently rejects deploys when cron limits are exceeded" — ou
// seja, a única razão para o refund de crédito viajar de carona num cron de
// e-mail era economizar uma entrada de agendamento num plano que a conta não
// tem mais. **A conta é Pro** (confirmado pelo fundador em 27/07/2026), então o
// contorno venceu.
//
// O que isso conserta, concretamente: enquanto o refund dependia do cron de
// e-mail, qualquer coisa que derrubasse aquela rota — um 500 no topo, uma pausa,
// alguém removendo o agendamento porque "os e-mails estão desligados mesmo" —
// parava de devolver crédito a quem pagou por um render que nunca terminou, em
// silêncio, sem ninguém perceber. Duas responsabilidades sem relação nenhuma
// compartilhavam um ponto único de falha.
//
// ESTA ROTA NÃO ENVIA E-MAIL. Nenhuma das duas funções toca a Resend:
//   lib/credits/refund.ts        → só RPC refund_render_credits + consultas
//   lib/animate/service.ts:170   → só consultas + reconciliação de crédito
// Por isso ela roda independentemente de KINEO_LIFECYCLE_EMAILS_ENABLED: o
// portão de e-mail nunca deveria ter podido bloquear a devolução de dinheiro.

// KINEO-CREDIT-STUCK-2026-08-08 — DE 1×/DIA PARA DE HORA EM HORA
// (vercel.json: `30 9 * * *` → `30 * * * *`).
//
// O PROBLEMA COM O DIÁRIO: um crédito preso às 09h31 só voltava às 09h30 do dia
// seguinte — quase 24h. Numa noite de pico de lançamento isso não é "atraso de
// contabilidade", é a pessoa abrindo o app, vendo o saldo errado, pedindo
// reembolso ou indo embora. E o trial de 40 créditos torna o dano proporcional:
// um Seedance preso (20 cr) é METADE do que a empresa comprou por $347.
//
// POR QUE DE HORA EM HORA E NÃO A CADA 5 MIN: os cutoffs internos das varreduras
// (2h para render comum, 45 min para cinematográfico desde 14/08 — antes 3h,
// encurtado contra a curva de entrega medida: 50 rendes entregues em 30 dias,
// p95 7,4 min e máximo 14,3 min, então 45 min ainda é 3,1x o pior caso já visto)
// já garantem que nada VIVO é tocado — varrer mais rápido que isso não devolve
// nada mais cedo, só gasta. A cadência de hora em hora passou a IMPORTAR mais
// com o corte menor: ela é que define o pior caso real do estorno, agora entre
// 45 e 105 min (era 185–230 min medidos nos 7 renders travados de 11–14/08).
// De hora em hora é o menor intervalo que ainda reduz o pior caso de 24h para
// ~1h acima do cutoff, e é a mesma cadência que send-activation-nudge,
// send-post-nudge e trial-downgrade já rodam sem problema.
//
// CUSTO: 24 execuções/dia em vez de 1. Cada uma faz no máximo 200 + 1000 + 200
// SELECTs e ZERO chamadas a provedor pago quando não há nada a devolver — que é
// o caso na esmagadora maioria das rodadas (hoje, 08/08, a base tem ZERO débitos
// presos). Nenhum e-mail é enviado por esta rota, então não consome cota do
// Resend. Nenhuma tabela nova: as três varreduras já existiam.
//
// IDEMPOTÊNCIA (o que torna a frequência segura): todo o dinheiro volta por
// refund_render_credits — UPDATE condicional `WHERE refunded_at IS NULL
// ... RETURNING` — então N rodadas simultâneas rendem no máximo UM estorno. As
// varreduras também falham FECHADAS: qualquer erro de consulta pula a linha e
// tenta na rodada seguinte (que agora vem em 1h, não em 24h).
//
// :30 foi escolhido por não colidir com nenhum outro cron horário existente
// (:05/:35 winback, :10/:40 video-ready, :15/:45 cap-hit, :40 activation,
// :50 post-nudge, :55 trial-downgrade, :00 autopilot).
import { NextRequest, NextResponse } from 'next/server'
import { sweepAbandonedAdsV2Debits, sweepAbandonedAvatarDebits, sweepAbandonedCinematicDebits, sweepAbandonedEnhanceDebits, sweepAbandonedMediaDebits, sweepStuckRenderDebits } from '@/lib/credits/refund'
import { deliverFinishedEnhances } from '@/lib/enhance/deliver'
import { sweepPublishedAnimateJobs, sweepStaleAnimateClaims } from '@/lib/animate/service'
import { sweepClipJobs } from '@/lib/clips/clipServer'
import { conferirGuiasComPrazo, guiasAdmin } from '@/lib/recreate/guias' // KINEO-GUIA-PRIVADO-2-1411
import { writeServerEvent } from '@/lib/serverEvents' // KINEO-GUIA-PRIVADO-2-1411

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
// As duas varreduras fazem até 200 + 1000 leituras e um RPC por linha elegível.
// 300s é o mesmo teto que send-reminders já usava para carregar as duas.
export const maxDuration = 300

// Padrão correto de autenticação de cron deste repo — falha FECHADA quando a
// env some. Ver AGENTS.md §6.5 e app/api/cron/autopilot-generate/route.ts:78.
function isAuthorized(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) return false
  return req.headers.get('authorization') === `Bearer ${cronSecret}`
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const renders = { scanned: 0, refunded: 0, creditsReturned: 0 }
  const animate = { scanned: 0, refunded: 0, released: 0 }
  // KINEO-CREDIT-INTEGRITY-2026-08-05 — os motores cinematográficos debitam no
  // SUBMIT e só tinham refund AO VIVO (dependente da aba do usuário continuar
  // aberta). Esta terceira varredura fecha o buraco.
  const cinematic = { scanned: 0, delivered: 0, refunded: 0, creditsReturned: 0 }
  // KINEO-ANIMATE-ORFAO-2026-08-15 — a QUARTA varredura, pelo mesmo motivo que
  // criou a terceira, e para o motor que ficou de fora dela. `animate` acima só
  // alcança o débito cujo job NUNCA foi publicado no provedor; depois de
  // publicado, o único ator do sistema capaz de estornar era
  // /api/avatar-status — ou seja, a aba do cliente continuar aberta.
  // Medido em produção hoje: 14 jobs publicados · 4 pessoas · 70 créditos ·
  // 14 de 14 com refunded_at NULL · 0 contas internas. E como não existia
  // NENHUM evento terminal de Animate, "14 clientes felizes" e "70 créditos
  // presos" deixavam rastro idêntico. Esta varredura pergunta ao provedor e
  // grava `animate_job_settled` nos DOIS desfechos, então o próximo relatório
  // consegue separar os dois casos.
  const animatePublished = { scanned: 0, delivered: 0, refunded: 0, creditsReturned: 0, ambiguous: 0 }
  const errors: string[] = []

  // As varreduras são independentes: uma falhar não pode impedir a outra
  // de devolver crédito.
  try {
    Object.assign(renders, await sweepStuckRenderDebits())
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    errors.push(`stuck_render: ${msg}`)
    console.error('[cron/refund-sweep] stuck-render sweep failed:', msg)
  }

  try {
    Object.assign(animate, await sweepStaleAnimateClaims())
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    errors.push(`stale_animate: ${msg}`)
    console.error('[cron/refund-sweep] stale-animate sweep failed:', msg)
  }

  try {
    Object.assign(cinematic, await sweepAbandonedCinematicDebits())
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    errors.push(`abandoned_cinematic: ${msg}`)
    console.error('[cron/refund-sweep] abandoned-cinematic sweep failed:', msg)
  }

  try {
    Object.assign(animatePublished, await sweepPublishedAnimateJobs())
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    errors.push(`published_animate: ${msg}`)
    console.error('[cron/refund-sweep] published-animate sweep failed:', msg)
  }

  // KINEO-AVATAR-SWEEP-2026-08-28 — o quinto produto entra na rede de
  // estorno. Antes disto, avatar-% era o ÚNICO débito sem varredura: quem
  // fechava a aba num avatar falho perdia 70-110cr sem volta (o aviso estava
  // em docs/GATES-ABERTOS.md:1932 desde 05/08).
  const avatar = { scanned: 0, refunded: 0, creditsReturned: 0, ambiguous: 0 }
  try {
    Object.assign(avatar, await sweepAbandonedAvatarDebits())
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    errors.push(`abandoned_avatar: ${msg}`)
    console.error('[cron/refund-sweep] abandoned-avatar sweep failed:', msg)
  }

  // KINEO-ADS-V2-2026-09-28 — o anúncio v2 debita no início (adsv2-/adsv2redo-) e fica fora da varredura genérica;
  // esta é a rede dele, guiada por ads_v2_orders (pedido failed/cancelled ou parado > 2 h sem entrega → estorno).
  const adsV2: { scanned: number; refunded: number; creditsReturned: number; stalledFailed: number; ambiguous: number; truncado: boolean; semPedido: number | null } = { scanned: 0, refunded: 0, creditsReturned: 0, stalledFailed: 0, ambiguous: 0, truncado: false, semPedido: null } // KINEO-ADSV2-SEM-PEDIDO-1411 — + truncado e semPedido (null = não contou)
  try {
    Object.assign(adsV2, await sweepAbandonedAdsV2Debits())
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    errors.push(`abandoned_ads_v2: ${msg}`)
    console.error('[cron/refund-sweep] abandoned-ads-v2 sweep failed:', msg)
  }
  console.log('[cron/refund-sweep] ads_v2', JSON.stringify(adsV2))

  // KINEO-CLIPES-2026-09-29 — o clipe avulso (/clips) debita no pedido (clips-<uuid>) e fica fora da varredura genérica
  // (clipe entregue não tem linha em `videos`). Esta é a rede dele: pergunta à fal, persiste o que ficou pronto, estorna
  // falha terminal, envio perdido (>10 min sem request_id) e prazo vencido (>6 h). Mesma função da rota de status.
  const clips = { scanned: 0, delivered: 0, refunded: 0, creditsReturned: 0, waiting: 0 }
  try {
    Object.assign(clips, await sweepClipJobs())
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    errors.push(`clips: ${msg}`)
    console.error('[cron/refund-sweep] clips sweep failed:', msg)
  }
  console.log('[cron/refund-sweep] clips', JSON.stringify(clips))

  // KINEO-ESTORNO-INDEVIDO-2026-09-29 — imagem/áudio (image-/imgedit-/audio-) e enhance (enhance-/enhance4k-) saíram
  // da varredura genérica, que os estornava SEMPRE (prova errada: linha em `videos`). Cada um é julgado pela prova do
  // próprio produto: linha em images/audios até 3 min após o débito; videos.enhanced_url. Ver lib/credits/sweepScope.ts.
  const media = { scanned: 0, delivered: 0, refunded: 0, creditsReturned: 0 }
  try {
    Object.assign(media, await sweepAbandonedMediaDebits())
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    errors.push(`abandoned_media: ${msg}`)
    console.error('[cron/refund-sweep] abandoned-media sweep failed:', msg)
  }
  // LIMITES-2812 — primeiro entrega o HD que ficou pronto com a aba fechada; depois devolve o que não tem vídeo.
  try {
    await deliverFinishedEnhances()
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    errors.push(`enhance_delivery: ${msg}`)
    console.error('[cron/refund-sweep] enhance delivery failed:', msg)
  }
  const enhance = { scanned: 0, delivered: 0, noVideoRow: 0, refunded: 0, creditsReturned: 0 }
  try {
    Object.assign(enhance, await sweepAbandonedEnhanceDebits())
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    errors.push(`abandoned_enhance: ${msg}`)
    console.error('[cron/refund-sweep] abandoned-enhance sweep failed:', msg)
  }
  console.log('[cron/refund-sweep] media', JSON.stringify(media), 'enhance', JSON.stringify(enhance))
  // KINEO-GUIA-PRIVADO-2-1411 [revisor da CEO 14/11, item 1] — a conferência dos guias do Recreate (bucket privado) por ÚLTIMO, com prazo: um storage pendurado nunca empurra
  // as varreduras de estorno (clipes, mídia, enhance) para o teto da função. Antes ela morava dentro de sweepClipJobs, antes de mídia e enhance.
  const guias = { presentes: 0, copiados: 0, faltando: [] as string[], estourou: false }
  try {
    const admin = guiasAdmin()
    if (admin) Object.assign(guias, await conferirGuiasComPrazo(admin, async (nome, metadata) => { await writeServerEvent({ name: nome, path: '/api/cron/refund-sweep', metadata }) }))
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    errors.push(`recreate_guias: ${msg}`)
    console.error('[cron/refund-sweep] recreate guides check failed:', msg)
  }
  console.log('[cron/refund-sweep]', JSON.stringify({ renders, animate, cinematic, animatePublished, avatar, errors }))

  try {
    const admin = guiasAdmin()
    if (admin) {
      const { scanPairs, retryCancellations } = await import('@/lib/payments/paypalConflict0101')
      const { reconcilePaypalGrants } = await import('@/lib/payments/paypal')
      for (const task of [retryCancellations, reconcilePaypalGrants, scanPairs]) {
        try { await task(admin) } catch { errors.push('paypal_reconciliation_failed') }
      }
    }
  } catch {
    errors.push('paypal_pair_scan_failed')
  }

  // 200 mesmo com erro parcial: as três varreduras são idempotentes e rodam de
  // novo na hora seguinte. Um 5xx aqui só produziria ruído sem ação possível.
  return NextResponse.json({ ok: errors.length === 0, renders, animate, cinematic, animatePublished, adsV2, clips, media, enhance, guias, errors })
}
