# Funil #2 (01/12): 1º filme → pagante

Banco cqqukkvjjrguayiyjvhh. Tudo só leitura. Medido em 01/12/2026, 20:55 (relógio do PC).

## Definição exata
- **Base (1º filme):** a pessoa (`videos.user_id`) cujo 1º vídeo `status='completed'` (`min(created_at)`) cai na coorte. A coorte é o mês do 1º filme.
- **Pagante depois do 1º filme:** um evento `payment_success` (gravado pelo `/api/stripe/webhook`) com `created_at` **depois** do 1º filme.
- **Não entram como conversão:** pessoas que já pagavam antes do 1º filme, ou seja, com `payment_success` anterior ou igual ao 1º filme.
- **Número largo, só para comparar:** `profiles.has_paid = true` hoje, entre todos da coorte, inclusive quem pagou antes.

## Resultado de 01/12
| Coorte do 1º filme | Base | Pagou depois do filme | % estrito | has_paid hoje (largo) | % largo | Já pagava antes |
|---|---|---|---|---|---|---|
| 2026-09 | 379 | 0 | 0,0% | 6 | 1,6% | 6 |
| 2026-10 | 428 | 2 | 0,5% | 5 | 1,2% | 3 |
| 2026-11 | 162 | 2 | **1,2%** | 6 | **3,7%** | 4 |

**Os 3,2% não batem com a definição estrita.** Eles só se aproximam do número largo de novembro (3,7%), e 4 dos 6 pagantes desse número já pagavam antes do 1º filme. Pela definição estrita, a base real de novembro é **2 em 162 (1,2%)**. Por isso, a meta de 6% deve ser medida no número estrito.

Ofertas desde 01/11, em pessoas distintas, com quem pagou depois do clique ou da impressão:
- `film15_full_offer_viewed`: 60 viram e 2 pagaram depois.
- `film15_full_offer_clicked`: 13 clicaram e 1 pagou depois.
- `download_upsell_viewed` (v1, filme com marca): 32 viram e 0 pagaram.
- `download_upsell_clicked` (v1): 2 clicaram e 0 pagaram.
- O cartão novo do filme limpo (`download_upsell_clean_0112`) ainda não foi publicado.

## Consulta 1: a taxa por coorte
```sql
with primeiro as (
  select user_id, min(created_at) pf from videos
  where status = 'completed' and user_id is not null group by user_id
), pago as (
  select user_id, min(created_at) pp from events
  where name = 'payment_success' and user_id is not null group by user_id
)
select to_char(date_trunc('month', p.pf), 'YYYY-MM') as coorte,
       count(*) as base_1o_filme,
       count(*) filter (where pg.pp > p.pf) as pagou_depois,
       round(100.0 * count(*) filter (where pg.pp > p.pf) / count(*), 2) as pct_estrito,
       count(*) filter (where pr.has_paid) as has_paid_hoje,
       round(100.0 * count(*) filter (where pr.has_paid) / count(*), 2) as pct_largo,
       count(*) filter (where pg.pp <= p.pf) as ja_pagava_antes
from primeiro p
join profiles pr on pr.id = p.user_id
left join pago pg using (user_id)
where p.pf >= '2026-09-01'
group by 1 order by 1;
```

## Consulta 2: as ofertas (film15_full_offer_clicked e download_upsell_clicked)
`version` separa os cartões: `upsell_filme15_2610_v1` é a versão completa; `download_upsell_v1` é o filme com marca; `download_upsell_clean_0112` é o filme limpo, novo. No `film15_full_offer_*`, `offer_tier`/`offer_version` dizem o plano mostrado: depois desta entrega, `starter`/`versao_completa_starter_1111`; antes, `basic`/`film_ready_creator_primary_2511`.
```sql
with ofertas as (
  select name, coalesce(metadata->>'version', '') as versao, coalesce(metadata->>'offer_tier', '') as plano,
         user_id, min(created_at) as primeira
  from events
  where name in ('film15_full_offer_viewed', 'film15_full_offer_clicked', 'download_upsell_viewed', 'download_upsell_clicked')
    and created_at >= '2026-12-02' and user_id is not null
  group by 1, 2, 3, 4
), pago as (
  select user_id, min(created_at) pp from events
  where name = 'payment_success' and user_id is not null group by user_id
)
select o.name, o.versao, o.plano, count(*) as pessoas,
       count(*) filter (where pg.pp > o.primeira) as pagaram_depois,
       round(100.0 * count(*) filter (where pg.pp > o.primeira) / count(*), 1) as pct
from ofertas o left join pago pg using (user_id)
group by 1, 2, 3 order by 1, 2, 3;
```

## Consulta 3: o checkout aberto pelo cartão do filme limpo
O link leva `intent_campaign=download_upsell_clean_0112` até a Stripe. O pagamento grava a campanha no `payment_success`.
```sql
select count(*) as pagamentos, count(distinct user_id) as pessoas
from events
where name = 'payment_success' and metadata->>'intent_campaign' = 'download_upsell_clean_0112';
```

## Ressalva
O `payment_success` só existe com o webhook gravando. Pagamento sem esse evento aparece apenas no número largo (`has_paid`). Contas de teste e do fundador não foram retiradas: com base de 162, cada uma pesa 0,6 ponto.
