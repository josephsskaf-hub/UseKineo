// KINEO-LEITOR-HUMANO-2912. Sem rede. Os corpos antigos incluem prompt, modelo e formato.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { filmar, CURTA, NADIA } from './test-support/filme-com-ficha-2712.mjs'

const alinhador = 'lib/cinematic/speechImageAlign.ts', elenco = 'lib/cinematic/quemAparece2812.ts'
const rota = 'app/api/generate-video-cinematic/route.ts'
const cenas = [{voiceover:'The pier.',shot:'A wet pier.',authorImage:'An empty pier under a cold evening sky.'},
  {voiceover:'Lia waves.',shot:'Lia waves at the boat.'}]
const pessoa = {nome:'Lia',tipo:'humano',nucleo:'artist',canonica:'Lia, a woman in a blue coat'}
const hash = s => createHash('sha256').update(s).digest('hex')
const criar = (source,agora=Date.now) => createOfflineLoader({env:{OPENAI_API_KEY:'offline'},globals:{
  AbortController,setTimeout,clearTimeout,Date:{now:agora}},source})
async function ler(load, curto, lerPresenca, recusas=0, expira=()=>{}, modo='vale') {
  const corpos=[]
  const fetchImpl=async (_,init)=>{
    corpos.push(init.body)
    if (corpos.length<=recusas) { expira();return {ok:false,status:400} }
    const body=curto ? {scenes:[{i:1,action:'rewrite',shot:'A wooden pier on the river.',why:'location',state:''},{i:2,action:'keep'}]}
      : {cenas:[{cena:1,camera:'nobody',nomes:[]},{cena:2,camera:'Lia',nomes:['Lia']}]}
    return {ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify(body)}}]})}
  }
  const r=curto ? await load(alinhador).alignShotsToSpeech({topic:'river',scenes:cenas,lerPresenca},{fetchImpl})
    : await load(elenco).lerQuemAparece2812({elenco:[pessoa],planos:cenas.map(c=>c.shot),falas:cenas.map(c=>c.voiceover),
      roteiro:'Lia waves.',modo,lerPresenca},{fetchImpl})
  return {r,corpos}
}

const load=criar()
const {LEITOR_HUMANO_2912,leitorHumano2912}=load(alinhador)
assert.equal(LEITOR_HUMANO_2912,'internal')
for(const casa of [true,false]){
  assert.equal(leitorHumano2912(casa),casa)
  assert.equal(leitorHumano2912(casa,'off'),false)
  assert.equal(leitorHumano2912(casa,'public'),true)
}
function troca(arquivo,de,para){
  return (rel,s)=>{
    if (rel!==arquivo) return s
    assert.equal(s.split(de).length,2,de)
    return s.replace(de,para)
  }
}
async function recupera(modulos,curto,antigo,modo='vale'){
  const {r,corpos}=await ler(modulos,curto,true,1,()=>{},modo)
  assert.equal(corpos.length,2)
  assert.match(corpos[0],/human_visible/)
  assert.equal(corpos[1],antigo)
  assert.equal(curto?r?.rewritten[0]?.shot:r?.cenas?.[1]?.nomes[0],curto?'A wooden pier on the river.':'Lia')
}
for (const curto of [true,false]) {
  const legado=await ler(load,curto,leitorHumano2912(false))
  assert.equal(legado.corpos.length,1)
  const antigo=legado.corpos[0]
  // Corpos capturados da cópia local anterior à C1, com os mesmos dados sintéticos.
  assert.equal(hash(antigo),curto?'80256d01f0652013b3aa30ef7c06f91fcf7f23cc76182d8e3a471206705f7b66':'3f14743e2eb938ccbc6f8102c70c39f54f34319cefd7096ec00f1f5bae2e8ac3')
  await recupera(load,curto,antigo)
  if(!curto) await recupera(load,false,antigo,'observa')
  const erro=await ler(load,curto,true,2)
  assert.equal(erro.corpos.length,2)
  assert.equal(erro.corpos[1],antigo)
  let agora=0
  const expirou=await ler(criar(undefined,()=>agora),curto,true,1,()=>{agora=10000})
  assert.equal(expirou.corpos.length,1)
  assert.equal(curto?expirou.r:expirou.r.status,curto?null:'prazo')
  const mutante=curto?troca(alinhador,'res = await enviar(false)','res = await enviar(true)')
    :troca(elenco,'if (formatoRecusado) return tentar(false)','if (formatoRecusado) return tentar(true)')
  await assert.rejects(recupera(criar(mutante),curto,antigo),assert.AssertionError)
}
console.log('Chave, bytes anteriores, 400, recuperação, dupla recusa e prazo OK')

const casa=[...load('lib/cinematic/classicDryRun.ts').DRY_RUN_EMAILS][0]
async function filme(duration,interno,transforma=(_,s)=>s){
  const pedidos=[], ref=duration===15?CURTA:NADIA
  const source=(rel,s)=>{
    // A primeira cena começa com uma contradição conhecida. Medir retirada efetiva.
    if (rel===rota) s=s.replace('    humanos2912.forEach((h, i)',"    classicScenePrompts[0] += ' No people, no human figures and no faces anywhere in this shot.'\n    humanos2912.forEach((h, i)")
    return transforma(rel,s)
  }
  const {r}=await filmar(ref,{source,email:interno?casa:'cliente@example.org',segundosDaVoz:duration-2,
    corpo:{duration,dry_run:interno,look:'photoreal',look_source:'create_film'},diz(t,c){
      if (/You are a cinematographer/.test(t)) return JSON.stringify({descriptions:ref.visuais})
      if (/continuity supervisor/.test(t)) {
        pedidos.push(c)
        return JSON.stringify({scenes:ref.visuais.map((_,i)=>({i:i+1,action:'keep',shot:'',why:'',state:'',human_visible:i===0}))})
      }
      if (/camera operator/.test(t)) {
        pedidos.push(c)
        return JSON.stringify({cenas:JSON.parse(c.messages[1].content).cenas.map(({cena})=>({cena,camera:'a driver',nomes:cena===1?['Nadia']:[],human_visible:cena===1}))})
      }
      return null
    }})
  return {pedidos,relato:r.json.leitor_humano_2912}
}
function cliente({pedidos,relato}){
  assert.ok(pedidos.length)
  assert.doesNotMatch(JSON.stringify(pedidos),/human_visible|author_image|align_shots/)
  assert.equal(relato,undefined)
}
for (const d of [15,30]) {
  cliente(await filme(d,false))
  const {pedidos,relato}=await filme(d,true)
  const novos=pedidos.filter(p=>JSON.stringify(p).includes('human_visible'))
  assert.equal(novos.length,1)
  assert.equal(novos[0].response_format.json_schema.name,d===15?'align_shots':'quem_aparece_2812')
  assert.ok(relato?.length>=2,JSON.stringify(relato))
  assert.equal(relato[0].human_visible,true)
  assert.equal(relato[0].no_people_saiu,true)
  assert.equal(relato[1].human_visible,false)
  assert.equal(relato[1].no_people_saiu,false)
  const antes='lerPresenca: duration '+(d===15?'===':'>')+' 15 && !desenhoInfantil.ativo'
  const mutante=troca(rota,antes+' && leitorHumano2912(contaDaCasaExata2511(user.email))',antes)
  const vazou=await filme(d,false,mutante)
  assert.throws(()=>cliente(vazou),assert.AssertionError)
  console.log(d,'s, cliente e casa, ensaio por cena OK')
}
console.log('4 mutantes mortos')

