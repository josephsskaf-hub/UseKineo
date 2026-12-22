-- KINEO-CONTA-TRANCADA-2212 — retrato de public.profiles e public.videos no banco no ar (22/12/2026 15:34), para teste em memória.
-- Só estrutura e regras: nenhuma linha de cliente.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
grant usage on schema public to anon, authenticated, service_role;
create schema auth;
grant usage on schema auth to anon, authenticated, service_role;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text, plan text default 'free', scripts_generated integer default 0, created_at timestamptz default now(), email text,
  is_pro boolean not null default false, generations_used integer not null default 0, stripe_customer_id text, stripe_subscription_id text,
  video_credits integer default 0, cinematic_tokens integer default 0, reminder_sent_at timestamptz, youtube_tokens jsonb, paddle_customer_id text,
  paddle_subscription_id text, billing_provider text, gclid text, utm_source text, signup_country text, free_ai_generate_used boolean not null default false,
  activation_nudge_sent_at timestamptz, referral_code text, referred_by uuid, referral_reward_granted boolean default false, referral_count integer default 0,
  video_rescue_sent_at timestamptz, affiliate_id uuid, avatar_credits integer not null default 0, avatar_launch_emailed boolean not null default false,
  avatar_face_url text, paypal_subscription_id text, has_paid boolean not null default false, last_ip text, last_country text,
  pack_offer_emailed boolean not null default false, signup_utm_source text, signup_utm_medium text, signup_utm_campaign text, signup_referrer text,
  offer290_used boolean not null default false, abandon_emailed boolean not null default false, dfy_offer_emailed boolean not null default false,
  feature_announce_emailed boolean not null default false, voice_clone_id text, free_upsell_emailed boolean not null default false,
  email_opted_out boolean not null default false, email_opted_out_at timestamptz, stalled_rescue_emailed boolean not null default false,
  plan_expires_at timestamptz, pilot_offer_emailed boolean not null default false, cap_hit_sent_at timestamptz, video_ready_sent_at timestamptz,
  comeback50_emailed boolean not null default false, credits_back_sent_at timestamptz, post_nudge_sent_at timestamptz, trial_status text,
  trial_ends_at timestamptz, trial_credits_used integer not null default 0, trial_extended boolean not null default false, trial_variant text,
  trial_credits_granted integer not null default 0, trial_downgraded_at timestamptz, stalled_rescue_sent_at timestamptz, signup_surface text,
  ads_access_until timestamptz, dodo_subscription_id text
);
create unique index profiles_referral_code_key on public.profiles using btree (referral_code) where (referral_code is not null);

create table public.videos (
  id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade, title text, video_url text, thumbnail_url text, platform text,
  duration integer, quality_mode text, credits_used integer, niche text, topic text, script text, hashtags jsonb, youtube_description text, status text,
  created_at timestamptz default now(), updated_at timestamptz default now(), render_id text, final_video_url text, prompt text, duration_seconds integer,
  quality text, thumb_url text, enhanced_url text, enhance_request_id text, enhanced_at timestamptz, published_at timestamptz, published_via text, engine_used text
);

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
begin
  insert into public.profiles (id, email, video_credits, free_ai_generate_used)
  values (new.id, new.email, 0, false)
  on conflict (id) do nothing;
  return new;
end;
$function$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.ads_access_client_guard() returns trigger language plpgsql set search_path to '' as $function$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.ads_access_until := null;
  elsif new.ads_access_until is distinct from old.ads_access_until then
    new.ads_access_until := old.ads_access_until;
  end if;
  return new;
end $function$;

create or replace function public.enforce_profile_client_guard() returns trigger language plpgsql set search_path to '' as $function$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  new.is_pro   := coalesce(new.is_pro, false)   and coalesce(old.is_pro, false);
  new.has_paid := coalesce(new.has_paid, false) and coalesce(old.has_paid, false);
  if new.plan is distinct from old.plan and coalesce(new.plan, 'free') <> 'free' then
    new.plan := old.plan;
  end if;
  if coalesce(new.video_credits, 0) > coalesce(old.video_credits, 0) then
    new.video_credits := old.video_credits;
  end if;
  if coalesce(new.cinematic_tokens, 0) > coalesce(old.cinematic_tokens, 0) then
    new.cinematic_tokens := old.cinematic_tokens;
  end if;
  if coalesce(new.avatar_credits, 0) > coalesce(old.avatar_credits, 0) then
    new.avatar_credits := old.avatar_credits;
  end if;
  new.offer290_used           := coalesce(new.offer290_used, false)           or coalesce(old.offer290_used, false);
  new.free_ai_generate_used   := coalesce(new.free_ai_generate_used, false)   or coalesce(old.free_ai_generate_used, false);
  new.referral_reward_granted := coalesce(new.referral_reward_granted, false) or coalesce(old.referral_reward_granted, false);
  new.referral_count := old.referral_count;
  if new.stripe_subscription_id is not null and new.stripe_subscription_id is distinct from old.stripe_subscription_id then
    new.stripe_subscription_id := old.stripe_subscription_id;
  end if;
  if new.stripe_customer_id is not null and new.stripe_customer_id is distinct from old.stripe_customer_id then
    new.stripe_customer_id := old.stripe_customer_id;
  end if;
  if new.paypal_subscription_id is not null and new.paypal_subscription_id is distinct from old.paypal_subscription_id then
    new.paypal_subscription_id := old.paypal_subscription_id;
  end if;
  if new.paddle_subscription_id is not null and new.paddle_subscription_id is distinct from old.paddle_subscription_id then
    new.paddle_subscription_id := old.paddle_subscription_id;
  end if;
  if new.billing_provider is not null and new.billing_provider is distinct from old.billing_provider then
    new.billing_provider := old.billing_provider;
  end if;
  return new;
end;
$function$;
create trigger ads_access_client_guard before insert or update on public.profiles for each row execute function public.ads_access_client_guard();
create trigger enforce_profile_client_guard before update on public.profiles for each row execute function public.enforce_profile_client_guard();

create or replace function public.update_updated_at() returns trigger language plpgsql set search_path to 'public', 'pg_temp' as $function$
begin
  new.updated_at = now();
  return new;
end;
$function$;
create or replace function public.guard_video_engine_used() returns trigger language plpgsql set search_path to '' as $function$
begin
  if current_user not in ('postgres', 'service_role') and
    ((tg_op = 'INSERT' and new.engine_used is not null) or
     (tg_op = 'UPDATE' and new.engine_used is distinct from old.engine_used)) then
    raise exception 'engine_used is assigned by the verified render pipeline' using errcode = '42501';
  end if;
  return new;
end;
$function$;
create trigger set_videos_updated_at before update on public.videos for each row execute function public.update_updated_at();
create trigger videos_engine_used_server_only before insert or update of engine_used on public.videos for each row execute function public.guard_video_engine_used();

alter table public.profiles enable row level security;
alter table public.videos enable row level security;
create policy "Users own profile" on public.profiles for all using (auth.uid() = id);
create policy "Users can view own videos" on public.videos for select using (auth.uid() = user_id);
create policy "Users can insert own videos" on public.videos for insert with check (auth.uid() = user_id);
create policy "Users can update own videos" on public.videos for update using (auth.uid() = user_id);
create policy "Users can delete own videos" on public.videos for delete using (auth.uid() = user_id);
grant all on public.profiles, public.videos to anon, authenticated, service_role;

