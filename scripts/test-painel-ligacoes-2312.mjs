// KINEO-PAINEL-LIGACOES-2312 — a função do banco devolve a mesma conclusão que a leitura linha a linha, em uma ida só.
// Roda o SQL da migração num Postgres de verdade (PGlite) e compara com o caminho antigo, que continua como reserva.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const CHECKOUT = 'lib/admin/checkoutHonesto.ts', LEITURA = 'lib/admin/fluxoPaisLeitura.ts'
const sql = fs.readFileSync('migrations_pending/2026-12-23_admin_ligacoes_painel.sql','utf8').replace(/\r\n/g,'\n')
const cutoff = Date.parse('2026-12-23T12:00:00-03:00'), inicio = Date.parse('2026-12-03T00:00:00-03:00'), dia = 86_400_000
const uid = n => '00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const contas = {INTERNAL_EXACT_EMAILS:['casa'],INTERNAL_LIKE_PATTERNS:[],isInternalEmail:e => e?.startsWith('casa') === true}

const events = [], add = (at,name,user,session,metadata = {}) => events.push({id:uid(900_000+(events.length*7919)%99_991),name,user_id:user,session_id:session,created_at:new Date(at).toISOString(),path:'/',metadata})
for (let i=0; i<120; i++) {
  const at = cutoff - 60_000 - i*4*3_600_000, convidado = i%2 === 0, dono = convidado ? null : i%10 === 1 ? uid(1) : uid(100+i)
  const sid = i%4 === 2 ? null : 'aba'+i, ip = i%7 ? 'ip'+i%90 : i%14 ? undefined : ''
  add(at,'checkout_started',dono,sid,{stripe_session_id:'cs'+i,...(ip === undefined ? {} : {ip_hash:ip}),ua_class:i%23 ? 'browser' : 'bot'})
  if (i%8 === 1) add(at+30_000,'payment_success',dono,sid,{source:'stripe_webhook',checkout_mode:'subscription',stripe_payment_status:'paid'})
  if (sid) for (let n=0; n<20; n++) add(at-n*1000,'page_view',n%3 ? dono : null,sid,{ip_hash:n%5 ? 'ip'+i%90 : 'extra'+i})
  for (let n=0; n<12; n++) add(at-n*1500,'studio_view',i%30 ? uid(300+i) : uid(2),i%5 ? 'outra'+i : null,{ip_hash:'ip'+i%90})
  add(at-5000,'studio_view',i === 3 ? uid(3) : uid(500+i),null,{ip_hash:'extra'+i}) // só se acha pelo IP que veio da sessão; em 3 é alguém da casa
  add(inicio-3*dia,'page_view',null,'meio'+i,{ip_hash:'ip'+i%90}) // dentro da ligação, fora do rastro
  add(inicio-40*dia,'studio_view',uid(700+i),'velha'+i,{ip_hash:'ip'+i%90}) // antes da janela: fica de fora
}
for (let n=0; n<1500; n++) add(cutoff-n*1_000_000,'page_view',uid(1+n%3),n%9 ? 'casa'+n%400 : null)
add(inicio-2*dia,'page_view',uid(1),'casa-velha'); add(cutoff+60_000,'page_view',uid(1),'casa-futura')
const profiles = [1,2,3].map(n => ({id:uid(n),email:'casa'+n,created_at:'2026-06-01T00:00:00Z'}))
for (let i=0; i<700; i++) profiles.push({id:uid(100+i),email:'p'+i+'@example.invalid',created_at:new Date(cutoff-i*3_600_000).toISOString(),signup_country:'US'})
const tables = {events,profiles,videos:[],film_review_notes:[]}

const pg = new PGlite()
await pg.exec(`create role anon; create role authenticated; create role service_role;
  create table public.events (id uuid primary key,name text,user_id uuid,session_id text,created_at timestamptz,path text,metadata jsonb);
  grant select on public.events to service_role;`)
await pg.query('insert into public.events select * from jsonb_populate_recordset(null::public.events,$1::jsonb)',[JSON.stringify(events)])
await pg.exec(sql)

const valor = (r,k) => k.startsWith('metadata->>') ? r.metadata?.[k.slice(11)] ?? null : r[k] ?? null
function banco(rpc) {
  const log = {leituras:0,rpc:[]}
  const db = {log,from(table) {
    let rows = tables[table], columns = '', keys = [], de = 0, ate = 999
    const f = fn => { rows = rows.filter(fn); return q }
    const q = {select(c) { columns = c; return q },order(k) { keys.push(k); return q },range(a,b) { de=a; ate=b; return q },limit(n) { ate=n-1; return q },
      in:(k,vs) => { const s = new Set(vs); return f(r => s.has(valor(r,k))) },eq:(k,v) => f(r => valor(r,k) === v),not:k => f(r => valor(r,k) !== null),
      gte:(k,v) => f(r => Date.parse(r[k]) >= Date.parse(v)),lte:(k,v) => f(r => Date.parse(r[k]) <= Date.parse(v)),lt:(k,v) => f(r => Date.parse(r[k]) < Date.parse(v)),gt:(k,v) => f(r => valor(r,k) > v),
      or:() => table === 'profiles' ? f(r => contas.isInternalEmail(r.email)) : q,
      then(ok,ko) { log.leituras++; const s = [...rows].sort((a,b) => { for (const k of keys) { const x=valor(a,k),y=valor(b,k); if (x<y) return -1; if (x>y) return 1 } return 0 })
        return Promise.resolve({error:null,data:s.slice(de,ate+1).map(r => Object.fromEntries(columns.split(',').map(c => { const [n,campo] = c.trim().split(':'); return [n,campo ? valor(r,campo) : r[n] ?? null] })))}).then(ok,ko) }}
    return q
  }}
  if (rpc) db.rpc = async (nome,args) => { log.rpc.push(nome); return rpc(nome,args) }
  return db
}
const pelaFuncao = async (nome,args) => {
  const k = Object.keys(args)
  const {rows} = await pg.query(`select public.${nome}(${k.map((n,i) => `${n} => $${i+1}`).join(',')}) as r`,k.map(n => args[n]))
  return {data:rows[0].r,error:null}
}
const avisos = []
const load = createOfflineLoader({globals:{console:{log() {},error() {},warn:(...a) => avisos.push(a)}},mocks:{'../serverEvents':{},'@/lib/internalAccounts':contas,'../internalAccounts':contas,'@/lib/billing/loadCreditBalanceNotice':{FILM_QUALITIES:['cinematic_ai']}}})
const lib = load(CHECKOUT), {readAll} = load('lib/supabase/readAll.ts'), {readCountryFunnel} = load(LEITURA)
// O banco não promete ordem: conjuntos, mapas e listas de horários (só consultadas com some) são comparados ordenados.
const tipo = x => Object.prototype.toString.call(x)
const retrato = v => JSON.stringify(v,(_,x) => tipo(x) === '[object Set]' ? [...x].sort() : tipo(x) === '[object Map]' ? [...x].sort((a,b) => a[0] < b[0] ? -1 : 1) : Array.isArray(x) && x.every(Number.isFinite) ? [...x].sort((a,b) => a-b) : x)
async function checkout(rpc) {
  const db = banco(rpc), p = await lib.lerPeriodoCheckout(db,readAll,inicio,cutoff,'/teste')
  return {log:db.log,p,texto:retrato(p),regra:retrato(lib.classificarCheckouts(p)),cartao:retrato(await lib.carregarCheckoutHonesto(banco(rpc),readAll,cutoff))}
}
async function painel(rpc) { const db = banco(rpc); return {log:db.log,corpo:retrato(await readCountryFunnel(db,cutoff,true))} }

const antes = await checkout(), antesPainel = await painel()
assert.equal(avisos.length,0,'Banco sem rpc não avisa')
assert.ok(antes.p.casa.contas.size && antes.p.casa.sessoes.size && antes.p.casa.ips.size && antes.p.navegacaoDoIp.size > 20)
const depois = await checkout(pelaFuncao), depoisPainel = await painel(pelaFuncao)
for (const k of ['texto','regra','cartao']) assert.ok(depois[k] === antes[k],'Checkout igual ao caminho antigo: '+k)
assert.ok(depoisPainel.corpo === antesPainel.corpo,'Desempenho igual')
assert.deepEqual(depois.log.rpc,['admin_ligacoes_checkout'])
assert.deepEqual([...depoisPainel.log.rpc].sort(),['admin_ligacoes_checkout','admin_sessoes_de_contas'])
assert.ok(depois.log.leituras < antes.log.leituras/2,'Menos leituras: '+depois.log.leituras+' de '+antes.log.leituras)
assert.equal(avisos.length,0)
for (const ruim of [async () => ({data:null,error:{code:'PGRST202'}}),async () => ({data:'x',error:null}),async () => ({data:{sessoes:[]},error:null})]) {
  assert.equal((await checkout(ruim)).texto,antes.texto,'Função ausente ou estranha: caminho antigo'); assert.equal((await painel(ruim)).corpo,antesPainel.corpo)
}
assert.ok(avisos.length >= 6 && !JSON.stringify(avisos).includes('casa'))

for (const [papel,pode] of Object.entries({anon:0,authenticated:0,service_role:2})) {
  const {rows} = await pg.query("select count(*)::int n from pg_proc where proname in ('admin_sessoes_de_contas','admin_ligacoes_checkout') and has_function_privilege($1::text,oid,'execute')",[papel])
  assert.equal(rows[0].n,pode,papel)
}
const contraprovas = [
  ['conta a sessão fora da janela','e.created_at >= p_de and ',''],
  ['esquece o IP que veio da sessão',' union select s.ip_hash from sessoes s',''],
  ['usa a janela errada na navegação','e.created_at >= p_rastro_de','e.created_at >= p_ligacao_de'],
  ['navegação de quem não tem aba','= any(p_ips_convidado) and e.session_id is not null','= any(p_ips_convidado)'],
]
for (const [nome,a,b] of contraprovas) {
  assert.equal(sql.split(a).length,2,'âncora: '+nome)
  await pg.exec(sql.replace(a,() => b))
  const c = await checkout(pelaFuncao), p = await pg.query('select public.admin_sessoes_de_contas($1,$2,$3) r',[[uid(1)],new Date(inicio).toISOString(),new Date(cutoff).toISOString()])
  assert.ok(c.texto !== antes.texto || p.rows[0].r.includes('casa-velha'),'Contraprova: '+nome)
}
await pg.close()
console.log(`PASS ligações no banco: checkout ${antes.log.leituras} → ${depois.log.leituras+1} idas, painel ${antesPainel.log.leituras} → ${depoisPainel.log.leituras+2}; reserva e ${contraprovas.length} contraprovas`)
