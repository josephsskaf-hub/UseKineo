-- KINEO-LEMBRETE-1H-0912 — dono 09/12 17:45 ("fluxo ruim no pagamento") + pesquisa de concorrentes da CEO (item 8):
-- o ÚNICO e-mail de checkout abandonado sai ~1 hora depois da abertura não paga, não 24 h.
-- Muda UMA condição da public.checkout_reminder_snapshot_2611: a idade mínima da abertura vai de 24 horas para 1 hora.
-- Todo o resto (uma carta por conta e por caixa, opt-out, descadastro, já pagou, carta antiga de recuperação, conta
-- interna, e-mail confirmado, sessão mais nova da conta) continua igual, porque a função é reescrita a partir da
-- definição VIVA e só a linha abaixo troca. Se a linha não existir exatamente uma vez, a migration aborta sem mudar nada.
-- Precisa da revisão do outro CEO antes de aplicar (CLAUDE.md). Reversão: a mesma troca ao contrário ('1 hour' → '24 hours').
-- Ordem segura: o código novo (janela de 1 a 24 h) sem esta migration não envia nada (a função ainda exige 24 h e a janela
-- termina em 24 h); esta migration sem o código novo também não muda nada visível (o código velho só olha 24 a 48 h).
do $$
declare
  def text := pg_get_functiondef('public.checkout_reminder_snapshot_2611(uuid,text)'::regprocedure);
  antes constant text := 'started.created_at<=now()-interval ''24 hours''';
  depois constant text := 'started.created_at<=now()-interval ''1 hour''';
  n int;
begin
  n := (length(def) - length(replace(def, antes, ''))) / length(antes);
  if n <> 1 then
    raise exception 'checkout_reminder_1h_0912: expected exactly one "%" in the live function, found %', antes, n;
  end if;
  execute replace(def, antes, depois);
end
$$;
