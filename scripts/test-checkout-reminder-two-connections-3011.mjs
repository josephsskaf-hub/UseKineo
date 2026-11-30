// Lembrete único de checkout · prova com DUAS conexões num PostgreSQL de verdade.
//
// O guardião em PGlite (test-checkout-reminder-sql-2611.mjs) usa uma conexão só.
// Este roda a migration tal como está em supabase/migrations num PostgreSQL 17
// descartável (o da produção é 17.6), com os papéis e os privilégios padrão do
// Supabase, e disputa claim, lease, selo e marco entre duas sessões reais.
// Depois dos 12 grupos, cada mutante sobe um banco novo com a migration alterada
// e precisa deixar o seu grupo vermelho.
//
// Uso (o PostgreSQL vem do pacote embedded-postgres, fora do repositório):
//   node scripts/test-checkout-reminder-two-connections-3011.mjs --pgtool <pasta com node_modules/embedded-postgres e pg>
// Nada aqui fala com a produção, a Stripe ou o Resend.
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { spawnSync } from 'node:child_process'

const index = process.argv.indexOf('--pgtool')
if (index < 0) throw new Error('--pgtool <pasta> é obrigatório')
const tool = createRequire(join(process.argv[index + 1], 'package.json'))
const EmbeddedPostgres = tool('embedded-postgres').default
const { Client } = tool('pg')
// --migration <arquivo> roda outra versão (revisor fazendo mutação numa cópia); sem ele, a do repositório.
const migrationArg = process.argv.indexOf('--migration')
const migration = readFileSync(migrationArg > 0 ? process.argv[migrationArg + 1] : new URL('../supabase/migrations/20261130160000_checkout_reminder_2611.sql', import.meta.url), 'utf8')
  .split('\r\n').join('\n')

const cutoverId = '9c8b61b5-e258-4603-bc9b-c86c80f32611'
const hashOf = n => n.toString(16).padStart(64, '0')
let serial = 0
const uuid = () => {
  serial++
  return '00000000-2222-4222-8222-' + serial.toString(16).padStart(12, '0')
}
let hashSerial = 1_000_000
const newHash = () => hashOf(++hashSerial)

async function waitForLock(admin, pid) {
  for (let i = 0; i < 200; i++) {
    const { rows } = await admin.query('select wait_event_type from pg_stat_activity where pid=$1', [pid])
    if (rows[0]?.wait_event_type === 'Lock') return
    await new Promise(r => setTimeout(r, 25))
  }
  throw new Error('a segunda conexão não ficou esperando o bloqueio')
}

const claim = async (c, user, hash, token = uuid()) => (await c.query('select public.checkout_reminder_claim_2611($1,$2,$3) as ok', [user, hash, token])).rows[0].ok
const seal = async (c, f, token) => (await c.query(
  'select public.checkout_reminder_seal_2611($1,$2,$3,$4,$5,$6,$7,$8) as ok',
  [f.user, f.hash, token, f.session, f.mailbox, f.started, 'basic', 'monthly'],
)).rows[0].ok
const expire = (admin, user) => admin.query(
  "update public.checkout_reminder_2611 set lease_until=clock_timestamp()-interval '1 second' where user_id=$1", [user],
)
const ensureCutover = admin => admin.query(
  "insert into public.events(id,name,path,metadata) values($1,'checkout_reminder_cutover_2611','/internal/checkout-reminder-cutover-2611','{}') on conflict (id) do nothing",
  [cutoverId],
)
const pairs = async (admin, users) => (await admin.query(
  'select user_id, mailbox_hash, sealed_at is not null as sealed from public.checkout_reminder_2611 where user_id = any($1::uuid[]) order by user_id',
  [users],
)).rows

// Conta pronta para o lembrete: perfil grátis SEM stripe_customer_id (forma real), caixa confirmada,
// checkout_started de 25 h atrás.
async function eligible(admin) {
  const user = uuid()
  const n = serial
  const mailbox = 'fixture-' + n + '@example.invalid'
  const session = 'cs_live_fixture_' + n
  await admin.query('insert into public.profiles(id,email) values($1,$2)', [user, mailbox])
  await admin.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())', [user, mailbox])
  const { rows } = await admin.query(
    "insert into public.events(id,user_id,name,path,created_at,metadata) values($1,$2,'checkout_started','/api/stripe/checkout'," +
    "now()-interval '25 hours',jsonb_build_object('stripe_session_id',$3::text,'tier','basic','billing','monthly'))" +
    " returning to_char(date_trunc('milliseconds',created_at) at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"') as started",
    [uuid(), user, session],
  )
  return { user, mailbox, session, hash: hashOf(n), started: rows[0].started }
}

// Sobe um PostgreSQL descartável com os papéis e privilégios padrão do Supabase e aplica a migration dada.
async function boot(sql) {
  const port = 55000 + Math.floor(Math.random() * 900)
  const dir = mkdtempSync(join(tmpdir(), 'kineo-lembrete-pg-'))
  const server = new EmbeddedPostgres({ databaseDir: dir, user: 'postgres', password: 'descartavel', port, persistent: false, onLog: () => {}, onError: () => {} })
  const clients = []
  const connect = async role => {
    const c = new Client({ host: 'localhost', port, user: 'postgres', password: 'descartavel', database: 'postgres' })
    await c.connect()
    clients.push(c)
    if (role) await c.query('set role ' + role)
    return c
  }
  const stop = async () => {
    for (const c of clients) await c.end().catch(() => {})
    if (process.platform === 'win32') {
      // No Windows o stop() do pacote usa taskkill /f /t e às vezes deixa um filho órfão do PostgreSQL, que
      // segura o node aberto. pg_ctl desliga o servidor do jeito normal e espera todos os processos saírem.
      const pgCtl = join(dirname(tool.resolve('@embedded-postgres/windows-x64')), '..', 'native', 'bin', 'pg_ctl.exe')
      const r = spawnSync(pgCtl, ['stop', '-D', dir, '-m', 'fast', '-w', '-t', '60'], { encoding: 'utf8' })
      if (r.status !== 0) await server.stop().catch(() => {})
    } else {
      await server.stop().catch(() => {})
    }
    // O embedded-postgres já apaga a pasta (persistent: false); no Windows o arquivo pode ficar preso uns instantes.
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }) } catch { /* limpeza do descartável */ }
  }
  try {
    await server.initialise()
    await server.start()
    const admin = await connect()
    // Tabela e função novas em public nascem com ALL/EXECUTE para anon, authenticated e service_role.
    await admin.query(`
      create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
      alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
      alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
      grant usage on schema public to anon, authenticated, service_role;
      create schema auth;
      create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,deleted_at timestamptz,banned_until timestamptz);
      create table public.profiles(id uuid primary key,email text,stripe_customer_id text,has_paid boolean default false,
        is_pro boolean default false,plan text default 'free',stripe_subscription_id text,paypal_subscription_id text,
        paddle_subscription_id text,billing_provider text,email_opted_out boolean default false,email_opted_out_at timestamptz,
        abandon_emailed boolean default false);
      create table public.events(id uuid primary key,user_id uuid,name text,path text,created_at timestamptz default now(),metadata jsonb);
      create index events_user_created_idx on public.events(user_id,created_at desc);
      create index events_name_created_idx on public.events(name,created_at desc);
      create table public.checkout_abandoned(user_id uuid,recovery_sent_at timestamptz);
      create table public.email_send_log(user_id uuid,ok boolean,kind text);
      create table public.one_time_item_purchases(user_id uuid,amount_total integer);
      create table public.hotmart_payments(user_id uuid,email text,amount_brl numeric);
      create table public.mp_payments(user_id uuid,amount_brl numeric);
      create table public.done_for_you_orders(user_id uuid,email text,paid_at timestamptz,amount_total integer);
      create table public.shopify_usage_charges(user_id uuid,usd numeric,status text);
    `)
    await admin.query(sql)
    const a = await connect('service_role')
    const b = await connect('service_role')
    return { admin, a, b, connect, stop }
  } catch (error) {
    await stop()
    throw error
  }
}

const groups = [
  ['200 disputas simultâneas de claim pela mesma conta e caixa: exatamente um vencedor em cada', async ({ admin, a, b }) => {
    for (let round = 0; round < 200; round++) {
      const f = await eligible(admin)
      const won = await Promise.all([claim(a, f.user, f.hash), claim(b, f.user, f.hash)])
      assert.equal(won.filter(Boolean).length, 1, 'rodada ' + round)
    }
  }],
  ['claim intercalado: B espera o bloqueio de A; perde se A confirma, ganha se A desiste', async ({ admin, a, b }) => {
    for (const ending of ['commit', 'rollback']) {
      const f = await eligible(admin)
      await a.query('begin')
      assert.equal(await claim(a, f.user, f.hash), true)
      const pending = claim(b, f.user, f.hash)
      await waitForLock(admin, b.processID)
      await a.query(ending)
      assert.equal(await pending, ending === 'rollback', ending)
    }
  }],
  ['100 disputas da mesma caixa por contas diferentes: exatamente um vencedor em cada', async ({ admin, a, b }) => {
    for (let round = 0; round < 100; round++) {
      const f = await eligible(admin)
      const g = await eligible(admin)
      const won = await Promise.all([claim(a, f.user, f.hash), claim(b, g.user, f.hash)])
      assert.equal(won.filter(Boolean).length, 1, 'caixa ' + round)
    }
  }],
  ['100 retomadas simultâneas de lease vencido: exatamente um vencedor em cada', async ({ admin, a, b }) => {
    for (let round = 0; round < 100; round++) {
      const f = await eligible(admin)
      assert.equal(await claim(admin, f.user, f.hash), true)
      await expire(admin, f.user)
      const won = await Promise.all([claim(a, f.user, f.hash), claim(b, f.user, f.hash)])
      assert.equal(won.filter(Boolean).length, 1, 'lease ' + round)
    }
  }],
  ['token velho com lease vencido não sela, nem durante nem depois da retomada pela outra conexão; lease vivo não é retomado; o token novo sela uma vez só', async ({ admin, a, b }) => {
    await ensureCutover(admin)
    const f = await eligible(admin)
    const old = uuid()
    const fresh = uuid()
    assert.equal(await claim(a, f.user, f.hash, old), true)
    await expire(admin, f.user)
    await b.query('begin')
    assert.equal(await claim(b, f.user, f.hash, fresh), true)
    // O lease vencido reprova o token velho já na versão visível: não espera a outra conexão.
    assert.equal(await seal(a, f, old), false)
    // Enquanto a retomada não confirma, o token novo também não existe para quem está fora dela.
    assert.equal(await seal(a, f, fresh), false)
    await b.query('commit')
    assert.equal(await seal(a, f, old), false)
    assert.equal(await seal(b, f, fresh), true)
    assert.equal(await seal(a, f, fresh), false)
    // Lease ainda vivo: a outra conexão não consegue retomar, nem esperando.
    const g = await eligible(admin)
    const live = uuid()
    assert.equal(await claim(a, g.user, g.hash, live), true)
    assert.equal(await claim(b, g.user, g.hash), false)
    assert.equal(await seal(a, g, live), true)
  }],
  ['100 pares de selo simultâneo com o mesmo token: exatamente um fecha', async ({ admin, a, b }) => {
    await ensureCutover(admin)
    for (let round = 0; round < 100; round++) {
      const f = await eligible(admin)
      const token = uuid()
      assert.equal(await claim(a, f.user, f.hash, token), true)
      const won = await Promise.all([seal(a, f, token), seal(b, f, token)])
      assert.equal(won.filter(Boolean).length, 1, 'selo ' + round)
    }
  }],
  ['compra confirmada antes do selo veta; compra em transação aberta no instante do selo passa (corrida residual medida)', async ({ admin, a, b }) => {
    await ensureCutover(admin)
    const f = await eligible(admin)
    const token = uuid()
    assert.equal(await claim(a, f.user, f.hash, token), true)
    await b.query("insert into public.events(id,user_id,name,metadata) values($1,$2,'payment_success','{}')", [uuid(), f.user])
    assert.equal(await seal(a, f, token), false)
    const g = await eligible(admin)
    const token2 = uuid()
    assert.equal(await claim(a, g.user, g.hash, token2), true)
    await b.query('begin')
    await b.query("insert into public.events(id,user_id,name,metadata) values($1,$2,'payment_success','{}')", [uuid(), g.user])
    assert.equal(await seal(a, g, token2), true)
    await b.query('commit')
  }],
  ['sem marco nada sela; marco ainda não confirmado não vale; confirmado por outra conexão vale', async ({ admin, a, b }) => {
    await admin.query('delete from public.events where id=$1', [cutoverId])
    const f = await eligible(admin)
    const token = uuid()
    assert.equal(await claim(a, f.user, f.hash, token), true)
    assert.equal(await seal(a, f, token), false)
    await b.query('begin')
    await b.query("insert into public.events(id,name,path,metadata) values($1,'checkout_reminder_cutover_2611','/internal/checkout-reminder-cutover-2611','{}')", [cutoverId])
    assert.equal(await seal(a, f, token), false)
    await b.query('commit')
    assert.equal(await seal(a, f, token), true)
  }],
  ['fila: lease vivo de outra conexão tira a conta; selada não volta nem com lease vencido', async ({ admin, a, b }) => {
    await ensureCutover(admin)
    await admin.query('delete from public.checkout_reminder_2611')
    const f = await eligible(admin)
    const list = async c => (await c.query('select user_id from public.checkout_reminder_candidates_2611()')).rows.map(r => r.user_id)
    // A rotação de hora em hora devolve 3 por vez; com muitas contas sintéticas, olhamos só a nossa.
    await admin.query('update public.profiles set abandon_emailed=true where id<>$1', [f.user])
    assert.deepEqual(await list(a), [f.user])
    const token = uuid()
    assert.equal(await claim(b, f.user, f.hash, token), true)
    assert.deepEqual(await list(a), [])
    assert.equal(await seal(b, f, token), true)
    await admin.query("update public.checkout_reminder_2611 set lease_until=clock_timestamp()-interval '1 day'")
    assert.deepEqual(await list(a), [])
  }],
  ['anon/authenticated sem acesso; service_role não apaga nem esvazia o livro de envio', async ({ a, connect }) => {
    const probe = await connect()
    for (const role of ['anon', 'authenticated']) {
      await probe.query('set role ' + role)
      for (const sql of [
        'select * from public.checkout_reminder_2611',
        'select * from public.checkout_reminder_candidates_2611()',
        "select public.checkout_reminder_claim_2611('00000000-0000-4000-8000-000000000000','" + hashOf(1) + "','00000000-0000-4000-8000-000000000000')",
        "select public.checkout_reminder_seal_2611('00000000-0000-4000-8000-000000000000','" + hashOf(1) + "','00000000-0000-4000-8000-000000000000','cs_live_x','x@example.invalid',now(),'basic','monthly')",
      ]) {
        await assert.rejects(() => probe.query(sql), e => e?.code === '42501', role + ' ' + sql)
      }
      await probe.query('reset role')
    }
    await assert.rejects(() => a.query('delete from public.checkout_reminder_2611'), e => e?.code === '42501')
    await assert.rejects(() => a.query('truncate public.checkout_reminder_2611'), e => e?.code === '42501')
  }],
  // Volta da CEO Codex, defeito 1: a service_role reabria o selo por UPDATE direto.
  ['service_role não escreve direto no livro: não reabre selo, não troca conta ou caixa, não insere; claim e seal são SECURITY DEFINER com search_path vazio', async ({ admin, a, b }) => {
    await ensureCutover(admin)
    const f = await eligible(admin)
    const token = uuid()
    assert.equal(await claim(a, f.user, f.hash, token), true)
    assert.equal(await seal(a, f, token), true)
    const other = await eligible(admin)
    for (const [sql, params] of [
      ['update public.checkout_reminder_2611 set sealed_at=null where user_id=$1', [f.user]],
      ['update public.checkout_reminder_2611 set lease_until=clock_timestamp()-interval \'1 day\', sealed_at=null', []],
      ['update public.checkout_reminder_2611 set mailbox_hash=$2 where user_id=$1', [f.user, newHash()]],
      ['update public.checkout_reminder_2611 set user_id=$2 where user_id=$1', [f.user, other.user]],
      ['insert into public.checkout_reminder_2611(user_id,mailbox_hash,token,lease_until) values($1,$2,$3,now())', [other.user, newHash(), uuid()]],
    ]) {
      await assert.rejects(() => a.query(sql, params), e => e?.code === '42501', sql)
    }
    const [row] = await pairs(admin, [f.user])
    assert.equal(row.sealed, true)
    assert.equal(row.mailbox_hash, f.hash)
    // O selo continua valendo para a conta e para a caixa.
    assert.equal(await claim(a, f.user, f.hash), false)
    assert.equal(await claim(b, f.user, newHash()), false)
    assert.equal(await claim(b, other.user, f.hash), false)
    const { rows } = await admin.query(
      "select proname, prosecdef, proconfig from pg_proc where proname in ('checkout_reminder_claim_2611','checkout_reminder_seal_2611') order by proname",
    )
    assert.equal(rows.length, 2)
    for (const r of rows) {
      assert.equal(r.prosecdef, true, r.proname)
      assert.deepEqual(r.proconfig, ['search_path=""'], r.proname)
    }
    const { rows: grants } = await admin.query(
      "select privilege_type from information_schema.role_table_grants where table_name='checkout_reminder_2611' and grantee='service_role'",
    )
    assert.deepEqual(grants.map(g => g.privilege_type).sort(), ['SELECT'])
  }],
  // Volta da CEO Codex, defeito 2: a reserva vencida sem selo prendia conta e caixa ao par original.
  ['reserva vencida sem selo libera o par (outra caixa para a conta, outra conta para a caixa); selo e lease vivo continuam travando; disputas com duas e três conexões', async ({ admin, a, b, connect }) => {
    await ensureCutover(admin)
    // Mesma conta, caixa nova; e a caixa antiga em outra conta.
    {
      const f = await eligible(admin)
      const g = await eligible(admin)
      const h2 = newHash()
      assert.equal(await claim(a, f.user, f.hash), true)
      await expire(admin, f.user)
      assert.equal(await claim(a, f.user, h2), true)
      assert.equal(await claim(b, g.user, f.hash), true)
      assert.deepEqual((await pairs(admin, [f.user, g.user])).map(r => [r.user_id, r.mailbox_hash, r.sealed]).sort(),
        [[f.user, h2, false], [g.user, f.hash, false]].sort())
    }
    // Mesma caixa, conta nova.
    {
      const u = await eligible(admin)
      const v = await eligible(admin)
      assert.equal(await claim(a, u.user, u.hash), true)
      await expire(admin, u.user)
      assert.equal(await claim(b, v.user, u.hash), true)
      assert.deepEqual(await pairs(admin, [u.user]), [])
    }
    // Selado: nem com lease vencido a conta troca de caixa ou a caixa troca de conta.
    {
      const s = await eligible(admin)
      const t = await eligible(admin)
      const token = uuid()
      assert.equal(await claim(a, s.user, s.hash, token), true)
      assert.equal(await seal(a, s, token), true)
      await expire(admin, s.user)
      assert.equal(await claim(a, s.user, newHash()), false)
      assert.equal(await claim(b, t.user, s.hash), false)
      assert.deepEqual(await pairs(admin, [s.user]), [{ user_id: s.user, mailbox_hash: s.hash, sealed: true }])
    }
    // Lease vivo: nem a conta nem a caixa trocam de par.
    {
      const y = await eligible(admin)
      const z = await eligible(admin)
      assert.equal(await claim(a, y.user, y.hash), true)
      assert.equal(await claim(b, y.user, newHash()), false)
      assert.equal(await claim(b, z.user, y.hash), false)
      assert.deepEqual((await pairs(admin, [y.user, z.user])).map(r => [r.user_id, r.mailbox_hash, r.sealed]), [[y.user, y.hash, false]])
    }
    // Duas conexões trocam a caixa da mesma conta vencida ao mesmo tempo: um vencedor, a caixa antiga livre.
    for (let round = 0; round < 100; round++) {
      const f = await eligible(admin)
      assert.equal(await claim(admin, f.user, f.hash), true)
      await expire(admin, f.user)
      const won = await Promise.all([claim(a, f.user, newHash()), claim(b, f.user, newHash())])
      assert.equal(won.filter(Boolean).length, 1, 'troca de caixa ' + round)
      const rows = await pairs(admin, [f.user])
      assert.equal(rows.length, 1)
      assert.notEqual(rows[0].mailbox_hash, f.hash)
    }
    // Uma conexão troca a caixa da conta vencida e a outra pega a caixa antiga: os dois ganham, sem par repetido.
    for (let round = 0; round < 100; round++) {
      const f = await eligible(admin)
      const g = await eligible(admin)
      const h2 = newHash()
      assert.equal(await claim(admin, f.user, f.hash), true)
      await expire(admin, f.user)
      const won = await Promise.all([claim(a, f.user, h2), claim(b, g.user, f.hash)])
      assert.deepEqual(won, [true, true], 'par cruzado ' + round)
      const rows = await pairs(admin, [f.user, g.user])
      assert.deepEqual(rows.map(r => [r.user_id, r.mailbox_hash]).sort(), [[f.user, h2], [g.user, f.hash]].sort())
    }
    // Intercalado: B espera A liberar a reserva vencida; depois disputa a caixa nova que A acabou de pegar.
    {
      const f = await eligible(admin)
      const g = await eligible(admin)
      const h = await eligible(admin)
      const h2 = newHash()
      assert.equal(await claim(admin, f.user, f.hash), true)
      await expire(admin, f.user)
      await a.query('begin')
      assert.equal(await claim(a, f.user, h2), true)
      const caixaAntiga = claim(b, g.user, f.hash)
      await waitForLock(admin, b.processID)
      await a.query('commit')
      assert.equal(await caixaAntiga, true)
      await a.query('begin')
      const k = await eligible(admin)
      const h3 = newHash()
      assert.equal(await claim(a, k.user, h3), true)
      const mesmaCaixaNova = claim(b, h.user, h3)
      await waitForLock(admin, b.processID)
      await a.query('commit')
      assert.equal(await mesmaCaixaNova, false)
    }
    // Três conexões (achado do revisor independente, 30/11): A troca a caixa de uma conta vencida, B disputa essa caixa
    // nova com outra conta e C pega a caixa antiga. O FOR UPDATE só trava o que já estava visível; uma reserva que outra
    // conexão confirma entre a checagem e o delete só é poupada pelo predicado de lease vencido do delete. A caixa nova
    // tem um vencedor só, a reserva de quem ganhou continua lá, e a caixa antiga sempre fica livre.
    {
      const c = await connect('service_role')
      for (let round = 0; round < 300; round++) {
        const f = await eligible(admin)
        const g = await eligible(admin)
        const w = await eligible(admin)
        const h2 = newHash()
        assert.equal(await claim(admin, f.user, f.hash), true)
        await expire(admin, f.user)
        const [troca, novaCaixa, antiga] = await Promise.all([claim(a, f.user, h2), claim(b, g.user, h2), claim(c, w.user, f.hash)])
        assert.ok(!(troca && novaCaixa), 'caixa nova com dois vencedores na rodada ' + round)
        assert.equal(antiga, true, 'caixa antiga presa na rodada ' + round)
        const rows = (await pairs(admin, [f.user, g.user, w.user])).map(r => [r.user_id, r.mailbox_hash])
        const esperado = [[w.user, f.hash]]
        if (troca) esperado.push([f.user, h2])
        if (novaCaixa) esperado.push([g.user, h2])
        assert.deepEqual(rows.sort(), esperado.sort(), 'reserva de quem ganhou sumiu na rodada ' + round)
      }
    }
  }],
]

// Mutantes da volta: cada um precisa deixar o seu grupo vermelho num banco novo.
const OLD_CLAIM = `language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.checkout_reminder_2611(user_id,mailbox_hash,token,lease_until)
  values (p_user,p_hash,p_token,clock_timestamp()+interval '90 seconds')
  on conflict do nothing;
  if found then return true; end if;

  update public.checkout_reminder_2611
  set token=p_token,lease_until=clock_timestamp()+interval '90 seconds'
  where user_id=p_user and mailbox_hash=p_hash and sealed_at is null and lease_until<=clock_timestamp();
  return found;
end;
$$;`
const claimStart = migration.indexOf("language plpgsql security definer set search_path = ''\nas $$\nbegin\n  -- Trava toda reserva")
const claimEnd = migration.indexOf('$$;', claimStart) + 3
const mutants = [
  ['service_role volta a escrever direto no livro', 10, sql => sql.replace(
    'revoke all on public.checkout_reminder_2611 from public, anon, authenticated, service_role;\ngrant select on public.checkout_reminder_2611 to service_role;',
    'revoke all on public.checkout_reminder_2611 from public, anon, authenticated;\ngrant select, insert, update on public.checkout_reminder_2611 to service_role;',
  )],
  ['reserva vencida volta a prender o par original', 11, sql => sql.slice(0, claimStart) + OLD_CLAIM + sql.slice(claimEnd)],
  ['delete do claim apaga reserva com lease vivo', 11, sql => sql.replace(
    '    and sealed_at is null and lease_until<=clock_timestamp();\n  -- Uma inserção',
    '    and sealed_at is null;\n  -- Uma inserção',
  )],
]

let ctx = await boot(migration)
try {
  const { rows: [{ version }] } = await ctx.admin.query('select version()')
  console.log('PostgreSQL descartável: ' + version.split(' on ')[0])
  console.log('OK migration inteira aplicada como está, sobre os privilégios padrão do Supabase')
  for (const [i, [label, run]] of groups.entries()) {
    await run(ctx)
    console.log('OK ' + (i + 1) + ' · ' + label)
  }
} finally {
  await ctx.stop()
}
assert.ok(claimStart > 0 && claimEnd > claimStart, 'claim da migration não encontrado')
for (const [label, group, mutate] of mutants) {
  const changed = mutate(migration)
  assert.notEqual(changed, migration, 'alvo do mutante ausente: ' + label)
  ctx = await boot(changed)
  try {
    await assert.rejects(() => groups[group][1](ctx), e => e?.code === 'ERR_ASSERTION', label)
    console.log('MUTANTE REPROVADO ' + label + ' (grupo ' + (group + 1) + ' vermelho)')
  } finally {
    await ctx.stop()
  }
}
console.log(groups.length + ' grupos e ' + mutants.length + '/' + mutants.length + ' mutantes com duas conexões reais; fixtures sintéticas, sem produção, Stripe ou Resend')
