import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
// KINEO-S25-CARD-2026-09-01 — a flag `internal` existe para o /studio poder
// mostrar o card do Seedance 2.5 SO para contas da casa enquanto o motor
// esta no periodo de canario (o gate de verdade continua no servidor).
import { s25Visible, avatarVisible, resolveKineo1Flag, seedance15sVisible } from '@/lib/engineLaunchAccess'
import { h3maxVisible } from '@/lib/engineLaunchAccess' // KINEO-H3MAX-2026-10-13
import { duracoesCurtasVisible } from '@/lib/engineLaunchAccess' // KINEO-DURACOES-CURTAS-2026-09-29
import { estrelaVisible } from '@/lib/engineLaunchAccess' // KINEO-ESTRELA-DO-FILME-2026-09-29
import { bichoFalaLigado2412 } from '@/lib/cinematic/bichoFala2412' // KINEO-BICHO-FALA-2412
import { readKineo1Access } from '@/lib/kineo1Access'
import { s25LiberadoNaTela } from '@/lib/s25Access' // KINEO-S25-ABRE-2026-10-06
import { camposDoApp } from '@/lib/payments/apple/telaDoApp' // KINEO-COMPRA-APPLE-2712
import { isActivePartner } from '@/lib/partnerAccess' // KINEO-PARCEIRO-ABRE-TUDO-2026-10-09

// KINEO-CABE-2026-08-21 — saldo do usuário logado, para a tela poder dizer a
// verdade ANTES do clique. Existe porque o /studio oferecia motores que o
// saldo não cobre (Kling 3 = 150cr contra os 80 do trial) e só negava na
// última porta, depois de a pessoa ter escrito a ideia.
// Leitura pura, escopada pela sessão: nunca aceita id de terceiro.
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

export async function GET(req: Request) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ credits: null }, { status: 401 })
  const { data } = await supabase
    .from('profiles')
    .select('video_credits, plan, has_paid')
    .eq('id', user.id)
    .maybeSingle()
  // KINEO-STUDIO-TILE-ADS-2026-09-27 — `plan` cru (profiles.plan, minúsculo) para o tile "Business ad" do /studio decidir
  // com o MESMO predicado do servidor (lib/ads/access.ts ADS_SUBSCRIBER_PLANS). O /api/me/plan não serve: ele achata
  // starter_trial→basic e creator_trial→pro, e a porta do Studio Ads NÃO abre para trial. Leitura própria, só o dono.
  const plan = typeof data?.plan === 'string' ? data.plan.trim().toLowerCase() : null
  // KINEO-AVATAR-FORA-2026-09-28 — `avatar` separado de `internal`: `internal` é s25Visible (vira true para todos no
  // dia do S25_PUBLIC=true) e não pode arrastar o Avatar de volta ao catálogo junto. Cada interruptor, sua flag.
  // KINEO-KINEO1-FORA-2026-09-29 — `kineo1` já resolvido (kineo1Visible): a casa, o pagante que já tem filme Kineo 1
  // concluído, ou quem comprou pacote avulso/passe de anúncios. Composição única em resolveKineo1Flag (lib/engineLaunch.ts),
  // que só lê o legado para has_paid === true (trial não paga as consultas). E1 só expõe; o /studio passa a esconder o
  // card com esta flag na E2b. scripts/test-kineo1-fora-vitrine-2026-09-29.mjs EXECUTA este GET com banco falso.
  // KINEO-ENTRADA-SEEDANCE15-2026-09-29 (E2b, pendência 5 da E1) — leitura de legado que FALHOU (ok === false) não vira
  // "sem legado": a flag sai null ('não sei') e a tela (lib/growth/entradaSeedance15.ts kineo1NaTela) não esconde o motor
  // de quem sabidamente paga numa falha momentânea. Trial/conta sem has_paid continua false decidido (nem lê).
  const kineo1 = await resolveKineo1Flag(user.email, () => (data as { has_paid?: boolean | null } | null)?.has_paid === true, () => readKineo1Access(user.id).then((l) => { if (l.ok === false) throw new Error('kineo1_legacy_unreadable'); return l })).catch(() => null)
  // KINEO-SEEDANCE-15S-2026-09-29 — `seedance15` = o botão de 15 s do Seedance (SEEDANCE_15S_PUBLIC || casa). Flag própria
  // pelo mesmo motivo do `avatar`: cada interruptor vira sozinho.
  // KINEO-ENTRADA-SEEDANCE15-2026-09-29 — `hasPaid` para a régua do 'não sei' do Studio (kineo1NaTela).
  const hasPaid = (data as { has_paid?: boolean | null } | null)?.has_paid === true
  // KINEO-DURACOES-CURTAS-2026-09-29 — `curtas` = os botões curtos novos (Kling 2.5/Veo 15 s; hollywood 15/30 s): DURACOES_CURTAS_PUBLIC || casa.
  // KINEO-S25-ABRE-2026-10-06 — `s25Liberado` = a conta pode USAR o Seedance 2.5 (a MESMA composição do portão da rota do
  // filme, lib/s25Access.ts: plano pago, nunca *_trial). `internal` segue sendo só "o 2.5 aparece" (s25Visible): quem vê
  // sem poder usar ganha o selo "NEW · paid plans" e o clique leva ao upgrade.
  // KINEO-PARCEIRO-ABRE-TUDO-2026-10-09 — "pode abrir tudo para ele fazer o que ele quiser dentro" (fundador, 09/10): o parceiro
  // ativo (cortesia ativa + afiliado ativo, lib/partnerAccess.ts) usa o 2.5 e o Studio Ads. Só lê para plano de cortesia; falha
  // de leitura = false. `parceiro` vai à tela para o tile "Business ad" do /studio abrir o assistente como para o assinante.
  const parceiro = await isActivePartner(user.id, plan)
  const s25Liberado = s25LiberadoNaTela(user.email, plan, parceiro)
  // KINEO-COMPRA-APPLE-2712 — o que só o app do iPhone lê: `billing`, os preços em crédito desta conta e do plano que ela levaria, e se a compra de teste está aberta (lib/payments/apple/telaDoApp.ts).
  const app = await camposDoApp(supabase, user.id, plan, req?.headers)
  return NextResponse.json({ credits: (data?.video_credits as number) ?? 0, h3max: h3maxVisible(user.email) /* KINEO-H3MAX-2026-10-13: o H3 Max aparece (H3MAX_PUBLIC || casa) */, billing: app.billing, avatar: avatarVisible(user.email), seedance15: seedance15sVisible(user.email), curtas: duracoesCurtasVisible(user.email), ...(bichoFalaLigado2412(user.email) ? { cartoonTalk: true } : {}) /* KINEO-BICHO-FALA-2412 — só a conta com a chave recebe o campo */, estrela: estrelaVisible(user.email), parceiro, internal: s25Visible(user.email), s25Liberado, hasPaid, kineo1, plan, film_credits: app.film_credits, plan_credits: app.plan_credits, plan_film_credits: app.plan_film_credits, apple_sandbox: app.apple_sandbox })
}
