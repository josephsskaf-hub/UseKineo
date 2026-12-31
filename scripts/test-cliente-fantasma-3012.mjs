// Volta 4. HTTP só em loopback. Filmes 2–4 simulam a divisão com o formato observado no 2.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { setTimeout as pausa } from 'node:timers/promises'
import ts from 'typescript'
import { mundoDaRota, ENV_FALSO } from './test-support/rota-do-filme-2412.mjs'

const cron = 'app/api/cron/cliente-fantasma/route.ts'
const executor = 'lib/clienteFantasma/executar.ts'
const respostas = JSON.parse(readFileSync('scripts/fixtures/cliente-fantasma-3012.json', 'utf8'))
const pessoa = { id: randomUUID(), email: 'josephsskaf@gmail.com', email_confirmed_at: new Date().toISOString() }
const outro = randomUUID()
const gravados = [], pedidos = [], sessoes = [], prazos = []
let ativos = 0, pico = 0, falha = null, semSessao = false
const roteiro = '/api/generate-script', filme = '/api/generate-video-cinematic'
const normal = texto => texto.trim().replace(/\s+/gu, ' ')
const servidor = createServer(async (req, res) => {
  ativos++
  pico = Math.max(pico, ativos)
  try {
    let raw = ''
    for await (const b of req) raw += b
    const body = JSON.parse(raw)
    const caso = base.casos.find(c => req.url === roteiro
      ? c.texto === body.topic && c.segundos === body.targetSeconds
      : (body.original_idea ? c.texto.startsWith(body.original_idea) &&
          respostas[c.caso].roteiro.script === body.prompt && (c.colado || c.segundos === body.duration)
        : normal(c.texto).startsWith(normal(body.prompt))))?.caso
    pedidos.push({ path: req.url, method: req.method, headers: req.headers, body, caso })
    await pausa(5)
    const modelo = respostas[caso]
    if (!modelo || ![roteiro, filme].includes(req.url)) { res.writeHead(400).end(); return }
    const atual = falha?.(caso, req.url, modelo)
    res.writeHead(atual?.status ?? (req.url === roteiro ? 200 : modelo.status ?? 200), { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(atual?.body ?? (req.url === roteiro ? modelo.roteiro : modelo.filme)))
  } finally { ativos-- }
})
servidor.listen(0, '127.0.0.1')
await once(servidor, 'listening')
const origem = 'http://127.0.0.1:' + servidor.address().port

function montar(source) {
  const tabelas = { profiles: [{ ...pessoa, credit_rule: 'filme', video_credits: 500 }], events: [],
    __falhaAoGravar(tabela, row) { gravados.push({ tabela, row }); return tabela !== 'events' } }
  const w = mundoDaRota({ usuario: pessoa, tabelas, rpc: {}, source, ia: () => assert.fail('IA'),
    rede: async (url, init) => {
      const rota = new URL(url)
      assert.equal(rota.origin, 'https://www.usekineo.com')
      assert.ok([roteiro, filme].includes(rota.pathname))
      return fetch(origem + rota.pathname, init)
    } })
  // Somente o Auth é falso. A serialização da sessão e o transporte são os de produção.
  w.db.auth.admin.generateLink = async () => ({ data: { properties: { hashed_token: 'teste' } } })
  w.db.auth.verifyOtp = async () => ({ data: { session: semSessao ? null :
    { user: pessoa, access_token: 'teste', expires_at: 2000000000 } } })
  const ponte = w.load('lib/autopilot/session.ts')
  const mint = ponte.mintUserSession, call = ponte.callAsUser
  ponte.mintUserSession = id => { sessoes.push(id); return mint(id) }
  ponte.callAsUser = args => { prazos.push([args.path, args.timeoutMs]); return call(args) }
  const casos = w.load('lib/clienteFantasma/casos.ts').casos
  const { GET } = w.load(cron)
  const get = (query = '', chave = randomUUID(), auth = ENV_FALSO.CRON_SECRET) =>
    GET(new w.NextRequest('https://example.org/api/cron/cliente-fantasma' + query, {
      headers: { authorization: 'Bearer ' + auth, 'idempotency-key': chave, 'x-kineo-service-user': outro },
    }))
  return { w, casos, tabelas, get, rodar: async (...args) => (await get(...args)).json() }
}
function limpar() {
  gravados.length = pedidos.length = sessoes.length = prazos.length = pico = 0
  semSessao = false
  falha = null
}
function conferirDono() {
  assert.ok(gravados.length)
  for (const { tabela, row } of gravados) {
    assert.equal(tabela, 'events')
    assert.equal(row.user_id, pessoa.id, 'evento sem dono')
    if (row.name === 'generation_stage_error') {
      assert.equal(row.metadata.synthetic, true)
      assert.equal(row.metadata.stage, 'cliente_fantasma')
    }
  }
}
function conferirCorpos() {
  assert.ok(pedidos.some(p => p.path === filme))
  assert.equal(new Set(pedidos.map(p => p.headers.cookie)).size, 1)
  for (const p of pedidos) {
    assert.equal(p.method, 'POST')
    assert.match(p.headers.cookie, /^sb-banco-auth-token=base64-/)
    assert.equal(p.headers.authorization, undefined)
    assert.equal(p.headers['x-kineo-service-user'], undefined)
    assert.equal(p.body.como_cliente, true, 'como_cliente')
    if (p.path === filme) assert.equal(p.body.dry_run, true, 'dry_run')
    assert.ok(p.caso, 'pedido desconhecido ' + p.path + ' ' + p.body.prompt?.slice(0,60))
  }
}
const base = montar()
try {
  const tela=readFileSync('app/(dashboard)/generate/GenerateClient.tsx','utf8')
  assert.match(tela,/Film your words as they are · \{curta3012\} s · \{preco3012\(curta3012\)\} credits/)
  // Executar as decisões da própria tela e comparar com o ensaio, inclusive sem opção longa.
  const trecho=(a,b)=>tela.slice(tela.indexOf(a),tela.indexOf(b,tela.indexOf(a)))
  const lerTela=Function('reguaDoServidorNaTela','guardaDaFala3012','falaColada3012','medirRoteiro','opcoesDeDuracao','filmPlanSource','duration','language',
    ts.transpileModule(`const curtasOk=true, aiEngine='seedance',mode='cinematic_ai',aspectRequested='9:16',origemColada=true,filmPlanEdit=null;
    ${trecho('  function medirPalavras3012(', '  function preco3012(')}
    ${trecho('  const falaLonga3012 =',' : null')} : null
    return {curta3012,limiteLongo3012,motivo:palavrasNaRevisao?.motivo}`,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText)
  const {load}=base.w
  const { classicDryRunReport } = load('lib/cinematic/classicDryRun.ts')
  for (const [id, alvoPalavras] of [[5,82],[14,95]]) {
    const f = respostas[id].filme
    const entrada = { scenes: f.scenes.map(({speech}) => ({voiceover:speech,prompt:'p'})),
      targetSeconds:f.target_seconds, secondsPerClip:10, wordsPerSecond:2.85,
      multiBloco:{alvoPalavras,maxPalavras:alvoPalavras+2,imagemUtilSegundos:f.target_seconds-0.7,tetoSegundos:f.target_seconds-1.2} }
    const literal = classicDryRunReport({...entrada,verbatim:true})
    const ia = classicDryRunReport({...entrada,verbatim:false})
    assert.deepEqual(Array.from(literal.problems),f.problems)
    assert.equal(ia.problems.length,2)
    assert.match(ia.problems[1],/REESCREVE/)
    assert.equal(JSON.stringify(literal), JSON.stringify({...ia,problems:f.problems,verdict:'FAIL — '+f.problems[0]}))
  }
  const opcoes=load('lib/standardDurations.ts').STANDARD_DURATIONS
  const {decisaoDaTela}=load('lib/create/revisaoDaTela3012.ts')
  for(const c of base.casos.filter(c=>c.colado)){
    const p={script:c.fala??c.texto,engine:'seedance',language:c.lingua,duration:c.segundos,opcoes,saldo:500,
      custo:s=>load('lib/create/motorOpcional.ts').custoNoBotao('seedance',s,null,'filme')}
    const a=lerTela(load('lib/contadorVoz.ts').reguaDoServidorNaTela,load('lib/create/guardaDaFala3012.ts').guardaDaFala3012,
      load('lib/create/palavrasDaPessoa3012.ts').falaColada3012,
      (script,duration,falaDoServidor)=>load('lib/create/roteiroLongo.ts').limiteDoRoteiro({...p,script,duration,falaDoServidor}),
      opcoes.map(value=>({value})),p.script,p.duration,p.language)
    const b=decisaoDaTela(p)
    assert.equal(b.medida.motivo,a.motivo)
    assert.equal(b.curta,a.curta3012)
    assert.deepEqual(b.limite,a.limiteLongo3012)
    if(a.motivo==='longo')assert.equal(b.acao,a.limiteLongo3012?'alongar_ou_dividir':'editar')
    if(c.caso==='13'){
      console.log('Faroleiro',a.motivo,a.curta3012,b.medida.ritmo.wordsPerSecond)
      assert.equal(a.curta3012,35)
      assert.equal(p.custo(a.curta3012),21)
    }
  }
  assert.deepEqual(Array.from(base.casos.slice(0,5),c=>c.texto.split(/\s+/).length),[103,190,435,239,70])
  assert.equal(base.casos.length, 17)
  assert.equal((await base.get('', undefined, 'errado')).status, 401)
  for (const q of ['?so=12', '?so=', '?so=1&so=2', '?diaria=1&so=1', '?id=' + outro, '?user_id=' + outro])
    assert.equal((await base.get(q)).status, 400)
  assert.equal(sessoes.length, 0)
  const invalida = montar()
  for (const user of [{ ...pessoa, id: outro }, { ...pessoa, email_confirmed_at: null },
    { ...pessoa, email: 'outra@example.org' }, { ...pessoa, banned_until: '2099-01-01T00:00:00Z' }]) {
    invalida.w.db.auth.admin.getUserById = async () => ({ data: { user } })
    assert.equal((await invalida.get('?so=1')).status, 403)
  }
  assert.equal(sessoes.length + gravados.length + pedidos.length, 0)
  const [a,b] = await Promise.all([base.rodar('?diaria=1'), base.rodar()])
  const diaria = a.duplicada ? b : a
  assert.equal((a.duplicada ? a : b).duplicada, true)
  assert.equal((await base.rodar('?diaria=1')).duplicada, true)
  assert.deepEqual(sessoes, [pessoa.id])
  conferirCorpos()
  conferirDono()
  assert.equal(pico, 4)
  assert.equal(diaria.total, 17)
  assert.equal(diaria.custo, 34)
  assert.equal(pedidos.length, 34)
  assert.equal(diaria.alerta, false)
  assert.equal(base.tabelas.events.filter(e => e.name === 'generation_stage_error').length, 0)
  assert.ok(!base.tabelas.events.some(e => e.name === 'cliente_fantasma_trava'))
  assert.deepEqual(diaria.paradas, [])
  assert.deepEqual(diaria.lentos, [])
  assert.equal(diaria.passaram, 17)
  for (const [url, ms] of prazos) assert.equal(ms, url === roteiro ? 75000 : 150000)
  assert.equal(prazos.length, pedidos.length)
  for (const c of base.casos) {
    const par = pedidos.filter(p => p.caso === c.caso)
    assert.deepEqual(par.map(p => p.path), [roteiro, filme])
    const f = par[1].body
    assert.equal(f.language, c.lingua)
    assert.equal(f.segundos_3012, f.duration)
    assert.equal(f.custo_3012, load('lib/create/motorOpcional.ts').custoNoBotao('seedance', f.duration, null, 'filme'))
    if (f.duration > 15) assert.equal(f.revisao_3012, c.colado ? 'colado' : 'nosso')
    if (c.caso === '13') assert.deepEqual([f.duration, f.custo_3012], [35, 21])
    if (['2','3','4'].includes(c.caso)) {
      assert.ok(f.prompt.length < c.texto.length && normal(c.texto).startsWith(normal(f.prompt)))
      const modelo = respostas[c.caso]
      assert.deepEqual([modelo.status, modelo.filme.scenes.length, modelo.filme.target_seconds], [200,7,60])
      assert.equal(normal(modelo.filme.scenes.map(s => s.speech).join(' ')), normal(f.prompt))
      if (c.caso === '2') assert.equal(normal(f.prompt).split(' ').length, 156)
    }
    if (['2','3','4','5','14'].includes(c.caso)) {
      const rep = respostas[c.caso].filme
      assert.equal(f.script_mode, 'verbatim')
      assert.equal(rep.pass, false)
      assert.equal(rep.problems.length, 1)
      assert.match(rep.problems[0], /: o filme sairia curto$/)
    }
  }
  console.log('HTTP local', diaria.passaram, '/', diaria.total, 'POSTs', diaria.custo, 'pico', pico)
  for (const p of diaria.paradas) console.log('Caso', p.caso, p.parou_em, p.motivo)
  const trava = gravados.find(e => e.row.name === 'cliente_fantasma_trava').row
  // Relógio do executor. O roteiro sozinho já passou de 1 s e o caso total supera 90 s nos dois testes.
  for (const ms of [90000,90001]) {
    limpar()
    const sim = montar((f,s) => f === executor
      ? 'const tempos = [0, 0, 2000, ' + (2000+ms) + ', ' + (2000+ms) + ']\n' + s.replaceAll('Date.now()', 'tempos.shift()')
      : s)
    const r = await sim.rodar('?so=2')
    assert.deepEqual([r.passaram, r.alerta, r.paradas], [1,false,[]])
    assert.deepEqual(r.lentos, ms > 90000 ? [{caso:'2',ms}] : [])
    const resumo = gravados.find(e => e.row.name === 'cliente_fantasma_rodada').row.metadata
    assert.deepEqual(structuredClone(resumo.lentos), r.lentos)
    assert.ok(!gravados.some(e => e.row.name === 'generation_stage_error'))
  }
  const bloqueada = montar()
  bloqueada.tabelas.events.push({ ...trava, created_at: new Date(Date.now() - 300000).toISOString() })
  limpar()
  assert.equal((await bloqueada.rodar('?so=1')).duplicada, true)
  assert.equal(sessoes.length, 0)
  bloqueada.tabelas.events[0].created_at = new Date(Date.now() - 900000).toISOString()
  assert.equal((await bloqueada.rodar('?so=1')).passaram, 1)
  assert.ok(!bloqueada.tabelas.events.some(e => e.name === 'cliente_fantasma_trava'))
  conferirDono()
  limpar()
  semSessao = true
  const sem = await base.rodar('?so=1')
  assert.equal(sem.motivo, 'sem_sessao')
  assert.equal(sem.custo, 0)
  assert.equal(sem.passaram, 0)
  assert.equal(sem.alerta, true)
  assert.equal(pedidos.length, 0)
  assert.deepEqual(sessoes, [pessoa.id])
  assert.ok(gravados.some(e => e.row.name === 'generation_stage_error' && e.row.metadata.error.includes('sem_sessao')))
  assert.ok(gravados.some(e => e.row.name === 'cliente_fantasma_rodada' && e.row.metadata.motivo === 'sem_sessao'))
  conferirDono()

  limpar()
  const isolado = montar()
  falha = (caso, url) => caso === '7-30' && url === roteiro ? { status: 504 } : null
  const serie = await isolado.rodar('?so=7')
  assert.deepEqual([serie.passaram, serie.custo, serie.alerta], [4,9,false])
  assert.deepEqual(serie.paradas.map(p => [p.caso,p.parou_em,p.motivo]), [['7-30','roteiro','tempo']])
  assert.equal((await isolado.rodar('?so=7-30')).alerta, true)
  conferirDono()
  for (const [id, etapa, motivo, url, status, body] of [
    ['1','roteiro','recusa',roteiro,500,{}],
    ['1','duracao','opcoes',roteiro,200,{ ...respostas[1].roteiro, targetSeconds: 0 }],
    ['7-35','fala','curto',roteiro,200,{ ...respostas['7-35'].roteiro, script: 'Only four words today.' }],
    ['1','filme','preco',filme,422,{ reason:'revisao_3012', motivo:'preco', charged:false }],
    ['1','filme','tempo',filme,504,{}],
    ['2','filme','cenas',filme,422,{ reason:'scene_description_requires_review', refunded:true }],
    ['2','filme','opcoes',filme,200,{ ...respostas[2].filme, target_seconds:35 }],
    ['2','filme','palavras',filme,200,{ ...respostas[2].filme, scenes:respostas[2].filme.scenes.toReversed() }],
    ['5','filme','ensaio',filme,200,{ ...respostas[5].filme, problems:[...respostas[5].filme.problems,'cena(s) sem fala: 2'] }],
    ['5','filme','ensaio',filme,200,{ ...respostas[5].filme, problems:[] }],
    ['7-30','filme','curto',filme,200,{ ...respostas['7-30'].filme, pass:false, problems:respostas[5].filme.problems }],
    ['1','filme','ensaio',filme,200,{ ...respostas[1].filme, refunded:false }],
    ['1','filme','ensaio',filme,200,{ ...respostas[1].filme, dry_run:false }],
    ['6','filme','palavras',filme,200,{ ...respostas[6].filme, scenes:[{speech:'Alterado'}] }],
    ['9','filme','dialogo',filme,200,{ dry_run:true, charged:false, fala_2511:{ veredito:'FAIL' } }],
  ]) {
    limpar()
    falha = (_,rota) => rota === url ? { status, body } : null
    const r = await base.rodar('?so=' + id)
    assert.deepEqual(r.paradas.map(p => [p.caso,p.parou_em,p.motivo]), [[id,etapa,motivo]])
    assert.equal(pedidos.length, url === roteiro ? 1 : 2)
    assert.equal(r.paradas[0].custo, pedidos.length)
    conferirDono()
  }
  limpar()
  const outraRegra = montar()
  outraRegra.tabelas.profiles[0].credit_rule = 'segundo'
  await outraRegra.rodar('?so=13')
  assert.equal(pedidos[1].body.custo_3012, 35)
  limpar()
  const sobra = montar()
  sobra.casos.push(...sobra.casos.slice(0,2))
  assert.equal((await sobra.rodar()).motivo, 'teto')
  assert.equal(pedidos.length, 36)
  const limite = load(executor).chamadasDaRodada()
  for (let i = 0; i < 40; i++) limite.reservar()
  assert.throws(() => limite.reservar(), /teto/)
  assert.equal(limite.total(), 40)
  limpar()
  const curto = montar((f,s) => f === executor ? s.replace('MAX_CHAMADAS = 40','MAX_CHAMADAS = 5') : s)
  const limitado = await curto.rodar('?so=7')
  assert.equal(limitado.motivo, 'teto')
  assert.equal(limitado.custo, 5)
  assert.equal(pedidos.length, 5)
  assert.ok(limitado.paradas.some(p => p.motivo === 'teto' && p.parou_em === 'filme'))
  conferirDono()

  // Cada mutante precisa ser apanhado pela mesma conferência aplicada à rodada original.
  for (const [file, antes, depois, erro] of [
    [executor,'dry_run: true','',/dry_run/],
    [executor,'como_cliente: true,','',/como_cliente/],
    [cron,'mintUserSession(user.id)',"mintUserSession('outra-conta')",/conta trocada/],
    [cron,"k !== 'so' && k !== 'diaria'","k !== 'so' && k !== 'diaria' && k !== 'id'",/id da URL/],
    [cron,"...base, name: 'generation_stage_error'","...base, user_id: null, name: 'generation_stage_error'",/evento sem dono/],
  ]) {
    limpar()
    const pelaUrl = antes.includes("k !==")
    const m = montar((f,s) => {
      if (f !== file) return s
      assert.ok(s.includes(antes))
      const alterado = s.replace(antes, depois)
      return pelaUrl ? alterado.replace('mintUserSession(user.id)', "mintUserSession(params.get('id') ?? user.id)") : alterado
    })
    if (pelaUrl) {
      const r = await m.get('?so=1&id=' + outro)
      assert.deepEqual(sessoes, [outro])
      assert.throws(() => assert.equal(r.status, 400, 'id da URL'), erro)
    } else {
      semSessao = antes.includes('generation_stage_error')
      await m.rodar('?so=1')
      assert.throws(() => {
        assert.deepEqual(sessoes, [pessoa.id], 'conta trocada')
        conferirDono()
        if (!semSessao) conferirCorpos()
      }, erro)
    }
  }
  console.log('OK · paridade da tela, sessão, trava, diária, alertas, prazos, tetos e 5 mutantes')
} finally {
  servidor.close()
  servidor.closeAllConnections()
}
