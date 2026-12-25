// As duas funções de crédito como estão em produção (lidas em 25/12).
export const BASE = `
create role anon; create role authenticated; create role service_role;
create table profiles (id uuid primary key, video_credits integer, avatar_credits integer);
create table credit_debits (render_id text primary key, user_id uuid not null, kind text not null, amount integer not null, created_at timestamptz not null default now(), refunded_at timestamptz);
create table events (id uuid primary key default gen_random_uuid(), user_id uuid, name text not null, metadata jsonb default '{}'::jsonb, path text, session_id text, created_at timestamptz default now());
create function public.add_video_credits(p_user uuid, p_amount integer) returns void language sql security definer set search_path to 'public', 'pg_temp' as $f$ update public.profiles set video_credits = coalesce(video_credits, 0) + p_amount where id = p_user; $f$;
create function public.refund_render_credits(p_render text) returns integer language plpgsql security definer set search_path to 'public' as $f$ declare v_user uuid; v_amount int; v_kind text; begin
 update credit_debits set refunded_at = now() where render_id = p_render and refunded_at is null returning user_id, amount, kind into v_user, v_amount, v_kind;
 if v_user is null or coalesce(v_amount, 0) <= 0 then return 0; end if;
 if v_kind = 'avatar' then update profiles set avatar_credits = coalesce(avatar_credits, 0) + v_amount where id = v_user;
 else update profiles set video_credits = coalesce(video_credits, 0) + v_amount where id = v_user; end if; return v_amount; end $f$;
revoke all on function public.refund_render_credits(text) from public, anon, authenticated; grant execute on function public.refund_render_credits(text) to service_role;`
