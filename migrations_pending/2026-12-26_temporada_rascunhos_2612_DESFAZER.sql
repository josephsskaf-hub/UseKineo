-- Desfaz os rascunhos da temporada. Não roda com história de alguém guardada: ela só existe aqui.
do $undo$
begin
  if to_regclass('public.season_drafts') is null then
    return;
  end if;
  lock table public.season_drafts in access exclusive mode;
  if exists (select 1 from public.season_drafts where status in ('ready', 'writing')) then
    raise exception 'season_drafts has seasons: archive them first';
  end if;
  drop table public.season_drafts;
end
$undo$;
