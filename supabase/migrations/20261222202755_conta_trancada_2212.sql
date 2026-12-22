-- KINEO-CONTA-TRANCADA-2212 — a pessoa logada lê e atualiza a própria conta e os próprios vídeos; criar, apagar e mudar
-- campo de saldo, plano, teste grátis ou vínculo é só do servidor (service_role) e do gatilho de cadastro (handle_new_user).
-- Pode rodar de novo sem efeito extra. Não muda nenhuma linha de cliente. Rodar inteiro numa transação (apply_migration já faz isso).
set local lock_timeout = '5s';

-- 1) CONTAS ------------------------------------------------------------------------------------------------------------
revoke insert, delete, truncate, references, trigger on table public.profiles from anon, authenticated;

drop policy if exists "Users own profile" on public.profiles;
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles for select using ((select auth.uid()) = id);
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- A guarda parte da linha guardada: campo fora da lista não muda pelo navegador, inclusive coluna criada depois.
create or replace function public.enforce_profile_client_guard()
 returns trigger
 language plpgsql
 set search_path to ''
as $function$
declare
  linha public.profiles%rowtype;
begin
  -- Only the public API roles are constrained. service_role / postgres / supabase_* pass through.
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  linha := old;

  -- livres: dados da própria pessoa e origem do cadastro.
  linha.name                := new.name;
  linha.avatar_face_url     := new.avatar_face_url;
  linha.voice_clone_id      := new.voice_clone_id;
  linha.last_ip             := new.last_ip;
  linha.last_country        := new.last_country;
  linha.gclid               := new.gclid;
  linha.utm_source          := new.utm_source;
  linha.signup_utm_source   := new.signup_utm_source;
  linha.signup_utm_medium   := new.signup_utm_medium;
  linha.signup_utm_campaign := new.signup_utm_campaign;
  linha.signup_referrer     := new.signup_referrer;
  linha.signup_surface      := new.signup_surface;

  -- só a primeira escrita vale.
  if coalesce(old.signup_country, '') = '' then linha.signup_country := new.signup_country; end if;
  if coalesce(old.referral_code, '') = '' then linha.referral_code := new.referral_code; end if;

  -- contador de uso: só sobe.
  linha.generations_used := greatest(coalesce(new.generations_used, 0), coalesce(old.generations_used, 0));

  -- plano: manter ou, com assinatura anotada (é o checkout limpando a vencida), cair para 'free'. Cortesia não tem assinatura: quem encerra é o
  -- servidor, que também devolve o crédito dela. has_paid não está aqui: só o servidor muda.
  linha.is_pro := coalesce(new.is_pro, false) and coalesce(old.is_pro, false);
  if new.plan = 'free' and (old.stripe_subscription_id is not null or old.paypal_subscription_id is not null) then linha.plan := 'free'; end if;

  -- saldos: manter ou descer.
  if coalesce(new.video_credits, 0) <= coalesce(old.video_credits, 0) then linha.video_credits := new.video_credits; end if;
  if coalesce(new.cinematic_tokens, 0) <= coalesce(old.cinematic_tokens, 0) then linha.cinematic_tokens := new.cinematic_tokens; end if;
  if coalesce(new.avatar_credits, 0) <= coalesce(old.avatar_credits, 0) then linha.avatar_credits := new.avatar_credits; end if;

  -- marcas de "já usou": só de falso para verdadeiro.
  linha.offer290_used           := coalesce(new.offer290_used, false)           or coalesce(old.offer290_used, false);
  linha.free_ai_generate_used   := coalesce(new.free_ai_generate_used, false)   or coalesce(old.free_ai_generate_used, false);
  linha.referral_reward_granted := coalesce(new.referral_reward_granted, false) or coalesce(old.referral_reward_granted, false);

  -- vínculos de cobrança: manter; limpar só em conta sem plano pago. Sem o vínculo, o aviso de fim da assinatura não acha a conta e o plano não acaba.
  if coalesce(linha.plan, 'free') = 'free' and not linha.is_pro then
    if new.stripe_subscription_id is null then linha.stripe_subscription_id := null; end if;
    if new.stripe_customer_id     is null then linha.stripe_customer_id     := null; end if;
    if new.paypal_subscription_id is null then linha.paypal_subscription_id := null; end if;
    if new.paddle_subscription_id is null then linha.paddle_subscription_id := null; end if;
    if new.billing_provider       is null then linha.billing_provider       := null; end if;
  end if;

  return linha;
end;
$function$;

-- 2) VÍDEOS ------------------------------------------------------------------------------------------------------------
revoke insert, delete, truncate, references, trigger on table public.videos from anon, authenticated;
drop policy if exists "Users can insert own videos" on public.videos;
drop policy if exists "Users can delete own videos" on public.videos;

create or replace function public.videos_client_guard()
 returns trigger
 language plpgsql
 set search_path to ''
as $function$
declare
  linha public.videos%rowtype;
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  linha := old;
  linha.title               := new.title;
  linha.youtube_description := new.youtube_description;
  linha.hashtags            := new.hashtags;
  linha.updated_at          := new.updated_at;

  -- cancelar o que ainda está em andamento.
  if old.status = 'processing' and new.status in ('cancelled', 'failed') then
    linha.status := new.status;
    if coalesce(new.credits_used, 0) <= coalesce(old.credits_used, 0) then linha.credits_used := new.credits_used; end if;
  end if;

  return linha;
end;
$function$;

drop trigger if exists videos_client_guard on public.videos;
create trigger videos_client_guard before update on public.videos for each row execute function public.videos_client_guard();
