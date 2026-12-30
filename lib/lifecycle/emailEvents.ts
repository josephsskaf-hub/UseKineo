// KINEO-LIFECYCLE-EMAIL-EVENTS-2026-09-06 — a lista canônica dos carimbos de
// e-mail que vivem na tabela `events`.
//
// POR QUE ESTE ARQUIVO EXISTE
// ───────────────────────────
// A casa tem duas gerações de carimbo de envio e elas nunca se falaram:
//
//   · CARIMBO EM COLUNA (`profiles.*_sent_at`) — a geração antiga. É o que
//     `lib/lifecycle/suppression.ts` sempre leu.
//   · CARIMBO EM EVENTO (`events.name = '*_emailed_v1'`, `'*_sent'`) — a
//     geração nova, que TODA campanha de admin usa porque não exige migração.
//
// A supressão de 24h só conhecia a primeira. Medido em produção em 06/09,
// janela de 7 dias: **70 pares** de e-mails de ciclo de vida para a MESMA
// pessoa dentro de 30 minutos, **42 pessoas distintas**, intervalo mínimo
// **0,0 minuto** (mesmo instante). As combinações dominantes envolviam
// `stranded_ready_sent` e `video_ready_email_sent` — dois carimbos que só
// existem aqui, em `events`, e portanto eram invisíveis para a trava.
//
// Medido na janela de 24h do dia da correção: 215 pessoas tinham e-mail
// registrado por evento, 182 já eram visíveis pelas quatro fontes antigas, e
// **59 eram novas** — gente que a supressão tratava como "nunca recebeu nada".
//
// ⚠️ A REGRA QUE ESTA LISTA CARREGA (é a mesma de PROFILE_TIMESTAMP_COLUMNS):
// campanha nova que grava carimbo em `events` entra AQUI no mesmo commit em
// que nasce. Enquanto não entrar, ela é invisível para todas as outras e a
// pessoa recebe dois e-mails nossos com minutos de diferença.
//
// O QUE **NÃO** ENTRA AQUI: evento que registra intenção, tentativa, pulo ou
// clique. Só entra nome que significa "uma mensagem saiu para esta pessoa".
// `episode_link_clicked`, `season_shown`, `season_written` e afins são leitura
// do cliente, não envio — colocar um deles aqui calaria a casa por 24h porque
// alguém ABRIU um e-mail.
//
// Conferido contra a tabela `events` em produção em 06/09 (varredura por
// `name like '%emailed%' or name like '%_sent'`): nome inventado aqui não
// quebra nada — só não casa com linha nenhuma —, mas nome FALTANDO é um par
// de e-mails em 30 minutos.

/**
 * Nomes de `events.name` que significam "um e-mail de ciclo de vida saiu para
 * este usuário". Lido por `loadLifecycleSuppression` como quinta fonte.
 */
export const LIFECYCLE_EMAIL_EVENT_NAMES = [
  'kids_launch_email_sent', // KINEO-CARTOON-TRACAO-2210; accepted email only, never a preview/claim
  'mrr_ready_film_sent', // founder-only reviewed campaign; never emitted by dry-run
  // ── campanhas de admin (carimbo `*_emailed_v1`) ──────────────────────────
  'season_letter_emailed_v1',
  'next_episode_wall_emailed_v1',
  // KINEO-ASSINANTE-DIA3-2026-10-13 — o e-mail do assinante parado virou cron diário (dia 3); entra na janela de 24h de todos.
  'subscriber_idle_sent',
  // ASSINANTE-VOLTA-3012 — a mensagem do Joseph a cada novo assinante (cron/send-subscriber-welcome). O carimbo e reservado segundos antes do envio e some se
  // o envio falhar. Entra aqui no MESMO commit em que nasce: nenhuma outra carta nossa nas 24 h seguintes a ela.
  'subscriber_welcome_sent',
  // ASSINANTE-VOLTA-3012 — o proximo episodio da historia de quem assina (admin/send-subscriber-idle, com a chave em 'all'). Gravado segundos antes do envio.
  'subscriber_episode_sent',
  'checkout_recovery_emailed_v1',
  // KINEO-RESGATE-PAGAMENTO-2026-10-08 — a carta QUENTE do checkout (admin/send-checkout-hot-nudge, 30 min depois do
  // clique de comprar). Nasceu em 07/09 FORA desta lista e ficou invisivel para a supressao de 24h: em 30 dias, 8 das
  // 45 pessoas que a receberam levaram outra carta nossa nas 24 h seguintes (uma "segunda tentativa de $1" 6 minutos
  // depois). O carimbo de PULO dela (checkout_hot_nudge_skipped_v1) NAO entra: pulo nao e envio (regra do cabecalho).
  'checkout_hot_nudge_emailed_v1',
  // KINEO-CARTA-DA-RECUSA-2026-09-07 — a carta de cartao recusado. Entra aqui
  // no MESMO commit em que nasce: sem este nome a supressao de 24h nao a ve, e
  // a pessoa recusada leva duas cartas nossas com minutos de diferenca.
  'card_declined_emailed_v1',
  'checkout_rescue_emailed_v1',
  'made_video_today_emailed_v1',
  'comeback50_emailed_v1',
  'india_price_emailed_v1',
  'hotlead_emailed_v1',
  'hotlead_emailed_v2',
  'day19_creator20_emailed_v1',
  'first50_quentes_emailed_v1',
  'checkout30_emailed_v1',
  'oneoff_unlock_emailed',
  'hot_upsell_sent',
  'winback25_sent',
  // KINEO-SEGUNDA-TENTATIVA-1USD-2026-09-07 — a carta de quem entregou filme,
  // ficou sem crédito e bateu no checkout antes da porta de $1 existir. Entra
  // aqui no MESMO commit em que nasce (a regra do cabeçalho deste arquivo).
  'second_try_1usd_sent',
  // KINEO-CARTA-D1-PORTA-2026-09-08 — a carta de quem viu a porta de $1 e não
  // entrou (versão B, card_required sem pagamento, 20h–7d). Nasce no mesmo commit.
  'card_entry_d1_sent',
  // KINEO-AFILIADOS-ACORDAM-2026-09-07 — a carta dos sócios. Um afiliado
  // TAMBÉM é cliente da casa (6 dos 15 receberam outra carta nossa nas 24h
  // anteriores ao commit), então este carimbo precisa contar como "e-mail
  // nosso" para todas as outras campanhas, e não só para a própria.
  'affiliate_wakeup_1usd_sent',
  'comeback50_sent',
  'blackout_winback_sent',
  // ── crons de ciclo de vida (carimbo `*_sent`) ────────────────────────────
  // Vários destes TAMBÉM têm coluna datada em `profiles` e já eram visíveis
  // por lá. Repetir aqui é de propósito e é barato: a fonte de `events` é
  // append-only e sobrevive ao dia em que um job apaga o próprio carimbo para
  // se rearmar (foi exatamente assim que o `downgraded_loss` escapou em 04/09).
  'video_ready_email_sent',
  'video_ready_nudge_sent',
  'trial_lifecycle_email_sent',
  'post_nudge_sent',
  'momentum_nudge_sent',
  'failure_recovery_sent',
  'stranded_ready_sent',
  'stranded_fast_ready_sent',
  'stranded_rescue_sent',
  'video_rescue_sent',
  'cap_hit_sent',
  'credits_back_sent',
  'trial_eve_notice_sent',
  // Nao e cron nosso: sai de dentro do webhook da Stripe (trial_will_end), e
  // avisa que o cartao vai ser cobrado. E o e-mail mais sensivel da casa para
  // colidir com um nudge de venda no mesmo dia.
  'card_trial_ending_emailed',
  // KINEO-COTA-SEMANAL-CARTA-2026-09-17 — carta manual 'seu vídeo grátis voltou, e agora é toda semana' (admin/send-weekly-quota).
  'weekly_quota_sent',
  // KINEO-RENOVACAO-RECUSADA-2026-09-18 — assinante com renovação recusada (admin/send-renewal-declined).
  'renewal_declined_emailed_v1',
  // KINEO-DUNNING-EMAIL-2026-10-06 — o mesmo aviso, agora automático: sai do webhook da Stripe na 1ª falha de cada
  // fatura de renovação (lib/billing/renewalFailedEmail.ts). É transacional (não espera a janela de ninguém), mas
  // entra aqui para os OUTROS jobs ficarem 24 h quietos depois dele — nada de oferta no dia do cartão recusado.
  'renewal_payment_failed_email_sent',
  // KINEO-CARTAO-RECUSADO-1510 — o lembrete do dia 2 da mesma fatura (cron admin/send-renewal-declined?etapa=lembrete).
  // Entra no MESMO commit em que nasce: nenhuma oferta nossa no dia do lembrete do cartão.
  'renewal_payment_failed_reminder_sent',
  // KINEO-CARTAO-RECUSADO-0111 — o último lembrete (dia 7) da mesma fatura, mesma rodada. Entra no MESMO commit em que nasce.
  // `card_failed_email_sent` NÃO entra: é a medição do mesmo envio (o carimbo da etapa já está aqui).
  'renewal_payment_failed_final_sent',
  // KINEO-STUDIO50-2026-09-22 — carta 'Studio a 50%' para quem chegou ao checkout e não pagou (admin/send-studio50).
  'studio50_sent',
  // KINEO-ANUAL-2o-MES-2026-10-08 — oferta do anual (30%) para quem pagou a 1ª renovação (cron/send-month2-annual-offer).
  // Entra aqui no MESMO commit em que nasce: sem este nome, a pessoa leva outra carta nossa no mesmo dia da oferta.
  'month2_annual_offer_sent',
  // KINEO-PRECO-CAIU-2026-10-09 — carta "o preço baixou" para quem abriu o checkout na V8-A (admin/send-price-drop).
  // Entra aqui no MESMO commit em que nasce, pela regra deste arquivo.
  'price_drop_1009_sent',
  // KINEO-EMAILS-VENDA-2026-10-13 — carta "seu filme está pronto — quer a versão de 60 s?" (admin/send-winback-film-60s).
  // Entra aqui no MESMO commit em que nasce. A RESERVA (winback_film_60s_claimed) NÃO entra: reserva não é envio.
  'winback_film_60s_emailed',
  // KINEO-EMAILS-REGIAO-2026-10-13 — carta do 1º filme das contas 'region_paid_only' (admin/send-region-first-film).
  // Entra aqui no MESMO commit em que nasce. A RESERVA (region_first_film_claimed) NÃO entra: reserva não é envio.
  'region_first_film_emailed',
  // KINEO-EP2-PAINEL-3110 — a carta do episódio 2, 20–28 h depois do 1º filme (cron/send-episode2). Entra no MESMO commit.
  // KINEO-VOLTA-1211 — a carta de volta para a base (admin/send-volta-1211; nasce no mesmo commit, envio trancado).
  'volta_1211_emailed',
  // KINEO-BF-BASE-2311 — a carta da Black Friday para a base (admin/send-bf-base-2311). O selo é gravado antes do envio: se o
  // Resend recusar, a pessoa fica calada 7 dias à toa (erro para o lado seguro). Entra no MESMO commit em que nasce.
  'bf_base_2311_sent',
  'regua_1o_filme_emailed', // KINEO-REGUA-1O-FILME-0112 — envio aceito pelo Resend (a reserva regua_1o_filme_claimed não entra: não é e-mail)
  'episode2_email_sent',
] as const

export type LifecycleEmailEventName = (typeof LIFECYCLE_EMAIL_EVENT_NAMES)[number]
