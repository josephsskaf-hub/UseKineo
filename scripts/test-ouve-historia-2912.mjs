// Só simuladores. node scripts/test-ouve-historia-2912.mjs [--fotos]
// --fotos usa o Edge local e playwright-core (ou PLAYWRIGHT_CORE apontando para a instalação local).
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mundoDaRota, ENV_FALSO } from './test-support/rota-do-filme-2412.mjs'

const ROTA = 'app/api/film-preview/first/route.ts', REGRA = 'lib/growth/fotosDaEspera2712.ts'
const base = p => execFileSync('git', ['show', '53a75fb61:' + p], { encoding: 'utf8' })
const geracao = '22222222-3333-4444-8555-666666666666', id = '11111111-2222-4333-8444-555555555555'
const usuario = { id }, tabelas = { events: [] }
const roteiro = 'She stepped off the last train before the storm. Her father stood waiting by the lighthouse, just as he had every night since she vanished twenty years ago.'
const palavras = roteiro.split(' ').map((word, i) => ({ word, start: i * .5, end: i * .5 + .45 }))
const dados = { words: palavras, audioDuration: palavras.length * .5 }
let guardada, cache = dados, leituras = 0, sessao = usuario, enderecoTrocado = false
const m = mundoDaRota({ usuario, tabelas, rede: async (u, init) => {
  leituras++
  assert.match(u, /^https:\/\/teste.invalid\/voiceovers\/cache\//)
  if (!guardada || !u.includes('/' + guardada + '.')) return new Response(null, {status:404})
  return init.method === 'HEAD' ? new Response() : m.json(cache)
} })
const { load, db, NextRequest } = m
db.auth.getUser = async () => ({ data: { user: sessao } })
db.storage.from = b => ({ getPublicUrl: p => ({ data: { publicUrl: 'https://teste.invalid/' + b + '/' + p } }) })
const casa = usuario.email = load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
const claim = load('@/lib/cinematic/claim'), regra = load(REGRA)
const { vozClassicaAquecivel } = load('@/lib/audioNoCliqueServer')
const compose = load('@/lib/compose'), lookup = compose.lookupCachedVoiceover
compose.lookupCachedVoiceover = async chave => {
  const a = await lookup(chave)
  return enderecoTrocado && a ? { ...a, voiceoverUrl: a.voiceoverUrl.replace(chave, 'outra') } : a
}
const qualidade = 'cinematic_ai'
const chave = vozClassicaAquecivel({ script: roteiro, quality: qualidade, language: 'en', speed: 1 }).chave
const request = () => new NextRequest('https://teste.invalid/api/film-preview/first?g=' + geracao, { headers: { 'X-Story-Preview': '1' } })
const GET = load(ROTA).GET
const ler = async () => (await (await GET(request())).json())
const emitir = (campos = {}) => {
  const r = { quality: qualidade, generationId: geracao, voiceover_script: roteiro, narration_voice: { vertical:null, speed_factor:1 }, verbatim:true, language:'en', fal_request_ids:['feito'], fal_models:['seedance'], clip_word_starts:[0], duration:15, kling4_trial:{ fallback_response:{ clip_word_starts:[0,9] } }, ...campos }
  const a = { claimId:claim.cinematicClaimId(id,geracao), userId:id, generationId:geracao, fingerprint:claim.cinematicValueHash({}), creditCost:1, quality:r.quality, engine:'seedance', status:'done', falRequestIds:r.fal_request_ids, falModels:r.fal_models, authorizedCompletedUrls:[null], responseHash:claim.cinematicValueHash(r) }
  tabelas.events[0] = { id:a.claimId, user_id:id, session_id:geracao, name:claim.CINEMATIC_CLAIM_EVENT, path:claim.CINEMATIC_CLAIM_PATH, created_at:new Date(Date.now()-59000).toISOString(), metadata:{
    generation_id:geracao, status:a.status, fingerprint:a.fingerprint, credit_cost:a.creditCost, quality:a.quality, engine:a.engine, fal_request_ids:a.falRequestIds, fal_models:a.falModels, authorized_completed_urls:[null], response:r, response_hash:a.responseHash, authority:claim.signCinematicClaim(ENV_FALSO.SUPABASE_SERVICE_ROLE_KEY,a)
  } }
}
// Nasce aberto a todos; as provas de dono e de conta abaixo valem com a chave na casa.
assert.equal(regra.OUVE_A_HISTORIA_2912,'public')
regra.OUVE_A_HISTORIA_2912 = 'casa'
emitir()
const vazio = { fotos:[], fora:[] }
assert.deepEqual(await ler(),vazio)
assert.ok(leituras > 0, 'o pedido assinado procurou a voz')
guardada = chave
const res = await GET(request()), { historia } = await res.json()
assert.match(res.headers.get('Cache-Control'),/private, no-store/)
assert.equal(historia.geracao,geracao)
assert.equal(historia.duracao,dados.audioDuration)
assert.deepEqual(historia.palavras,palavras)
assert.ok(historia.cenas[1] > 4 && historia.cenas[1] <= 4.5)
const somenteDono = async () => assert.deepEqual(await ler(),vazio)
const antes = leituras
sessao = null
assert.equal((await GET(request())).status,401)
sessao = { id:'estranho', email:casa }
await somenteDono()
sessao = { id, email:'test-preview@example.invalid' }
await somenteDono()
assert.equal(leituras,antes)
regra.OUVE_A_HISTORIA_2912 = 'public'
assert.ok((await ler()).historia)
sessao = usuario
regra.OUVE_A_HISTORIA_2912 = 'off'
const antiga = mundoDaRota({ usuario, tabelas, source:(p,s) => p === ROTA || p === REGRA ? base(p) : s }).load(ROTA)
const bytes = async get => { const r = await get(request()); return [r.status, [...r.headers], await r.text()] }
assert.deepEqual(await bytes(GET),await bytes(antiga.GET))
regra.OUVE_A_HISTORIA_2912 = 'casa'
for(const x of [{own_voiceover:true},{use_cloned_voice:true},{avatar_url:'a'},{kids_cartoon:{}},{kids_song:true},{kling4_trial:{fala_2511:{}}},{fala_longa_2412:{}},{quality:'cinematic_hollywood'},{narration_voice:null},{verbatim:false},{voiceover_script:'Another film with the same person but a different voice.'}]) {
  emitir(x); await somenteDono()
}
for(const [fit,sufixo] of [[{reserva:true},'-reserva'],[{justa:true},'-justa']]) {
  emitir({kling4_trial:{narration_fit:fit}})
  await somenteDono()
  guardada = chave + sufixo
  assert.ok((await ler()).historia)
  guardada = chave
}
emitir()
tabelas.events[0].metadata.response.voiceover_script += ' altered'
await somenteDono()
emitir()
enderecoTrocado = true
await somenteDono()
enderecoTrocado = false
for(const words of [[],[{word:'bad',start:-1,end:1}],Array(23).fill({word:'nothing',start:0,end:1})]) {
  cache = { ...dados, words }
  await somenteDono()
}
cache = dados
assert.equal(tabelas.events.length,1)
assert.ok(!m.registro.some(e => ['ia','voz','escuta'].includes(e.tipo) || (e.tipo === 'rede' && !e.url.startsWith('https://teste.invalid/voiceovers/cache/'))))
const events = load('app/api/events/route.ts')
for(const name of ['story_preview_shown','story_preview_played','story_preview_finished']) {
  const post = async metadata => (await events.POST(new NextRequest('https://teste.invalid/api/events', {
    method:'POST', body:JSON.stringify({name,metadata,path:'/create/film?prompt=privado'})
  }))).json()
  assert.equal((await post({seconds:60,duration:14,has_photo:true,script:'privado',url:'privado'})).stored,true)
  const salvo = tabelas.events.at(-1)
  assert.equal(salvo.name,name)
  assert.ok(!JSON.stringify(salvo).includes('privado'))
  assert.equal((await post({seconds:'privado'})).stored,false)
}
console.log('Rota, sessão, assinatura, cache, cortes, exclusões, eventos, off e public OK')

// A consulta de fotos de verdade, sem relógio de parede. O instante de cache
// injetado é um dado de teste e não uma medição do fornecedor.
for (const [tipo,duration] of [['15 grátis',15],['15 pago',15],['30',30],['60',60]]) {
  const blocos = duration/15
  const script = Array(blocos).fill(roteiro).join(' ')
  const audioDuration = duration - .5
  const texto = script.split(' ')
  const words = texto.map((word,i)=>({word,start:i*audioDuration/texto.length,end:(i+.95)*audioDuration/texto.length}))
  emitir({duration,voiceover_script:script,kling4_trial:tipo==='15 grátis'?{fallback_response:{clip_word_starts:[0,9]}}:undefined,
    standard_timing_v1:tipo!=='15 grátis',...(blocos>1?{omni_multibloco_0612:{},clip_seconds:Array(blocos).fill(15),
    clip_word_starts:Array.from({length:blocos},(_,i)=>i*palavras.length)}:{})})
  guardada = vozClassicaAquecivel({script,quality:qualidade,language:'en',speed:1}).chave
  cache={words,audioDuration}
  const resposta=await ler()
  assert.equal(resposta.historia?.duracao,audioDuration,tipo)
  assert.equal(resposta.historia.cenas.length,tipo==='15 grátis'?2:blocos)
  for (const pronta of [55000,59000]) {
  let agora = 0, fila = [], chegou, oculta = false
  const vigia = createOfflineLoader({ globals:{ AbortController, Date:{now:()=>agora}, setTimeout:(f,ms)=>fila.push([f,agora+ms]) } })(REGRA)
  const para = vigia.vigiaDasFotos2712({ geracao:()=>geracao, recebe:()=>{}, historia:h => { chegou = agora; assert.equal(h.geracao,geracao) },
    escondida:()=>oculta, busca:async (_,init) => {
      assert.equal(init.headers['X-Story-Preview'],'1')
      return {ok:true,json:async()=>agora<pronta ? {historia:{...historia,geracao:'outra'}} : resposta}
    } })
  while(!chegou && fila.length){const [f,ms]=fila.shift();agora=ms;oculta=ms===52000;await f()}
  para();assert.equal(chegou,Math.ceil(pronta/4000)*4000)
  console.log(tipo,'cache simulado em',pronta/1000,'consulta em',chegou/1000)
  }
}
// C: ao retomar a montagem, uma resposta vazia (timeout na rota) não encerra a busca.
async function recarregar(source) {
  let fila=[], pedidos=0, chegou
  const vigia=createOfflineLoader({source,globals:{AbortController,clearTimeout,setTimeout:f=>fila.push(f)}})(REGRA)
  const parar=vigia.vigiaDasFotos2712({antes:0,ateOuvir:true,geracao:()=>geracao,recebe(){},historia:h=>{chegou=h.geracao},
    busca:async()=>({ok:true,json:async()=>++pedidos===1?{fotos:[]}:{historia}})})
  for(let i=0;i<4&&fila.length;i++)await fila.shift()()
  parar()
  return pedidos===2 && chegou===geracao && fila.length===0
}
assert.ok(await recarregar())
for(const falha of ['!o.ateOuvir','true'])assert.equal(await recarregar((f,s)=>f===REGRA?s.replace('!(o.ateOuvir && recebida)',falha):s),false)
if (process.argv.includes('--fotos')) {
  const { provaNaTela } = await import('./test-support/ouve-tela-2912.mjs')
  await provaNaTela(historia,base)
}
const { geradorComHistoria } = await import('./test-support/ouve-gerador-2912.mjs')
await geradorComHistoria(historia)
