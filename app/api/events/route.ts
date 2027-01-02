// Lightweight, non-blocking product event sink.
//
// Body accepts both the legacy `name` field and `event_name`:
//   { name?: string, event_name?: string, metadata?: object, path?: string }
//
// Identity always comes from the Supabase session cookie. The browser cannot
// choose user_id. Writes use the server-only service role so production RLS
// cannot silently discard valid anonymous or authenticated funnel events.

import { NextRequest, NextResponse } from 'next/server'
import { parseConsentCookie } from '@/lib/consent'
import { BUYER_RELATED_CLICK_EVENT, isBuyerClickSessionId, mayCollectBuyerRelatedClick } from '@/lib/growth/buyerRelatedClick'
import { buyerRelatedDestination } from '@/lib/seo/buyerRelatedLinks'
import { DOWNLOAD_UPSELL_CLEAN_VERSION } from '@/lib/growth/downloadUpsell'
import { DELIVERY_OFFER_VIEWED } from '@/lib/growth/deliveryOfferEvents'
import { eventoEspera2912, limparEspera2912 } from '@/lib/esperaDoFilme2912'
import { velocidade2912 } from '@/lib/velocidade2912'
import { deliveryImpressionId } from '@/lib/growth/cleanDownloadImpressionId'
import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
// KINEO-QUEM-E-GENTE-2026-09-07 (fv-r10) — as três funções já existem e são
// usadas pelo handoff do GPT e pelo episode-link. REUSAR em vez de redigitar:
// duas cópias da mesma regra divergem e a que ninguém audita passa a mentir
// (memória `a-regra-vive-em-varios-arquivos`).
import { botFamily, clientIp, hashIp, isLikelyBot, marcarPousoFrioCadastro, marcarRoboSemOrigem, ROBO_FAMILIA_0612 } from '@/lib/requestIdentity'
import { businessAdsStamp } from '@/lib/growth/businessAdsAttribution'
import { EVENTO_POUSO, carimbarPaisDaVisita } from '@/lib/growth/paisDaVisita' // KINEO-PAIS-NA-VISITA-0312
import { sanitizarUtmPouso } from '@/lib/growth/landingUtmAllowlist' // LANDING-UTM-CAMPAIGN-1012
import { SITE_NOVO_VISITOR_COOKIE, siteNovoMetadata } from '@/lib/siteNovoSplit0812'
import { contaDaCasaExata, isInternalEmail } from '@/lib/internalAccounts'

export const dynamic = 'force-dynamic'

const FILM_ID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

const SERVER_ONLY_EVENTS = new Set([
  'second_free_started', 'second_free_delivered', 'second_free_failed', 'second_free_returned_0201',
  'affiliate_kit_started_0201', 'affiliate_kit_claimed_0201',
  'creatomate_accepted_0101', 'creatomate_quota_alert', 'creatomate_quota_hwm',
  'copia_limpa_sweep_0101', 'copia_limpa_fonte_0101', 'copia_limpa_fila_0101', 'copia_limpa_falha_0101',
  'copia_limpa_0712_entregue', 'copia_limpa_0712_reexport_trava', 'copia_limpa_0712_recibo', 'copia_limpa_0712_render',
  'nota_do_dono_0101', 'lista_de_notas_0101',
  'cliente_fantasma', 'cliente_fantasma_rodada', 'cliente_fantasma_inicio', 'cliente_fantasma_trava',
  'paid_views_agreement', 'paid_views_count', 'paid_views_paid',
  'arrival_seen', // CHEGADA-3012 — only the document request in middleware.
  'content_report_alert', 'content_report', 'content_report_resolved', 'content_action_requested', 'content_film_quarantined',
  'content_account_suspended', 'content_account_reactivated',
  'dialogue_not_possible', // KINEO-DIALOGO-VIRA-FALA-2412
  'free_film_cap_reached',
  'duas_fotos_2812', // DUAS-FOTOS-2812: as duas fotos de abertura e a escolha
  'marca_fora_da_cena_2812', // MARCA-FORA-DA-CENA-2812: quantas cenas foram conferidas e quais voltaram
  'roteiro_colado_2812', // ROTEIRO-COLADO-2812: quantas partes, se a porta abriu e em quanto tempo
  'sonda_conferente', 'conferente_do_pedido', 'foto_contra_pedido', // CONFERENTE-DO-PEDIDO-2712: a verba da sonda e a conta de cada filme
  'film_quality_refund_2712', 'film_quality_limit_2712', // Exclusivos da rotina transacional de qualidade.
  'cinematic_duration_price_adjusted', // KINEO-SOBRA-NO-ESTORNO-2412: o estorno lê este registro
  'credit_rule_changed', 'credit_rule_refund_converted', // KINEO-CREDITO-POR-SEGUNDO-2612: só as funções do banco gravam
  'apple_review_refused', 'apple_purchase_ignored', 'apple_purchase_orphan', 'apple_purchase_other_account', 'apple_purchase_late', 'apple_two_stores', 'apple_refund', // KINEO-COMPRA-APPLE-2712: só as portas da Apple gravam
  'dialogue_proof_2512', // KINEO-QUEM-FALA-2512
  'voz_conferida_2212', // VOZ-CONFERIDA-2212
  'voz_gemini_2212', // VOZ-GEMINI-2212
  'modelo_desligado_2512', 'rede_janeiro_sonda_2512', // REDE-DE-JANEIRO-2512
  // KINEO-INDIA-B-0912 — a medida do teste da Índia: checkout e concessão só o servidor grava (o clique e a exibição vêm da tela).
  'india_price_checkout_started',
  'india_price_checkout_refused',
  'india_price_checkout_failed',
  'india_price_subscription_granted',
  'india_price_leak',
  'kling4_reserva_relogio', // KINEO-RESERVA-COM-IMAGEM-2011 [revisor 20/11, 2ª volta] — a hora do banco da espera pelo dono do desenho (sem URL nem texto)
  'kling4_reserva_com_imagem', // KINEO-RESERVA-COM-IMAGEM-2011 — quantas cenas da reserva ganharam imagem-chave (contagens; nunca URL nem texto)
  'cinematic_segunda_leitura', // KINEO-SEGUNDA-LEITURA-DA-GENTE-1911 (B1c) — quem a 2ª leitura trocou de tipo (nome do personagem, nunca texto do cliente; só o servidor grava)
  'kling4_ficha_reprovada', // KINEO-FICHA-REPROVADA-1911 — o que a ficha reprovada pelo juiz virou antes do motor (ação e vereditos; nunca texto)
  'kling4_plano_da_fala_hoje', // [revisor 19/11] KINEO-PLANO-DA-FALA-1911 — o A1/A2 caiu no caminho de hoje e o motivo (só o servidor grava)
  'kling4_descritor_forte', // KINEO-DESCRITOR-FORTE-1911 (A2) — o veredito do juiz antes do envio e as seções reescritas (só o servidor grava)
  // KINEO-RECREATE-MOVIMENTO-1411 — os dois passos do molde de movimento e a leitura da foto (só o servidor grava).
  'recreate_movimento_cena',
  'recreate_pessoa_descricao',
  'recreate_movimento_moderador_fora',
  'clip_nunca_cobrado',
  'recreate_guia_faltando', // KINEO-GUIA-PRIVADO-1411 — a conferência de hora em hora não achou o guia no bucket privado // KINEO-MOVIMENTO-ANTES-DE-ABRIR-2-1411 — a varredura marcou never_charged (sem débito no livro) // KINEO-MOVIMENTO-ANTES-DO-CLIENTE-1411 — o moderador da cena fora do ar (o pedido seguiu para o juiz)
  // KINEO-EMAIL-FILME-NA-PAGINA-1111 — o clique no botão do e-mail "filme pronto" é contado pela rota /api/email/filme-pronto.
  'video_ready_email_clicked',
  'video_ready_email_watched', 'video_ready_email_sent', 'video_ready_email_claim_1012',
  'entry_ai_private_0201',
  'film_ready_push_sent', 'film_ready_push_clicked', // AVISO-DE-PRONTO-2712
  // KINEO-CARTAO-RECUSADO-0111 — carimbos de dedupe do laço do cartão recusado (um carimbo forjado calaria o aviso de
  // cobrança daquela fatura), a medição dos envios e a recuperação: fatos do webhook/cron, nunca do navegador.
  'renewal_payment_failed_email_sent',
  'renewal_payment_failed_reminder_sent',
  'renewal_payment_failed_final_sent',
  'card_failed_email_sent',
  'card_recovered',
  // Paid Kling promotion admissions and provider acceptance are server facts, never browser analytics.
  'kling4_promo_use_reserved',
  'kling4_paid_engine_used',
  'kling4_promo_carry_reserved',
  // KINEO-FILME15-PERFEITO-2610 — quality facts and the signed delivery lock are server-owned.
  'free15_delivery_gate',
  'free15_scene_repair_slot', // KINEO-CONSERTO-GRATIS-2212 — the day's repair places
  'free15_gate_failed',
  'take2_shown', 'take2_opened', 'take2_requested', 'take2_ready', 'take2_failed', 'take2_refused', 'take2_stuck', 'take2_late',
  'film15_continuation_written', // the next scenes of a free film, written by the server
  'second_film_written',
    'film15_continuation_draft', 'film15_continuation_slot', // private, reserved together by the server
  'film15_door_photo_set', 'film15_door_photo_slot', // only the photo route reserves a film or a daily place
  'cinematic_sheet_contradiction', // which character sheets the server corrected
  'multiblock_image_slowed', // written when the montage slows the picture
  'film15_full_intent', // private saved story + paid launch ledger; never browser-writable
  'film15_engine_used_0212', // signed render receipt; only the server writes this event
  // KINEO-AMOSTRA-ANUNCIO-2410 — person-level sample transitions live in the service-only database ledger.
  'ads_sample_delivered',
  'ads_sample_upsell_clicked',
  'ads_sample_purchased_7d',
  'one_time_item_purchased', // KINEO-COMPRA-AVULSA-2410 — only the atomic paid receipt may record a purchase.
  // KINEO-ADS-ESCOLHA-PUBLICO-2410 — real server transitions; the browser cannot forge the daily funnel.
  'ads_escolha_plan',
  'ads_escolha_stills_ready',
  'ads_escolha_chosen',
  'ads_escolha_render_started',
  'ads_escolha_delivered',
  'ads_escolha_failed',
  'ads_escolha_ready_email_sent',
  'traffic_health_alert', // KINEO-TRAFEGO-2310 — somente o cron grava o alarme operacional
  'admin_read_truncated',
  'alternative_payment_grant',
  'alternative_payment_processed',
  'alternative_payment_reversed',
  'payment_webhook_failed',
  'mrr_ready_film_claimed',
  'mrr_ready_film_sent',
  // KINEO-EMAILS-VENDA-2026-10-13 — reserva e carimbo da carta do filme pronto (admin/send-winback-film-60s): o navegador
  // não pode cunhar nenhum dos dois (um carimbo forjado tiraria a pessoa da coorte para sempre).
  'winback_film_60s_claimed',
  'winback_film_60s_emailed',
  // KINEO-VOLTA-1211 — envio e reserva da carta de volta: só o servidor grava.
  'volta_1211_emailed',
  'volta_1211_claimed',
  // KINEO-BF-BASE-2311 — o selo da carta da Black Friday para a base (admin/send-bf-base-2311): só o servidor grava.
  'bf_base_2311_sent',
  'subscriber_welcome_sent', 'subscriber_idle_sent', 'subscriber_episode_sent', // ASSINANTE-VOLTA-3012 — os carimbos das mensagens a quem assina: forjados pelo navegador, calariam a carta
  'subscriber_episode_clicked', 'subscriber_episode_read', // o clique no e-mail do proximo episodio e a leitura do texto dele: quem grava e o servidor
  'season_written', 'next_episode_written', 'film_gifted_2612', // o texto que entra num e-mail assinado pela casa so o servidor escreve
  // KINEO-EMAILS-REGIAO-2026-10-13 — reserva e carimbo da carta do 1º filme das contas 'region_paid_only'
  // (admin/send-region-first-film): um carimbo forjado tiraria a pessoa da coorte para sempre.
  'region_first_film_claimed',
  'region_first_film_emailed',
  'video_published_v1',
  'video_unpublished_v1',
  'remix_signup', // KINEO-REMIX-PAGINAS-3110 — conta nova nascida de um filme compartilhado; só o /auth/callback grava
  'remix_reward_granted', // KINEO-PUBLICAR-GANHAR-3110 — o crédito do Publish & earn: só o cron /api/cron/remix-reward grava (conta no razão e no teto)
  'compose_submission_claim',
  'avatar_submission_claim',
  // ═══ KINEO-353A-2026-08-26 ═══════════════════════════════════════════════
  // `cinematic_submission_claim` é a AUTORIDADE do dinheiro: é a linha que diz
  // se um render nasceu, quanto custou e se foi liquidado ou devolvido. Ela
  // estava de fora desta lista — ou seja, qualquer browser podia cunhar uma
  // claim falsa no mesmo `events` que eu uso para reconciliar crédito. Foi
  // essa tabela que usei hoje para provar que o Pedro teve 24 créditos retidos
  // por mais de 2 horas; se ela for forjável, a prova não vale nada.
  //
  // `cinematic_dispatch_result` nasce já protegido: é escrito e AWAITADO
  // dentro da rota, e é ele que passa a guardar o que a Fal respondeu.
  'cinematic_submission_claim',
  'cinematic_dispatch_result',
  // KINEO-AFILIADO-DESTINO-1610 — clique de link de afiliado (robô x gente), escrito só por app/a/[code]/route.ts.
  // Forjado pelo navegador, inflaria o placar do parceiro que o fundador usa para decidir quem recebe cortesia.
  'affiliate_link_clicked',
  // KINEO-AFILIADO-POR-POST-1610 — resultado da atribuição no cadastro (lib/affiliateSignupFinalization.ts). Leva o
  // dono e o post de origem de cada indicação nova; forjado pelo navegador, inventaria cadastro "por post" no painel.
  'affiliate_signup_attribution_result',
  'payment_success',
  'paypal_stripe_duplicado_0101', 'paypal_dodo_duplicado_0101', 'paypal_activation_cancelled', 'paypal_dispute_review',
  'paypal_cancel_review', 'paypal_refund_review', 'paypal_refund', 'paypal_subscription_terms',
  'paypal_approval_slot', 'paypal_return_reference', 'paypal_review',
  'checkout_attempted',
  'checkout_auth_required',
  'checkout_started',
  'checkout_failed',
  // KINEO-PAREDE-CHECKOUT-2026-08-16 — os dois lados da morte de um checkout,
  // escritos SÓ pelo webhook da Stripe (app/api/stripe/webhook/route.ts).
  // `checkout_session_expired` = a sessão morreu sem pagamento;
  // `checkout_payment_failed` = o emissor RECUSOU. São remédios opostos
  // (oferta/preço vs. defeito técnico-regulatório), e até hoje deixavam o
  // mesmo rastro. Se o sink do browser pudesse cunhá-los, um burst forjado
  // faria a parede do checkout parecer maior do que é e mandaria a operação
  // consertar o lugar errado — o mesmo estrago de viral_onboarding_viewed.
  'checkout_session_expired',
  'checkout_payment_failed',
  // KINEO-LEMBRETE-CHECKOUT-0912 — a carta de 24 h (cron send-recovery) e a compra que voltou pelo
  // link de retomada da Stripe (webhook, recovered_from). Só o servidor escreve os dois.
  'checkout_reminder_sent',
  'checkout_recovered',
  'checkout_payment_failure_enriched',
  // Delayed payment methods finish after the browser has left Checkout. Only
  // the verified Stripe webhook may describe that pending/final state.
  'checkout_payment_pending',
  'checkout_async_payment_failed',
  // KINEO-CHECKOUT-TRIAGE-2026-07-25 — written ONLY by the speculativeNoop
  // branch of app/api/stripe/checkout/route.ts when it refuses a prefetch /
  // scanner hit. If the browser sink could mint it, a forged burst would make
  // a real Session-minting incident look like harmless prefetch noise.
  'checkout_prefetch_blocked',
  // KINEO-SCANNER-DENOMINADOR-2026-08-16 — escrito SÓ por recordBotSuspicion()
  // em app/api/stripe/checkout/route.ts. Server-only pelo mesmo motivo do
  // irmão acima, e com um agravante: este evento existe para DECIDIR se um dia
  // barramos requisições na caixa registradora. Se o sink do browser pudesse
  // cunhá-lo, qualquer um forjaria um burst de `ua_absent` acompanhado de
  // compra e provaria, com dado do nosso próprio banco, que o ramo perigoso é
  // seguro de bloquear — o caminho mais curto para nos fazer barrar clientes.
  'checkout_bot_suspected',
  'auth_callback_completed',
  'auth_callback_failed',
  'email_signup_completed',
  'generate_arrived_server',
  'generate_activation_auth_missing',
  // KINEO-AUTOPILOT-299-2026-07-26 — escrito só pelo Server Component de
  // /autopilot. Se o sink do browser pudesse cunhar, um burst forjado infla o
  // TOPO do funil do SKU de $299 e a taxa de conversão passa a mentir pra baixo.
  'autopilot_page_arrived',
  // KINEO-YT-CONNECT-2026-07-26 — os três são escritos SÓ pelo par
  // /api/youtube/auth + /api/youtube/callback. Eles formam o funil inteiro da
  // conexão de canal (denominador, sucesso, falha). Se o sink do browser
  // pudesse cunhá-los, a única métrica que diz se o Autopilot é entregável
  // viraria ficção — e ela é justamente a que estava em ZERO.
  'youtube_connect_started',
  'youtube_connected',
  'youtube_connect_failed',
  // KINEO-REVIVE-2026-07-26 — escritos pelo Server Component /revive/[handle]
  // e pela rota de clique. São outbound frio: o volume de views é o
  // denominador do canal de aquisição inteiro, e um burst forjado esconderia
  // uma campanha morta atrás de números bonitos.
  'revive_page_viewed',
  'revive_cta_clicked',
  // KINEO-BULK-2026-07-27 — o funil dos pacotes de atacado ($99–$379). O par
  // started→completed é a taxa de conversão do PRIMEIRO canal de receita
  // desenhado desta empresa, num histórico de 4 compras avulsas e zero
  // assinaturas. `bulk_checkout_started` é escrito só por
  // app/api/stripe/checkout (depois de a Session existir de verdade) e
  // `bulk_purchase_completed` só pelo webhook, depois de o crédito ser
  // concedido. Se o sink do browser pudesse cunhá-los, um burst forjado inflaria
  // o topo e faria a conversão mentir para baixo — exatamente o estrago de
  // viral_onboarding_viewed (9,7x) e generate_arrived_server (2,7x).
  'bulk_checkout_started',
  // KINEO-STUDIO-ADS-2026-09-25 — funil do Studio Ads: a compra do passe e tudo que so o servidor sabe (acesso concedido
  // ou negado, roteiro servido, render pedido/entregue/falhou, e-mail, decisao de revisao, fila cheia). Fonte unica da
  // lista: lib/ads/events.ts ADS_SERVER_ONLY_EVENTS; o guardiao test-ads-servidor confere que cada um esta aqui.
  'ads_checkout_started',
  'ads_access_granted',
  'kit_bf_purchased', // KINEO-KIT-BF-VENDA-2010 — a compra do Kit Black Friday: só o webhook grava, depois de conceder
  'ads_access_denied',
  'ads_script_served',
  'abertura_aprovada_2212', // IMAGEM-APROVADA-2212
  'ads_voice_preview_served',
  'ads_auto_brief_served', // KINEO-ADS-IA-FAZ-2026-09-26: conta o teto diário do modo IA; o navegador não pode forjar
  'ads_link_read', // KINEO-ADS-LINK-2026-09-26: idem, teto diário do link → anúncio
  'ads_render_requested',
  'ads_render_served',
  'ads_render_failed',
  'ads_delivered',
  'ads_email_sent',
  'ads_qa_decided',
  'ads_open_orders_capped',
  // KINEO-ADS-V2-2026-09-28 — anúncio v2: pedido, plano, ensaio, início, refação, montagem, entrega e falha são fatos do
  // servidor (lib/ads/events.ts ADS_SERVER_ONLY_EVENTS); o navegador não cunha nenhum deles.
  'ads_v2_order_created',
  'ads_v2_plan_served',
  'ads_v2_dry_run_served',
  'ads_v2_started',
  'ads_v2_retake_started',
  'ads_v2_shot_retried',
  'ads_v2_shot_fallback', // KINEO-ADS-FIEL-1510 — o plano trocou de caminho (reserva, foto parada, foto real do produto); fato do servidor
  'ads_v2_product_locked', // KINEO-ADS-FIEL-1510 — o recorte real do produto foi colado no quadro da cena; fato do servidor
  'ads_v2_assembling',
  'ads_v2_delivered',
  'ads_v2_failed',
  // KINEO-ADS-MODO-SIMPLES-2026-09-29 — a pesquisa na web do modo simples conta o teto diário por este evento: se o
  // navegador pudesse cunhá-lo, travaria a pesquisa de qualquer conta.
  'ads_v2_research_served',
  // KINEO-ADS-3-VARIACOES-2026-09-30 — "3 variações": começou (débito único, 3 partes), ensaio de US$ 0, escolha da
  // variação e o desfecho da referência da mesma pessoa (still da A usado/pulado). Fatos do servidor.
  'ads_v2_variations_started',
  'ads_v2_variations_dry_run_served',
  'ads_v2_variation_chosen',
  'ads_v2_variation_anchor',
  // KINEO-ADS-AMOSTRA-2026-10-09 — a amostra grátis do Studio Ads começou: fato do servidor (custo nosso, teto diário).
  'ads_sample_started',
  // KINEO-EQUIPE-BUSINESS-2026-10-10 — a equipe do Business (convite, entrada, saída) e o pedido feito por membro no workspace do dono: fatos do
  // servidor (/api/ads/team e as rotas /api/ads/v2/*). O navegador não cunha nenhum.
  'ads_order_by_member',
  // KINEO-ATORES-IA-2026-10-13 — o apresentador de IA que entrou no plano (id da biblioteca ou 'auto'): fato do servidor (/plan).
  'ads_presenter_selected',
  // KINEO-ADS-LOTE-1310 — o modo lote do Studio Ads (roteiros, fila, desfecho de cada linha): fatos do servidor.
  'ads_batch_planned',
  'ads_batch_started',
  'ads_batch_row',
  'ads_v2_close_real_assembled', // KINEO-CLOSE-REAL-1910 — o Close do produto real foi para a montagem: fato do servidor
  'team_invite_created',
  'team_member_joined',
  'team_member_removed',
  // KINEO-CLIPES-2026-09-29 — clipe avulso (/clips): pedido aceito na fal, entregue no nosso bucket, falhou (com estorno).
  // Fatos do servidor; o navegador não cunha nenhum. clip_failed já era escrito só pelo servidor (Modo Clipe do Studio).
  'clip_requested',
  'clip_delivered',
  'clip_failed',
  // KINEO-FLUXO-NOVO-2026-09-25 — pedido Kineo Empresas (Express/Pro). `dfy_order_paid` é escrito SÓ pelo webhook da
  // Stripe e `dfy_brief_submitted` SÓ por /api/dfy/brief depois de a Stripe confirmar a sessão paga; os dois viram
  // alerta ao fundador e fila do /admin/ads. Fora desta lista, qualquer navegador cunharia um "pedido pago" de mentira.
  // `founder_order_alerted` é a reserva 1×/sessão do alerta (lib/founderAlert.ts): é dedupe, e dedupe é do servidor.
  'dfy_order_paid',
  'dfy_brief_submitted',
  'company_offer_proposal_requested', // Dedicated contact POST; browser events cannot create a proposal.
  'founder_order_alerted',
  'bulk_purchase_completed',
  'annual_welcome_offer_applied', // KINEO-OFERTA-3H-0411 — o preço das 3 h: só o servidor sabe que a sessão da Stripe existe
  // KINEO-BLACK-FRIDAY-2026 — o checkout com o preço da oferta (só o servidor sabe que a sessão da Stripe existe) e a reserva/carimbo
  // da carta da Black Friday (admin/send-black-friday-2026): um carimbo forjado tiraria a pessoa da onda para sempre.
  'bf2026_checkout_started',
  'bf2026_email_claimed',
  'bf2026_emailed',
  // KINEO-DODO-2026-09-07 — o trilho UPI/Pix. Escritos só por
  // app/api/dodo/checkout e app/api/dodo/webhook; `payment_success` (com
  // metadata.rail='dodo') já está protegido acima. Se o browser pudesse cunhar
  // `dodo_checkout_started`, o denominador do trilho novo nasceria falso.
  'dodo_checkout_unavailable',
  'dodo_checkout_started',
  'dodo_checkout_failed',
  'dodo_webhook_orphan',
  'dodo_payment_failed',
  'dodo_subscription_revoked',
  // ═══ HOTFIX-EVENTS-LOCKDOWN — 2026-08-26 ═════════════════════════════════
  // A migration irmã fecha a escrita direta pela Data API. Estes nomes também
  // precisam ser recusados neste sink público: são escritos apenas no servidor
  // e lidos como claim, lock, dedupe, alarme ou auditoria financeira.
  'animate_submission_claim',
  'animate_job_submitted',
  'animate_job_settled',
  'supplier_alarm_fired',
  'supplier_alarm_reminder',
  'supplier_alarm_cleared',
  'supplier_burn_projection',
  'storage_capacity_threshold',
  'storage_capacity_projection',
  'cap_hit_sent',
  'admin_credits_granted',
  'admin_credit_adjustment_intent',
  'admin_credit_granted',
  'admin_courtesy_granted',
  'blackout_winback_sent',
  'compose_refused',
  'hot_upsell_sent',
  'narration_guard_blocked',
  'oneoff_unlock_emailed',
  'trial_downgraded',
  // KINEO-DESCARTAVEIS-2026-09-27 — escrito SÓ por maybeActivateReverseTrial
  // (lib/reverseTrial.ts) quando o e-mail é descartável. É a contagem do bloqueio;
  // se o sink do browser pudesse cunhá-lo, o "abuso barrado" viraria ficção.
  'trial_blocked_disposable_email',
  // KINEO-FILME-GRATIS-POR-PAIS-2026-09-29 — escrito SÓ por maybeActivateReverseTrial (lib/reverseTrial.ts) quando a
  // saída B recusa o filme grátis por país (nome = TRIAL_REGION_EXCLUDED_EVENT em lib/freeFilmPolicy.ts). É a prova
  // pós-deploy (= 0 com a política 'todos') e a contagem de excluídos: se o navegador pudesse cunhá-lo, as duas mentiriam.
  'trial_region_excluded',
  // KINEO-TRAVA-K4-GRATIS-1111 — o desvio do Kling 4 grátis para o motor barato (motivo: plus/relay/digital/gmail_repetido/
  // sem_prova), gravado pela rota do filme. Forjado pelo navegador, inventaria uma fazenda que não existiu.
  'kling4_trial_diverted',
  // KINEO-TETO-K4-GRATIS-1111 — o desvio do Kling 4 grátis pelo teto (retomada do robô da fila, 2º envio em 24 h por conta ou
  // aparelho, leitura falhou), gravado pela rota do filme. Forjado pelo navegador, inventaria tentativas que não existiram.
  'kling4_trial_capped',
  // KINEO-NOVA-TENTATIVA-GRATIS-1412 — o veredito da nova tentativa do filme grátis depois de falha nossa (admitida ou o motivo, de lista
  // fechada), gravado pela rota do filme. Forjado pelo navegador, inventaria tentativas e estornos que não existiram.
  'free_film_retry_1412',
  // KINEO-FALA-LONGA-GRATIS-2212 — a prova de que o roteiro é do nosso escritor (a rota do filme só encurta o que casar com ela) e o desfecho da
  // fala no filme grátis. Forjada pelo navegador, a prova mandaria encurtar o texto da pessoa.
  'script_proof_2212',
  'free_film_speech_2212',
  'free_speech_shortened', // FALA-GRATIS-ANTES-2312 — só o servidor grava
  'spoken_note_removed_2712', // KINEO-FALA-LIMPA-2712 — só o servidor grava
  // TEMPORADA-2612 — só o servidor grava. Os dois primeiros ligam o filme montado à geração dele: é por eles que um episódio é dado como entregue.
  'stranded_composed', 'stranded_recovery_composed',
  // E os três da retomada: o aluguel prova que a geração nova é do mesmo episódio.
  'render_parked', 'render_parked_taken', 'render_parked_closed',
  'season_checkout_attempted', 'season_checkout_auth_required', 'season_checkout_started', 'season_checkout_failed', 'season_checkout_expired', // TEMPORADA-2612 — o pagamento, fora do funil dos planos
  'season_price_seen', 'season_checkout_opened', 'season_checkout_refused', 'season_payment_problem', 'season_sale_unrecorded', 'season_refund_due', 'season_money_back', // TEMPORADA-2612 — a compra da temporada
  'season_bible_written', 'season_run_dispatched', 'season_run_parked', 'season_run_delivered', 'season_run_failed', 'season_run_stuck', 'season_remake_failed', 'season_order_paused', 'season_order_completed', 'season_pass_paused',
  'film_complete_stuck', // KINEO-VERSAO-COMPLETA-NUNCA-MUDA-1111
  'film_complete_writer_rejected', // KINEO-VERSAO-COMPLETA-NUNCA-MUDA-1111
  // KINEO-E4-SAIDA-B-2026-09-29 — escritos SÓ pelo servidor: a recusa do Kineo 1 grátis (lib/kineo1Gate.ts, na
  // generate-video-fast) e a cota semanal nova (recarga em lib/freeWeeklyFilmGrant.ts; admissão no cinematic). O carimbo
  // da recarga É a janela de 7 dias: se o navegador pudesse cunhá-lo, travaria a cota de alguém; as três são o custo medido.
  'kineo1_retired_refused',
  'free_weekly_film_granted',
  'free_weekly_film_admitted',
  'free_weekly_film_grant_voided', // KINEO-E4-CONSERTO-2026-09-29: carimbo gravado sem crédito (lib/freeWeeklyFilmGrant.ts)
  'free_weekly_film_exclusive_refused', // KINEO-E4-CONSERTO-2026-09-29: trava de pedidos simultâneos da cota semanal (cinematic)
  // KINEO-SAIDA-REGIAO-2026-10-07 — escritos SÓ no servidor: o filme grátis de região (concessão no cadastro em
  // lib/reverseTrial.ts; uso e recusa da trava no cinematic) e o passe na moeda local (app/api/region-pass: a oferta
  // mostrada e o clique que segue para o checkout). São o custo e o funil medidos da saída da região: forjados pelo
  // navegador, inventariam filmes e cliques que não existiram. Nenhum emissor de navegador usa estes nomes.
  'region_free_film_granted',
  'region_free_film_used',
  'region_free_film_refused',
  'region_pass_offer_shown',
  'region_pass_offer_clicked',
  // KINEO-PAIS-SEM-GRATIS-2026-10-13 — a faixa do topo de quem nasceu fora do filme grátis (app/api/region-pass, surface=first_film).
  'region_paid_offer_shown',
  'region_paid_offer_clicked',
  // KINEO-REGIAO-PAGA-1011 — a faixa do /pricing vindo da prévia (app/api/scene-preview/pricing-strip): mostrada e clicada.
  'region_preview_pricing_shown',
  'region_preview_pricing_clicked',
  'pricing_free_plans_profile_read_failed',
  // KINEO-RECARGA-ASSINANTE-1111 — a recarga do assinante que zerou: oferta mostrada e clicada (app/api/billing/
  // recarga-assinante), checkout aberto (o checkout) e pagamento concedido (o webhook). Forjados pelo navegador,
  // inventariam um funil que não existiu.
  'recarga_assinante_shown',
  'recarga_assinante_clicked',
  'recarga_assinante_checkout_started',
  'recarga_assinante_paid',
  // KINEO-PAUSA-VOLUNTARIA-1111 — a pausa de 1 mês da tela de cancelar (app/api/billing/pausa-voluntaria): oferecida,
  // aceita, retomada. KINEO-PAUSA-POR-CARTAO-1111 — a pausa por cartão recusado e a migração para flexível (o webhook).
  // O `_accepted` é também a régua de "uma pausa a cada 12 meses": forjado pelo navegador, travaria a pausa de alguém.
  'subscription_pause_offered',
  'subscription_pause_accepted',
  'subscription_pause_resumed',
  'subscription_paused',
  'subscription_resumed',
  'subscription_billing_mode_migrated',
  'subscription_billing_mode_migrate_failed',
  // KINEO-REGIAO-FILME-199-1011 — o filme de 15 s por US$ 1,99 (IN/PK/NG): oferta mostrada e clicada (a faixa), sessão de
  // checkout aberta (o checkout) e pagamento concedido (o webhook). O `_paid` é também a prova de "já comprou" que a faixa e o
  // checkout leem: forjado pelo navegador, travaria a oferta de alguém; os outros inventariam um funil que não existiu.
  'region_film_199_shown',
  'region_film_199_clicked',
  'region_film_199_checkout_started',
  'region_film_199_paid',
  // KINEO-STRIPE-ATRASO-2026-09-28 — escritos SÓ pelo webhook da Stripe. `subscription_ended` é o churn (fim de
  // assinatura) e `renewal_ignored_non_access` o pagamento de renovação descartado; forjá-los mentiria no placar.
  'subscription_ended',
  'subscription_cancel_scheduled', 'subscription_cancel_undone', // SAIDA-MARCADA-2512
  'two_active_subscriptions', 'second_subscription_ended', // DUAS-ASSINATURAS-2612
  'renewal_ignored_non_access',
  // KINEO-TROCA-ANUAL-2026-10-07 — escrito SÓ por /api/admin/switch-to-annual depois que a Stripe trocou a assinatura
  // para o anual (id determinístico por assinatura = o razão que impede cobrar duas vezes). Forjado pelo navegador,
  // inventaria uma troca anual — e uma receita — que não existiu.
  // KINEO-ANUAL-2o-MES-2026-10-08 — o mesmo razão agora também nasce no autoatendimento (/api/stripe/switch-to-annual).
  'plan_switched_to_annual',
  // KINEO-TRANCA-MINIATURA-2212 — o contador de 24 h da miniatura, gravado só pela rota antes de comprar imagem. Forjado pelo navegador,
  // trancaria a própria pessoa fora da ferramenta.
  'thumbnail_requested_2212',
  // KINEO-ANUAL-2o-MES-2026-10-08 — escrito SÓ por /api/cron/send-month2-annual-offer: o carimbo (id fixo por assinatura)
  // de "a oferta do anual saiu por e-mail". Está na lista canônica da supressão: forjado, calaria as cartas da casa.
  'month2_annual_offer_sent',
  // KINEO-CHECKOUT-CLAREZA-1610 — o relógio de 48 h dos 20% do 1º mês (lib/growth/welcome20Deadline.ts): escrito só por
  // /api/offers/welcome20-deadline e pelo checkout. Forjado pelo navegador, começaria (ou anteciparia) o prazo de alguém.
  'welcome20_deadline_started',
  // KINEO-COMPRA-SEM-LOGIN-2026-10-06 — escritos SÓ no servidor (rota de checkout, webhook, /api/stripe/checkout/
  // guest-access e /auth/guest-link). São o funil da compra sem login (sessão aberta → conta criada/achada → login de
  // uso único usado/recusado → e-mail de entrada) e o conflito com plano ativo; nomes em lib/growth/guestCheckout.ts
  // (GUEST_CHECKOUT_EVENTS). Forjados pelo navegador, inventariam contas e logins que não existiram.
  'checkout_guest_started',
  'guest_account_created',
  'guest_account_matched',
  'guest_login_link_used',
  'guest_login_refused',
  'guest_checkout_conflict',
  'guest_signin_email_sent',
  'guest_checkout_fallback',
  'guest_sessions_revoked',
  'guest_account_ready_email_sent',
  'guest_account_ready_email_failed',
  // KINEO-CUPOM-CONVIDADO-2026-10-07 — o webhook mede o desconto de boas-vindas que caiu numa conta que já pagou;
  // forjado pelo navegador, inventaria reuso que não houve.
  'guest_welcome_promo_reused',
  'guest_first_month_returning_payer', // JANEIRO 2027 — a contagem de quem já pagou e voltou sem login; só o webhook grava
  // FIX-REVISAO-2 (KINEO-FAL-SALDO-ALERTA / PLANO-B-OPENAI / CENA-CLASSICA / KINEO1-IMAGEM-V2 — 2026-09-28) — os nove
  // nomes que as levas de 28/09 escrevem SÓ no servidor (writeServerEvent ou insert com a service role). Fora desta
  // lista, a 2ª revisão executou este POST anônimo com {event_name: fal_balance_exhausted, metadata: {alerted: true,
  // state: sent}} e o card de saldo do /admin/supplier-health ficou VERMELHO com um "e-mail sent" que nunca saiu; e
  // os outros oito são a métrica pós-deploy dos docs das mesmas levas (plano B usado, retomada clássica, Omni que caiu
  // no Kling, brief colado) — qualquer navegador inflaria a contagem. O leitor do card também passou a ignorar linha
  // com o carimbo deste sink (ip_hash/is_bot), para o caso de um nome novo nascer fora desta lista.
  'fal_balance_exhausted', // lib/falAlert — reserva + contagem do alarme de saldo
  'cinematic_dispatch_defect_alerted', // lib/falAlert — reserva do alarme EMPTY_PLAN / ZERO_POSTS
  'llm_fallback_used', // lib/llmFallback — plano B de texto salvou a chamada
  'tts_fallback_used', // lib/ttsFallback — voz reserva MiniMax no compose
  'classic_scene_retry_attempt', // app/api/retry-hollywood-scene — registro de id determinístico da retomada clássica
  'cinematic_scene_retry_budget', // KINEO-CENA-RETRY-3010 — only the server reserves paid retry slots
  'cinematic_scene_retry', // KINEO-CENA-RETRY-3010 — terminal failure classification/coordination is server evidence
  'omni_cena_http_3112', 'sonda_do_motor_3112', 'onda_do_motor_3112', 'gemini_esteira_reenvio_2912', 'gemini_esteira_queda', 'corrida_dos_motores_2912',
  'aba_filme_3112', 'recibo_fim_3112', 'fim_sem_aba_3112', 'rascunho_0101', 'regrava_0101', 'vaga_regrava_0101',
  'content_safety_video_checked', 'content_safety_video_unverified',
  'hollywood_scene_retried', // KINEO-CENA-RETRY-3010 — browser cannot forge legacy attempt history
  'classic_scene_retry_unconfirmed', // app/api/retry-hollywood-scene — retomada clássica que não confirmou
  'classic_scene_retry_hold_cleared', // app/api/compose — hold clássico desfeito
  'omni_scene_kling_fallback', // app/api/generate-video-cinematic — cena Omni que caiu no Kling
  'pasted_brief_detected', // lib/kineo1/pastedBrief (gravado por /api/generate-video-fast)
  // KINEO-IMAGENS-FOTO-REFERENCIA-2026-09-29 — escritos SÓ por /api/images/reference (foto aprovada e guardada) e
  // /api/images/generate (geração com foto de referência, com o desfecho). São a métrica da peça nova; o navegador não cunha.
  'images_reference_uploaded',
  'images_reference_used',
  // KINEO-ESTRELA-DO-FILME-2026-09-29 — escritos SÓ por /api/generate-video-cinematic (pedido aceito/recusado, com a
  // sobretaxa; e o desfecho dos stills: cenas, ancoradas, fallback). Contagens, sem caminho nem URL. O navegador não cunha.
  'estrela_requested',
  'estrela_scene_anchored',
  // KINEO-PRODUCAO-ADS-2026-10-01 — escritos SÓ por /api/ads/producao/plan (o teto diário conta estas linhas) e
  // /api/ads/producao/montage (a linha com o render_id é a PROVA de dono que o GET da montagem confere). O navegador não cunha.
  'producao_plan_created',
  'producao_montage_submitted',
  // KINEO-PREVIA-CENAS-2026-10-03 — escritos SÓ por /api/scene-preview(/cta) e /studio/create. `scene_preview_requested` é a
  // RESERVA que as travas contam (1/dia, 3 no total, 200/dia global): se o navegador a cunhasse, travaria a prévia de
  // alguém ou mentiria no funil de quem ficou fora do filme grátis.
  'scene_preview_requested',
  'scene_preview_shown',
  'scene_preview_refused',
  'scene_preview_cta_clicked',
  'scene_preview_routed',
  'voice_preview_requested', 'spaces_montage_requested', 'voiceover_requested', 'voiceover_prewarm_requested', // LIMITES-2812: os tetos por dia contam estas linhas (lib/usage/dailyCap.ts)
  'gesture_matte', // LIMITES-2812: o recorte de cada clipe de gesto (lib/avatar/gestureMatte.ts)
  // KINEO-BRASIL-VOLTA-2026-10-03 — escrito SÓ por /api/admin/br-recredit (com ?confirm=APPLY): é o rastro do crédito.
  'admin_br_trial_recredited',
  // KINEO-CLIP-EFEITOS-2026-10-05 — efeitos de 1 clique do /clips (lib/clips/clipEffects.ts CLIP_EFFECT_EVENTS): pedido
  // aceito (/api/clips), clipe pronto (settleClip, só quem move a linha) e clique no upsell (/api/clips/effect-upsell).
  'clip_effect_chosen',
  'recreate_started',
  'recreate_swap_check', // KINEO-RECREATE-TRAVA-1011 — veredito da trava "não trocou" (settleClip, só quem move a linha)
  'recreate_seu_video_started', // KINEO-RECREATE-SEU-VIDEO-1311 — pedido aceito (/api/recreate/seu-video): segundos, custo fal, créditos
  'recreate_seu_video_refused', // KINEO-RECREATE-SEU-VIDEO-1311 — recusa antes de cobrar (conferência ou pedido), com o código
  // KINEO-RECREATE-FILA-REVISAO-1411 [revisor, item 11] — eventos que só o servidor grava: o navegador não cunha nenhum deles.
  'clip_queued', // o pedido ficou na fila de um por vez (lib/clips/clipFlow)
  'recreate_kling_edit_slot', // a VAGA da fila: um evento forjado com este nome não ocupa a vaga (o id é fixo), mas o nome fica reservado
  'recreate_seu_video_swap_cap', // teto de tentativas que não trocam
  'recreate_seu_video_gate_unavailable', // leitura da porta que falhou (teto, abertos ou fila)
  'recreate_swap_audit', // a saída reprovada foi guardada (caminho privado)
  'recreate_seu_video_prompt', // o texto sugerido do /check (fonte, custo da visão, óculos)
  'recreate_seu_video_som_prova', // prova do som num clipe só
  'content_moderation_download_retry', // a 2ª chamada da moderação quando o moderador não baixa a imagem
  'content_moderation_unavailable', // moderação fora do ar ou imagem que não pôde ser conferida
  'content_moderation_blocked', // o rastro do bloqueio da moderação
  'content_moderation_would_block',
  'prova_da_trava',
  'script_condense_retry', // a 3ª tentativa do escritor
  'media_download_served', // /api/download entregou o arquivo
  'recreate_seu_video_mudo', // KINEO-RECREATE-SOM-VERDADE-1411 — o "seu vídeo" saiu sem o som original (sem montagem ou sem trilha no original): o status lê isto
  'clip_engine_fallback', // KINEO-RECREATE-FILA-REVISAO-1411 (item 11) — o clipe trocou sozinho para o motor reserva: fato do servidor (lib/clips/clipFlow), estava fora da lista
  'cinematic_negated_state', // KINEO-ESTADO-NEGADO-1311 — o estado que a fala nega e o plano que o recebeu
  'cinematic_request_attributes', // KINEO-ATRIBUTOS-DO-PEDIDO-1311 — os atributos do pedido e o que faltava em cada plano
  'ficha_certa_2612', // KINEO-FICHA-CERTA-2612 — a ficha reprovada pelo juiz antes das imagens e o que foi corrigido; só o servidor cunha
  'juiz_plano_ficha_antes', // KINEO-FICHA-ANTES-DO-RENDER-1311 — o juiz do plano antes das imagens-chave do Kling 4 grátis e o que ele refez
  'juiz_plano_verdict', // KINEO-JUIZ-PLANO-0111 — o veredito do juiz do plano (lib/juizDoPlano JUIZ_PLANO_EVENT); só o servidor cunha [revisão independente 14/11, M9: estava fora da lista]
  'clip_effect_ready',
  'fim_da_voz_2612', // KINEO-FIM-DA-VOZ-2612 — a voz chegou à última palavra? só contagens; só o servidor cunha
  'custo_fotos_3112',
  'cancelamento_reserva_3112', 'reserva_vidu_3112', 'longo_nao_cai_3112', 'kling4_longo_reserva_3112', 'kling4_longo_negado_3112',
  'bloco_perdido_2612', // KINEO-BLOCO-PERDIDO-2612 — filme em blocos com bloco perdido: créditos devolvidos; só o servidor cunha
  'juiz_plano_v3', // KINEO-JUIZ-PLANO-V3-2612 — a versão 3 do juiz do plano, só observando; só o servidor cunha
  'clip_effect_film_upsell_clicked',
  // KINEO-AVISO-CLIPE-GRATIS-2026-10-06 — escrito SÓ por /api/clips quando o pedido que nasceu da ideia pronta do aviso "Você
  // tem 1 clipe grátis" é ACEITO (lib/clips/freeClipNotice.ts FREE_CLIP_NOTICE_EVENTS.requested). É o degrau do funil do
  // presente; se o navegador pudesse cunhá-lo, o aviso pareceria converter sem nenhum clipe pedido.
  'free_clip_notice_clip_requested',
  // KINEO-HOME-CLIPS-FIRST-2026-10-05 — escrito SÓ por /api/home-variant (variante recalculada no servidor pelo user_id ou
  // pelo cookie httpOnly kineo_vid). É o denominador do A/B da home: se o navegador pudesse cunhá-lo, o placar mentiria.
  'home_variant_exposed',
  // KINEO-GEO-CITACAO-SEMANAL-2026-10-08 — escritos SÓ por /api/cron/geo-citation-monitor (1 por pergunta + o resumo da
  // rodada, que também é a trava de 1 rodada por semana). São a medição semanal de quanto o ChatGPT cita a Kineo: se o
  // navegador pudesse cunhá-los, a porcentagem de respostas com a Kineo mentiria.
  'geo_citation_check',
  'geo_citation_summary',
  // KINEO-RESGATE-PAGAMENTO-2026-10-08 — escritos SÓ por /api/admin/send-checkout-hot-nudge: a carta quente do checkout
  // e o pulo dela (com o motivo). O carimbo de envio decide quem não recebe de novo; o pulo é a medida de quem ficou de
  // fora. Se o navegador pudesse cunhá-los, uma pessoa se calaria sozinha e o placar de pulos viraria ficção.
  'checkout_hot_nudge_emailed_v1',
  'checkout_hot_nudge_skipped_v1',
])

export async function POST(req: NextRequest) {
  try {
    // PUSH #29 — local/preview QA must never contaminate the production
    // acquisition funnel when a developer is using production-like env vars.
    // Billing and other server-authoritative events use their own routes; this
    // guard only affects the generic browser event sink.
    const hostname = req.nextUrl.hostname.toLowerCase()
    if (
      hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' ||
      process.env.VERCEL_ENV === 'preview'
    ) {
      return NextResponse.json({ ok: true, ignored: true, stored: false, reason: 'non_production_qa' })
    }

    const body = await req.json().catch(() => ({}))
    const rawName = typeof body?.event_name === 'string'
      ? body.event_name
      : typeof body?.name === 'string'
        ? body.name
        : ''
    const name = rawName.trim().slice(0, 64)
    if (!name) {
      return NextResponse.json({ ok: true, ignored: true, stored: false })
    }
    // These names are authoritative locks/payment facts written only by their
    // server routes. Letting the generic browser sink mint them would corrupt
    // billing recovery and funnel truth.
    if (SERVER_ONLY_EVENTS.has(name)) {
      return NextResponse.json({ ok: true, ignored: true, stored: false })
    }
    if (name.startsWith('prg_')) {
      return NextResponse.json({ ok: true, ignored: true, stored: false })
    }

    if (name === 'analise_na_revisao_3112') {
      const { motivo, esperou_ms } = body.metadata ?? {}
      if (!['aproveitada', 'sem_antecipada', 'corpo_diferente', 'vencida', 'erro'].includes(motivo) ||
          !Number.isSafeInteger(esperou_ms) || esperou_ms < 0) return NextResponse.json({ ok: true, stored: false })
      body.metadata = { motivo, esperou_ms }
      body.path = '/generate'
      body.session_id = null
    }
    if (name === 'roteiro_parou_o_filme') {
      const { motivo, colado, palavras, piso, segundos, aba_escondida } = body.metadata ?? {}
      if (!['curto', 'longo', 'preco', 'expansao'].includes(motivo) || typeof colado !== 'boolean' ||
          typeof aba_escondida !== 'boolean' || ![palavras, piso, segundos].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 20000) ||
          segundos <= 15 || segundos > 180) return NextResponse.json({ ok: true, stored: false })
      body.metadata = { motivo, colado, palavras, piso, segundos, aba_escondida }
      body.path = '/generate'
      body.session_id = null
    }
    if (name === 'film_voice_switched') {
      const { from, to, reason, surface } = body.metadata ?? {}
      if (from !== 'characters' || to !== 'narrator' || surface !== 'studio_simple' ||
          !['duration', 'language', 'aspect', 'engine', 'style', 'undo', 'episode_cleared'].includes(reason)) {
        return NextResponse.json({ ok: true, stored: false })
      }
      body.metadata = { from, to, reason, surface }
      body.path = body.path === '/studio/create' || body.path === '/studio' ? body.path : '/create/film'
    }
    if (name === 'piece_load_failed') {
      const { piece, reloaded } = body.metadata ?? {}
      if (typeof reloaded !== 'boolean' || ![
        'Idioma', 'Complemento', 'Reserva', 'Criacao',
        'Inicio', 'Frases', 'Series', 'Recarga', 'Ideias',
        'OfertaDaTemporada', 'VideoQualityFailurePanel', 'CreateMolduraTopo', 'ExitIntentOffer', 'WelcomeOfferModal',
        'AutopilotBreakEvenCalculator', 'PricingAdsBlock', 'PricingCreditsBlock', 'Offer290RescueCard',
        'RegionalFirstPack', 'PreviewPricingStrip', 'CartoonPricingReturn', 'OfertaBuscada',
        'PlanValueCard', 'StudioFilmCounts', 'PricingJourneyProof', 'OneTimeItemOffer',
        'Bf2026PricingBadge', 'AnnualEarlyOfferBadge', 'FilmsLikeThisNote', 'PlanFilmExample',
        'ConversionPlanCapacity', 'FolhasDaPrevia', 'FolhaDaEdicao', 'FolhaDosCartoes',
        'FolhaDosMotores', 'PricingPass', 'StudioNaMoldura', 'KidsCartoonNaCaixa',
        'KidsVendaPanel', 'PessoaFalandoPainel', 'ClipNaMoldura', 'CreateShell', 'AdsV2Client',
        'RecreateClient', 'SeuVideoRecreateClient', 'ClipRecreateJuntos', 'ClipTemplateWorkspace',
      ].includes(piece)) return NextResponse.json({ ok: true, stored: false })
      body.metadata = { piece, reloaded }
      body.path = '/'
    }
    if (name === 'espera_momento_visto' || name === 'espera_momento_tocado') {
      const { moment, seconds, surface } = body.metadata ?? {}
      if (!['portrait', 'line', 'scene2', 'scene3', 'line2', 'ending', 'motion'].includes(moment) || !Number.isInteger(seconds) || seconds < 0 ||
          (surface !== 'film' && surface !== 'cartoon')) return NextResponse.json({ ok: true, stored: false })
      const generation = body.metadata?.generation
      if (name === 'espera_momento_tocado' && (typeof generation !== 'string' || !/^[A-Za-z0-9_-]{8,100}$/.test(generation)))
        return NextResponse.json({ ok: true, stored: false })
      body.metadata = { moment, seconds, surface, ...(name === 'espera_momento_tocado' ? { generation } : {}) }
      body.path = '/create/' + surface
    }
    if (['story_preview_shown', 'story_preview_played', 'story_preview_finished'].includes(name)) {
      const { seconds, duration, has_photo } = body.metadata ?? {}
      if (!Number.isFinite(seconds) || seconds < 0 || !Number.isFinite(duration) || duration <= 0 || typeof has_photo !== 'boolean')
        return NextResponse.json({ ok: true, stored: false })
      body.metadata = { seconds, duration, has_photo }
      body.path = '/create/film'
    }
    if (name === 'dom_trocado_contido') {
      const { rotaAntiga } = await import('@/lib/telasAntigas2912')
      const { tipo, traduzida } = body.metadata ?? {}
      if ((tipo !== 'removeChild' && tipo !== 'insertBefore') || typeof traduzida !== 'boolean')
        return NextResponse.json({ ok: true, stored: false })
      body.metadata = { tipo, traduzida }
      body.path = rotaAntiga(typeof body.path === 'string' ? body.path : '')
    }
    if (name === 'legacy_block_seen') {
      const { ehTelaAntiga, rotaAntiga } = await import('@/lib/telasAntigas2912')
      const { codigo, aparelho, novo } = body.metadata ?? {}
      if (!ehTelaAntiga(codigo) || !['celular', 'computador', 'app'].includes(aparelho) || typeof novo !== 'boolean')
        return NextResponse.json({ ok: true, stored: false })
      body.metadata = { codigo, aparelho, novo }
      body.path = rotaAntiga(typeof body.path === 'string' ? body.path : '')
    }
    const metadata =
      body?.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata)
        ? body.metadata
        : {}
    const path = typeof body?.path === 'string' ? body.path.slice(0, 256) : null
    const sessionId =
      typeof body?.session_id === 'string'
        ? body.session_id.slice(0, 64)
        : null

    // The same privacy choice covers delivery impressions and the full film offer.
    // A click without the door tag must not fall through to the generic writer.
    const offerMeasurementBlocked = () => {
      const consentCookie = req.headers?.get('cookie')
      return req.headers?.get('sec-gpc') === '1' || parseConsentCookie(consentCookie) === 'denied'
    }
    const fullOfferClick = name === 'film15_full_offer_clicked'
    const doorEvent = name === 'film15_door_viewed' || name === 'film15_door_pay_clicked' || name === 'film15_door_closed'
      || name === 'film15_plans_viewed' || (name === 'checkout_cancelled' && metadata.door === true)
    if ((fullOfferClick || doorEvent) && offerMeasurementBlocked()) {
      return NextResponse.json({ ok: true, stored: false })
    }

    const buyerClick = name === BUYER_RELATED_CLICK_EVENT
    const buyerDestination = buyerClick ? buyerRelatedDestination(path, metadata.destination) : null
    if (buyerClick && (!buyerDestination || !isBuyerClickSessionId(sessionId) ||
        !mayCollectBuyerRelatedClick(req.headers?.get('cookie'), req.headers?.get('sec-gpc') === '1'))) {
      return NextResponse.json({ ok: true, stored: false })
    }

    let userId: string | null = null
    let userEmail: string | null = null
    try {
      const cookieClient = createClient()
      const {
        data: { user },
      } = await cookieClient.auth.getUser()
      userId = user?.id ?? null
      userEmail = user?.email ?? null
    } catch {
      // Expired or malformed cookies must not prevent anonymous funnel data.
    }

    // ═══ KINEO-QUEM-E-GENTE-2026-09-07 (fv-r10) ═════════════════════════════
    // O QUE ESTAVA ERRADO, MEDIDO HOJE: em 07/09, das 21:48 UTC em diante, a
    // casa registrou 3h15 sem UM clique no CTA da landing, sem UM cadastro e
    // sem UM render — com `landing_session_started` ACIMA da média das mesmas
    // horas dos 3 dias anteriores (35 sessões contra 26 na mesma janela de
    // ontem, que rendeu 6 cadastros e 11 renders). Não deu para decidir entre
    // "madrugada magra com tráfego de robô" e "defeito no funil", porque o
    // evento da landing NÃO GRAVA NADA que distinga pessoa de varredor: uma
    // tentativa de contar visitantes distintos por `ip_hash` devolve o número
    // de um campo que não existe — e um `count(distinct)` sobre campo ausente
    // devolve 1, que parece resposta (mesma armadilha registrada no checkpoint
    // #8b desta noite, por outra sessão, três horas antes).
    //
    // O QUE ESTE CARIMBO RESOLVE, e vale para todo evento deste sink: passa a
    // existir (a) um identificador pseudônimo por origem, para contar
    // VISITANTES em vez de SESSÕES, e (b) uma etiqueta de robô. Nenhum dos dois
    // barra ou muda o que quer que seja — só etiqueta (mesmo padrão do
    // episode-link).
    //
    // TRÊS DECISÕES DE PRIVACIDADE, deliberadas:
    //   1. IP CRU NUNCA É GRAVADO. `hashIp` é SHA-256(salt|ip), a MESMA função
    //      que o handoff do GPT já usa — não uma segunda cópia da regra.
    //   2. O USER-AGENT COMPLETO NÃO É GRAVADO. Ele é lido, reduzido a um
    //      booleano e descartado: guardar a string inteira seria impressão
    //      digital de navegador, que esta medição não precisa.
    //   3. AS DUAS CHAVES SÃO RESERVADAS E ESCRITAS DEPOIS do spread do
    //      `metadata` do cliente. O navegador não pode forjá-las — se pudesse,
    //      o carimbo que existe para separar robô de gente seria escrito pelo
    //      próprio robô.
    //   4. O CARIMBO NUNCA PODE IMPEDIR A GRAVAÇÃO. Ler `req.headers.get(...)`
    //      direto derruba a rota inteira quando a requisição não traz
    //      cabeçalhos — e como todo este corpo está dentro de um `try`, o
    //      desfecho seria o pior possível: `ok: true` para o cliente e evento
    //      NÃO gravado, em silêncio. Foi o guardião de segurança que pegou
    //      isto, executando a rota com uma requisição mínima.
    const uaHeader =
      typeof req.headers?.get === 'function' ? req.headers.get('user-agent') : null
    const stampedMetadata: Record<string, unknown> = buyerDestination ? {
      destination: buyerDestination,
      is_bot: isLikelyBot(uaHeader),
    } : {
      ...metadata,
      ip_hash: hashIp(clientIp(req.headers)),
      is_bot: isLikelyBot(uaHeader),
      // KINEO-ROBO-FAMILIA-0612 — família fechada do robô (nunca UA cru), escrita depois do spread para impedir forja.
      ...(ROBO_FAMILIA_0612 && typeof botFamily === 'function' ? { bot_family: botFamily(uaHeader) } : {}),
      // GPT-5H: after the client spread; cohort uses deployment, not wall clock.
      ...businessAdsStamp(name, process.env.VERCEL_GIT_COMMIT_SHA),
      ...siteNovoMetadata({
        visitorId: typeof req.cookies?.get === 'function' ? req.cookies.get(SITE_NOVO_VISITOR_COOKIE)?.value : undefined,
        userId,
        userAgent: uaHeader,
        isInternal: isInternalEmail(userEmail),
        exactHouse: contaDaCasaExata(userEmail),
      }),
    }

    // KINEO-PAIS-NA-VISITA-0312 — país da visita SÓ no pouso, pelo cabeçalho da Vercel; o do cliente é apagado.
    if (name === EVENTO_POUSO || name === "home_plans_button_shown" || name === "home_plans_button_clicked") carimbarPaisDaVisita(stampedMetadata, req.headers)
    if (name === 'legacy_block_seen') carimbarPaisDaVisita(stampedMetadata, req.headers)
    // KINEO-ROBOS-0912 — robô com User-Agent de navegador no pouso (país do servidor CN/SG/HK + origem ai_assistant_likely):
    // is_bot=true + bot_reason. Depois do país (lê o carimbo do servidor) e do spread (o navegador não escolhe o rótulo).
    if (typeof marcarRoboSemOrigem === 'function') marcarRoboSemOrigem(name, stampedMetadata)
    // KINEO-VISITA-REAL-1012 — pouso direto em /signup ou /login sem nenhuma origem: is_bot=true + bot_reason próprio.
    if (typeof marcarPousoFrioCadastro === 'function') marcarPousoFrioCadastro(name, stampedMetadata, path)
    // LANDING-UTM-CAMPAIGN-1012 — lista fechada de utm_medium/utm_campaign no pouso (bloqueia PII enviada direto ao coletor).
    if (typeof sanitizarUtmPouso === 'function') sanitizarUtmPouso(name, stampedMetadata)
    const row: Record<string, unknown> = {
      name,
      user_id: userId,
    }
    row.metadata = stampedMetadata
    if (path) row.path = path
    if (sessionId) row.session_id = sessionId

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceKey) {
      console.error('[events] Supabase service role is not configured')
      return NextResponse.json({ ok: true, stored: false })
    }

    const admin = createServiceClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    if (['affiliate_kit_viewed', 'affiliate_kit_downloaded', 'affiliate_kit_copied'].includes(name)) {
      const film = metadata.film_id
      if (!userId || offerMeasurementBlocked() || !['bears-pie', 'bears-snow', 'bear-light'].includes(film)) {
        return NextResponse.json({ ok: true, stored: false })
      }
      // No free text, link, attribution fields or query string in kit events.
      const saved = await admin.from('events').insert({
        name, user_id: userId, path: '/affiliate', metadata: { film_id: film },
      })
      return NextResponse.json({ ok: !saved.error, stored: !saved.error })
    }

    // Falha técnica anônima. Não incluir conta, sessão, rota de origem ou
    // carimbos de atribuição, nem repetir a escrita sem os dois códigos.
    if (name === 'piece_load_failed') {
      const saved = await admin.from('events').insert({ name, metadata })
      return NextResponse.json({ ok: true, stored: !saved.error })
    }

    // PORTA-2912. Preserve the legacy click when the door is off. Only the panel
    // may add the door stamp, never the server's second click at checkout.
    if (name === eventoEspera2912) {
      const ignorar = () => NextResponse.json({ ok: true, stored: false })
      const id = metadata.video_id
      if (!velocidade2912.medida || offerMeasurementBlocked() || !userId || typeof id !== 'string' || !FILM_ID_PATTERN.test(id)) return ignorar()
      const video = id.toLowerCase()
      const dados = limparEspera2912(metadata)
      if (!('na_tela_ms' in dados)) return ignorar()
      const dono = await admin.from('videos').select('id').eq('id', video).eq('user_id', userId).maybeSingle()
      if (dono.error || dono.data?.id !== video) return ignorar()
      const saved = await admin.from('events').upsert({
        id: deliveryImpressionId(name, userId, video), name, user_id: userId, path: '/generate',
        metadata: { ...dados, video_id: video },
      }, { onConflict: 'id', ignoreDuplicates: true })
      return NextResponse.json({ ok: true, stored: !saved.error })
    }

    if ((fullOfferClick && metadata.door === true) || doorEvent) {
      const ignore = () => NextResponse.json({ ok: true, stored: false })
      const { source_video_id: id, video_id, photo_count, seconds } = metadata
      if (!userId || typeof id !== 'string' || !FILM_ID_PATTERN.test(id) || id !== video_id ||
          !Number.isInteger(photo_count) || photo_count < 0 || photo_count > 3 ||
          (name === 'film15_door_closed' && (!Number.isFinite(seconds) || seconds < 0)) ||
          stampedMetadata.is_bot) return ignore()
      const { portaDoFilmeAtiva } = await import('@/lib/growth/portaDoFilme2912')
      if (!portaDoFilmeAtiva(contaDaCasaExata(userEmail))) return ignore()
      const film = id.toLowerCase()
      const owner = await admin.from('videos').select('id').eq('id', film).eq('user_id', userId).maybeSingle()
      if (owner.error) return ignore()
      const second = owner.data?.id !== film
      if (second) {
        if (!doorEvent) return ignore()
        try {
          const { loadFilmCompleteIntent } = await import('@/lib/filmComplete/server')
          const { secondSummary } = await import('@/lib/filmComplete/secondFilm0101')
          const order = await loadFilmCompleteIntent(admin, userId, film)
          if (!order || !secondSummary(order)) return ignore()
        } catch { return ignore() }
      }
      const { FILM_COMPLETE_VERSION, FILM_COMPLETE_TARGET_SECONDS, filmReadyOfferMetadata } = await import('@/lib/growth/filmComplete')
      const { filmScreen } = await import('@/lib/growth/filmReturn0101')
      // Closed fields only. Never keep a story, title, photo URL or query string.
      row.metadata = {
        ...(second ? { surface: 'second_film', film_complete_id: film }
          : { source_video_id: film, video_id: film, surface: 'film_ready' }),
        door: true, is_bot: false,
        version: FILM_COMPLETE_VERSION, target_seconds: FILM_COMPLETE_TARGET_SECONDS, ...filmReadyOfferMetadata(),
        after_checkout: metadata.after_checkout === true, first_month: metadata.first_month === true,
        source_screen: filmScreen((name === 'checkout_cancelled' || name === 'film15_plans_viewed') && metadata.source_screen
          ? metadata.source_screen : path?.split(/[?#]/)[0] ?? ''),
        ...(metadata.after_checkout === true && ['starter', 'basic'].includes(metadata.offer_tier) ? { offer_tier: metadata.offer_tier } : {}),
        photos_ready: photo_count === 3, photo_count,
        ...(Number.isFinite(seconds) && seconds >= 0 ? { seconds } : {}),
        ...(name === 'film15_full_offer_clicked' ? { direct: false } : {}),
        ...(['none', 'writing', 'ready'].includes(metadata.continuation) ? { continuation: metadata.continuation } : {}),
      }
      row.path = path?.split(/[?#]/)[0] ?? null
      const saved = await admin.from('events').insert(row)
      return NextResponse.json({ ok: true, stored: !saved.error })
    }

    if (name === 'espera_momento_tocado') {
      if (!userId) return NextResponse.json({ ok: true, stored: false })
      row.id = deliveryImpressionId(name + ':' + metadata.moment, userId, metadata.generation)
      const saved = await admin.from('events').upsert(row, { onConflict: 'id', ignoreDuplicates: true })
      return NextResponse.json({ ok: !saved.error, stored: !saved.error })
    }

    if (name === 'checkout_exit_option_selected' || (name === 'checkout_exit_reason' && 'receipt_id' in metadata)) {
      const { checkoutExitReceipt } = await import('@/lib/growth/checkoutExitReceipt')
      const receipt = checkoutExitReceipt(name, metadata)
      if (!receipt) return NextResponse.json({ ok: false, stored: false }, { status: 400 })
      delete stampedMetadata.text
      if (receipt.text) stampedMetadata.text = receipt.text
      row.id = receipt.id
      const saved = await admin.from('events').upsert(row, { onConflict: 'id', ignoreDuplicates: true })
      return NextResponse.json({ ok: !saved.error, stored: !saved.error })
    }

    const passiveOffer = name === DELIVERY_OFFER_VIEWED
    const { trigger, card } = metadata
    const passiveTrigger = trigger === 'zero_click_ready' || trigger === 'library'
    if (name === 'download_upsell_viewed' && passiveTrigger) {
      return NextResponse.json({ ok: true, stored: false })
    }
    const cleanDeliveryView = name === 'download_upsell_viewed' && metadata.version === DOWNLOAD_UPSELL_CLEAN_VERSION &&
      metadata.clean === true && trigger !== undefined
    const postDownloadView = name === 'post_download_offer_viewed'
    if (passiveOffer || cleanDeliveryView || postDownloadView) {
      const { video_id: videoId } = metadata
      const validContext = postDownloadView
        ? trigger === 'apos_download' && card === 'clean' && metadata.source === 'apos_download'
        : passiveOffer
        ? passiveTrigger && (card === 'clean' || (card === 'full_version' && trigger === 'zero_click_ready'))
        : trigger === 'download_click'
      if (!userId || typeof videoId !== 'string' || !FILM_ID_PATTERN.test(videoId) || !validContext ||
          offerMeasurementBlocked()) {
        return NextResponse.json({ ok: true, stored: false })
      }
      const normalizedVideoId = videoId.toLowerCase()
      const ownedFilm = await admin.from('videos').select('id').eq('id', normalizedVideoId).eq('user_id', userId).maybeSingle()
      if (ownedFilm.error || ownedFilm.data?.id !== normalizedVideoId) return NextResponse.json({ ok: true, stored: false })
      stampedMetadata.video_id = normalizedVideoId
      row.id = deliveryImpressionId(name, userId, normalizedVideoId)
      // Preserve the first surface if that insert committed and its HTTP response was lost.
      const saved = await admin.from('events').upsert(row, { onConflict: 'id', ignoreDuplicates: true })
      return NextResponse.json({ ok: true, stored: !saved.error })
    }

    let { error } = await admin.from('events').insert(row)
    // Preserve compatibility with old environments that only have the
    // original {name, user_id} columns.
    if (!buyerClick && error && /column .* does not exist/i.test(error.message ?? '')) {
      const fallback = await admin
        .from('events')
        .insert({ name, user_id: userId })
      error = fallback.error
    }

    if (error) {
      console.error('[events] insert failed:', error.message)
      return NextResponse.json({ ok: true, stored: false })
    }

    return NextResponse.json({ ok: true, stored: true })
  } catch (error) {
    // Analytics must never interrupt the user-facing flow.
    console.error('[events] unexpected failure:', error)
    return NextResponse.json({ ok: true, stored: false })
  }
}
