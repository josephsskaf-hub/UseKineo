-- KINEO-ATAQUE-CHECKOUT-3011 · medição (SÓ SELECT; rodar no projeto de produção cqqukkvjjrguayiyjvhh).
-- Dia em horário de Brasília. Contas da casa e robôs fora (metadata->>'is_bot' = 'true' sai; as contas internas saem pela lista
-- de e-mails de lib/internalAccounts, aqui pelo domínio da casa e pelo e-mail do fundador — ajuste a lista se ela crescer).
-- Eventos: checkout_exit_question_shown · checkout_exit_reason · checkout_exit_question_closed ·
--          checkout_free_film_invite_shown · checkout_free_film_invite_clicked · checkout_started (servidor).

-- 1) POR DIA: quem viu a pergunta, quem respondeu, os motivos e quem fechou sem responder.
with ev as (
  select e.*, (e.created_at at time zone 'America/Sao_Paulo')::date as dia
  from events e
  left join auth.users u on u.id = e.user_id
  where e.created_at > now() - interval '30 days'
    and coalesce(e.metadata->>'is_bot', 'false') <> 'true'
    and coalesce(u.email, '') not ilike '%@usekineo.com'
    and coalesce(u.email, '') <> 'josephsskaf@gmail.com'
    and e.name in ('checkout_exit_question_shown', 'checkout_exit_reason', 'checkout_exit_question_closed', 'checkout_started')
)
select dia,
  count(distinct user_id) filter (where name = 'checkout_started')               as abriram_checkout,
  count(distinct user_id) filter (where name = 'checkout_exit_question_shown')   as viram_pergunta, -- só contas: o visitante (sem user_id) aparece na consulta 2
  count(*) filter (where name = 'checkout_exit_question_shown' and user_id is null) as visitantes_viram,
  count(distinct user_id) filter (where name = 'checkout_exit_reason')           as responderam,
  count(distinct user_id) filter (where name = 'checkout_exit_reason' and metadata->>'reason' = 'preco')        as preco,
  count(distinct user_id) filter (where name = 'checkout_exit_reason' and metadata->>'reason' = 'testar_antes') as testar_antes,
  count(distinct user_id) filter (where name = 'checkout_exit_reason' and metadata->>'reason' = 'so_olhando')   as so_olhando,
  count(distinct user_id) filter (where name = 'checkout_exit_reason' and metadata->>'reason' = 'outro')        as outro,
  count(distinct user_id) filter (where name = 'checkout_exit_question_closed')  as fecharam_sem_responder,
  count(distinct user_id) filter (where name = 'checkout_exit_reason' and metadata->>'origin' = 'volta')   as responderam_na_tela_de_volta,
  count(distinct user_id) filter (where name = 'checkout_exit_reason' and metadata->>'origin' = 'retorno') as responderam_ao_voltar_ao_site
from ev
group by dia
order by dia desc;

-- 2) OS MOTIVOS COM PLANO E CICLO (e a frase de "Outro motivo", já limpa no navegador: sem e-mail, link nem telefone; até 140 letras).
select (created_at at time zone 'America/Sao_Paulo') as quando, user_id,
  metadata->>'reason' as motivo, metadata->>'tier' as plano, metadata->>'billing' as ciclo,
  metadata->>'surface' as tela, metadata->>'origin' as origem, metadata->>'lang' as lingua, metadata->>'text' as frase
from events
where name = 'checkout_exit_reason' and created_at > now() - interval '30 days'
  and coalesce(metadata->>'is_bot', 'false') <> 'true'
order by created_at desc;

-- 3) CONVITE "FILME GRÁTIS ANTES": por dia, quem viu, quem clicou, quem fez o 1º filme DEPOIS do clique (e em quanto tempo) e quem
--    pagou DEPOIS do clique. Mesmos filtros da consulta 1: sem robô e sem conta da casa (revisor independente 30/11, achado 4).
with fora_da_casa as (
  select e.* from events e
  left join auth.users u on u.id = e.user_id
  where e.created_at > now() - interval '30 days'
    and coalesce(e.metadata->>'is_bot', 'false') <> 'true'
    and coalesce(u.email, '') not ilike '%@usekineo.com'
    and coalesce(u.email, '') <> 'josephsskaf@gmail.com'
),
cliques as (
  select user_id, min(created_at) as clicou_em, (min(created_at) at time zone 'America/Sao_Paulo')::date as dia
  from fora_da_casa
  where name = 'checkout_free_film_invite_clicked' and user_id is not null
  group by user_id
),
vistos as (
  select (created_at at time zone 'America/Sao_Paulo')::date as dia, count(distinct user_id) as viram
  from fora_da_casa
  where name = 'checkout_free_film_invite_shown'
  group by 1
),
primeiro_filme as (
  select user_id, min(created_at) as primeiro_em
  from videos
  where status = 'completed' and coalesce(nullif(final_video_url, ''), nullif(video_url, '')) is not null
  group by user_id
),
pagou_depois as (
  -- payment_success = o evento de pagamento confirmado (6 em 30 dias, medido em 30/11); só conta o que veio DEPOIS do clique
  select distinct c.user_id from cliques c
  join events p on p.user_id = c.user_id and p.name = 'payment_success' and p.created_at > c.clicou_em
)
select coalesce(c.dia, v.dia) as dia,
  coalesce(max(v.viram), 0) as viram_convite,
  count(distinct c.user_id) as clicaram,
  count(distinct c.user_id) filter (where pf.primeiro_em > c.clicou_em) as fizeram_1o_filme_depois,
  round(avg(extract(epoch from (pf.primeiro_em - c.clicou_em)) / 60) filter (where pf.primeiro_em > c.clicou_em)) as minutos_ate_o_filme,
  count(distinct c.user_id) filter (where c.user_id in (select user_id from pagou_depois)) as pagaram_depois
from cliques c
full join vistos v on v.dia = c.dia
left join primeiro_filme pf on pf.user_id = c.user_id
group by coalesce(c.dia, v.dia)
order by dia desc;
