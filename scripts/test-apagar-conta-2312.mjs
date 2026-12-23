// KINEO-APAGAR-CONTA-2312 — o pedido de apagar a conta feito no app.
// Parte 1: o banco. A migração roda num Postgres de verdade, em memória (PGlite), com contas inventadas.
// Parte 2: a rota e a tela do painel rodam de verdade, com o mesmo banco por trás e a sessão simulada.
// Parte 3: contraprovas. Cada estrago proposital tem de ser pego.
// Uso: node scripts/test-apagar-conta-2312.mjs. Sem rede, sem .env, sem Supabase.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
globalThis.fetch = () => { throw new Error('este teste não usa rede') }
let PGlite
try { ({ PGlite } = require('@electric-sql/pglite')) } catch (error) {
  if (!process.env.KINEO_PGLITE_PATH) throw new Error('PGlite é obrigatório (devDependency do package.json) ou KINEO_PGLITE_PATH: esta prova nunca é pulada.', { cause: error })
  ;({ PGlite } = require(process.env.KINEO_PGLITE_PATH))
}

const ler = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const FONTES = {
  sql: ler('supabase/migrations/20261223170000_apagar_conta_2312.sql'),
  rota: ler('app/api/admin/exclusoes/route.ts'),
  tela: ler('app/admin/exclusoes/page.tsx'),
}
const EU = '00000000-0000-4000-8000-00000000000a'
const OUTRO = '00000000-0000-4000-8000-00000000000b'
const SUMIU = '00000000-0000-4000-8000-00000000000c'
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const T = 'public.account_deletion_requests'

// Permissão padrão do Supabase: tabela e função novas nascem abertas para anon e authenticated. A migração tem de fechar.
const BASE = `
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create table public.profiles (id uuid primary key references auth.users(id) on delete cascade, is_pro boolean, billing_provider text, stripe_subscription_id text,
  paypal_subscription_id text, paddle_subscription_id text);
insert into auth.users values ('${EU}', 'a@example.com'), ('${OUTRO}', 'b@example.com');
insert into public.profiles (id, is_pro, stripe_subscription_id) values ('${EU}', true, 'sub_eu'), ('${OUTRO}', false, null);`

function carregar(fonte, arquivo, modulos) {
  const js = ts.transpileModule(fonte, { fileName: arquivo, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText
  const m = { exports: {} }
  new Function('require', 'module', 'exports', js)((n) => modulos[n] ?? require(n), m, m.exports)
  return m.exports
}

// O pedaço do cliente do Supabase que a rota e a tela usam, falando com o PGlite como service_role.
function clienteServidor(db) {
  return {
    from(tabela) {
      const q = { op: 'select', campos: '*', onde: [], valores: [], ordem: '', limite: '' }
      const v = (x) => { q.valores.push(x); return `$${q.valores.length}` }
      const api = {
        select(c) { q.campos = c; return api },
        update(o) { q.op = 'update'; q.set = Object.entries(o).map(([k, x]) => `${k} = ${v(x)}`).join(', '); return api },
        eq(c, x) { q.onde.push(`${c} = ${v(x)}`); return api },
        is(c, x) { assert.equal(x, null); q.onde.push(`${c} is null`); return api },
        in(c, xs) { q.onde.push(`${c}::text = any(${v(xs)}::text[])`); return api },
        order(c, o) { q.ordem = ` order by ${c} ${o.ascending ? 'asc' : 'desc'}`; return api },
        limit(n) { q.limite = ` limit ${n}`; return api },
        async then(ok, nok) {
          const onde = q.onde.length ? ` where ${q.onde.join(' and ')}` : ''
          const sql = q.op === 'update' ? `update public.${tabela} set ${q.set}${onde} returning ${q.campos}` : `select ${q.campos} from public.${tabela}${onde}${q.ordem}${q.limite}`
          let r
          await db.exec('begin; set local role service_role')
          try {
            const { rows } = await db.query(sql, q.valores)
            await db.exec('commit')
            r = { data: rows.map((l) => Object.fromEntries(Object.entries(l).map(([k, x]) => [k, x instanceof Date ? x.toISOString() : x]))), count: rows.length, error: null }
          } catch (e) { await db.exec('rollback'); r = { data: null, count: null, error: { code: e.code } } }
          return Promise.resolve(r).then(ok, nok)
        },
      }
      return api
    },
  }
}

async function conferir({ sql, rota, tela }) {
  const falhas = []
  const certo = (nome, ok, viu) => { if (!ok) falhas.push(viu === undefined ? nome : `${nome} (veio ${JSON.stringify(viu)})`) }
  const db = new PGlite()
  try {
    await db.exec(BASE)
    for (let i = 0; i < (sql.includes('create policy') ? 1 : 2); i++) await db.exec(`begin; ${sql}; commit;`) // duas vezes: rodar de novo não muda nada
    const como = async (papel, consulta, quem = '') => {
      await db.exec(`begin; set local role ${papel}; select set_config('request.jwt.claim.sub', '${quem}', true);`)
      try { const r = await db.query(consulta); await db.exec('commit'); return { rows: r.rows } } catch (e) { await db.exec('rollback'); return { erro: e.code } }
    }
    const pedir = (quem, esperado = quem, palavra = "'DELETE'", papel = 'authenticated') =>
      como(papel, `select public.request_ios_account_deletion(expected_owner => ${esperado ? `'${esperado}'` : 'null'}, confirmation => ${palavra}) r`, quem)
    const linhas = async () => (await db.query(`select * from ${T} order by created_at`)).rows
    let r

    // recusas: nenhuma grava linha
    r = await pedir(EU, EU, "'DELETE'", 'anon'); certo('visitante não chama a função', r.erro === '42501', r)
    r = await pedir('', EU); certo('sem sessão é recusado', r.erro === '42501', r)
    r = await pedir('', null); certo('sem sessão e sem dono é recusado', r.erro === '42501', r)
    r = await pedir(EU, OUTRO); certo('pedir pela conta de outra pessoa é recusado', r.erro === '42501', r)
    r = await pedir(EU, null); certo('sem dizer a conta é recusado', r.erro === '42501', r)
    r = await pedir(SUMIU); certo('sessão de conta que já não existe é recusada', r.erro === '42501', r)
    for (const p of ["'delete'", "'DELETE later'", "''", 'null']) { r = await pedir(EU, EU, p); certo(`confirmação ${p} é recusada`, r.erro === '22023', r) }
    certo('recusa não grava pedido', (await linhas()).length === 0)

    // pedido certo: o recibo no formato que o app lê (receipt, owner, status) e mais nada
    r = await pedir(EU)
    const recibo = r.rows?.[0]?.r
    certo('recibo com os três campos do app', !!recibo && JSON.stringify(Object.keys(recibo).sort()) === '["owner","receipt","status"]' && UUID.test(recibo.receipt) && recibo.owner === EU && recibo.status === 'requested', r)
    r = await pedir(EU)
    certo('repetir devolve o mesmo recibo', !!recibo && r.rows?.[0]?.r?.receipt === recibo.receipt, r)
    let t = await linhas()
    certo('uma linha aberta por conta', t.length === 1 && t[0].user_id === EU && t[0].email === 'a@example.com' && t[0].completed_at === null, t)
    let recusou = false
    try { await db.query(`insert into ${T} (user_id) values ('${EU}')`) } catch { recusou = true }
    certo('o banco recusa a segunda linha aberta', recusou)
    certo('pedir não apaga nem muda a conta', (await db.query(`select 1 from auth.users u join public.profiles p using (id) where u.id = '${EU}' and p.is_pro and p.stripe_subscription_id = 'sub_eu'`)).rows.length === 1)
    r = await pedir(OUTRO); certo('outra conta recebe outro recibo', UUID.test(r.rows?.[0]?.r?.receipt ?? '') && r.rows[0].r.receipt !== recibo?.receipt, r)

    // ninguém além do servidor vê ou mexe na tabela
    for (const papel of ['anon', 'authenticated']) for (const p of ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) {
      certo(`${papel} sem ${p}`, (await db.query(`select has_table_privilege('${papel}', '${T}', '${p}') v`)).rows[0].v === false)
    }
    const f = (await db.query("select prosecdef, proconfig from pg_proc where proname = 'request_ios_account_deletion'")).rows
    certo('função única, do dono do banco, com caminho fixo', f.length === 1 && f[0].prosecdef && JSON.stringify(f[0].proconfig) === '["search_path=\\"\\""]', f)
    const c = (await db.query(`select relrowsecurity v, (select count(*)::int from pg_policy where polrelid = c.oid) n from pg_class c where oid = '${T}'::regclass`)).rows[0]
    certo('trava por linha ligada e sem política', c.v === true && c.n === 0, c)

    // ── painel ──
    let quem = null
    let usouServidor = 0
    const modulos = {
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: quem } }) } }) },
      '../_shared/db': { isAdminEmail: (e) => e === 'equipe@example.com', serviceClient: () => { usouServidor++; return clienteServidor(db) } },
      'next/server': { NextResponse: { json: (corpo, o) => ({ status: o?.status ?? 200, corpo }) } },
      './ConcluirExclusao': { __esModule: true, default: (p) => React.createElement('button', { 'data-recibo': p.receipt }) },
    }
    modulos['@/app/api/admin/_shared/db'] = modulos['../_shared/db']
    const { POST } = carregar(rota, 'route.ts', modulos)
    const { default: Tela } = carregar(tela, 'page.tsx', modulos)
    const concluir = (corpo) => POST({ json: async () => corpo })
    const desenhar = async () => renderToStaticMarkup(await Tela())

    for (const fora of [null, { email: 'cliente@example.com' }]) {
      quem = fora
      r = await concluir({ receipt: recibo?.receipt }); certo('quem não é da equipe não conclui', r.status === 403, r)
      const h = await desenhar(); certo('quem não é da equipe não vê a lista', h.includes('403') && !h.includes('@example.com'))
    }
    certo('o portão vem antes da chave do servidor', usouServidor === 0, usouServidor)
    quem = { email: 'equipe@example.com' }

    for (const ruim of [null, {}, { receipt: 'x' }, { receipt: 7 }]) { r = await concluir(ruim); certo('recibo inválido é recusado', r.status === 400, r) }
    let html = await desenhar()
    certo('a lista mostra e-mail, recibo, prazo e onde está a cobrança', ['2 em aberto', 'a@example.com', recibo?.receipt, '30 d', 'conferir em: stripe', 'nenhuma anotada', 'não cancela assinatura'].every((x) => html.includes(x)))
    certo('a lista não mostra o número da conta nem o da assinatura', !html.includes(EU) && !html.includes('sub_eu'))
    certo('sem botão enquanto a conta existe', !html.includes('data-recibo') && html.includes('conta ainda existe'))
    r = await concluir({ receipt: recibo?.receipt })
    certo('não conclui enquanto a conta existe', r.status === 409 && (await linhas()).every((l) => l.status === 'requested'), r)
    recusou = false
    try { await db.query(`update ${T} set status = 'completed', completed_at = now(), email = null where user_id = '${EU}'`) } catch { recusou = true }
    certo('nem o banco aceita concluir com a conta viva', recusou)

    await db.exec(`update ${T} set created_at = now() - interval '33 days' where user_id = '${EU}'; delete from auth.users where id = '${EU}'`) // a equipe apagou à mão
    t = (await linhas()).find((l) => l.id === recibo?.receipt)
    certo('apagada a conta, o recibo e o e-mail ficam para o aviso', t?.user_id === null && t?.email === 'a@example.com' && t?.status === 'requested', t)
    html = await desenhar()
    certo('atraso aparece e o botão sai só para a conta apagada', html.includes('atrasado 3 d') && html.split('data-recibo').length === 2 && html.includes(`data-recibo="${recibo?.receipt}"`))
    await db.exec(`delete from auth.users where id = '${OUTRO}'`) // outra conta apagada espera a vez dela
    r = await concluir({ receipt: recibo?.receipt })
    t = (await linhas()).find((l) => l.id === recibo?.receipt)
    certo('conclui e tira o e-mail', r.status === 200 && t?.status === 'completed' && !!t?.completed_at && t?.email === null, r)
    certo('só mexe no pedido certo', (await linhas()).filter((l) => l.status === 'requested' && l.email === 'b@example.com').length === 1)
    r = await concluir({ receipt: recibo?.receipt }); certo('concluir de novo é recusado', r.status === 409, r)
    html = await desenhar(); certo('concluído sai da lista', html.includes('1 em aberto') && !html.includes(recibo?.receipt))
  } catch (e) { falhas.push(`parou: ${e.message}`) } finally { await db.close() }
  return falhas
}

const falhas = await conferir(FONTES)
assert.deepEqual(falhas, [], 'o que está no ramo tem de passar inteiro')
assert.ok(ler('components/admin/AdminShell.tsx').includes("'/admin/exclusoes'"), 'a tela não está no menu do painel')
console.log('certo: banco, rota e tela')

const CONTRAPROVAS = [
  ['dono vindo do app', 'sql', 'dono uuid := auth.uid();', 'dono uuid := expected_owner;'],
  ['sem conferir a conta da tela', 'sql', 'dono is null or expected_owner is distinct from dono', 'dono is null'],
  ['comparação que deixa passar nulo', 'sql', 'dono is null or expected_owner is distinct from dono', 'expected_owner <> dono'],
  ['sem confirmação', 'sql', "if confirmation is distinct from 'DELETE' then", 'if false then'],
  ['confirmação nula passa', 'sql', "confirmation is distinct from 'DELETE'", "confirmation <> 'DELETE'"],
  ['sem conferir se a conta existe', 'sql', 'if not found then', 'if false then'],
  ['recibo sem o dono', 'sql', "'owner', dono, ", ''],
  ['estado com outro nome', 'sql', "'status', 'requested');", "'status', 'pending');"],
  ['várias linhas abertas', 'sql', 'create unique index if not exists', 'create index if not exists'],
  ['função aberta para visitante', 'sql', /revoke all on function.*\n/, ''],
  ['tabela aberta', 'sql', /revoke all on table.*\n/, ''],
  ['trava por linha desligada', 'sql', /alter table .* enable row level security;\n/, ''],
  ['política aberta', 'sql', 'enable row level security;', 'enable row level security;\ncreate policy aberta on public.account_deletion_requests for select using (true);'],
  ['função a mais que não muda nada', 'sql', 'set local lock_timeout', "create or replace function public.x() returns void language sql as '';\nset local lock_timeout", 'inofensiva'],
  ['caminho solto', 'sql', " set search_path to ''\n", ''],
  ['sem poder do dono', 'sql', ' security definer\n', ''],
  ['conta apagada leva o recibo', 'sql', 'on delete set null', 'on delete cascade'],
  ['banco conclui com a conta viva', 'sql', ' and user_id is null and email is null', ''],
  ['pedido que apaga a conta', 'sql', '  return jsonb_build_object', '  delete from auth.users where id = dono;\n  return jsonb_build_object'],
  ['rota sem portão', 'rota', '!user || !isAdminEmail(user.email)', '!user'],
  ['rota conclui com a conta viva', 'rota', "    .is('user_id', null)\n", ''],
  ['rota conclui qualquer pedido', 'rota', "    .eq('id', receipt)\n", ''],
  ['rota conclui duas vezes', 'rota', "    .eq('status', 'requested')\n", ''],
  ['rota guarda o e-mail', 'rota', ', email: null', ''],
  ['tela sem portão', 'tela', '!user || !isAdminEmail(user.email)', '!user'],
  ['tela mostra concluídos', 'tela', "    .eq('status', 'requested')\n", ''],
  ['tela com botão para conta viva', 'tela', '{p.user_id ? <span', '{false ? <span'],
  ['tela sem o aviso de cobrança', 'tela', 'apagar a conta não cancela assinatura', 'tudo certo'],
  ['tela expõe a assinatura', 'tela', '`conferir em: ${onde}`', '`conferir em: ${onde} ${conta.stripe_subscription_id}`'],
]
let pegas = 0
for (const [nome, onde, de, para, tipo] of CONTRAPROVAS) {
  const fonte = FONTES[onde].replace(de, () => para)
  assert.notEqual(fonte, FONTES[onde], `contraprova "${nome}" não achou o trecho`)
  const achou = await conferir({ ...FONTES, [onde]: fonte })
  if (tipo === 'inofensiva') { assert.deepEqual(achou, [], `mudança inofensiva não pode acusar: ${nome}`); continue }
  assert.ok(achou.length > 0, `contraprova "${nome}" passou sem ser pega`)
  if (process.env.VER_2312) console.log(`  ${nome}: ${achou[0]}`)
  pegas++
}
console.log(`OK — apagar conta: tudo certo e ${pegas} contraprovas pegas`)
