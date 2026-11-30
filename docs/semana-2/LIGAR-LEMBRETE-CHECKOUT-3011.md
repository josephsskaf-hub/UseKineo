# Lembrete único de checkout · pronto para a CEO ligar · 30/11/2026

Branch `codex/lembrete-checkout-3011`, sobre a origin/main `b3be388f7`. Os commits 0bc54ecc0 e c36726a10 da `codex/checkout-abandonado-2511` entraram limpos (sem conflito). A chave estava **OFF** nesta entrega. **ATUALIZADO 30/11 ~15:00:** com o sim do dono ("A pode ir"), a CEO aplicou a migration, gravou o marco (17:57 UTC) e pôs o canário na Vercel; a chave passou a **ON** (`CHECKOUT_REMINDER_24H_ENABLED = true`) na branch `codex/lembrete-migration-3011`, com o guardião ancorado em ON: as 5 rotas legadas pausam no topo do handler, o cron roda só o lote novo e, sem o marco, o lote não reivindica nem sela. Nenhuma migration foi aplicada, nenhum evento gravado e nenhum e-mail enviado. Em produção só rodaram SELECT e EXPLAIN. O SIM do dono para ligar veio em 30/11 ("Sim, segue").

## 1. O defeito que impedia qualquer envio (consertado aqui)

A versão de 26/11 exigia `profiles.stripe_customer_id` na fila, no snapshot e na checagem Stripe. Em produção esse campo **nunca** existe em conta grátis:

| Contas com `checkout_started` (todas) | 328 |
|---|---|
| grátis (sem pagamento, plano free) | 299 |
| grátis **com** `stripe_customer_id` | **1** |
| elegíveis pela regra de 26/11 | **0** |

Causa (definição do gatilho lida do catálogo de produção em 30/11; ela entrou pela migration aplicada `20260715153314 kineo_sec_fix_2026_07_15_profiles_client_guard` e não tem arquivo em `supabase/migrations`): a rota `/api/stripe/checkout` cria o Customer na Stripe e grava o id com o cliente do próprio usuário (`createClient()`). O gatilho `enforce_profile_client_guard` desfaz em silêncio qualquer troca de `stripe_customer_id` feita pelos papéis `authenticated`/`anon`. O campo só aparece quando o webhook (service role) grava depois do pagamento: as 26 contas restantes com o campo são pagantes.

Conserto, só no lembrete:
- `lib/lifecycle/checkoutReminder2611Server.ts`: o Customer vem da sessão Stripe (criada pelo nosso servidor, com `metadata.supabase_user_id` da conta). Se o perfil tiver um Customer, ele precisa ser o mesmo da sessão. Sessão sem Customer veta.
- Migration: fila e snapshot deixam de exigir o campo.
- Guardião: dois casos novos (perfil sem Customer envia; Customer diferente ou sessão sem Customer veta) e dois mutantes que morrem.

**Fora do escopo (próximo passo da Div. 4):** o mesmo gatilho faz a rota de checkout criar um Customer novo a cada abertura depois de 24 h, quando a chave de idempotência da Stripe expira. Com isso, a mesma pessoa acaba com vários Customers na Stripe. Não mexi na rota.

## 2. Migration e parecer de risco (para a revisão da CEO Codex)

Arquivo: `supabase/migrations/20261130160000_checkout_reminder_2611.sql`. Veio da proposta de 26/11, que saiu de `docs/queries/` (o histórico do git guarda o texto anterior). O repositório não aplica migrations sozinho: nenhum workflow roda `db push`, e as versões em produção vêm do `apply_migration`.

O que cria: a tabela `public.checkout_reminder_2611` (livro vitalício por conta e por HMAC da caixa) e quatro funções (`_candidates`, `_snapshot`, `_claim`, `_seal`). **Não altera** nenhuma tabela, índice, gatilho ou política existente. Aplicar sozinha não muda nada para o cliente: nenhuma rota chama as funções com a chave OFF, e o selo exige o marco.

Revisões de 30/11 sobre a proposta:
1. Fila e snapshot deixam de exigir `stripe_customer_id` (seção 1).
2. A service role perde `DELETE` e `TRUNCATE` no livro (superado pelo item 3: agora ela só tem `SELECT`). No Supabase, tabela nova nasce com ALL para anon, authenticated e service_role. A proposta revogava anon e authenticated, mas deixava a aplicação poder apagar o limite vitalício.

**VOLTA da CEO Codex (30/11), dois defeitos consertados em `codex/lembrete-migration-3011`:**
3. A service_role conseguia reabrir um selo por `UPDATE` direto (limpar `sealed_at`) e trocar as chaves do livro. Agora ela só tem `SELECT` na tabela. Claim e seal escrevem como `SECURITY DEFINER`, com `search_path=''`, e só a service_role executa. A aplicação não tem outra escrita no livro.
4. Uma reserva vencida e sem selo prendia a conta e a caixa ao par original: a mesma conta com caixa nova era recusada, e a caixa antiga também, em outra conta. Agora o claim trava (`FOR UPDATE`) as linhas da conta **ou** da caixa que já existem. Selo ou lease vivo em qualquer uma das duas recusa. Senão, as reservas vencidas sem selo saem e o par novo entra, na mesma transação. Linha selada nunca sai. Quem de fato segura a exclusão é o predicado `sealed_at is null and lease_until<=clock_timestamp()` do delete: uma reserva que outra conexão confirmou no meio do caminho tem lease vivo e não sai. Some-se a isso a chave primária e a caixa única no insert. O `FOR UPDATE` só ordena quem chega junto; o revisor mostrou que, sem ele, a prova ainda passa.

| Risco | Nível | Por quê / mitigação |
|---|---|---|
| Exposição a cliente | baixo | RLS ligada sem política; tabela e funções revogadas de public, anon e authenticated; a service_role só lê a tabela. Provado sob os privilégios padrão do Supabase (grupo 10 da prova com duas conexões). |
| `_snapshot`, `_claim` e `_seal` são SECURITY DEFINER (o snapshot lê `auth.users`; claim e seal escrevem como dono) | baixo | `search_path=''` nas três, execução só pela service role. O snapshot devolve só a linha pedida; claim e seal só escrevem a linha da conta e da caixa recebidas e nunca apagam linha selada. |
| Bloqueio na aplicação | baixo | Só catálogo; nenhuma tabela grande é tocada. |
| Corrida residual compra × selo | aceito | Compra confirmada antes do selo veta. Compra numa transação ainda aberta no instante do selo não é vista (medido no grupo 7). A releitura Stripe logo antes reduz a janela. Igual ao dossiê de 26/11. |
| Rotação da chave HMAC | médio, operacional | Trocar `CHECKOUT_REMINDER_MAILBOX_KEY` muda o hash e reabre a mesma caixa por outra conta. A chave nasce uma vez e não roda. |
| Fila sem idade máxima, 3 por rodada em ordem aleatória por hora | baixo hoje | Conta vetada para sempre (domínio descartável, Stripe com assinatura) continua na fila e divide as 3 vagas. Hoje a fila tem 2 contas. Se passar de ~30, pôr teto de idade (ex.: 30 dias) numa migration nova. |
| Custo | baixo | Seção 4. |
| Reaplicação | nulo | `create` sem `if not exists`: a segunda aplicação falha inteira dentro do `begin/commit`. |

Para desfazer, só **antes** do marco: `drop function public.checkout_reminder_seal_2611(uuid,text,uuid,text,text,timestamptz,text,text), public.checkout_reminder_claim_2611(uuid,text,uuid), public.checkout_reminder_candidates_2611(), public.checkout_reminder_snapshot_2611(uuid,text); drop table public.checkout_reminder_2611;`. Depois de qualquer envio, o livro é o que impede a segunda carta: não apagar.

**Parecer: PODE APLICAR** depois da revisão da CEO Codex, nesta ordem: publicação OFF, migration e marco (seção 7).

## 3. Prova de concorrência com duas conexões

`scripts/test-checkout-reminder-two-connections-3011.mjs`, em PostgreSQL **17.6** descartável (a mesma versão da produção, pacote `embedded-postgres`), com os papéis e os privilégios padrão do Supabase e a migration aplicada como está. Duas sessões reais disputam entre si; uma terceira observa `pg_stat_activity`. Resultado: **12 de 12 grupos verdes e 3 de 3 mutantes reprovados** (grupos 11 e 12 e os mutantes entraram com a volta da CEO Codex; o 3º mutante e a disputa com três conexões vieram do revisor independente). Cada mutante sobe um banco novo com a migration alterada.

1. 200 claims simultâneos da mesma conta e caixa: exatamente um vencedor em cada.
2. Claim intercalado: B espera o bloqueio de A, perde se A confirma e ganha se A desiste.
3. 100 disputas da mesma caixa por contas diferentes: um vencedor em cada.
4. 100 retomadas simultâneas de lease vencido: um vencedor em cada.
5. Token velho com lease vencido não sela, nem durante nem depois da retomada pela outra conexão; lease vivo não é retomado; o token novo sela uma vez só.
6. 100 pares de selo simultâneo com o mesmo token: um fecha.
7. Compra confirmada por outra conexão antes do selo veta. Compra em transação aberta no instante do selo passa (é a corrida residual, agora medida).
8. Sem marco nada sela; marco ainda não confirmado não vale; confirmado por outra conexão vale.
9. Fila: lease vivo de outra conexão tira a conta da lista; conta selada não volta nem com lease vencido.
10. anon e authenticated sem acesso (tabela, fila, claim e seal); a service role não apaga nem esvazia o livro.
11. A service role não escreve direto no livro: `UPDATE` que limpa o selo, `UPDATE` que troca caixa ou conta e `INSERT` dão 42501. O selo segue valendo para a conta e para a caixa. Claim e seal são `SECURITY DEFINER` com `search_path=""`, e a service_role só tem `SELECT`. Mutante (devolver `INSERT, UPDATE` à service_role): grupo 11 vermelho.
12. Reserva vencida sem selo libera o par: a mesma conta pega caixa nova; a caixa antiga vai para outra conta; caixa vencida passa para conta nova. Selada e com lease vencido não troca de conta nem de caixa; lease vivo também não. Em 100 disputas simultâneas de troca de caixa da mesma conta há um vencedor e a caixa antiga fica livre. Em 100 disputas de par cruzado (a conta troca de caixa e outra conta pega a caixa antiga) os dois ganham sem par repetido. Intercalado: B espera A soltar a reserva e ganha a caixa antiga; na caixa nova que A acabou de pegar, B espera e perde. Em 300 disputas com três conexões (A troca a caixa, B quer a caixa nova, C pega a antiga), a caixa nova tem no máximo um vencedor, a reserva de quem ganhou continua lá e a caixa antiga sempre fica livre. Mutantes: o claim antigo e o delete sem `lease_until<=clock_timestamp()` deixam o grupo 12 vermelho.

Rodar: `node scripts/test-checkout-reminder-two-connections-3011.mjs --pgtool <pasta com embedded-postgres@17.6.0-beta.15 e pg>`. Log: [prova-duas-conexoes-3011.txt](checkout-lembrete-3011/prova-duas-conexoes-3011.txt).

Guardiões antigos das rotas: cinco deles leem as rotas da época byte a byte ou com uma lista fechada de dublês e ficaram vermelhos com as travas. Eles agora passam por `scripts/test-support/desfaz-lembrete-checkout-2611.mjs`, gerado do diff, que tira só as travas e confere o sha256 da base. São eles: `test-carta-da-recusa`, `test-checkout-hot-nudge`, `test-hot-nudge-janela-campanhas`, `test-jogadas-venda-1510` e `test-resgate-pagamento-2026-10-08`. As travas continuam provadas pelo guardião do lembrete.

Guardiões do lembrete que já existiam, sobre a main de hoje: offline com **16 grupos e 18/18 mutantes** (eram 14/14; entraram Customer da sessão e canário) e PGlite com 5 grupos.

## 4. Custo e plano com o volume real (produção, só EXPLAIN ANALYZE de SELECT)

Volume em 30/11: `events` com 372 mil linhas (265 MB), 1.221 `checkout_started`, `profiles` com 3,7 mil e `checkout_abandoned` com 1,4 mil.

- **Fila** (corpo de `_candidates`, com o livro vazio): **141 ms**, 1.288 buffers, todos em cache. Bitmap em `events_name_idx` (1.221 linhas), hash com `profiles` e anti-join por índice em `checkout_abandoned`. Roda 1 vez a cada 2 h e cresce com o número de `checkout_started`, não com `events` inteira.
- **Snapshot** no pior caso real (a conta com mais eventos, 36 mil): **219 ms**, 1.120 buffers. O maior pedaço (193 ms) é o seq scan de `auth.users` (3,7 mil linhas) para a caixa duplicada. Os vetos por conta usam `events_user_created_idx` e `events_name_idx`.
- Por candidato: 4 snapshots, mais o que o selo repete, mais 4 chamadas Stripe. São ~1 s de banco no pior caso; com 3 por rodada, ~3 s, dentro dos 30 s do lote e dos 60 s da rota.
- Índice novo: não precisa nesta escala. Se `auth.users` passar de ~50 mil, um índice em `lower(btrim(email))` resolve.

## 5. Quantas pessoas a carta alcançaria no 1º dia ligada

Contado só por SELECT, aplicando todos os vetos locais do snapshot. Não entram a checagem Stripe, a supressão de 24 h do ciclo de vida, o filtro de caixa descartável/interna e a cota de e-mail, que só podem tirar gente.

| Etapa (última abertura de cada conta) | contas |
|---|---|
| contas com `checkout_started` | 328 |
| grátis e sem assinatura | 299 |
| aceitam e-mail | 297 |
| caixa confirmada e igual no Auth | 296 |
| sessão live Stripe com plano e ciclo válidos | 263 |
| aberta há 24 h ou mais | 260 |
| caixa sem duplicata | 260 |
| sem `recovery_sent_at` (carta legada de recuperação) | 6 |
| sem pagamento, descadastro ou outra carta legada registrada | 4 |
| sem `abandon_emailed` (disparo diário legado) | **2** |
| pela regra de 26/11 (exigia Customer no perfil) | **0** |

**Número do item 4: 2 pessoas no 1º dia** com o conserto (0 sem ele). Nenhuma tem país do cartão registrado (nenhuma teve `checkout_payment_failed`). Para referência, sem valer como país do cartão: uma abriu Studio mensal em BRL (região "value", 07/08); a outra, Creator mensal em USD com liquidação em BRL (região "standard", 17/09). Uma terceira, Creator mensal em USD aberto hoje, entra quando fizer 24 h, se o disparo legado das 10:00 UTC não chegar antes.

**O que isto quer dizer:** a carta **não** abre um público novo. Ela **substitui** as duas cartas legadas. Nos últimos 30 dias, 48 contas que hoje entrariam no lembrete abandonaram o checkout: 47 sem país de cartão e 1 com cartão da Indonésia. As 48 receberam a recuperação legada, e 46 também o disparo diário. Depois de ligar, são ~1,6 pessoa por dia, com **uma** carta cada no lugar de duas. Nas 4 semanas da linha de base de 26/11, 55 de 61 ainda não tinham pago às 24 h.

## 6. Roteiro do ensaio com identidade de teste (canário)

O lote ganhou o modo canário: com `CHECKOUT_REMINDER_CANARY_USER=<uuid>` na Vercel, ele não chama a fila e considera **só** essa conta, lida do próprio último `checkout_started`. Todos os vetos, o claim, o selo e o marco continuam valendo. Um valor que não seja uuid pausa o lote (`reminder_canary_invalid`).

A identidade de teste precisa de:
- conta Kineo nova, com caixa que o dono lê e que **não** case com a lista interna (`lib/internalAccounts.ts` barra `josephsskaf%`, `joseph+%`, `test%`, `@shortsforgeai.com` etc.) nem com `usekineo.com` ou domínio descartável. Criar conta é do dono;
- e-mail confirmado, sem pagamento;
- um checkout live aberto por `/pricing` (Starter mensal), **sem pagar**, há 24 h ou mais na hora do ensaio.

Ensaio, depois dos passos 1 a 4 da seção 7:
1. Antes de ligar, pelo SQL da CEO, conferir que a conta aparece: `select * from public.checkout_reminder_snapshot_2611('<uuid>','<cs_live_…>')` devolve 1 linha.
2. Na Vercel: `CHECKOUT_REMINDER_CANARY_USER=<uuid>`. Commit com `CHECKOUT_REMINDER_24H_ENABLED = true` e publicação.
3. Esperar o cron das XX:20 (horas pares UTC) ou chamar `/api/cron/send-recovery` com o `CRON_SECRET`. Resposta esperada: `{"checked":1,"sent":1,…}`.
4. Conferir: a carta na caixa de teste (assunto "Still considering Starter?" e link `/pricing?tier=starter&billing=monthly&…`); `select user_id, sealed_at from public.checkout_reminder_2611` com 1 linha selada; `email_send_log` com `kind='checkout_reminder_24h_2611'` e `ok=true`; o link de descadastro funcionando.
5. Repetir a chamada: `{"checked":1,"blocked":1,"sent":0,…}`. No canário a fila não é usada; o snapshot veta pelo registro em `email_send_log` e o selo já fechado. Nenhuma segunda carta. A chamada gasta uma vaga da cota de e-mail.
6. Tirar `CHECKOUT_REMINDER_CANARY_USER` e redisparar o deploy. A partir daí vale a fila real.

Se algo der errado, voltar a chave para `false` e publicar, com o marco mantido (seção 7, "Desligar").

## 7. Passo a passo da CEO para ligar

Cada passo fecha antes do próximo. Entre o passo 4 e o passo 6 ninguém recebe carta de checkout. Esse intervalo deve ser curto (minutos a poucas horas).

1. **Publicar OFF.** Publicar esta branch pelos 4 passos de sempre (reserva no quadro, commit e rebase, `enfileirar`, `!RODAR-AGORA` em comando separado). Provar "No ar" pelo status Vercel. Efeito para o cliente: nenhum. Sem o marco, as seis rotas leem `legacy` e seguem como hoje. Muda só que, se a leitura do marco falhar, a rota pausa naquela rodada.
2. **Chave HMAC.** Na Vercel (Production), criar `CHECKOUT_REMINDER_MAILBOX_KEY` com 64 caracteres aleatórios (ex.: `openssl rand -hex 32`). Nunca trocar depois. Sem ela o lote pausa (`reminder_dependencies_unavailable`). Ela vale a partir do próximo deploy.
3. **Migration** (depois da revisão da CEO Codex). Aplicar `supabase/migrations/20261130160000_checkout_reminder_2611.sql` com `apply_migration`, nome `checkout_reminder_2611`, uma vez. Conferir:
   ```sql
   select proname, prosecdef from pg_proc where proname like 'checkout_reminder_%_2611';           -- 4 funções; snapshot, claim e seal com prosecdef=true (fila não)
   select grantee, privilege_type from information_schema.role_table_grants where table_name='checkout_reminder_2611'; -- service_role: só SELECT; o dono postgres aparece com tudo
   select proname, proconfig from pg_proc where proname in ('checkout_reminder_claim_2611','checkout_reminder_seal_2611','checkout_reminder_snapshot_2611'); -- as 3 com {search_path=""}
   select routine_name, grantee from information_schema.routine_privileges where routine_name like 'checkout_reminder_%_2611' order by 1,2; -- só service_role e o dono postgres
   select count(*) from public.checkout_reminder_candidates_2611();                                -- 2 ou mais: a fila não aplica todos os vetos do snapshot; o funil exato está na seção 5
   ```
4. **Marco** (pausa os seis remetentes antigos):
   ```sql
   insert into public.events(id,name,path,user_id,metadata)
   values ('9c8b61b5-e258-4603-bc9b-c86c80f32611','checkout_reminder_cutover_2611','/internal/checkout-reminder-cutover-2611',null,'{}'::jsonb)
   on conflict (id) do nothing;
   select id,name,path,user_id,created_at from public.events where id='9c8b61b5-e258-4603-bc9b-c86c80f32611';  -- 1 linha, user_id nulo
   ```
   **Conferir a pausa e drenar:** esperar 10 min (a rota antiga mais longa tem `maxDuration` de 300 s). Depois:
   ```sql
   select (select count(*) from public.email_send_log where kind='checkout_recovery' and sent_at > m.created_at) cartas_legadas_depois,
          (select count(*) from public.checkout_abandoned where recovery_sent_at > m.created_at) recuperacoes_depois
   from public.events m where m.id='9c8b61b5-e258-4603-bc9b-c86c80f32611';   -- os dois 0
   ```
   Nos logs da Vercel, a rodada seguinte de `/api/cron/send-recovery` (XX:20) responde `{"paused":true,"reason":"checkout_reminder_cutover"}`. O `send-reminders` das 10:00 UTC registra `abandon-recovery daily batch: 200 {"paused":true,…"checkout_reminder_cutover"}`. Os 4 remetentes manuais (`send-checkout-recovery`, `-hot-nudge`, `-rescue`, `send-card-declined`) respondem o mesmo se chamados. Sem agendamento novo.
5. **Ensaio canário** (seção 6, passos 1 a 5). Aqui a chave vira `true` com o canário setado.
6. **Ligar para todos:** tirar o canário e redisparar o deploy. No 1º dia, conferir:
   ```sql
   select count(*) filter (where sealed_at is not null) seladas, count(*) filter (where sealed_at is null) em_lease from public.checkout_reminder_2611;
   select date_trunc('day',sent_at) dia, count(*) filter (where ok) ok, count(*) from public.email_send_log where kind='checkout_reminder_24h_2611' group by 1 order by 1;
   ```
   Esperado: 2 cartas no 1º dia (seção 5) e ~1,6 por dia depois, no máximo 3 por rodada e 36 por dia.

**Desligar:** commit com `CHECKOUT_REMINDER_24H_ENABLED = false` e publicação. **O marco fica.** Com ele, OFF pausa tudo: o novo e os seis antigos. Nenhuma pessoa recebe duas cartas.

**Não fazer:**
- apagar o marco: os remetentes antigos não conhecem o livro novo e podem mandar a segunda carta a quem já recebeu o lembrete;
- promover na Vercel um deploy anterior a esta branch depois do marco, pelo mesmo motivo. Se o site precisar voltar, primeiro desligar a chave nesta versão;
- trocar `CHECKOUT_REMINDER_MAILBOX_KEY`.

Voltar ao legado de vez pede uma entrega nova, em que os remetentes antigos leiam `checkout_reminder_2611` antes de enviar. Não está nesta branch.
