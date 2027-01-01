// node scripts/test-leituras-0101.mjs
import assert from 'node:assert/strict'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { posix } from 'node:path'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { AsyncLocalStorage } from 'node:async_hooks'
import { setPriority } from 'node:os'
setPriority(0, 10)

const ler = f => readFileSync(f, 'utf8').replaceAll('\r', '')
const rota = ler('app/api/generate-video-cinematic/route.ts')
const politica = ler('lib/leiturasDeJaneiro2612.ts')
const rede = ler('lib/modelosDesligados2512.ts')
const transporte = ler('lib/trocaLeituras0101.ts')
const traducao = ler('lib/cinematic/assuntoTraduzido.ts')
const s = ler('lib/cinematic/sujeitoObrigatorio.ts')
const juiz = ler('lib/juizDoPlano.ts')
const quem = ler('lib/cinematic/quemAparece2812.ts')
const casting = ler('lib/cinematic/personagemAjuste.ts')
const nomes = ['juizAntes','juizDepois','juizFinal','aparencia_do_sujeito','marca_fora_da_cena','a2_nome_proprio','casting','origem_do_elenco','quem']
function trecho(texto, inicio, fim) {
  const a = texto.indexOf(inicio), b = texto.indexOf(fim, a + inicio.length)
  assert.ok(a >= 0 && b > a, inicio)
  return texto.slice(a, b)
}
function contratos(r, t) {
  const vinculo = 'ctxDespacho().casaLeituras0101 = contaDaCasaExata2511(user.email)'
  assert.ok(r.includes(vinculo) && r.indexOf(vinculo) > r.indexOf('email: EMAIL_DO_ENSAIO_2412'))
  assert.ok(r.includes('contextoLeituras0101(() => despacho.getStore()?.casaLeituras0101 === true)'))
  assert.ok(r.includes('despacho.run(novoContextoDeDespacho(), async () => {'))
  assert.equal(r.match(/fase0101: 'juizFinal'/g).length, 2)
  assert.equal(r.match(/fase0101: 'juizDepois'/g).length, 3)
  assert.ok(juiz.includes("entrada.fase0101 ?? 'juizAntes'") && juiz.includes('return combinarLeituras(entrada, modoPedido, leituras'))
  assert.ok(quem.includes("leitura0101('quem'") && casting.includes("!opts?.pedido && opts?.leitura0101 ? opts.leitura0101('casting'") && r.includes("castingDoFilme0101(script, elenco, { ...opts, leitura0101 })"))
  assert.ok(s.includes('leitura0101(qual, opts.fetchImpl ?? fetch, timeoutMs, o => args.ler(o) !== null)'))
  for (const nome of nomes.slice(3,6).concat('origem_do_elenco')) {
    assert.ok([s, ler('lib/kling4PlanoDaFala1911.ts'), ler('lib/cinematic/marcaForaDaCena2812.ts'), ler('lib/cinematic/origemDoElenco.ts')].some(x=>x.includes("nome: '"+nome+"'")))
  }
  const parse = new Function('raw', trecho(r,'const json = raw.match(', 'if (got.filter(Boolean)').replace(' as { descriptions?: unknown }','') + ';return got')
  const txt = '{"descriptions":[" A ","B"]}'
  for (const x of [txt,'```json\n'+txt+'\n```','```\r\n'+txt+'\n```']) assert.deepEqual(parse(x),['A','B'])
  assert.throws(()=>parse('etc ```json\n'+txt+'\n```'))
  assert.throws(()=>parse('```json\n'+txt))
  const filtra = new Function('o', trecho(t,'const nomes = Array.isArray(o.names)', 'if (!english').replace(': n is string','') + ';return nomes')
  assert.deepEqual(filtra({names:[' Pexels ', 'pexELS','Pexelsia','Lia']}), ['Pexelsia','Lia'])
}

function verificarNavegador() {
  const vistos = new Set()
  function seguir(arquivo, caminho = []) {
    if (vistos.has(arquivo)) return
    vistos.add(arquivo)
    const dependencias = new Set()
    const analisar = n => {
      if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) {
        if (!n.isTypeOnly && !n.importClause?.isTypeOnly && n.moduleSpecifier) dependencias.add(n.moduleSpecifier.text)
      } else if (ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || n.expression.text === 'require')
        && n.arguments.length && ts.isStringLiteralLike(n.arguments[0])) dependencias.add(n.arguments[0].text)
      ts.forEachChild(n, analisar)
    }
    analisar(ts.createSourceFile(arquivo, ler(arquivo), ts.ScriptTarget.Latest))
    for (const id of dependencias) {
      const trilha = [...caminho, arquivo]
      assert.ok(!id.startsWith('node:'), [...trilha, id].join(' -> '))
      if (!id.startsWith('.') && !id.startsWith('@/')) continue
      const base = id.startsWith('@/') ? id.slice(2) : posix.join(posix.dirname(arquivo), id)
      if (/\.(?:css|svg|png|webp|json)$/.test(base)) continue
      const alvo = ['', '.ts','.tsx','.js','.jsx','.mjs','.cjs','/index.ts','/index.tsx','/index.js']
        .map(ext => base + ext).find(f => existsSync(f) && statSync(f).isFile())
      assert.ok(alvo, arquivo + ' -> ' + id)
      seguir(alvo, trilha)
    }
  }
  seguir('app/(dashboard)/generate/GenerateClient.tsx')
  console.log('GenerateClient:', vistos.size, 'arquivos locais sem node:')
}

function carregar(p, tr, relogio) {
  const fontes = { 'lib/leiturasDeJaneiro2612.ts': p, 'lib/trocaLeituras0101.ts': tr }
  const load = createOfflineLoader({
    source: (arquivo, texto) => fontes[arquivo] ?? texto,
    globals: { setTimeout: relogio, AbortController, Response },
  })
  return { ...load('lib/leiturasDeJaneiro2612.ts'), ...load('lib/trocaLeituras0101.ts') }
}
const resposta = (i=0) => Response.json({model:'gpt-6-luna',choices:[{message:{content:JSON.stringify({i})}}]})
async function provar(p, tr) {
  let cortar, ms
  const L = carregar(p,tr,(fn,t)=>{cortar=fn;ms=t})
  assert.deepEqual(Object.keys(L.TROCAS_0101),nomes)
  const despacho = new AsyncLocalStorage()
  L.contextoLeituras0101(() => despacho.getStore()?.casaLeituras0101 === true)
  const dentro = (casa,fn) => despacho.run({casaLeituras0101:casa},async()=>{await Promise.resolve(); return fn()})
  for (const nome of nomes) assert.equal(L.chaveLeitura0101(nome), nome)
  assert.equal(L.chaveLeitura0101('sujeito_do_pedido'), undefined)
  const sinal = new AbortController()
  const pedido = {model:'gpt-4o-mini',temperature:0.3,max_tokens:80,seed:11,messages:[{role:'user',content:'abc'}],response_format:{type:'json_object'}}
  const op = {body:JSON.stringify({...pedido,n:3},null,2),signal:sinal.signal}
  const ok = x=>Number.isInteger(x.i)
  for(const chave of nomes){
    assert.equal(L.TROCAS_0101[chave],'casa')
    const f = async()=>resposta()
    const selecionar = casa=>dentro(casa,()=>L.leitura0101(chave,f,4000,ok))
    assert.deepEqual((await Promise.all([selecionar(true),selecionar(false)])).map(x=>x===f),[false,true])
    L.TROCAS_0101[chave]='off'
    assert.equal(await selecionar(true),f)
    assert.equal(L.pedidoDaLeitura2612(chave,pedido,true),pedido)
    L.TROCAS_0101[chave]='public'
    assert.notEqual(await selecionar(false),f)
    L.TROCAS_0101[chave]='casa'
  }
  const executar=(base,o=op,chave='juizAntes')=>dentro(true,()=>L.leitura0101(chave,base,4000,ok)('x',o))
  const proximo=()=>new Promise(r=>setImmediate(r))
  for(const perder of [0,1,2,3]){
    const chamadas=[],voltas=[]
    const antes=resposta(9)
    const feita=executar(async(_,init)=>{
      if(init===op)return antes
      assert.ok(chamadas.length<3, "reserva sem as opções originais")
      const i=chamadas.push(init)-1
      await new Promise(resolve=>voltas.push(resolve))
      return i<perder?Response.json({},{status:503}):resposta(i)
    })
    await proximo()
    assert.equal(chamadas.length,3)
    assert.equal(ms,2200)
    for(const x of chamadas){
      assert.deepEqual(JSON.parse(x.body),{model:'gpt-6-luna',max_completion_tokens:80,reasoning_effort:'none',messages:pedido.messages,response_format:pedido.response_format})
      assert.equal(x.signal,chamadas[0].signal)
    }
    voltas.reverse().forEach(f=>f())
    const r=await feita
    if(perder>=2)assert.equal(r,antes)
    else assert.deepEqual((await r.json()).choices.map(x=>JSON.parse(x.message.content).i),[0,1,2].slice(perder))
  }
  for(const falha of ['formato','rede','prazo','abortar','ok']){
    const controle = new AbortController()
    const uma = {...op, body:JSON.stringify(pedido,null,2), signal:controle.signal}
    let n=0,abortou=false
    const antigo=resposta(8)
    const feito=executar(async(_,o)=>{
      n++
      if(o===uma)return antigo
      assert.equal(n,1,'a reserva deve receber as opções originais')
      if(falha==='formato')return Response.json({choices:[{message:{content:'{}'}}]})
      if(falha==='rede')throw Error('rede')
      if(falha==='ok')return resposta()
      o.signal.addEventListener('abort',()=>{abortou=true})
      return new Promise(()=>{})
    },uma,'quem')
    await proximo()
    if(falha==='abortar'){controle.abort();await assert.rejects(feito);assert.equal(n,1);continue}
    if(falha==='prazo'){cortar();assert.ok(abortou)}
    if(falha==='ok'){assert.notEqual(await feito,antigo);assert.equal(n,1)}
    else {assert.equal(await feito,antigo);assert.equal(n,2)}
  }
}
verificarNavegador()
contratos(rota,traducao)
await provar(politica,transporte)
const mutantes=[
  [politica,"modo === 'casa' && casa","modo === 'casa'"],
  [politica,"modo === 'public'","modo === 'off'"],
  [transporte,'if (!qual || !trocaAtiva0101(qual, casa))','if (!qual)'],
  [transporte,'pedirVersoes3112(novo, enviar)','enviar(novo)'],
  [transporte,'< 2','< 3'],[transporte,'< 2','< 1'],
  [transporte,'0.55','1'],
  [transporte,'if (init.signal?.aborted) throw e','if (false) throw e'],
  [transporte,'!validar(JSON.parse','false && !validar(JSON.parse'],
  [transporte,'return base(url, init)\n    } finally','return base(url, {...init})\n    } finally'],
  [rota,'casaLeituras0101 = contaDaCasaExata2511(user.email)','casaLeituras0101 = true'],
  [rota,'despacho.getStore()?.casaLeituras0101 === true','true'],
  [rota,'castingDoFilme0101(script, elenco, { ...opts, leitura0101 })','castingDoFilme0101(script, elenco, opts)'],
  [rota,'?.[1] ?? raw','?.[0] ?? raw'],
  [traducao,'!/^pexels$/i','!/^pexels/i']
]
for(const [orig,de,para] of mutantes){
  const x=orig.replaceAll(de,para)
  assert.notEqual(x,orig,de)
  const limite=setTimeout(()=>{throw Error("mutante pendente: "+de)},2500)
  await assert.rejects(async()=>{
    if(orig===rota||orig===traducao)contratos(orig===rota?x:rota,orig===traducao?x:traducao)
    else await provar(orig===politica?x:politica,orig===transporte?x:transporte)
  }, e=>e.code==='ERR_ASSERTION'||(orig===rota&&e instanceof SyntaxError),de)
  clearTimeout(limite)
}
console.log('ok',nomes.length,'chaves e',mutantes.length,'mutantes')
