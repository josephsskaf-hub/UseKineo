-- Painel de filmes. A leitura usa o mesmo instante para as duas semanas.
begin;
create function public.admin_quem_fez_0201(p_agora timestamptz)
returns jsonb
language plpgsql stable security invoker
set search_path = ''
-- Planejar com as datas reais da janela, inclusive em chamadas repetidas.
set plan_cache_mode = force_custom_plan
as $$
begin
return (
with filmes as materialized (
  select v.id, v.user_id, v.created_at, v.title, v.duration, v.engine_used, v.thumbnail_url,
         v.render_id::text as render_id, coalesce(nullif(v.final_video_url,''), v.video_url) as link,
         p.email, p.plan, p.has_paid, p.video_credits, coalesce(nullif(p.last_country,''),p.signup_country) as pais
  from public.videos v join public.profiles p on p.id = v.user_id
  where v.status = 'completed' and v.created_at between p_agora - interval '336 hours' and p_agora
    and nullif(btrim(p.email),'') is not null
    and not (lower(btrim(p.email)) like any (array[
      '%@usekineo.com','%@shortsforgeai.com','%@theresanaiforthat.com','test%','%mailinator%','smoketest%'
    ]))
    -- Os prefixos de lib/internalAccounts.ts cobrem também os endereços exatos.
    and md5(left(lower(btrim(p.email)),7)) <> '85be3145370f6ea4d7a5ad51f17731ab'
    and md5(left(lower(btrim(p.email)),12)) <> '33d2fdc26ea945cc3ae1cec87365f98b'
    and md5(left(lower(btrim(p.email)),11)) <> 'cd92db643de2e2b2440caf65087e6fd2'
    and md5(left(lower(btrim(p.email)),10)) <> '89ece0217dea7cd99cdc915b3cf44697'
),
-- Uma faixa por conta em events_user_created_idx, com um dia de folga para o pedido.
eventos as materialized (
  select e.user_id, e.created_at as em, e.name, e.session_id,
    coalesce(e.metadata->>'is_bot','') as bot,
    coalesce(e.metadata->>'ua_class','') = 'bot' as automatico,
    coalesce(e.metadata->>'prefetch','') = 'true' as prefetch,
    case when e.name in ('payment_success','subscription_invoice_paid') then e.metadata end as recibo,
    case when e.name not in ('visit_tab_hidden','visit_page_seen','cinematic_submission_claim') then
      coalesce(nullif(e.metadata->>'video_id',''),nullif(e.metadata->>'source_video_id','')) end as video,
    case when e.name not in ('visit_tab_hidden','visit_page_seen','cinematic_submission_claim') then
      nullif(e.metadata->>'render_id','') end as render,
    case when e.name in ('generate_completed','video_generation_completed','video_ready_viewed','result_video_value_sampled',
      'video_downloaded','video_shared','film_reveal_played_5s','film15_free_film_watched','film_return_watched','premiere_ready_seen')
      then nullif(e.metadata->>'attempt_id','') end as tentativa
  from (select distinct user_id from filmes) u
  cross join lateral (
    select user_id, created_at, name, session_id, metadata from public.events
    where user_id = u.user_id and created_at between p_agora - interval '360 hours' and p_agora
      and name in ('cinematic_submission_claim','compose_submission_claim','render_wait_abandoned',
        'video_ready_viewed','premiere_ready_seen','generate_completed','video_generation_completed',
        'film_reveal_played_5s','film15_free_film_watched','result_video_value_sampled','film_return_watched',
        'video_downloaded','video_shared','pricing_view','film_credit_plans_opened','second_film_plans_opened',
        'next_episode_generate_clicked','studio_simple_generate_clicked','kids_cartoon_generate_clicked','generate_started',
        'checkout_started','payment_success','subscription_invoice_paid','visit_page_seen','visit_tab_hidden')
      and (name <> 'premiere_ready_seen' or (coalesce(metadata->>'kind','video') = 'video'
           and coalesce(metadata->>'surface','film') in ('film','cartoon')))
    offset 0
  ) e
),
excluidas as (
  select user_id from eventos group by user_id
  having bool_or(name = 'payment_success' and (recibo->>'environment' = 'Sandbox' or recibo->'stripe_livemode' = 'false'::jsonb))
    or (bool_or(not prefetch and (automatico or bot = 'true'))
        and not bool_or(not prefetch and not automatico and bot <> 'true'
          and (bot = 'false' or name in ('video_downloaded','film_reveal_played_5s','film15_free_film_watched',
            'result_video_value_sampled','film_return_watched'))))
),
sinais as materialized (
  select * from eventos where not prefetch and not automatico and bot <> 'true'
    and (recibo->>'environment') is distinct from 'Sandbox'
    and (recibo->'stripe_livemode') is distinct from 'false'::jsonb
),
-- Mesma ligação de lerMotores: render entregue -> montagem -> sessão do pedido.
pedidos as (
  select m.user_id, m.render, min(p.em) as pedido_em
  from sinais m join sinais p on p.user_id = m.user_id and p.session_id = m.session_id
  where m.name = 'compose_submission_claim' and p.name = 'cinematic_submission_claim' and m.render is not null
  group by m.user_id, m.render
),
fila as (
  select f.*, p.pedido_em, lead(f.created_at) over ordem as proximo, lead(p.pedido_em) over ordem as novo_pedido,
    case when f.created_at < p_agora - interval '168 hours' then p_agora - interval '168 hours'
         else p_agora + interval '1 microsecond' end as fim
  from filmes f left join pedidos p on p.user_id = f.user_id and p.render = f.render_id and p.pedido_em < f.created_at
  where not exists (select 1 from excluidas x where x.user_id = f.user_id)
  window ordem as (partition by f.user_id order by f.created_at, f.id)
),
entregas as materialized (
  select f.*, least(proximo,fim) as ate from fila f
),
visitas as (
  select f.id,
    bool_or(e.name = 'render_wait_abandoned' and e.em < f.created_at and (e.render is null or e.render = f.render_id))
      or coalesce(max(e.em) filter (where e.name='visit_tab_hidden' and e.em < f.created_at)
        > coalesce(max(e.em) filter (where e.name='visit_page_seen' and e.em < f.created_at), '-infinity'),false) as saiu_antes,
    min(e.em) filter (where e.name = 'visit_tab_hidden' and e.em >= f.created_at) as saida_em,
    min(e.em) filter (where e.name = 'visit_page_seen' and e.em >= f.created_at
      and (e.em at time zone 'America/Sao_Paulo')::date > (f.created_at at time zone 'America/Sao_Paulo')::date) as voltou_em
  from entregas f join sinais e on e.user_id = f.user_id
    and e.em >= coalesce(f.pedido_em,f.created_at) and e.em < f.ate
    and e.name in ('visit_page_seen','visit_tab_hidden','render_wait_abandoned')
  group by f.id
),
tentativas as (
  select user_id,tentativa,
    (array_agg(video order by em desc) filter (where video is not null))[1] as video,
    (array_agg(render order by em desc) filter (where render is not null))[1] as render
  from sinais where tentativa is not null and name in ('generate_completed','video_generation_completed','video_ready_viewed')
  group by user_id,tentativa
),
-- Primeira assinatura paga, com os mesmos recibos de firstPaidSubscriptions.
cobrancas as (
  select user_id, em, name, recibo as m from sinais where recibo is not null
),
pagos as (
  select c.user_id, min(c.em) as em from cobrancas c
  where coalesce(c.m->>'pack','') in ('','false','0') and c.m->>'kind' is distinct from 'dfy'
    and (
      (c.name = 'payment_success' and coalesce(c.m->>'billing_reason','') not in ('subscription_cycle','subscription_update')
        and c.m->>'checkout_mode' = 'subscription' and c.m->>'amount_total' ~ '^[0-9]*[1-9][0-9]*$'
        and ((c.m->>'source' = 'stripe_webhook' and c.m->'stripe_livemode' = 'true'::jsonb
          and c.m->>'stripe_payment_status' = 'paid' and c.m->'card_trial' is distinct from 'true'::jsonb
          and nullif(c.m->>'stripe_session_id','') is not null and nullif(c.m->>'stripe_subscription_id','') is not null)
          or (c.m->>'source' = 'apple_webhook' and c.m->>'environment' = 'Production'
          and c.m->'renewal' is distinct from 'true'::jsonb and nullif(c.m->>'apple_transaction_id','') is not null)))
      or (c.name = 'subscription_invoice_paid' and c.m->>'source' = 'stripe_webhook'
        and c.m->'trial_conversion' = 'true'::jsonb and nullif(c.m->>'stripe_invoice_id','') is not null
        and nullif(c.m->>'stripe_subscription_id','') is not null and c.m->>'amount_paid' ~ '^[0-9]*[1-9][0-9]*$'
        and (c.m->'stripe_livemode' = 'true'::jsonb or (c.m->>'stripe_livemode' is null and exists (
          select 1 from cobrancas t where t.user_id = c.user_id and t.em <= c.em and t.name = 'payment_success'
            and t.m->>'source' = 'stripe_webhook' and t.m->'card_trial' = 'true'::jsonb
            and t.m->'stripe_livemode' = 'true'::jsonb and t.m->>'checkout_mode' = 'subscription'
            and nullif(t.m->>'stripe_session_id','') is not null and t.m->>'stripe_subscription_id' = c.m->>'stripe_subscription_id'
        ))))
    )
  group by c.user_id
),
-- Um sinal com id pertence ao próprio vídeo. Sem id, a ação pertence só à entrega mais recente.
acoes as (
  select e.user_id, e.em, coalesce(e.video,t.video) as video, coalesce(e.render,t.render) as render,
    e.tentativa, e.name,
    case
      when e.name in ('video_ready_viewed','premiere_ready_seen') then 'abriu'
      when e.name in ('film_reveal_played_5s','film15_free_film_watched','result_video_value_sampled','film_return_watched') then 'viu'
      when e.name = 'video_downloaded' then 'baixou'
      when e.name = 'video_shared' then 'compartilhou'
      when e.name in ('pricing_view','film_credit_plans_opened','second_film_plans_opened') then 'planos'
      when e.name = 'checkout_started' then 'pagamento'
      when e.name in ('cinematic_submission_claim','next_episode_generate_clicked','studio_simple_generate_clicked',
        'kids_cartoon_generate_clicked','generate_started') then 'pediu'
    end as acao
  from sinais e left join tentativas t on t.user_id = e.user_id and t.tentativa = e.tentativa
  where e.name not in ('visit_page_seen','visit_tab_hidden','render_wait_abandoned','compose_submission_claim',
    'generate_completed','video_generation_completed','payment_success','subscription_invoice_paid')
),
passos as (
  select f.id,e.em,e.acao,
    case when e.acao = 'viu' and e.name <> 'film_return_watched' then 5 end as segundos
  from entregas f join acoes e on e.user_id = f.user_id and e.em >= f.created_at and e.em < f.fim
  where case when e.acao in ('abriu','viu','baixou','compartilhou') then
    case when e.video is not null then e.video = f.id::text
         when e.render is not null then e.render = f.render_id
         else e.name = 'premiere_ready_seen' and e.tentativa is null and e.em < f.ate end
    else e.em < f.ate and (e.acao <> 'pediu' or e.name in ('cinematic_submission_claim','next_episode_generate_clicked')
      or e.em > f.created_at + interval '20 seconds') end
  union all
  select f.id,p.em,'pagou',null from entregas f join pagos p on p.user_id=f.user_id and p.em >= f.created_at and p.em < f.ate
  union all
  -- O link privado do e-mail é validado pelo player sem login.
  select f.id,e.created_at,'viu',3 from entregas f join public.events e on e.session_id = f.id::text
    and e.created_at >= f.created_at and e.created_at < f.fim
  where e.user_id is null and e.name = 'video_ready_email_watched' and e.metadata->>'video_id' = e.session_id
    and e.created_at between p_agora - interval '336 hours' and p_agora
    and coalesce(e.metadata->>'is_bot','') <> 'true' and coalesce(e.metadata->>'prefetch','') <> 'true'
    and coalesce(e.metadata->>'ua_class','') <> 'bot'
),
-- A primeira ocorrência por ação evita perder uma compra depois de muitas reproduções.
primeiros as (
  select distinct on (id,acao) id,em,acao,segundos from passos where acao is not null
  order by id,acao,em,segundos desc nulls last
),
linha as (
  select * from primeiros
  union all
  select f.id,f.proximo,'pronto',null from entregas f where f.proximo < f.fim
    and (f.novo_pedido >= f.created_at or (f.novo_pedido is null and exists (
      select 1 from primeiros p where p.id=f.id and p.acao='pediu')))
),
historico as (
  select id, jsonb_agg(jsonb_strip_nulls(jsonb_build_object('acao',acao,'em',em,'segundos',segundos))
    order by em,acao) as passos
  from (select l.*, row_number() over (partition by id order by em,acao) as posicao from linha l) x
  where posicao <= 30 group by id
)
select coalesce(jsonb_agg(jsonb_build_object(
  'id',f.id,'title',f.title,'duration',f.duration,'engine_used',f.engine_used,'thumbnail_url',f.thumbnail_url,
  'created_at',f.created_at,'pedido_em',f.pedido_em,'espera',extract(epoch from (f.created_at - f.pedido_em)),
  'user_id',f.user_id,'email',f.email,'plan',f.plan,'has_paid',f.has_paid,'video_credits',f.video_credits,'pais',f.pais,
  'nota',n.nota,'saiu_antes',coalesce(v.saiu_antes,false),'saida_em',v.saida_em,'voltou_em',v.voltou_em,
  'passos',coalesce(h.passos,'[]'::jsonb)
) order by f.created_at desc,f.id), '[]'::jsonb)
from entregas f left join visitas v on v.id = f.id left join historico h on h.id = f.id
left join public.film_review_notes n on f.created_at >= p_agora - interval '168 hours'
  and n.link = f.link and n.produto = 'filme' and n.fonte = 'gemini'
);
end;
$$;

revoke all on function public.admin_quem_fez_0201(timestamptz) from public, anon, authenticated;
grant execute on function public.admin_quem_fez_0201(timestamptz) to service_role;
commit;
