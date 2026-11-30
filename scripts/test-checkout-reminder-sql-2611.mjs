import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const index = process.argv.indexOf('--pglite')
const { PGlite } = require(index >= 0 ? process.argv[index + 1] : '@electric-sql/pglite')
const migration = readFileSync(new URL('../supabase/migrations/20261130160000_checkout_reminder_2611.sql', import.meta.url), 'utf8')
const db = new PGlite()
const user = '00000000-1111-4111-8111-000000000001'
const alias = '00000000-1111-4111-8111-000000000002'
const row1 = '00000000-1111-4111-8111-000000000011'
const row2 = '00000000-1111-4111-8111-000000000012'
const payRow = '00000000-1111-4111-8111-000000000013'
const token1 = '00000000-1111-4111-8111-000000000021'
const token2 = '00000000-1111-4111-8111-000000000022'
const slot1 = 'cs_live_fixture_old'
const slot2 = 'cs_live_fixture_new'
const mailbox = 'checkout-fixture@example.invalid'
const hash = 'f'.repeat(64)
const cutoverId = '9c8b61b5-e258-4603-bc9b-c86c80f32611'

const one = async (db, sql, params = []) => (await db.query(sql, params)).rows[0]
const putCheckout = (db, event, session, ago, tier, billing) => db.query(
  "insert into events(id,user_id,name,path,created_at,metadata) values($1,$2,'checkout_started','/api/stripe/checkout',now()-$3::interval,jsonb_build_object('stripe_session_id',$4::text,'tier',$5::text,'billing',$6::text))",
  [event, user, ago, session, tier, billing],
)
const candidates = async db => (await db.query('select stripe_session_id from checkout_reminder_candidates_2611()')).rows.map(x => x.stripe_session_id)
const snapshot = (db, id = slot2) => one(db,
  "select mailbox,tier,billing,date_trunc('milliseconds',started_at)::text as started from checkout_reminder_snapshot_2611($1,$2)", [user, id],
)
const claim = async (db, who, token) => (await one(db,
  'select checkout_reminder_claim_2611($1,$2,$3) as yes', [who, hash, token],
)).yes
const seal = async (db, token, started, tier = 'pro', billing = 'monthly', id = slot2) => (await one(db,
  'select checkout_reminder_seal_2611($1,$2,$3,$4,$5,$6,$7,$8) as yes',
  [user, hash, token, id, mailbox, started, tier, billing],
)).yes

try {
  await db.exec(
    "create role anon; create role authenticated; create role service_role bypassrls;" +
    "create schema auth;" +
    "create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,deleted_at timestamptz,banned_until timestamptz);" +
    "create table profiles(id uuid primary key,email text,stripe_customer_id text,has_paid boolean default false," +
      "is_pro boolean default false,plan text default 'free',stripe_subscription_id text,paypal_subscription_id text," +
      "paddle_subscription_id text,billing_provider text,email_opted_out boolean default false,email_opted_out_at timestamptz," +
      "abandon_emailed boolean default false);" +
    "create table events(id uuid primary key,user_id uuid,name text,path text,created_at timestamptz default now(),metadata jsonb);" +
    "create table checkout_abandoned(user_id uuid,recovery_sent_at timestamptz);" +
    "create table email_send_log(user_id uuid,ok boolean,kind text);" +
    "create table one_time_item_purchases(user_id uuid,amount_total bigint);" +
    "create table hotmart_payments(user_id uuid,email text,amount_brl bigint);" +
    "create table mp_payments(user_id uuid,amount_brl bigint);" +
    "create table done_for_you_orders(user_id uuid,email text,paid_at timestamptz,amount_total bigint);" +
    "create table shopify_usage_charges(user_id uuid,usd numeric,status text);" +
    "grant select on profiles,events,checkout_abandoned to service_role;",
  )
  await db.exec(migration)
  console.log('OK DDL inteiro aplicado em PostgreSQL descartável')

  // Production shape (30/11): the client guard drops stripe_customer_id, so free profiles have none.
  await db.query("insert into profiles(id,email) values($1,$2)", [user, mailbox])
  await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())", [user, mailbox])

  let latest
  await db.transaction(async tx => {
    await putCheckout(tx, row1, slot1, '23 hours 59 minutes', 'basic', 'annual')
    assert.equal(await snapshot(tx, slot1), undefined)
    assert.deepEqual(await candidates(tx), [])
    await tx.query("update events set created_at=now()-interval '24 hours' where id=$1", [row1])
    assert.equal((await snapshot(tx, slot1)).billing, 'annual')
    assert.deepEqual(await candidates(tx), [slot1])
    await tx.query("update events set created_at=now()-interval '7 days' where id=$1", [row1])
    assert.deepEqual(await candidates(tx), [slot1])
    await putCheckout(tx, row2, slot2, '23 hours 59 minutes', 'pro', 'monthly')
    assert.equal(await snapshot(tx, slot1), undefined)
    assert.deepEqual(await candidates(tx), [])
    await tx.query("update events set created_at=now()-interval '24 hours' where id=$1", [row2])
    latest = await snapshot(tx)
    assert.equal(latest.tier, 'pro')
    assert.equal(latest.billing, 'monthly')
    assert.deepEqual(await candidates(tx), [slot2])
  })
  console.log('OK abertura às 23h59/24h00, 7 dias e nova sessão com plano/ciclo próprios')

  assert.equal(await claim(db, user, token1), true)
  assert.equal(await claim(db, user, token2), false)
  assert.equal(await claim(db, alias, token2), false)
  assert.deepEqual(await candidates(db), [])
  await db.query("update checkout_reminder_2611 set lease_until=now()-interval '1 minute' where user_id=$1", [user])
  assert.equal(await claim(db, user, token2), true)
  assert.equal(await seal(db, token1, latest.started), false)
  assert.equal(await seal(db, token2, latest.started, 'basic', 'annual', slot1), false)
  assert.equal(await seal(db, token2, latest.started, 'pro', 'annual'), false)
  assert.equal(await seal(db, token2, latest.started), false)
  await db.query(
    "insert into events(id,name,path,metadata) values($1,'checkout_reminder_cutover_2611','/internal/checkout-reminder-cutover-2611','{}')", [cutoverId],
  )
  console.log('OK lease recuperável, token velho, exclusão por conta/caixa, sessão/ciclo e marco obrigatório')

  await db.query("insert into events(id,user_id,name,metadata) values($1,$2,'dodo_checkout_started','{\"mode\":\"live\"}')", [payRow, user])
  assert.equal(await snapshot(db), undefined)
  assert.equal(await seal(db, token2, latest.started), false)
  await db.query("update events set name='payment_success' where id=$1", [payRow])
  assert.equal(await snapshot(db), undefined)
  assert.equal(await seal(db, token2, latest.started), false)
  assert.equal((await one(db, 'select sealed_at from checkout_reminder_2611')).sealed_at, null)
  await db.query("update events set name='dodo_checkout_started',metadata='{\"mode\":\"test\"}' where id=$1", [payRow])
  await db.query("update profiles set email_opted_out=true where id=$1", [user])
  assert.equal(await seal(db, token2, latest.started), false)
  await db.query("update profiles set email_opted_out=false where id=$1", [user])
  console.log('OK veto pré-selo para pagamento Dodo/local, checkout Dodo pendente e opt-out')

  for (const role of ['anon', 'authenticated']) {
    await db.exec('set role ' + role)
    await assert.rejects(() => candidates(db), error => error?.code === '42501')
    await assert.rejects(() => snapshot(db), error => error?.code === '42501')
    await assert.rejects(() => claim(db, user, token2), error => error?.code === '42501')
    await assert.rejects(() => seal(db, token2, latest.started), error => error?.code === '42501')
    await assert.rejects(() => db.query('select * from checkout_reminder_2611'), error => error?.code === '42501')
    await db.exec('reset role')
  }
  await db.exec('set role service_role')
  assert.equal((await snapshot(db)).mailbox, mailbox)
  assert.equal(await seal(db, token2, latest.started), true)
  assert.equal(await seal(db, token2, latest.started), false)
  assert.equal(await claim(db, user, token1), false)
  assert.equal(await claim(db, alias, token1), false)
  assert.deepEqual(await candidates(db), [])
  await db.exec('reset role')
  console.log('OK papéis restritos, selo único e exclusão após selar')
  console.log('5 grupos PostgreSQL; fixtures sintéticas, sem transporte')
} finally {
  await db.close()
}
