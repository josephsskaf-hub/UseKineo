// KINEO-PAINEL-RAPIDO-2312 — o painel lê as mesmas linhas em menos tempo: mesmos números da base, teto de leituras
// juntas, erro que derruba tudo e tela que espera a leitura terminar.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const BASE = '7c7eab53faaada9df574b912ccd9527f033f64a3'
const CHECKOUT = 'lib/admin/checkoutHonesto.ts', LEITURA = 'lib/admin/fluxoPaisLeitura.ts', LOTES = 'lib/admin/emLotes.ts'
const TELA = 'components/admin/GrowthNumbers.tsx', POLLING = 'lib/admin/visiblePolling.ts', ROTA = 'app/api/admin/fluxo-pais/route.ts'
const originais = new Map([CHECKOUT,LEITURA].map(file => [file,execFileSync('git',['show',BASE+':'+file],{encoding:'utf8',maxBuffer:1e8})]))
const cutoff = Date.parse('2026-12-23T02:18:00-03:00'), dia = 86_400_000
const inicio = Date.parse('2026-12-03T00:00:00-03:00')
const casa = ['team1','team2','team3']
const contas = {INTERNAL_EXACT_EMAILS:['casa'], INTERNAL_LIKE_PATTERNS:[], isInternalEmail:e => e?.startsWith('casa') === true}

// ─── dados inventados, com o desenho do período real: ~240 aberturas, 3 a 6 lotes por etapa, lotes de tamanhos diferentes
const tables = (() => {
  const events = []
  const add = (at,name,user_id,session_id,metadata = {}) => events.push({id:String((events.length*7919)%1_000_003).padStart(7,'0'),
    name,user_id,session_id,created_at:new Date(at).toISOString(),path:'/',metadata})
  for (let i=0; i<240; i++) {
    const at = cutoff - 60_000 - i*2*3_600_000, convidado = i%2 === 0, ip = 'ip'+String(i%200).padStart(3,'0')
    const sid = i%4 === 2 ? null : 'aba'+String(i).padStart(3,'0')
    const dono = convidado ? null : i%10 === 1 ? 'team1' : 'u'+i
    add(at,'checkout_started',dono,sid,{stripe_session_id:'cs'+i,...(i%7 ? {ip_hash:ip} : {}),ua_class:i%23 ? 'browser' : 'bot',prefetch:false,intent_campaign:i%3 ? null : 'c'+i%2})
    if (i%8 === 1) add(at+90_000,'payment_success',dono,sid,{source:'stripe_webhook',stripe_livemode:true,checkout_mode:'subscription',stripe_payment_status:'paid',stripe_subscription_id:'sub'+i,stripe_session_id:'cs'+i,amount_total:900})
    // O primeiro lote de sessões ocupa várias páginas e termina depois do segundo.
    if (sid) for (let n=0; n<(i<60 ? 50 : 3); n++) add(at-n*1000,'page_view',n%3 ? dono : null,sid,{ip_hash:n%5 ? ip : 'extra'+i})
    for (let n=0; n<(i%90 < 45 ? 30 : 2); n++) add(at-n*1500,'studio_view',i%30 ? 'v'+i : 'team2',i%5 ? 'outra'+i : null,{ip_hash:ip})
  }
  for (let n=0; n<2500; n++) add(cutoff-n*600_000,'page_view',casa[n%3],'casa'+String(n%700).padStart(3,'0'))
  for (let d=0; d<21; d++) for (let n=0; n<12; n++) add(cutoff-d*dia-n*60_000-1000,'landing_session_started',null,n%6 ? 'v-'+d+'-'+n : 'casa'+String(d+n).padStart(3,'0'),{country:n%2 ? 'US' : 'BR',is_bot:n%5 ? 'false' : 'true'})
  const profiles = casa.map(id => ({id,email:'casa-'+id,created_at:'2026-06-01T00:00:00.000Z'}))
  for (let i=0; i<240; i++) for (const p of ['u','v']) profiles.push({id:p+i,email:p+i+'@example.invalid',created_at:new Date(cutoff-i*3_600_000).toISOString(),signup_country:'US'})
  return {events,profiles,videos:[],film_review_notes:[]}
})()

const valor = (row,k) => k.startsWith('metadata->>') ? row.metadata?.[k.slice(11)] ?? null : row[k] ?? null
/** Cada leitura custa uma rodada. Leituras juntas dividem a mesma rodada: `rodadas` é o tempo de espera, sem relógio. */
function banco(falha = 0) {
  const log = {leituras:0,rodadas:0,abertas:0,pico:0,trechos:[]}
  let fila = []
  const espera = () => new Promise(solta => {
    if (!fila.length) setImmediate(() => { log.rodadas++; const vez = fila; fila = []; for (const s of vez) s() })
    fila.push(solta)
  })
  return {log, from(table) {
    let rows = tables[table], columns = '', keys = [], de = 0, ate = 999, visita = false, pessoal = false
    const filtra = fn => { rows = rows.filter(fn); return q }
    const q = {
      select(c) { columns = c; return q }, order(k) { keys.push(k); return q }, range(a,b) { de = a; ate = b; return q }, limit(n) { ate = n-1; return q },
      in(k,vs) { pessoal ||= columns === 'session_id' && k === 'user_id'; const s = new Set(vs); return filtra(r => s.has(valor(r,k))) },
      eq(k,v) { visita ||= v === 'landing_session_started'; return filtra(r => valor(r,k) === v) },
      gte:(k,v) => filtra(r => Date.parse(r[k]) >= Date.parse(v)), lte:(k,v) => filtra(r => Date.parse(r[k]) <= Date.parse(v)),
      lt:(k,v) => filtra(r => Date.parse(r[k]) < Date.parse(v)), gt:(k,v) => filtra(r => valor(r,k) > v), not:k => filtra(r => valor(r,k) !== null),
      or(expr) {
        if (table === 'profiles') return filtra(r => contas.isInternalEmail(r.email))
        if (table !== 'events') return q
        const janelas = [...expr.matchAll(/created_at\.gte\.([^,]+),created_at\.lte\.([^)]+)\)/g)].map(m => [Date.parse(m[1]),Date.parse(m[2])])
        assert.ok(janelas.length)
        return filtra(r => janelas.some(([a,b]) => a <= Date.parse(r.created_at) && Date.parse(r.created_at) <= b))
      },
      then(ok,ko) { return (async () => {
        const vez = ++log.leituras
        log.abertas++; log.pico = Math.max(log.pico,log.abertas)
        const trecho = {visita,pessoal,columns,de:log.rodadas}
        log.trechos.push(trecho)
        await espera()
        trecho.ate = log.rodadas; log.abertas--
        if (vez === falha) return {data:null,error:{message:'leitura interrompida '+vez}}
        const ordenadas = [...rows].sort((a,b) => { for (const k of keys) { const x = valor(a,k), y = valor(b,k); if (x<y) return -1; if (x>y) return 1 } return 0 })
        return {data:ordenadas.slice(de,ate+1).map(row => Object.fromEntries(columns.split(',').map(c => { const [nome,campo] = c.trim().split(':'); return [nome,campo ? valor(row,campo) : row[nome] ?? null] }))),error:null}
      })().then(ok,ko) },
    }
    return q
  }}
}

const igual = s => s
function modulos(naBase, troca = igual) {
  return createOfflineLoader({
    source:(file,src) => naBase ? originais.get(file) ?? src : troca(src,file),
    mocks:{'../serverEvents':{},'@/lib/internalAccounts':contas,'../internalAccounts':contas,'@/lib/billing/loadCreditBalanceNotice':{FILM_QUALITIES:['cinematic_ai']}},
  })
}
// Texto com a ordem de cada conjunto e mapa: uma troca de ordem também aparece.
const retrato = v => JSON.stringify(v,(_,x) => Object.prototype.toString.call(x) === '[object Set]' ? ['set',...x] : Object.prototype.toString.call(x) === '[object Map]' ? ['map',...x] : x)

async function checkout(naBase, troca, falha) {
  const load = modulos(naBase,troca), db = banco(falha)
  const lib = load(CHECKOUT), {readAll} = load('lib/supabase/readAll.ts')
  const periodo = await lib.lerPeriodoCheckout(db,readAll,inicio,cutoff,'/teste')
  const {log} = db
  return {log,periodo:retrato(periodo),regra:retrato(lib.classificarCheckouts(periodo)),
    cartao:falha ? null : retrato(await lib.carregarCheckoutHonesto(banco(),readAll,cutoff)),bruto:periodo}
}
async function painel(naBase, troca, falha) {
  const load = modulos(naBase,troca), db = banco(falha), etapas = []
  const r = await load(LEITURA).readCountryFunnel(db,cutoff,true,etapa => etapas.push([etapa,db.log.rodadas]))
  return {log:db.log,etapas,corpo:retrato(r),days:r.days}
}

const antesCheckout = await checkout(true), antesPainel = await painel(true)
assert.equal(antesCheckout.log.pico,1); assert.ok(antesCheckout.log.leituras >= 12,'Dados com várias páginas e lotes')
assert.ok(antesCheckout.bruto.casa.contas.size && antesCheckout.bruto.casa.ips.size && antesCheckout.bruto.navegacaoDoIp.size > 30 && antesCheckout.bruto.eventos.length > 100)
assert.ok(antesPainel.days.some(d => d.starts > 1) && antesPainel.days.some(d => d.filteredVisits > 0) && antesPainel.days.some(d => d.newPayers > 0))

async function provaCheckout(troca) {
  const depois = await checkout(false,troca)
  for (const k of ['periodo','regra','cartao']) assert.equal(depois[k],antesCheckout[k],'Checkout idêntico ao da base: '+k)
  assert.equal(depois.log.leituras,antesCheckout.log.leituras,'Nem uma leitura a mais')
  assert.ok(depois.log.pico <= 4,'No máximo quatro leituras do checkout juntas')
  assert.ok(depois.log.rodadas <= antesCheckout.log.rodadas*0.6,'Espera do checkout: '+depois.log.rodadas+' de '+antesCheckout.log.rodadas)
  const primeira = columns => depois.log.trechos.find(t => t.columns === columns).de
  assert.equal(primeira('id, created_at, ip_hash:metadata->>ip_hash'),primeira('id, session_id, user_id, ip_hash:metadata->>ip_hash'),'A navegação anda ao lado das ligações')
  return depois.log
}
async function provaPainel(troca) {
  const depois = await painel(false,troca)
  assert.equal(depois.corpo,antesPainel.corpo,'Os 21 dias idênticos aos da base')
  assert.equal(depois.log.leituras,antesPainel.log.leituras)
  assert.deepEqual(depois.etapas.map(e => e[0]),['entradas','sessoes','indicadores'])
  const visitas = depois.log.trechos.filter(t => t.visita), pessoais = depois.log.trechos.filter(t => t.pessoal)
  assert.ok(pessoais[0].de < Math.max(...visitas.map(t => t.ate)),'As sessões da casa não esperam as visitas')
  assert.ok(depois.log.pico <= 7,'No máximo sete leituras do painel juntas: '+depois.log.pico)
  assert.ok(depois.log.rodadas < antesPainel.log.rodadas)
  return depois.log
}
async function provaFalha(troca) {
  for (let n=1; n<=antesCheckout.log.leituras; n++) await assert.rejects(checkout(false,troca,n),new RegExp('leitura interrompida '+n),'Falha na leitura '+n+' do checkout derruba tudo')
  for (let n=1; n<=antesPainel.log.leituras; n++) await assert.rejects(painel(false,troca,n),/leitura interrompida|Falha ao ler/,'Falha na leitura '+n+' do painel derruba tudo')
}

// ─── a tela ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const passo = () => new Promise(r => setImmediate(r))
const nodeRequire = createRequire(import.meta.url)
async function tela(respostas, troca = igual) {
  const timers = new Map(), states = []
  let agora = 0, seq = 0, limpa, chamadas = 0
  const window = {setTimeout(fn,ms) { timers.set(++seq,{fn,at:agora+ms}); return seq }, clearTimeout(id) { timers.delete(id) }}
  const document = {visibilityState:'visible',addEventListener() {},removeEventListener() {}}
  const fetch = (_,{signal}) => new Promise((ok,ko) => {
    const r = respostas[chamadas++]
    assert.ok(r,'Leitura inesperada')
    signal.addEventListener('abort',() => ko(Error('abort')),{once:true})
    if (r.em !== undefined) window.setTimeout(() => ok({ok:r.status === 200,status:r.status,json:async () => r.body}),r.em)
  })
  const carrega = (file,deps) => {
    const code = ts.transpileModule(troca(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'),file),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText
    const exports = {}
    vm.runInNewContext(code,{exports,require:n => { assert.ok(Object.hasOwn(deps,n),n); return deps[n] },window,document,fetch,AbortController,Date})
    return exports
  }
  const scheduler = carrega(POLLING,{}), calendario = createOfflineLoader()('lib/admin/growthDays0612.ts')
  const deps = {'react/jsx-runtime':nodeRequire('react/jsx-runtime'),'./LiveNowData':{useLiveNow:() => ({data:null})},'./GrowthCharts':{CountHistory:() => null,ScoreHistory:() => null},
    '@/lib/admin/growthDays0612':calendario,'@/lib/admin/visiblePolling':scheduler}
  carrega(TELA,{...deps,react:{useState(v) { const i = states.push(v)-1; return [v,novo => { states[i] = novo }] },useEffect(fn) { limpa = fn() }}}).default({active:null})
  await passo()
  return {
    states, chamadas:() => chamadas, para:() => limpa(),
    async anda(ms) {
      const fim = agora+ms
      for (;;) {
        const prox = [...timers].sort((a,b) => a[1].at-b[1].at)[0]
        if (!prox || prox[1].at > fim) break
        agora = prox[1].at; timers.delete(prox[0]); prox[1].fn(); await passo()
      }
      agora = fim
    },
    /** Desenha a tela com o estado a que a leitura chegou. */
    html() {
      let n = 0
      const react = {useEffect() {},useState:v => [n < 4 ? states[n++] : v,() => {}]}
      return nodeRequire('react-dom/server').renderToStaticMarkup(nodeRequire('react').createElement(carrega(TELA,{...deps,react}).default,{active:3})).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ')
    },
  }
}
async function provaTela(troca) {
  const corpo = {cutoff,days:antesPainel.days}
  const lenta = await tela([{em:28_000,status:200,body:corpo}],troca)
  await lenta.anda(27_999); assert.equal(lenta.states[1],'loading')
  await lenta.anda(2); assert.equal(lenta.states[1],'loaded','A leitura de 28 s chega à tela')
  assert.ok(!lenta.html().includes('Leitura indisponível'))
  lenta.para()
  const muda = await tela([{}],troca)
  await muda.anda(44_999); assert.equal(muda.states[1],'loading')
  await muda.anda(2); assert.equal(muda.states[1],'failed','Falha real continua aparecendo')
  assert.ok(muda.html().includes('Leitura indisponível'))
  muda.para()
  const depois = await tela([{em:10,status:200,body:corpo},{em:10,status:503}],troca)
  await depois.anda(61_000)
  assert.equal(depois.chamadas(),2); assert.equal(depois.states[1],'failed')
  assert.equal(depois.states[0].length,21,'Os números continuam na tela quando a atualização falha')
  const html = depois.html()
  for (const texto of ['exibindo a última leitura','até 02:18 em Brasília','última leitura confirmada']) assert.ok(html.includes(texto),texto)
  depois.para()
  const limite = Number(/^export const maxDuration = (\d+)/m.exec(troca ? troca(fs.readFileSync(ROTA,'utf8'),ROTA) : fs.readFileSync(ROTA,'utf8'))?.[1])
  assert.ok(limite > 45,'A rota vive mais que a espera da tela')
}

const logCheckout = await provaCheckout(), logPainel = await provaPainel()
await provaFalha()
await provaTela()

const troca = (file,a,b) => (src,f) => { if (f !== file) return src; assert.equal(src.split(a).length,2,'âncora: '+a); return src.replace(a,() => b) }
const juntas = 'const [{ sessoes, ips, perfis }, navegacao] = await Promise.all([lerLigacoes(), lerNavegacao()])'
const contraprovas = [
  ['navegação volta a esperar as ligações',provaCheckout,troca(CHECKOUT,juntas,'const { sessoes, ips, perfis } = await lerLigacoes(); const navegacao = await lerNavegacao()'),/ao lado das ligações/],
  ['lotes voltam a ir um a um',provaCheckout,troca(CHECKOUT,'LEITURAS_JUNTAS = 2','LEITURAS_JUNTAS = 1'),/Espera do checkout/],
  ['teto solto',provaCheckout,troca(CHECKOUT,'LEITURAS_JUNTAS = 2','LEITURAS_JUNTAS = 9'),/No máximo quatro/],
  ['resultado na ordem de chegada',provaCheckout,troca(LOTES,'out[i] = await read(items[i])','const r = await read(items[i]); out[out.findIndex((_,k) => !(k in out))] = r'),/Checkout idêntico/],
  ['lote perdido',provaCheckout,troca(LOTES,'const i = next++','const i = next++; if (i === 1) { out[i] = [] as never; continue }'),/Checkout idêntico/],
  ['erro engolido',provaFalha,troca(LOTES,'failed = true; throw error','out[i] = [] as never'),/Falha na leitura/],
  ['sessões da casa esperam as visitas',provaPainel,troca(LEITURA,'team = await internalsRead','team = await visitas.then(() => internalsRead)'),/não esperam as visitas/],
  ['tela desiste em 12 s',provaTela,troca(TELA,'45_000','12_000'),/loading/],
  ['falha apaga os números',provaTela,troca(TELA,"if (mounted) setState('failed')","if (mounted) { setState('failed'); setDays([]) }"),/continuam na tela/],
  ['falha escondida',provaTela,troca(TELA,"if (mounted) setState('failed')",''),/Falha real/],
  ['rota mais curta que a tela',provaTela,troca(ROTA,'maxDuration = 60','maxDuration = 30'),/A rota vive mais/],
]
for (const [nome,prova,muda,motivo] of contraprovas) {
  const aplica = nome.startsWith('sessões da casa') ? (src,f) => {
    const out = muda(src,f)
    return f === LEITURA ? out.replace('  const internalsRead = ',() => '  const visitas = readLandings(since,until)\n  const internalsRead = ').replace('internalsRead,readLandings(since,until)]','internalsRead,visitas]').replace('internalsRead,readLandings(since,until),','internalsRead,visitas,') : out
  } : muda
  await assert.rejects(prova(aplica),motivo,'Contraprova: '+nome)
}
console.log(`PASS painel rápido: números idênticos aos da base; checkout ${antesCheckout.log.rodadas} → ${logCheckout.rodadas} esperas (pico ${logCheckout.pico}); painel ${antesPainel.log.rodadas} → ${logPainel.rodadas} (pico ${antesPainel.log.pico} → ${logPainel.pico}); ${antesCheckout.log.leituras+antesPainel.log.leituras} falhas, tela e ${contraprovas.length} contraprovas`)
