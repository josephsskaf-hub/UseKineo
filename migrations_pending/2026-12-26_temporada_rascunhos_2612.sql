-- TEMPORADA-2612 (T1) — a temporada que está sendo escrita. A escrita corre no servidor por até dois minutos; a tela lê daqui o que já nasceu, e a pessoa pode fechar a
-- aba e voltar. Não tem crédito, preço nem filme. Só o servidor (service_role) lê e escreve: a rota entrega a cada pessoa o que é dela, sem o segredo da história
-- enquanto ela nasce. Sem esta tabela a rota responde que não deu, e nada mais no site muda. O pedido e os episódios são outra migração (2026-12-26_temporada_2612).
create table if not exists public.season_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'writing' check (status in ('writing', 'ready', 'failed')),
  -- escreve: nascendo · confere: a segunda leitura
  stage text check (stage is null or stage in ('escreve', 'confere')),
  idea text not null check (char_length(idea) between 1 and 1000),
  choices jsonb not null check (jsonb_typeof(choices) = 'object'),
  -- enquanto nasce, só o que a tela mostra; pronta, a temporada inteira
  season jsonb,
  notes jsonb,
  report jsonb,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint season_drafts_ready check (status <> 'ready' or (season is not null and jsonb_typeof(season) = 'object'))
);
-- uma escrita por pessoa de cada vez: pedir outra para a primeira
create unique index if not exists season_drafts_one_writing on public.season_drafts (user_id) where status = 'writing';
create index if not exists season_drafts_user on public.season_drafts (user_id, created_at desc);

alter table public.season_drafts enable row level security;
revoke all on table public.season_drafts from anon, authenticated, public, service_role;
grant select, insert, update, delete on table public.season_drafts to service_role;
