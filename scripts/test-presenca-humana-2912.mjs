// Duas respostas opostas para o mesmo plano. O texto, sozinho, não decide presença.
import { daMain, resumo } from './test-support/base-autor-manda-3012.mjs'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { filmar, NADIA, CURTA } from './test-support/filme-com-ficha-2712.mjs'

const imagens = [
  'Young adults celebrating under paper lanterns near the lake.',
  'A courtroom with a judge and jury at the front.',
  "A soldier's helmet rests on a wooden cross.",
  'A mother duck leads her ducklings.', 'A monk seal rests on black sand.',
  'A violinist plays on an empty stage.', 'A referee blows the whistle.', 'The bride throws her bouquet.',
]
const respostas = [true, true, false, false, false, true, true, true]
const elenco = [{ nome: 'Lia', nucleo: 'artist', tipo: 'humano', canonica: 'Lia, a woman in a blue coat' }]
const base = 'lib/cinematic/'
const opcoes = { env: { OPENAI_API_KEY: 'offline' }, globals: { AbortController, setTimeout, clearTimeout } }

async function provar(load) {
  const { alignShotsToSpeech } = load(base+'speechImageAlign.ts')
  const { lerQuemAparece2812 } = load(base+'quemAparece2812.ts')
  const { semContradicao2912 } = load(base+'presencaHumana2912.ts')
  const { CLAUSULA_SEM_GENTE } = load(base+'personagemAjuste.ts')
  const { blocoFiel2612 } = load(base+'planoFiel2612.ts')
  for (const curto of [true,false]) {
    for (const modo of ['normal','invertido','ausente','tipo','erro']) {
      const chamadas = []
      const valores = respostas.map(x => modo==='normal' ? x : modo==='invertido' ? !x : modo==='tipo' ? String(x) : undefined)
      const fetchImpl = async (_, init) => {
        chamadas.push(JSON.parse(init.body))
        if (modo==='erro') return {ok:false,status:503}
        const body = curto
          ? {scenes:valores.map((human_visible,i)=>({i:i+1,action:'keep',shot:'',why:'',state:'',human_visible})).reverse()}
          : {cenas:valores.map((human_visible,i)=>({cena:i+1,nomes:[],camera:'same view',human_visible}))}
        return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(body)}}]})}
      }
      const falas = imagens.map(()=> 'Lia spoke about her work.')
      const r = curto
        ? await alignShotsToSpeech({lerPresenca:true,topic:'art',scenes:imagens.map((shot,i)=>({voiceover:falas[i],shot}))},{fetchImpl})
        : await lerQuemAparece2812({modo:'observa',elenco,planos:imagens,falas,roteiro:'art',lerPresenca:true},{fetchImpl})
      assert.equal(chamadas.length,1,modo)
      const req=chamadas[0], schema=req.response_format.json_schema
      assert.equal(schema.strict,true)
      const item=schema.schema.properties[curto?'scenes':'cenas'].items
      assert.ok(item.required.includes('human_visible'))
      assert.equal(item.properties.human_visible.type,'boolean')
      for (const termo of ['human_visible','hand','shadow','crowd','statues','paintings','photos','dolls','object names','owners','animal']) assert.ok(req.messages[0].content.includes(termo),termo)
      if (!curto) assert.equal(r.status,modo==='erro'?'http':'ok')
      if (curto && modo==='erro') assert.equal(r,null)
      const linhas=[], esperado=[], leituras=[]
      for (const [i,imagem] of imagens.entries()) {
        const h=curto?r?.humanos?.[i]:r?.cenas?.[i]?.human_visible
        const certo=typeof valores[i]==='boolean'?valores[i]:undefined
        assert.equal(h,certo,modo)
        const plano=imagem+CLAUSULA_SEM_GENTE
        assert.equal(semContradicao2912(plano,h),certo?imagem:plano,modo)
        assert.equal(semContradicao2912(imagem,h),imagem)
        const prefixo=i+'-'+(i+1)+' s (shot '+(i+1)+', hard cut): '
        linhas.push(prefixo+plano)
        esperado.push(prefixo+(certo?imagem:plano))
        leituras.push({fora:[],gente:false,humano:h})
      }
      assert.equal(blocoFiel2612(linhas.join('\n'),[],'public',false,false,leituras),esperado.join('\n'))
    }
  }
}
await provar(createOfflineLoader(opcoes))
for (const [modulo,de,para] of [
  ['presencaHumana2912','humano === true','false'],
  ['presencaHumana2912','humano === true','humano !== false'],
  ['presencaHumana2912','humano === true','humano === false'],
  ['quemAparece2812',"typeof x.human_visible !== 'boolean'",'false'],
  ['speechImageAlign',"typeof x.human_visible !== 'boolean'",'false'],
]) {
  let mudou=false
  const load=createOfflineLoader({...opcoes,source:(rel,s)=>{
    if (rel!==base+modulo+'.ts') return s
    mudou=s.includes(de)
    return s.replace(de,para)
  }})
  await assert.rejects(provar(load),assert.AssertionError)
  assert.ok(mudou)
}
console.log('Dois leitores, uma chamada por caso, presença, ausência, tipo errado e erro HTTP. Cinco mutantes mortos.')

// O tempo se esgotou. Nenhuma consulta extra, mesmo com o campo novo ligado.
{
  const timers=[], chamadas=[]
  const load=createOfflineLoader({...opcoes,globals:{...opcoes.globals,setTimeout:(fn,ms)=>{timers.push(ms);queueMicrotask(fn)}}})
  const fetchImpl=(_,init)=>new Promise((resolve,reject)=>{
    chamadas.push(init)
    init.signal.addEventListener('abort',()=>reject(Error('prazo')))
  })
  const curta=await load(base+'speechImageAlign.ts').alignShotsToSpeech({lerPresenca:true,topic:'art',
    scenes:[{voiceover:'Lia returns.',shot:imagens[0]}]},{fetchImpl})
  assert.equal(curta,null)
  const longa=await load(base+'quemAparece2812.ts').lerQuemAparece2812({modo:'observa',lerPresenca:true,elenco,
    planos:imagens.slice(0,2),falas:['A','B'],roteiro:'art'},{fetchImpl})
  assert.equal(longa.status,'prazo')
  assert.equal(longa.cenas,null)
  assert.equal(chamadas.length,2)
  assert.deepEqual(timers,[9000,3000])
}

// A rota real. A mesma imagem com e sem a resposta do leitor até scene_fal_inputs.
async function filme(duration, responde, gratis, original) {
  const ref=duration===15?CURTA:NADIA
  const visuais=[imagens[0],imagens[1],...ref.visuais.slice(2)]
  const h={...ref,visuais}
  const contagem=[0,0], pedidos=[]
  // Reproduz a cláusula errada, inclusive quando um estágio posterior já cortaria a frase.
  // Exercita a futura abertura pública também nas contas externas.
  const source=original ?? ((rel,s)=>rel.endsWith('/quemAparece2812.ts')
    ? s.replace('CLIENTE_OMNI_ELENCO_2912: boolean = false','CLIENTE_OMNI_ELENCO_2912: boolean = true')
    : rel.endsWith('/speechImageAlign.ts')
    ? s.replace("'off' = 'internal'", "'off' = 'public'")
    : rel.endsWith('generate-video-cinematic/route.ts')
    ? s.replace('blocoFiel2612(textoDaIdeia2612(p),',
      "blocoFiel2612(textoDaIdeia2612(p).replace(/(hard cut\\): )/g,'$1No people, no human figures and no faces anywhere in this shot. '),")
    : s)
  const {r}=await filmar(h,{...(gratis?{perfil:{}}:{}),source,segundosDaVoz:duration-2,corpo:{duration,look:'photoreal',look_source:'create_film'},diz(t,c){
    if (/You are a cinematographer/.test(t)) return JSON.stringify({descriptions:visuais})
    if (/continuity supervisor/.test(t)) {
      contagem[0]++
      if (c.response_format.json_schema?.name==='align_shots') pedidos.push(c.messages[1].content)
      return JSON.stringify({scenes:visuais.map((_,i)=>({i:i+1,action:'keep',shot:'',why:'',state:'',human_visible:responde?true:undefined}))})
    }
    if (/camera operator/.test(t)) {
      contagem[1]++
      if (c.response_format.json_schema.schema.properties.cenas.items.properties.human_visible) pedidos.push(c.messages[1].content)
      return JSON.stringify({cenas:JSON.parse(c.messages[1].content).cenas.map(({cena})=>({cena,camera:'nobody',nomes:[4,6,7].includes(cena)?['Nadia']:[],human_visible:responde?(cena!==3 && cena!==5):undefined}))})
    }
    return null
  }})
  const inputs=r.evento('cinematic_submission_claim')[0]?.response?.scene_fal_inputs ?? r.json.scene_fal_inputs
  const texto=inputs.map(x=>x.prompt).join('\n')
  if (original) return texto
  assert.deepEqual(contagem,[1,1])
  assert.equal(pedidos.length,1)
  assert.equal(pedidos[0].includes('author_image:'),duration===15)
  for (const marca of imagens.slice(0,2)) {
    assert.ok(pedidos[0].includes(marca))
    const linha=texto.split('\n').find(l=>l.includes('hard cut):') && l.includes(marca))
    assert.ok(linha,marca)
    assert.equal(linha.includes('No people, no human figures'),!responde,linha)
  }
  if (duration===30) assert.match(texto.split('\n').find(l=>l.includes('the dark last row of the bus')),/No people, no human figures/)
  console.log(duration,gratis?'s grátis':'s pago','campo preenchido',responde,'chamadas de alinhamento e elenco',contagem)
  return {contagem}
}
// Cliente como está no arquivo, sem abrir as chaves nem plantar a frase.
const cliente = await filme(30, true, false, (_, s) => s)
assert.equal(resumo(cliente), 'e0a841b5fd76e41f3784bcc0fb3be42fd9ca57ef0db01de0aa8fac90a022ebf6')
if (daMain) assert.equal(cliente, await filme(30, true, false, daMain))
const lanternas = cliente.split('\n').find(l => l.includes(imagens[0]))
assert.ok(lanternas)
assert.ok((lanternas.match(/No people/g) ?? []).length <= 1, lanternas)

for(const [d,gratis] of [[15,true],[15,false],[30,false]]) {
  const antes=await filme(d,false,gratis), depois=await filme(d,true,gratis)
  assert.deepEqual(antes.contagem,depois.contagem)
}

