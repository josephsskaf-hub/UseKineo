// OBRA 7. SQL real contra um PostgreSQL em memória, sem dados externos ou serviços.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

const sql = readFileSync(new URL('../migrations_pending/2026-12-27_quality_candidates_2712.sql', import.meta.url), 'utf8')
const view = 'public.quality_candidates_2712'
const sha = s => createHash('sha256').update(s).digest('hex')
const uuid = s => sha(s).slice(0, 32).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
const time = min => new Date(Date.UTC(2024, 0, 1, 0, min)).toISOString()
const schema = `
  create role anon;
  create role authenticated;
  create role service_role;
  create role unrelated;
  create schema auth;
  create table auth.users(id uuid primary key, email text);
  create table public.profiles(id uuid primary key, email text, plan text, has_paid boolean, video_credits integer);
  create table public.videos(id uuid primary key, user_id uuid, render_id text, status text, quality_mode text,
      video_url text, final_video_url text, credits_used int, created_at timestamptz);
  create table public.events(id uuid primary key, user_id uuid, name text, path text, session_id text, metadata jsonb, created_at timestamptz);
  create table public.credit_debits(render_id text primary key, user_id uuid, kind text, amount int, created_at timestamptz, refunded_at timestamptz);
  create table public.film_review_notes(link text, produto text, fonte text, nota numeric, updated_at timestamptz);
  create table public.stripe_events(id text primary key, received_at timestamptz);
  create table public.season_charges(render_id text primary key, user_id uuid, generation_id text);
  create table public.season_runs(user_id uuid, video_id uuid, generation_id text, charge_ref text, render_id text);
  create table public.trial_debit_ledger(render_id text primary key, user_id uuid);
  grant usage on schema public, auth to public;
  -- Emular o caso mais exigente. A proteção deve vir da migração da view.
  alter default privileges in schema public grant select on tables to public, anon, authenticated, service_role;
`
const tables = Object.fromEntries([
  'auth.users','profiles','videos','events','credit_debits','film_review_notes',
  'stripe_events','season_charges','season_runs','trial_debit_ledger',
].map(k => [k, []]))
const expected = new Map()
const outsider = uuid('other-user')
const baseFilm = 'Externos com cobrança confirmada'
function film(label, eligible, change = () => {}) {
  const uid = uuid('user-' + label), video = uuid('film-' + label)
  const generation = 'generation-' + video, delivery = uuid('render-' + label)
  const email = 'client-' + video + '@example.invalid'
  const link = 'https://cdn.example.invalid/' + video
  const checkout = 'cs_live_' + sha(label).slice(0,24)
  const user = { id: uid, email }
  // A conta já não é assinante. O fato que conta é o pagamento anterior à criação.
  const profile = { id: uid, email, plan: 'free', has_paid: false, video_credits: 0 }
  const v = { id: video, user_id: uid, render_id: delivery, status: 'completed', quality_mode: 'cinematic_ai',
    video_url: link + '/original', final_video_url: link, credits_used: 30, created_at: time(40) }
  const note = { link, produto: 'filme', fonte: 'gemini', nota: 5.5, updated_at: time(59) }
  const event = (name, metadata, offset = 15, path = '/api/stripe/webhook') => {
    const row = { id: uuid(name + ':' + uid), user_id: uid, name, metadata, created_at: time(offset), session_id: generation, path }
    tables.events.push(row)
    return row
  }
  const mark = (id, offset) => {
    const row = { id, received_at: time(offset) }
    tables.stripe_events.push(row)
    return row
  }
  const paid = event('payment_success', { source: 'stripe_webhook', stripe_livemode: true, stripe_payment_status: 'paid',
    stripe_session_id: checkout, stripe_subscription_id: 'sub_' + video, checkout_mode: 'subscription',
    credits_granted: 90, intro: false, card_trial: false, currency: 'usd', amount_total: 990 }, 5)
  paid.session_id = 'browser-' + video
  paid.id = uuid('payment_success:' + checkout)
  const guard = mark('checkout_fulfilled:' + checkout, 6)
  const birth = event('cinematic_submission_claim', { generation_id: generation, status: 'settled',
    quality: v.quality_mode, credit_cost: v.credits_used, resolution_reason: 'provider_submitted_and_debited',
    authority: sha('birth-' + label), response_hash: sha('response-' + label), response: { duration: 30 } },
    20, '/api/generate-video-cinematic')
  birth.id = uuid('kineo:cinematic-submission:v1:' + uid + ':' + generation)
  const ref = 'cinematic-' + birth.id
  birth.metadata.resolution_reference = ref
  const compose = event('compose_submission_claim', { generation_id: generation, status: 'done', quality: v.quality_mode,
    render_id: delivery, cost: v.credits_used, credit_hold: false, authority: sha('compose-' + label) }, 35, '/api/compose')
  compose.id = uuid('kineo:compose-submission:v1:' + uid + ':' + generation)
  const debit = { render_id: ref, user_id: uid, kind: 'video', amount: v.credits_used, created_at: time(25), refunded_at: null }
  const fast = () => {
    birth.name = 'unrelated'
    debit.render_id = delivery
    debit.created_at = time(38)
    v.quality_mode = compose.metadata.quality = 'fast'
    Object.assign(compose.metadata, { credit_hold: true, credit_hold_settled_at: time(39), credit_hold_settlement_reason: 'debited' })
  }
  const reload = () => {
    Object.assign(paid.metadata, { checkout_mode: 'payment', pack: 'recarga_assinante_1111', credits_granted: null, stripe_subscription_id: null })
    return event('recarga_assinante_paid', { stripe_session_id: checkout, credits: 30, amount_total: 990, currency: 'usd', balance_after: 30 })
  }
  const renewal = () => {
    Object.assign(paid.metadata, { card_trial: true, amount_total: 100 })
    const invoice = 'in_' + video
    const marker = mark('renewal_granted:' + invoice, 14)
    const e = event('subscription_invoice_paid', { stripe_invoice_id: invoice, stripe_subscription_id: paid.metadata.stripe_subscription_id,
      source: 'stripe_webhook', billing_reason: 'subscription_cycle', amount_paid: 990, credits_granted: 90 }, 15, null)
    return { e, marker }
  }
  change({ uid, video, generation, delivery, ref, link, user, profile, v, note, paid, guard, birth, compose, debit, event, fast, reload, renewal })
  tables['auth.users'].push(user)
  tables.profiles.push(profile)
  tables.videos.push(v)
  tables.film_review_notes.push(note)
  tables.credit_debits.push(debit)
  expected.set(video, { label, eligible, uid, ref: debit.render_id, created: v.created_at, score: note.nota })
  return video
}

const first = film(baseFilm, true)
film('sem URL final usa a primeira', true, ({v,note}) => { v.final_video_url = null; note.link = v.video_url })
film('URL original não julga a versão final', false, ({v,note}) => { note.link = v.video_url })
film('Gemini em 5,99', true, ({note}) => { note.nota = 5.99 })
film('Gemini igual a 6', false, ({note}) => { note.nota = 6 })
film('sem nota', false, ({note}) => { note.nota = null })
film('nota inválida', false, ({note}) => { note.nota = -1 })
film('outro produto', false, ({note}) => { note.produto = 'clipe' })
film('só a nota do revisor', false, ({note}) => { note.fonte = 'revisor' })
film('duas notas Gemini conflitantes', false, ({note}) => { tables.film_review_notes.push({...note, nota:9}) })
film('segunda avaliação de outra fonte', true, ({note}) => { tables.film_review_notes.push({...note, fonte:'auto', nota:9}) })
film('link repetido em outra conta', false, ({v}) => { tables.videos.push({...v,id:uuid('dup'),user_id:outsider,render_id:uuid('other')}) })
film('vídeo em andamento', false, ({v}) => { v.status = 'processing' })
film('perfil com e-mail divergente', false, ({profile}) => { profile.email = 'other@example.invalid' })
film('perfil sem e-mail', false, ({profile,user}) => { profile.email = user.email = null })
film('plano e has_paid sem pagamento', false, ({profile,paid}) => { profile.plan = 'pro'; profile.has_paid = true; paid.name = 'page_view' })
film('outro pagador', false, ({paid}) => { paid.user_id = outsider })
film('checkout de teste', false, ({paid}) => { paid.metadata.stripe_livemode = false })
film('checkout aberto', false, ({paid}) => { paid.metadata.stripe_payment_status = 'unpaid' })
film('pagamento de valor zero', false, ({paid}) => { paid.metadata.amount_total = 0 })
film('pagamento depois do filme', false, ({paid,guard}) => { paid.created_at = time(45); guard.received_at = time(46) })
film('concessão após o débito', false, ({guard}) => { guard.received_at = time(26) })
film('guarda de outra sessão', false, ({guard}) => { guard.id += '-other' })
film('pagamento de cliente sem origem do servidor', false, ({paid}) => { paid.path = '/api/events' })
film('marcador da assinatura sem evento determinístico', false, ({paid}) => { paid.id = uuid('not-canonical') })
film('pagou anteriormente e usou bônus', true, ({event}) => { event('admin_credits_granted',{amount:30}) })
film('trial isolado', false, ({paid}) => { paid.metadata.card_trial = true })
film('conversão do trial em assinatura', true, ({renewal}) => { renewal() })
film('renovação de outro contrato', false, ({renewal}) => { renewal().e.metadata.stripe_subscription_id = 'sub_other' })
film('fatura sem marca da concessão', false, ({renewal}) => { renewal().marker.id += '-other' })
film('recarga confirmada', true, ({reload}) => { reload() })
film('recarga de outra sessão', false, ({reload}) => { reload().metadata.stripe_session_id = 'cs_live_other' })
film('recarga sem valor compatível', false, ({reload}) => { reload().metadata.amount_total = 991 })
film('Fast com reserva liquidada', true, ({fast}) => { fast() })
film('Fast com reserva aberta', false, ({fast,compose}) => { fast(); delete compose.metadata.credit_hold_settled_at })
film('recibo de composição de outra conta', false, ({compose}) => { compose.user_id = outsider })
film('composição pendente', false, ({compose}) => { compose.metadata.status = 'pending' })
film('outro nascimento', false, ({birth}) => { birth.session_id = 'other-generation' })
film('nascimento liberado', false, ({birth}) => { birth.metadata.status = 'released' })
film('reserva sem envio pago', false, ({birth}) => { birth.metadata.resolution_reason = 'provider_submitted_promo' })
film('débito de outro dono', false, ({debit}) => { debit.user_id = outsider })
film('débito em outra chave', false, ({debit}) => { debit.render_id += '-other' })
film('débito de outro tipo', false, ({debit}) => { debit.kind = 'avatar' })
film('custo divergente', false, ({debit}) => { debit.amount = 31 })
film('gratuito sem custo', false, ({v,compose,birth,debit}) => { v.credits_used = compose.metadata.cost = birth.metadata.credit_cost = debit.amount = 0 })
film('débito integral devolvido', false, ({debit}) => { debit.refunded_at = time(50) })
film('duas chaves cobradas', false, ({debit,delivery}) => { tables.credit_debits.push({...debit,render_id:delivery}) })
film('presente com crédito informado indevidamente', false, ({event,video}) => { event('film_gifted_2612',{video_id:video}) })
film('piloto de temporada', false, ({video,uid}) => { tables.season_runs.push({video_id:video,user_id:uid}) })
film('temporada sem pedido, débito preservado', false, ({ref,uid,generation}) => { tables.season_charges.push({render_id:ref,user_id:uid,generation_id:generation}) })
film('episódio por geração', false, ({generation,uid}) => { tables.season_runs.push({generation_id:generation,user_id:uid}) })
film('trial de custo positivo', false, ({ref,uid}) => { tables.trial_debit_ledger.push({render_id:ref,user_id:uid}) })
film('gratuito regional', false, ({event,generation}) => { event('region_free_film_used',{generation_id:generation}) })
film('gratuito regional de outro filme', true, ({event}) => { event('region_free_film_used',{generation_id:'other'}) })
film('primeiro grátis no motor', false, ({birth}) => { birth.metadata.response.kling4_trial = {version:'kling4_trial_2810'} })
film('grátis repetido', false, ({birth}) => { birth.metadata.response.kling4_trial = {porta_0212:'gratis_repetido'} })
film('15 s pago no mesmo motor', true, ({birth}) => { birth.metadata.response.kling4_trial = {porta_0212:'pago'} })
// Valor residual é responsabilidade da função oficial. Admissão só veta a sua geração.
film('semanal deste filme', false, ({event,generation}) => { event('free_weekly_film_admitted',{generation_id:generation}) })
function historical({paid,profile}) {
  delete paid.metadata.stripe_livemode
  delete paid.metadata.stripe_payment_status
  profile.has_paid = true
}
film('pago antes dos campos de confirmação',true,historical)
film('recibo antigo sem titular confirmado',false,x => { historical(x); x.profile.has_paid=false })
film('recibo antigo sem concessão',false,x => { historical(x); x.guard.id='absent' })
film('recibo antigo, checkout de teste',false,x => { historical(x); x.paid.metadata.stripe_session_id='cs_test_no' })
film('diferença de preço já devolvida', true, ({event,ref}) => { event('cinematic_duration_price_adjusted',{billing_reference:ref,charged:30,delivered_price:20,refunded:10},29) })
film('admissão semanal sem geração', true, ({event}) => { event('free_weekly_film_admitted',{seconds:15}) })

const pg = new PGlite()
try {
  await pg.exec(schema)
  for (const [table, rows] of Object.entries(tables)) {
    await pg.query(`insert into ${table} select * from jsonb_populate_recordset(null::${table}, $1::jsonb)`, [JSON.stringify(rows)])
  }
  await pg.exec(sql)
  const { rows: columns } = await pg.query(`select column_name, data_type from information_schema.columns
    where table_schema = 'public' and table_name = 'quality_candidates_2712' order by ordinal_position`)
  assert.deepEqual(columns.map(c => [c.column_name,c.data_type]), [
    ['video_id','uuid'],['user_id','uuid'],['render_id','text'],['created_at','timestamp with time zone'],['score','numeric']
  ])
  const { rows } = await pg.query(`select * from ${view}`)
  const found = new Map(rows.map(r => [r.video_id, r]))
  assert.equal(rows.length, found.size, 'uma linha por filme')
  assert.equal(rows.length, new Set(rows.map(r => r.render_id)).size, 'uma linha por débito')
  for (const [id, item] of expected) {
    assert.equal(found.has(id), item.eligible, item.label)
    const row = found.get(id)
    if (item.eligible) {
      assert.equal(row.user_id,item.uid,item.label)
      assert.equal(row.render_id,item.ref,item.label + ' usa a chave real do débito')
      assert.equal(new Date(row.created_at).toISOString(),item.created,item.label + ' usa a data do filme')
      assert.equal(Number(row.score),item.score,item.label)
    }
  }
  assert.equal(found.size,[...expected.values()].filter(x => x.eligible).length,'nenhum filme estranho')
  for (const role of ['anon','authenticated','service_role','unrelated']) {
    assert.equal((await pg.query("select has_table_privilege($1::name,$2::text,'SELECT') as allowed", [role,view])).rows[0].allowed,false,role)
    await pg.exec('set role ' + role)
    try { await assert.rejects(pg.query(`select * from ${view}`), e => e.code === '42501', role) }
    finally { await pg.exec('reset role') }
  }
  // Prova adicional isolada para a casa. A bateria acima já exerceu o arquivo intacto.
  // Damos a uma conta fictícia o lugar de uma conta interna, sem usar seu endereço.
  const fake = 'house-example@example.invalid'
  const fakeView = 'public.quality_house_synthetic'
  const hashes = [...sql.matchAll(/'([0-9a-f]{64})'/g)].map(x => x[1])
  assert.equal(hashes.length,5,'rever a lista exata da casa se ela mudar')
  await pg.exec(sql.replaceAll(view, fakeView).replace(hashes[0],sha(fake)))
  const firstOwner = expected.get(first).uid
  await pg.query('update auth.users set email = $1 where id = $2',[fake.toUpperCase(), firstOwner])
  await pg.query('update profiles set email = $1 where id = $2',[fake, firstOwner])
  assert.equal((await pg.query(`select 1 from ${view} where user_id = $1`,[firstOwner])).rows.length,1,'o filtro de dono continua válido')
  assert.equal((await pg.query(`select 1 from ${fakeView} where user_id = $1`,[firstOwner])).rows.length,0,'conta da casa excluída')
  assert.equal((await pg.query(`select * from ${fakeView}`)).rows.length,rows.length-1,'o filtro da casa só alcança a conta exata')
  // Mesmo esquema e mesmas linhas. Um estorno posterior retira o filme automaticamente.
  const ref = expected.get(first).ref
  await pg.query('update credit_debits set refunded_at = now() where render_id = $1',[ref])
  const after = (await pg.query(`select video_id from ${view}`)).rows.map(r => r.video_id).sort()
  assert.deepEqual(after,[...found.keys()].filter(id => id !== first).sort())
  // Exercita em memória o MESMO caminho de devolução do produto.
  const migration = name => readFileSync(new URL('../migrations_pending/'+name+'.sql',import.meta.url),'utf8')
  const fn = (name, proc) => {
    const s = migration(name)
    const start = s.indexOf('create or replace function public.'+proc+'(')
    const end = s.indexOf('$function$;', start)
    assert.ok(start >= 0 && end > start)
    return s.slice(start,end+11)
  }
  await pg.exec(fn('2026-12-25_ajuste_preco_junto_2512','film_price_difference_2512'))
  await pg.exec(fn('2026-12-26_temporada_2612','refund_render_credits'))
  const job = migration('2026-12-27_quality_refunds_2712')
  assert.doesNotMatch(job,/update\s+(public\.)?profiles\b/i)
  assert.match(job,/where singleton for update/i)
  await pg.exec(job)
  const one = async sql => (await pg.query(sql)).rows[0].r
  const run = () => one('select public.return_quality_2712() as r')
  const count = () => one('select count(*)::int as r from quality_receipts_2712')
  for (const role of ['anon','authenticated','unrelated']) {
    assert.equal(await one("select has_function_privilege('"+role+"','public.return_quality_2712()', 'EXECUTE') as r"),false)
    assert.equal(await one("select has_table_privilege('"+role+"','quality_receipts_2712','SELECT') as r"),false)
  }
  assert.equal((await run()).enabled,false)
  await pg.exec("update quality_control_2712 set paused=false,enabled_at='2024-01-01 00:40:00Z'")
  assert.equal((await run()).returned,0,'nem o filme no corte, nem um filme antigo com nota nova')
  await pg.exec("update quality_control_2712 set enabled_at='2024-01-01 00:39:59Z'")
  await pg.exec("alter table quality_receipts_2712 add constraint simulate_failure check (slot <> 2)")
  await assert.rejects(run(), e => e.code==='23514')
  assert.equal(await count(),0)
  assert.equal(await one('select sum(video_credits)::int as r from profiles'),0,'falha posterior também desfaz o crédito')
  await pg.exec("alter table quality_receipts_2712 drop constraint simulate_failure")
  const outstanding = await one('select count(*)::int as r from quality_candidates_2712')
  assert.ok(outstanding >= 7)
  // Um estorno de falha entra depois de abrir o cursor. A segunda linha passa
  // a ser inelegível. O sétimo candidato ainda deve acionar o aviso de espera.
  await pg.exec(`begin;
    create function estorno_intercalado() returns trigger language plpgsql as $$
    begin
      if new.slot=1 then
        update credit_debits set refunded_at=clock_timestamp() where render_id=(
          select render_id from quality_candidates_2712 order by created_at,video_id limit 1);
      end if;
      return new;
    end $$;
    create trigger intercalar after insert on quality_receipts_2712
      for each row execute function estorno_intercalado();`)
  assert.deepEqual(await run(),{enabled:true,returned:5,waiting:true})
  assert.equal(await one("select count(*)::int as r from events where name='film_quality_limit_2712'"),1)
  assert.equal(await count(),5)
  await pg.exec('rollback')
  assert.equal(await count(),0)
  assert.equal(await one('select count(*)::int as r from quality_candidates_2712'),outstanding)
  // PGlite serializa as duas chamadas. O limite tem ainda uma segunda trava (dia, slot) na tabela.
  const runs = await Promise.all([run(),run()])
  assert.equal(runs.reduce((sum,x)=>sum+x.returned,0),5)
  assert.ok(runs.every(x=>x.waiting))
  assert.equal(await count(),5)
  assert.equal(await one("select count(*)::int as r from events where name='film_quality_limit_2712'"),1)
  assert.equal(await one("select count(*)::int as r from events where name='film_quality_refund_2712'"),5)
  assert.equal(await one('select count(*)::int as r from quality_candidates_2712'),outstanding-5)
  await pg.exec("update quality_control_2712 set paused=true")
  assert.equal((await run()).enabled,false)
  assert.equal(await count(),5)
  await pg.exec("update quality_control_2712 set paused=false, enabled_at=now()+interval '1 day'")
  assert.deepEqual(await run(),{enabled:false,returned:0,waiting:false})
  assert.equal(await count(),5)
  await pg.exec("update quality_control_2712 set enabled_at='2024-01-01 00:39:59Z'")
  for (let i=1; i<=Math.ceil(outstanding/5); i++) {
    await pg.exec('update quality_receipts_2712 set local_day=local_day-'+i+' where local_day=(now() at time zone \'America/Sao_Paulo\')::date')
    assert.ok((await run()).returned <= 5)
  }
  assert.equal(await count(),outstanding)
  assert.equal((await run()).returned,0)
  const amounts = (await pg.query('select video_id, credits,video_credits from quality_receipts_2712 q join profiles p on q.user_id=p.id')).rows
  for (const item of amounts) {
    assert.equal(item.credits,item.video_credits)
    assert.equal(item.credits,expected.get(item.video_id).label==='diferença de preço já devolvida'?20:30)
  }
  assert.ok(amounts.some(x=>x.credits===20),'só a diferença entra novamente')
  console.log('OK · candidatos de qualidade · ' + expected.size + ' cenários, quatro papéis e revalidação do estorno')
} finally {
  await pg.close()
}
