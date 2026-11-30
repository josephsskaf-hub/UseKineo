// Lembrete único de checkout · prova com DUAS conexões num PostgreSQL de verdade.
//
// O guardião em PGlite (test-checkout-reminder-sql-2611.mjs) usa uma conexão só.
// Este roda a migration tal como está em supabase/migrations num PostgreSQL 17
// descartável (o da produção é 17.6), com os papéis e os privilégios padrão do
// Supabase, e disputa claim, lease, selo e marco entre duas sessões reais.
//
// Uso (o PostgreSQL vem do pacote embedded-postgres, fora do repositório):
//   node scripts/test-checkout-reminder-two-connections-3011.mjs --pgtool <pasta com node_modules/embedded-postgres e pg>
// Nada aqui fala com a produção, a Stripe ou o Resend.
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const index = process.argv.indexOf('--pgtool')
if (index < 0) throw new Error('--pgtool <pasta> é obrigatório')
const tool = createRequire(join(process.argv[index + 1], 'package.json'))
const EmbeddedPostgres = tool('embedded-postgres').default
const { Client } = tool('pg')
const migration = readFileSync(new URL('../supabase/migrations/20261130160000_checkout_reminder_2611.sql', import.meta.url), 'utf8')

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

const cutoverId = '9c8b61b5-e258-4603-bc9b-c86c80f32611'
const hashOf = n => n.toString(16).padStart(64, '0')
let serial = 0
const uuid = () => {
  serial++
  return '00000000-2222-4222-8222-' + serial.toString(16).padStart(12, '0')
}

async function waitForLock(admin, pid) {
  for (let i = 0; i < 200; i++) {
    const { rows } = await admin.query('select wait_event_type from pg_stat_activity where pid=$1', [pid])
    if (rows[0]?.wait_event_type === 'Lock') return
    await new Promise(r => setTimeout(r, 25))
  }
  throw new Error('a segunda conexão não ficou esperando o bloqueio')
}

const claim = async (c, user, hash, token) => (await c.query('select public.checkout_reminder_claim_2611($1,$2,$3) as ok', [user, hash, token])).rows[0].ok
const seal = async (c, f, token) => (await c.query(
  'select public.checkout_reminder_seal_2611($1,$2,$3,$4,$5,$6,$7,$8) as ok',
  [f.user, f.hash, token, f.session, f.mailbox, f.started, 'basic', 'monthly'],
)).rows[0].ok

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

try {
  await server.initialise()
  await server.start()
  const admin = await connect()
  const { rows: [{ version }] } = await admin.query('select version()')
  console.log('PostgreSQL descartável: ' + version.split(' on ')[0])

  // Papéis e privilégios padrão do Supabase: tabela e função novas em public nascem com
  // ALL/EXECUTE para anon, authenticated e service_role. A migration precisa revogar.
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
  await admin.query(migration)
  console.log('OK migration inteira aplicada como está, sobre os privilégios padrão do Supabase')

  const a = await connect('service_role')
  const b = await connect('service_role')

  // 1 · claim simultâneo da mesma conta e caixa: só um ganha, em 200 rodadas.
  for (let round = 0; round < 200; round++) {
    const f = await eligible(admin)
    const won = await Promise.all([claim(a, f.user, f.hash, uuid()), claim(b, f.user, f.hash, uuid())])
    assert.equal(won.filter(Boolean).length, 1, 'rodada ' + round)
  }
  console.log('OK 200 disputas simultâneas de claim pela mesma conta e caixa: exatamente um vencedor em cada')

  // 2 · claim intercalado: A insere sem confirmar, B espera o bloqueio; A confirma → B perde;
  //     A desiste (rollback) → B ganha.
  for (const ending of ['commit', 'rollback']) {
    const f = await eligible(admin)
    await a.query('begin')
    assert.equal(await claim(a, f.user, f.hash, uuid()), true)
    const pending = claim(b, f.user, f.hash, uuid())
    await waitForLock(admin, b.processID)
    await a.query(ending)
    assert.equal(await pending, ending === 'rollback', ending)
  }
  console.log('OK claim intercalado: B espera o bloqueio de A; perde se A confirma, ganha se A desiste')

  // 3 · mesma caixa (HMAC), contas diferentes, ao mesmo tempo.
  for (let round = 0; round < 100; round++) {
    const f = await eligible(admin)
    const g = await eligible(admin)
    const won = await Promise.all([claim(a, f.user, f.hash, uuid()), claim(b, g.user, f.hash, uuid())])
    assert.equal(won.filter(Boolean).length, 1, 'caixa ' + round)
  }
  console.log('OK 100 disputas da mesma caixa por contas diferentes: exatamente um vencedor em cada')

  // 4 · lease vencido retomado pelas duas conexões ao mesmo tempo.
  for (let round = 0; round < 100; round++) {
    const f = await eligible(admin)
    assert.equal(await claim(admin, f.user, f.hash, uuid()), true)
    await admin.query("update public.checkout_reminder_2611 set lease_until=clock_timestamp()-interval '1 second' where user_id=$1", [f.user])
    const won = await Promise.all([claim(a, f.user, f.hash, uuid()), claim(b, f.user, f.hash, uuid())])
    assert.equal(won.filter(Boolean).length, 1, 'lease ' + round)
  }
  console.log('OK 100 retomadas simultâneas de lease vencido: exatamente um vencedor em cada')

  // 5 · selo com token velho enquanto outra conexão retoma o lease: o velho espera e perde.
  await admin.query("insert into public.events(id,name,path,metadata) values($1,'checkout_reminder_cutover_2611','/internal/checkout-reminder-cutover-2611','{}')", [cutoverId])
  {
    const f = await eligible(admin)
    const old = uuid()
    const fresh = uuid()
    assert.equal(await claim(a, f.user, f.hash, old), true)
    await admin.query("update public.checkout_reminder_2611 set lease_until=clock_timestamp()-interval '1 second' where user_id=$1", [f.user])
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
    assert.equal(await claim(b, g.user, g.hash, uuid()), false)
    assert.equal(await seal(a, g, live), true)
  }
  console.log('OK token velho com lease vencido não sela, nem durante nem depois da retomada pela outra conexão; lease vivo não é retomado; o token novo sela uma vez só')

  // 6 · dois selos simultâneos com o mesmo token: um só fecha, em 100 rodadas.
  for (let round = 0; round < 100; round++) {
    const f = await eligible(admin)
    const token = uuid()
    assert.equal(await claim(a, f.user, f.hash, token), true)
    const won = await Promise.all([seal(a, f, token), seal(b, f, token)])
    assert.equal(won.filter(Boolean).length, 1, 'selo ' + round)
  }
  console.log('OK 100 pares de selo simultâneo com o mesmo token: exatamente um fecha')

  // 7 · compra confirmada por outra conexão ANTES do selo veta; compra ainda não confirmada
  //     quando o selo começa NÃO é vista (a corrida residual que o dossiê descreve).
  {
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
    console.log('OK compra confirmada antes do selo veta; compra em transação aberta no instante do selo passa (corrida residual medida)')
  }

  // 8 · marco: sem ele nada sela; inserido e confirmado por outra conexão, o selo seguinte vê.
  {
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
  }
  console.log('OK sem marco nada sela; marco ainda não confirmado não vale; confirmado por outra conexão vale')

  // 9 · fila: conta com lease vivo na outra conexão sai da lista; depois de selada, sai para sempre.
  {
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
  }
  console.log('OK fila: lease vivo de outra conexão tira a conta; selada não volta nem com lease vencido')

  // 10 · privilégios: anon/authenticated sem acesso; service_role não apaga nem esvazia o livro.
  {
    const probe = await connect()
    for (const role of ['anon', 'authenticated']) {
      await probe.query('set role ' + role)
      for (const sql of [
        'select * from public.checkout_reminder_2611',
        'select * from public.checkout_reminder_candidates_2611()',
        "select public.checkout_reminder_claim_2611('00000000-0000-4000-8000-000000000000','" + hashOf(1) + "','00000000-0000-4000-8000-000000000000')",
      ]) {
        await assert.rejects(() => probe.query(sql), e => e?.code === '42501', role + ' ' + sql)
      }
      await probe.query('reset role')
    }
    await assert.rejects(() => a.query('delete from public.checkout_reminder_2611'), e => e?.code === '42501')
    await assert.rejects(() => a.query('truncate public.checkout_reminder_2611'), e => e?.code === '42501')
  }
  console.log('OK anon/authenticated sem acesso; service_role não apaga nem esvazia o livro de envio')
  console.log('10 grupos com duas conexões reais; fixtures sintéticas, sem produção, Stripe ou Resend')
} finally {
  for (const c of clients) await c.end().catch(() => {})
  await server.stop().catch(() => {})
  rmSync(dir, { recursive: true, force: true })
}
