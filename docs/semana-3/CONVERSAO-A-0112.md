# Conversão A · 01/12/2026 · pesquisa de saída do checkout e lembrete D+1

Decisão do dono, 01/12 ~19:28: "A: conversão primeiro". Dois consertos, sem gasto. Branch `codex/conversao-a-0112`.

## 1. Por que a pesquisa "parou"

Medido no banco de produção (só SELECT, 01/12 ~19:40 BRT):

| O que | 30 dias | 14 dias |
|---|---|---|
| `checkout_started` (pessoas, sem robô) | — | 38 |
| volta pela tela de cancelamento (`checkout_cancelled`, eventos) | 38 | 12 |
| pessoas que voltaram por essa tela | — | 9 |
| pessoas que voltaram ao site com o checkout aberto (`checkout_resume_banner_viewed`) | — | ~20 |
| `checkout_cancel_reason` (pergunta antiga) | 0 | 0 |
| `checkout_exit_question_shown` (pergunta nova, no ar desde 30/11 ~18h UTC) | 2 | 2 |
| `checkout_exit_reason` (respostas da pergunta nova) | 0 | 0 |

**A pergunta não parou de aparecer e o envio não falha.** Em 30/11 a pergunta antiga (4 chips, evento `checkout_cancel_reason`) foi trocada pela nova ("What was missing?", evento `checkout_exit_reason`, commits `cf8d1389b` e `65dcc4cfd`). Quem conta `checkout_cancel_reason` vê zero desde então. As 2 voltas depois do deploy viram a pergunta nova (uma em /checkout/cancelled, uma em /pricing); nenhuma respondeu. O `cancel_url` da assinatura segue apontando para `/checkout/cancelled` (`app/api/stripe/checkout/route.ts` e `lib/stripe/guestCheckout.ts`). O `/api/events` aceita o nome (só barra eventos de servidor).

**O buraco real é outro: só ~1 em 4 de quem abre o checkout volta pela tela de cancelamento.** Os outros fecham a aba ou usam o "voltar" do navegador e voltam depois para outra tela. A pergunta de retorno (de 30/11) deveria pegá-los, mas tinha 4 furos:

1. **A home estava fora.** A pergunta só aparecia em uma lista de telas (/pricing, /studio, /create...). Em 30 dias, quem voltou com checkout aberto voltou para: /studio/create (11 pessoas), home (9), /studio/previa (6), /film-complete (3), páginas de nicho. A home e o /film-complete ficavam sem pergunta.
2. **O "x" do banner de retomada calava a pergunta.** A pergunta consultava `/api/stripe/checkout/resume` igual ao banner; quem dispensou o banner (24 "x" em 30 dias) recebia `dismissed` e nunca era perguntado.
3. **O trial com filme grátis pendente calava a pergunta.** A rota adia o banner para quem ainda tem o filme grátis (`trial_first_delivery_pending`). É a coorte que mais abre o checkout sem pagar.
4. **O "voltar" do navegador não perguntava, e o visitante sem conta nunca era perguntado.** A Stripe devolve a página pelo bfcache, sem rodar efeito; e sem cookie de sessão a pergunta nem tentava.

## Conserto (sem esconder a compra)

- `lib/growth/checkoutSaida3011.ts`: a pergunta de retorno vale em toda tela, menos login/cadastro, telas do checkout, /v, /admin, /unsubscribe e as não comerciais (mesma régua do banner). Marca local do clique de compra (plano + ciclo + hora, 24 h), apagada no sucesso ou quando a pergunta aparece.
- `lib/checkoutResumeSurface.ts` + `app/api/stripe/checkout/resume/route.ts`: superfície `exit_question`. Para ela, o "x" do banner e o filme grátis pendente não calam a resposta. O banner continua exatamente como antes.
- `components/checkout/PerguntaSaidaCheckout.tsx`: consulta com `?surface=exit_question`; `pageshow` persistido consulta de novo; sem conta, usa a marca local (nenhum pedido à API).
- `lib/checkoutTelemetry.ts`: o lançador de compra grava a marca logo antes de ir à Stripe. Links diretos `<a href="/api/stripe/checkout?...">` são marcados pelo clique (captura global).
- A pergunta continua uma faixa no fluxo da página (nunca flutua, nunca modal) e fecha com um clique. A compra segue visível.
- Quando o checkout nem abriu (nosso servidor voltou com `?checkout_error=`), não pergunta.

### Revisão independente (01/12 ~20:00): VOLTA, consertada

1. **Visitante que pagou podia ser perguntado.** O sucesso do visitante é `/checkout/guest`, não `/checkout/success`. Agora a marca some em todo `/checkout/*` (menos a tela de volta).
2. **Quem foi mandado ao cadastro antes da Stripe era perguntado.** Exemplos: trial com cartão, cupom, Plan Fit. Agora a marca some em `/signup`, `/login` e `/auth`.
3. **"Uma vez por sessão" virava "uma vez por dia por 30 dias".** A rota guarda a sessão 30 dias. Agora o plano mais o ciclo descansa 7 dias depois de perguntado, nas duas origens.
4. **A carga na rota que fala com a Stripe subia.** Agora a resposta "sem checkout" fica guardada 10 min na aba. Um clique de compra mais novo anula esse atalho.
5. **O `pageshow` e o clique nunca rodavam no guardião.** Agora rodam com os ouvintes reais.

2ª volta (VOLTA, consertada): (A) na tela de volta vale só a chave do dia. A pergunta é a porta da resposta de preço (o plano mais barato), e o descanso de 7 dias a esconderia. (B) A hora do atalho de 10 min é a da saída da consulta: um clique de compra durante a consulta anula o atalho. Falha passageira da rota não vira atalho.

## 2. Lembrete que mentia

`app/api/cron/send-reminders/route.ts` (carta D+1 "You signed up for Kineo but haven't made your first film yet") não conferia nada. Está ligada em produção.

- Medido: **130 envios em 30 dias; 2 foram para quem já tinha filme pronto** (35 na história inteira, 245 envios).
- Conserto: antes de enviar, lê `videos` dos candidatos; qualquer linha com status diferente de `failed` (pronta ou em produção) tira a pessoa da lista. É a mesma régua da carta de região (`app/api/admin/send-region-first-film`). Se a leitura falha, nenhuma carta sai (falha fechada).
- `lib/lifecycle/regionFirstFilmEmail.ts:166` (carta do passe): **não mexi.** Ela só sai pela rota de admin, que já tira quem fez filme ao montar a lista. E nunca foi enviada: 0 `region_first_film_emailed` na história.

## Leitura semanal (para o diretor Gemini)

```sql
-- Respostas da pesquisa de saída do checkout, últimos 7 dias (até 30/11 o evento era checkout_cancel_reason)
with r as (
  select created_at, name,
         coalesce(metadata->>'reason', metadata->>'motivo') motivo,
         metadata->>'tier' plano, metadata->>'billing' ciclo,
         coalesce(metadata->>'surface','checkout_cancelled') tela, metadata->>'origin' origem, left(metadata->>'text',140) texto
  from events
  where name in ('checkout_exit_reason','checkout_cancel_reason') and created_at > now() - interval '7 days'
    and coalesce(metadata->>'is_bot','false') <> 'true'
)
select 'resposta' tipo, motivo, plano, ciclo, tela, origem, texto, to_char(created_at at time zone 'America/Sao_Paulo','DD/MM HH24:MI') quando from r
union all
select 'resumo', null, null, null, null, null,
  (select count(*) from events where name='checkout_exit_question_shown' and created_at > now()-interval '7 days')::text || ' viram · ' ||
  (select count(*) from r)::text || ' responderam · ' ||
  (select count(*) from events where name='checkout_exit_question_closed' and created_at > now()-interval '7 days')::text || ' fecharam no x', null
order by tipo, quando desc;
```

Motivos: `preco` (Price), `testar_antes` (I want to try it first), `so_olhando` (Just looking), `outro` (Other reason, com frase opcional já limpa de e-mail, link e telefone).

## Guardiões

- `scripts/test-conversao-a-0112.mts` (novo): política da rota para a pergunta e para o banner, marca do clique, lembrete EXECUTADO com banco e Resend falsos (quem tem filme pronto ou em produção não recebe; falha na leitura = nada sai). 8 mutantes.
- `scripts/test-ataque-checkout-3011.mts`: casos "home, nada" e "visitante sem cookie, nada" eram o defeito; agora home e /film-complete perguntam, login e /v não, visitante com marca de 1 h pergunta, com marca de 25 h não; bloco V com os achados do revisor (pago, cadastro, descanso de 7 dias, atalho de 10 min, pageshow e clique). 2244 verificações, 26 mutantes (14 novos).

## Provas no navegador interno (servidor local, sem Stripe, nada cobrado)

- `/checkout/cancelled` a 1920 (`01`) e 390 (`02`): pergunta visível logo abaixo do botão "Try secure checkout again". Clique em "Price" gravou `checkout_exit_reason {reason: preco, tier: starter, billing: monthly, surface: checkout_cancelled, origin: volta}`.
- Visitante: "Get Creator" no /pricing gravou a marca; de volta ao site, a pergunta apareceu. Na home (`03`), sem marca nada aparece; com a marca e o `pageshow` persistido (o "voltar" do navegador), a faixa aparece no topo e a marca é consumida.
- `/pricing?checkout_error=…` com marca: nenhuma pergunta, marca apagada.
