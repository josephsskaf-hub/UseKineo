# Régua de e-mail depois do 1º filme (D+0, D+1, D+3) · 01/12/2026 · DESLIGADA

Origem: doc **12B** do diretor Gemini (pasta "Kineo · Mesa do Gemini"), repassado pelo dono em 01/12.
Missão: CEO Semana 2. Construída por Claude (Opus 5.5), branch `codex/regua-1o-filme-0112`.

**Status: pronta e desligada.** É e-mail novo a cliente.

**Decisão do dono (01/12 ~19:15, repassada pela CEO): "Só o D+3".** D+0 e D+1 ficam desligados.

## Como liga
1. Na Vercel, definir **`KINEO_REGUA_1O_FILME_0112=d3`** e fazer redeploy.
   - A variável é uma LISTA de etapas (`d0`, `d1`, `d3`, separadas por vírgula ou espaço). Só sai a etapa escrita pelo nome.
   - Variável ausente ou vazia, `on`, `true`, `all` ou qualquer outra palavra: nada sai. `on` não liga tudo de propósito.
2. O cron já está no `vercel.json` (`55 * * * *`, `?confirm=SEND`). Sem etapa ligada, a rota responde `{off:true}` e não lê o banco.
3. Ensaio sem envio: `GET /api/cron/send-regua-primeiro-filme?dry=1` logado como admin. Com `&etapas=d3` simula outra lista sem mexer na variável. Devolve contagens por passo e por motivo e não grava nada.

Para sair um e-mail, as três travas valem juntas: etapa escrita na variável, `confirm=SEND` e `Bearer CRON_SECRET`. No laço de envio há uma segunda conferência: só etapa da variável chega à reserva. Sessão de admin só faz ensaio.

## Reply-To: support@usekineo.com (hello@ não existe)
- O MX de usekineo.com é Google Workspace (`smtp.google.com`). O Resend só envia; resposta não passa por ele.
- O código já registrava "hello@ does NOT exist — replies to hello@ may bounce" (`app/api/admin/send-dfy-offer/route.ts`, 08/07). A caixa de suporte de 23/11 (`docs/caixa-suporte/2026-11-23.md`) registra hello@ voltando como inexistente.
- A caixa que recebe é support@usekineo.com (Workspace, conta 1 do Chrome do dono). O From segue `Kineo Team <hello@usekineo.com>` (domínio verificado no Resend); a resposta vai para support@.
- Não conferi o painel do Resend: a chave fica no `.env.local`, que não se lê. A conferência foi por DNS, código e histórico da caixa.

## Quantas pessoas teriam recebido nos últimos 7 dias
Simulação em SQL só de leitura (banco cqqukkvjjrguayiyjvhh, 01/12 ~18:15 BRT). Ela roda o cron de hora em hora, no minuto 55, com as mesmas regras.

| Passo | 1º filme na janela | grátis, externos, com e-mail | sem checkout | sem carta irmã | **teriam recebido** |
|---|---|---|---|---|---|
| D+0 (2–12 h) | 31 | 30 | 28 | 0 | **0** |
| D+1 (24–40 h) | 33 | 32 | 30 | 26 | **7** |
| D+3 (72–96 h) | 29 | 27 | 23 | 22 | **18** |

Ressalva: "pago" e "descadastrado" usam o estado de hoje do perfil. Em cada hora simulada usam-se os eventos e e-mails daquele momento.

**Leitura franca:**
- **O D+0 do Gemini já existe.** A rota `compose/status` manda "Your Short is ready to download!" no minuto em que o filme fica pronto. O `send-video-ready` cobre quem não baixou. Nos 7 dias, as 28 pessoas elegíveis receberam uma dessas cartas, então o D+0 alcançaria zero. O D+0 fica no código, mas cede a vez a elas.
- **O D+1 do Gemini ("Episode 2") também já existe.** São o `send-episode2`, o `send-next-episode-wall` e o `send-season-letter`. O D+1 desta régua pula quem recebeu qualquer um deles. Sobram 7 por semana, quase todos travados pela trava de 24 h (cartas do trial).
- **O D+3 é o único espaço novo de verdade:** 18 pessoas por semana. Nenhuma carta da casa faz uma pergunta e mostra os planos 3 dias depois do 1º filme.

## O que mudou do texto do Gemini
O texto foi conferido no código em 01/12. Regra aplicada: nenhuma promessa que o produto não cumpre.

| Gemini escreveu | Ficou | Por quê |
|---|---|---|
| "free film includes a watermark" | saiu | O filme grátis é Seedance/Kling de 15 s. A marca d'água só existe no arquivo do motor rápido antigo. |
| "1-click cancellation", "7-day full refund" | texto oficial `MONEY_BACK_GUARANTEE` | O reembolso é pedido por e-mail em 7 dias (14 no anual). Não conferi cancelamento em um clique. |
| "Creator = about four 60s films", "Starter covers your first 60s film" | saiu | O custo depende do motor e da duração (`lib/credits/engineCost.ts`). A carta mostra só preço e créditos. |
| "voice, captions and settings already saved for Episode 2" | saiu | O episódio 2 é das cartas irmãs. Esta régua não promete guardar o estilo. |
| "edit every scene before spending credits" | saiu | Não conferido para todos os motores e contas grátis. |
| "Joseph, founder… lands in my inbox" | "The Kineo team", Reply-To support@ | Remetentes de 29/09: quem não respondeu nem comprou não recebe remetente pessoal. |
| "we will suggest three ideas", "a person reads every reply" | "Replies go to our support inbox" | O produto não faz isso sozinho. |
| preços $9/$19/$59 escritos | `TIER_PRICES` e `TIER_CREDITS` de `lib/checkoutPricing.ts` | Fonte única de preço. O guardião tem um teste que altera o preço no código e confere que a carta muda junto. |

Corte por país: o mesmo do checkout. A vitrine mostra dólar. Conta do Brasil vê a linha "In Brazil, checkout is charged in BRL", com a tabela fixa `BRL_PLAN_PRICES_MINOR` (`lib/settlementCurrency.ts`). É a mesma que a sessão usa quando nasce em reais.

Crédito não é isca: nenhuma carta oferece crédito. O chamariz é o filme pronto e o próximo filme.

## Regras de envio
- **Quem entra:** dono do 1º filme concluído (vida inteira, sem `ads_v2`). Precisa ser conta grátis: plano que não esteja em `PAID_PLANS` (os planos `_trial` contam como pagos) e `has_paid` diferente de true. Também precisa de e-mail válido, não ser conta da casa (`isInternalEmail`) e ter `email_opted_out` diferente de true.
- **Dedupe sem reenvio:** antes do envio grava `regua_1o_filme_claimed` {step}. Uma reserva existente encerra o passo para sempre, mesmo que o Resend falhe. O `Idempotency-Key` do Resend é `regua_1o_filme_0112/<user>/<step>` e cobre duas corridas simultâneas. O envio aceito grava `regua_1o_filme_emailed`, que entrou em `LIFECYCLE_EMAIL_EVENT_NAMES`: as outras cartas da casa enxergam este envio na trava de 24 h.
- **Descadastro de 1 clique:** `unsubscribeHeaders` (List-Unsubscribe + List-Unsubscribe-Post One-Click, RFC 8058) e o rodapé `emailFooterHtml`/`emailFooterText`. Quem já saiu (`email_opted_out`) não entra.
- **Teto:** 30 por corrida. Respeita `claimEmailSlot` (prioridade growth, cede quando a cota do dia aperta) e a trava de 24 h da casa (`loadLifecycleSuppression`, que fecha tudo se a leitura falhar).

## Sobreposição com o que já existe
- **Lembrete de checkout de 24 h** (`checkoutReminder2611`) e **tarefa kineo-resgate-checkout** (Gmail, joseph@).
  - Quem tem `checkout_started` ou `checkout_attempted` depois do 1º filme sai da régua inteira.
  - O D+0 e o D+1 também pulam quem tem `pricing_view` depois do filme. É exatamente o público do resgate: filme de até 48 h e preço visto. O resgate não grava nada no Supabase, então a trava de 24 h não o enxerga.
  - O D+3 (72–96 h) fica fora da janela de 48 h do resgate.
- **Cartas irmãs por passo:**
  - D+0 cede a `video_ready_email_sent`, `video_ready_nudge_sent` e `stranded_*`.
  - D+1 cede a `episode2_email_sent`, `next_episode_wall_emailed_v1` e `season_letter_emailed_v1`.
  - D+3 cede a `video_rescue_sent` e `hotlead_emailed_v1/v2`.
- **Trial** (`trial-lifecycle-emails`: d0_welcome, ending_soon, downgraded_loss): fica com a trava de 24 h.

## Antes de ligar (para a CEO)
1. FEITO 01/12: hello@ não existe; Reply-To passou a support@usekineo.com (ver acima).
2. FEITO 01/12: o dono escolheu "Só o D+3". Valor da variável: `d3`.
3. Achado à parte (não mexi): segundo o mapa, `send-reminders` diz "you haven't made your first film yet" sem conferir se a pessoa já tem filme. Fica como pedido de conserto, fora desta obra.

## Arquivos
- `lib/lifecycle/reguaPrimeiroFilme0112.ts`: cartas, janelas, irmãs e decisão (módulo puro).
- `app/api/cron/send-regua-primeiro-filme/route.ts`: rota com as três travas, reserva e envio.
- `lib/lifecycle/emailEvents.ts`: `regua_1o_filme_emailed` na trava de 24 h.
- `vercel.json`: cron `55 * * * *`.
- `scripts/test-regua-1o-filme-0112.mjs`: guardião com 11 verificações: interruptor por etapa (4 mutantes mortos) e o teste que altera o preço.
- `docs/semana-2/regua-1o-filme-0112/*.png`: as 3 cartas em claro e escuro, mais D+0 e D+3 de conta BR. O escuro simula os clientes que invertem as cores.
