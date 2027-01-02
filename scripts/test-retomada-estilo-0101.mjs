import assert from 'node:assert/strict'
import ts from 'typescript'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const storage = () => ({
  getItem(k) { return this[k] ?? null },
  setItem(k, v) { this[k] = v },
  removeItem(k) { delete this[k] },
})
const sessionStorage = storage(), localStorage = storage()
const window = { location: new URL('https://example.test/create/film'), sessionStorage, localStorage }
const document = {}
let chamadas = 0
const anime = { style: 'anime', technique: [], finish: [], palette: [] }
const load = createOfflineLoader({
  globals: { window, document, Date, crypto: { randomUUID }, localStorage, sessionStorage, AbortController },
  env: { SUPABASE_SERVICE_ROLE_KEY: randomUUID() },
  mocks: { '../openaiDireto2512': { openaiDireto2512: () => ({ chat: { completions: { create: async () => {
    chamadas++
    return { choices: [{ message: { content: JSON.stringify(anime) } }] }
  } } } }) } },
})
const { iniciarEstilo0101 } = load('lib/cinematic/estiloNoTextoServer0101.ts')
const { pedidoEstacionavel, corpoDaRetomada } = load('lib/filaQuedaFal.ts')
const { filmEntry, saveGuestFilmDraft, restoreFilm } = load('lib/create/publicEditor.ts')
const { filmParamsSupported } = load('lib/create/entry.ts')
const { leaveFilmForLibrary, peekFilmDraft } = load('lib/create/libraryFilmDraft.ts')
const { guardarIdeiaDaAba, ideiaDaAba } = load('lib/create/ideiaDaAba2512.ts')
const { guardarIdeiaDoFilme, lerIdeiaDoFilme } = load('lib/create/ideiaPorFilme2912.ts')
const { serializeCardEntryDraft, readCardEntryDraft } = load('lib/growth/cardEntryResumeDraft.ts')
const { guardarParte2, parte2Guardada, guardarFilmeAdiado, filmeAdiadoGuardado } = load('lib/create/parte2DoRoteiro.ts')
const { sendFilmRequest, readFilmRequest, saveFilmReturn, submittedRequest } = load('lib/create/pedidoNaAba2912.ts')
const { lerFilmesSemFala, rascunhoDoFilmeSemFala } = load('lib/library/filmeSemFala2412.ts')
const { registroDaFala2412, falaExigidaNoFilme2412 } = load('lib/cinematic/falaPerdida2412.ts')
const { previaResumeStudioHref } = load('lib/scenePreview.ts')

const texto = 'In anime style, a cat returns home.', dono = randomUUID()
const ler = f => readFileSync(f, 'utf8').replaceAll('\r', '')
const caixa = ler('components/studio/StudioSimples.tsx')
const gerar = ler('app/(dashboard)/generate/GenerateClient.tsx')
const limpar = Function('entry','arrival',ler('app/create/[tab]/page.tsx').match(/if \(entry.look\) delete arrival.look[^\n]*\n[^\n]+/)[0])
const escolher = Function('choice','look','next','return ({'+caixa.match(/setStyleChoice\(choice => \(\{([\s\S]*?)\}\)\)/)[1]+'})')
const restaurar = Function('saved','showFilmStyle','setStyleChoice',caixa.match(/if \(showFilmStyle .*?saved\.look.*setStyleChoice.*$/m)[0])
const enviar = Function('estiloTexto0101','styleChoice','return '+caixa.match(/\+ (\(estiloTexto0101.*?look_changed=1.*?\))$/m)[1])
const gravar = Function('styleChoice','entry','return ({'+caixa.match(/look: styleChoice\?\.chosen .*?(?=, engine: motor)/)[0]+'})')
const retomar = Function('searchParams','filmReturn','restoredFilmDraft','initialFilmLook','trocaEstilo0101',
  'const estiloAtivo0101=true\n'+gerar.match(/const filmLook = .*/)[0]+'\n'+
  gerar.match(/const escolhaEstilo0101 = [\s\S]*?const cliqueEstilo0101 = .*/)[0]+
  '\nreturn {look:filmLook,...(cliqueEstilo0101 && {look_changed:true})}')
function marca(b, mudou, origem) {
  assert.equal(Object.hasOwn(b,'look_changed'), mudou, origem)
  if (mudou) assert.equal(b.look_changed, true, origem)
}
for (const b of [{look_changed:false},{look_changed:undefined},{look_changed:true}])
  assert.throws(()=>marca(b,false,'padrão'),assert.AssertionError)
assert.throws(()=>marca({},true,'clique'),assert.AssertionError)
async function conferir(origem, b, mudou) {
  assert.equal(b.look, 'photoreal', origem)
  marca(b, mudou, origem)
  const l = iniciarEstilo0101(b, dono, texto)
  await l.terminou
  const { estilo_0101, leitura } = l.fechar()
  assert.equal(estilo_0101.venceu, mudou ? 'clique' : 'texto', origem)
  assert.equal(leitura.style, mudou ? 'none' : 'anime', origem)
}
for (const mudou of [true, false, undefined]) {
  const esperado = mudou === true
  const inicial = { initial: 'photoreal', chosen: 'photoreal', changed: false }
  const escolha = gravar(mudou ? escolher(inicial, 'photoreal', 'photoreal') : inicial)
  marca(escolha,esperado,'caixa')
  const draft = { ...escolha, text: texto, duration: 15, language: 'en', engine: 'seedance', aspect: '9:16', verbatim: false, dialogue: null }
  const checkout = randomUUID()
  async function editor(nome, salvo, clique = esperado) {
    assert.ok(salvo, nome)
    marca(salvo,clique,nome)
    let cartao
    restaurar(salvo,true,x=>{ cartao=x })
    const q = new URLSearchParams(enviar(true,cartao))
    await conferir(nome, retomar(q,null,null,cartao.chosen), clique)
  }
  const body = { ...escolha, prompt: texto, duration: 15, look_source: 'create_film' }
  const guardado = mudou === undefined ? body : pedidoEstacionavel({ ...body, look_changed: mudou })
  marca(guardado,esperado,'fila gravada')
  await conferir('fila', corpoDaRetomada(guardado, randomUUID()), esperado)
  const fala = registroDaFala2412(body)
  marca(fala,esperado,'fala')
  const registro = falaExigidaNoFilme2412({response:{fala_exigida_2412:fala}})
  const [filme] = lerFilmesSemFala({films:[{...registro,id:checkout}]})
  await editor('biblioteca com narrador',rascunhoDoFilmeSemFala(filme,true))
  const cadastro = saveGuestFilmDraft(draft, localStorage)
  const novo = JSON.parse(localStorage.getItem('kineo:guest-film:' + cadastro.get('draft')))
  marca(novo.draft,esperado,'cadastro gravado')
  await editor('cadastro', restoreFilm(cadastro.get('draft'),true,dono))
  assert.ok(leaveFilmForLibrary(dono,draft,checkout))
  await editor('checkout',peekFilmDraft(dono,checkout))
  guardarIdeiaDaAba(dono,{tela:'film',texto,base:'',ajustes:draft})
  await editor('aba',ideiaDaAba(dono).ajustes)
  guardarIdeiaDoFilme(dono,checkout,draft)
  await editor('film again',lerIdeiaDoFilme(dono,checkout))
  assert.ok(guardarParte2(dono,'first',draft))
  await editor('parte 2',parte2Guardada(dono))
  assert.ok(guardarFilmeAdiado(dono,texto,draft))
  await editor('adiado',filmeAdiadoGuardado(dono).draft)
  const pagamento = { ...body, ownerId:dono, mode:'cinematic_ai', quality:'cinematic_ai', at:Date.now() }
  const raw = mudou === undefined ? JSON.stringify(pagamento) : serializeCardEntryDraft(pagamento)
  marca(JSON.parse(raw),esperado,'cartão gravado')
  const pago = readCardEntryDraft(raw,Date.now(),dono)
  await conferir('cartão',retomar(null,null,pago,'anime'),esperado)
  const previa = new URL(previaResumeStudioHref({ ...draft, idea:texto, script:texto }),window.location)
  await conferir('prévia',retomar(previa.searchParams,null,null,previa.searchParams.get('look')),esperado)
  const chegada = {look:'photoreal', look_changed:esperado?'1':'0'}
  assert.ok(filmParamsSupported(chegada,{arrival:true}))
  const entrada = filmEntry(chegada,false,true)
  limpar(entrada,chegada)
  assert.ok(filmParamsSupported(chegada,{arrival:true}))
  assert.equal(entrada.look_changed === true,esperado)
  const url = sendFilmRequest(dono,draft,'/studio/create?look=photoreal&prompt='+encodeURIComponent(texto))
  const id = new URL(url,window.location).searchParams.get('pedido')
  const q = readFilmRequest(dono,id).query
  assert.equal(q.get('look_changed'),esperado?'1':null)
  await conferir('entrada',retomar(q,null,null,q.get('look')),esperado)
  const review = { ...escolha, kind:'review', idea:texto, script:texto, engine:'seedance', duration:15, language:'en', voice:'narrator', scriptMode:'ai' }
  saveFilmReturn(dono,id,review)
  const retorno = readFilmRequest(dono,id)
  await conferir('revisão',retomar(retorno.query,retorno.resume,null,'anime'),esperado)
  saveFilmReturn(dono,id,{...review,kind:'submitted',generation:checkout,started:Date.now(),topic:texto})
  await conferir('recarregar',retomar(null,submittedRequest(dono,id),null,'anime'),esperado)
  saveFilmReturn(dono,id,{...review,look:'animated3d',look_changed:true})
  assert.equal(peekFilmDraft(dono,id).look,'animated3d')
  saveFilmReturn(dono,id,{...review,look_changed:true})
  await editor('mudança no plano',peekFilmDraft(dono,id),true)
}
// Do cartão ao corpo efetivamente enviado, com estilo público e casal interno.
const api=createOfflineLoader({source:(f,t)=>t.replace("ESTILO_NO_TEXTO_0101: Modo = 'internal'","ESTILO_NO_TEXTO_0101: Modo = 'public'")})('lib/cinematic/estiloNoTexto0101.ts')
const {decidirRomanceAdulto}=load('lib/cinematic/romanceGuard.ts')
function corpo({filmLook,publicLookEntry},searchParams,casa=false,fonte=gerar,ideia){
  const escolha=fonte.match(/const casaEstilo0101 = [\s\S]*?const cliqueEstilo0101 = .*/)[0]
  const campos=fonte.match(/\.\.\.\(filmLook \? \{ look: filmLook .*\n.*look_source.*\n.*look_changed.*/)[0]
  return Function('internalWait3112','pedidoComoCliente3112','estiloLigado0101','casalLigado0101','decidirRomanceAdulto','prompt','filmLook','publicLookEntry','searchParams','structuredScriptRef','ideiaDoRoteiroRef',
    'const trocaEstilo0101=null,restoredFilmDraft=null,filmReturn=null;'+escolha+'\nreturn {'+campos+'}')(casa,()=>({como_cliente:casa}),api.estiloLigado0101,api.casalLigado0101,decidirRomanceAdulto,searchParams.get('prompt'),filmLook,publicLookEntry,searchParams,{current:texto},{current:{roteiro:texto,ideia}})
}
const real={filmLook:'photoreal',publicLookEntry:true}, qReal=new URLSearchParams({prompt:texto,look_changed:'1'})
const comum=corpo(real,qReal)
await conferir('Realistic contra anime',comum,true)
const ensaio=fonte=>assert.deepEqual(corpo(real,qReal,true,fonte),comum)
ensaio(gerar)
const casal=fonte=>marca(corpo(real,qReal,true,fonte,'A romantic date by the river.'),false,'casal na ideia')
casal(gerar)
assert.throws(()=>casal(gerar.replace(', ideiaEstilo0101].some','].some')),assert.AssertionError)
assert.throws(()=>ensaio(gerar.replace('estiloLigado0101(casaEstilo0101)','estiloLigado0101(casaEstilo0101) && !pedidoComoCliente3112().como_cliente')),assert.AssertionError)

const draft={text:'A florist picks a rose.',look:'animated3d',duration:15,language:'en',engine:'seedance',aspect:'9:16',verbatim:false,dialogue:null}
const destino=sendFilmRequest(dono,draft,'/studio/create?look=animated3d&look_source=create_film&prompt='+encodeURIComponent(draft.text))
const id=new URL(destino,window.location).searchParams.get('pedido')
assert.match(document.cookie,/Max-Age=180;/)
const agora=Date.now
let salvo
try{
  Date.now=()=>agora()+181000
  document.cookie=''
  salvo=readFilmRequest(dono,id)
}finally{Date.now=agora}
const local=ler('app/(dashboard)/studio/create/PedidoLocal.tsx')
function recarga(fonte){
  const js=ts.transpile(fonte.slice(fonte.indexOf('function savedLook'),fonte.indexOf('export default'))+
    'function render(request,props,id){'+fonte.slice(fonte.indexOf('  const query = new URLSearchParams(request?.query)')),{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2022})
  const render=Function('React','GenerateClient',js+';return render')({createElement:(_,props)=>props},null)
  const entrada=props=>corpo(render({query:salvo.query.toString()},props,id),salvo.query)
  const normal=entrada({filmLook:'animated3d',publicLookEntry:true})
  assert.deepEqual(normal,{look:'animated3d',look_source:'create_film'})
  assert.deepEqual(entrada({}),normal)
}
recarga(local)
assert.throws(()=>recarga(local.replace(" || query.get('look_source') === 'create_film'",'')),assert.AssertionError)
// A ausência da marca mantém o cartão salvo e permite a técnica do texto.
const antigo = {look:'photoreal',prompt:texto,duration:15}
await conferir('fila sem marca',corpoDaRetomada(antigo,randomUUID()),false)
await conferir('fila com falso antigo',corpoDaRetomada({...antigo,look_changed:false},randomUUID()),false)
// Exercita o desvio da prévia sem roteiro, inclusive a escolha explícita do cartão inicial.
const trecho = ler('app/(dashboard)/studio/previa/ScenePreviewClient.tsx')
  .match(/const fallback = ([\s\S]*?)\n\s*window\.location\.assign\(fallback/)[1]
const voltar = Function('voltaParaCaixa','voiceModeFields','idea','changed',
  "const filmLook='photoreal', originalScript=null, voiceMode='characters', publicLookEntry=true; return "+trecho)
for(const mudou of [true,false]){
  const destino=voltar(load('lib/growth/ideiaDaPagina.ts').voltaParaCaixa,load('lib/cinematic/filmVoice2511.ts').voiceModeFields,texto,mudou)
  const {pathname,searchParams:q}=new URL(destino, window.location)
  assert.equal(pathname,'/studio')
  assert.deepEqual(Object.fromEntries(q),{ideia:texto,look:'photoreal',look_source:'create_film',voice_mode:'characters',...(mudou&&{look_changed:'1'})})
  await conferir('limite da prévia',retomar(q,null,null,q.get('look')),mudou)
}
const inicial = iniciarEstilo0101({},dono,texto)
await inicial.terminou
const { prova_estilo_0101: prova } = inicial.plano()
for(const [conta,t,p,esperado] of [[dono,texto,prova,0],[randomUUID(),texto,prova,1],[dono,texto+'!',prova,1],
  [dono,texto,{...prova,palette:['gold']},1],[dono,texto,{...prova,finish:['soft shading']},1],[dono,texto,{...prova,technique:['line art']},1]]){
  chamadas=0
  const l=iniciarEstilo0101({prova_estilo_0101:p},conta,t)
  await l.terminou
  assert.equal(chamadas,esperado)
}
console.log('OK retomadas, clique no próprio cartão, padrão, legado e assinatura da prévia')
