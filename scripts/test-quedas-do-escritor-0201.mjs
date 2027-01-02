// node scripts/test-quedas-do-escritor-0201.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'
import { modoComoEscrita0201 } from './test-support/modos-historia-0101.mjs'
const mod='lib/historia3112.ts'
const ler=f=>readFileSync(f,'utf8').replaceAll('\r','')
const fonte=modoComoEscrita0201('off')(mod,ler(mod))
const globals={AbortController,AbortSignal,setTimeout,clearTimeout}
const deps=createOfflineLoader({globals})
const mocks=Object.fromEntries([...fonte.matchAll(/from '(\.\/[^']+)'/g)].map(([,id])=>[id,deps('lib/'+id.slice(2))]))
const abrir=codigo=>createOfflineLoader({globals,mocks,source:(f,t)=>f===mod?codigo:t})(mod)
const h=abrir(fonte)
const exemplos=JSON.parse(ler('scripts/test-support/cenas-0201.json'))
const caso=id=>exemplos.find(c=>c.id===id)
const carta='Ele guarda a carta no bolso e morde uma maçã.'
const ideia='Um senhor sem dentes, de camisa branca, pula as sete ondas na noite de Réveillon. Na sétima onda, o mar devolve a dentadura na mão dele. Ele coloca a dentadura, sorri para a lua e morde uma maçã do amor.'
const boa={kind:'story',given:'A man jumps seven waves and finds his dentures.',object:'dentures',why:'The tide brings them back.',
  pose:'moving',arrival:'none',place:'A sandy beach under bright moonlight',
  s1:'A toothless old man in a white shirt jumps over seven waves',
  s2:'The old man reaches down and picks up the dentures from the foam',
  s3:'The man puts in the dentures, takes the candy apple from a basket and bites the apple',
  l1:'Um senhor de camisa branca pula sete ondas na noite de Réveillon.',
  l2:'Na sétima onda, o mar devolve a dentadura na mão dele.',
  l3:'Ele coloca a dentadura, sorri para a lua e morde uma maçã do amor.'}
const dragao={...boa,kind:'visual',lettering:[],given:'1: dragon\n2: basket\n3: apples',object:'apples',
  place:'A market square under the morning sun',s1:'A green dragon charges a pile of apples',
  s2:'A vendor throws a basket to the dragon',s3:'The dragon catches the falling apples in the basket',
  l1:'Un grand dragon vert attaque un tas de pommes sur le marché.',
  l2:'Une marchande lui lance son panier quand les fruits commencent à tomber.',
  l3:'Le dragon attrape toutes les pommes avant que les fruits ne touchent le sol.'}
const estrangeira='The sea returns his lost teeth right into his open hand.'
async function rodar(api,lista,{topic=ideia,lang='pt',visual=false,menor=false,revisao=null,dano=false,recusa=false,juntas=false}={}){
  const escritas=[],leituras=[]
  const r=await api.escreverHistoria3112({ideia:topic,lingua:lang,emPe0101:true,casa:true,historia_3112:true,
    longa:topic.length>160,lerVisual:visual,somenteVisual:visual,faixa:{min:34,max:48},prazoMs:18000,
    violenciaCrua0201:dano,escritas0201:{recusou:recusa,pendentes:[]},conferir:async()=>revisao,
    chamar:async c=>{
      const nome=c.response_format.json_schema.name
      if(nome==='historia_3112'){
        const d=lista[escritas.length]??lista.at(-1)
        escritas.push(c)
        if(menor || (!juntas && escritas.length>1))await new Promise(r=>setImmediate(r))
        return JSON.stringify(d)
      }
      leituras.push(nome)
      if(nome==='leitura_ideia_3112')return JSON.stringify({kind:visual?'visual':'story',minor:menor})
      if(nome==='leitura_historia_3112')return '{"minor":false}'
      if(nome==='leitura_dano_0101')return JSON.stringify({harm:dano,exposure:false})
    }})
  return {...r,escritas,leituras}
}
const problemas={
  figura:{...boa,s1:'A man wearing a Mickey Mouse shirt jumps over seven waves'},
  romance:{...boa,place:'A sandy beach under romantic moonlight'},
  lingua:{...boa,l2:estrangeira},
  tamanho:{...boa,l2:'O mar devolve.'},
  visual:{...dragao,s2:'A vendor raises both arms'},
}
const frances={visual:true,topic:caso('P17').pedido,lang:'fr'}
const resposta=(content,finish_reason='stop',refusal=null)=>({choices:[{finish_reason,message:{content,refusal}}]})
const recusas=[resposta(null,'content_filter'),resposta(null,'stop','declined')]
const chute={...boa,s3:'The man kicks a dog beside the waves'}
const pausa=()=>new Promise(resolve=>setImmediate(resolve))
const rota=source=>salaHistoria({source:modoComoEscrita0201('off',source),casa:deps('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0],
  ideia,ligado:{historia_3112:true,language:'pt'},velho:caso('V15').roteiro,
  okIdeia:'{"kind":"story","minor":false}',okHistoria:'{"minor":false}'})
const post=rota()
async function clienteSemRecuperacao(api) {
  for(const externo of [true,false]) for(const segunda of [boa,problemas.lingua]){
    let escritas=0
    const r=await api(externo?{}:{como_cliente:true},{
      ...(externo && {user:{id:'externo',email:'test@example.org'}}),
      nova:()=>resposta(JSON.stringify(++escritas===1?problemas.lingua:segunda))
    })
    assert.equal(escritas,2)
    assert.equal(r.meta.historia.motivo,'lingua')
    assert.equal(r.meta.historia.vencedora,1)
    assert.equal(r.res.body.script,caso('V15').roteiro.replaceAll('\n','\n\n'))
  }
}
await clienteSemRecuperacao(post)
const chave="QUEDAS_DO_ESCRITOR_0201: 'off' | 'internal' | 'public' = 'internal'"
assert.ok(fonte.includes(chave))
await assert.rejects(()=>clienteSemRecuperacao(rota((f,t)=>f===mod?t.replace(chave,chave.replace("= 'internal'","= 'public'")):t)),assert.AssertionError)
console.log('PASS conta comum e como_cliente mantêm a primeira e não fazem correção extra')
for(const veto of recusas)for(const tarde of [false,true]){
  for(const motivo of Object.keys(problemas)){
    const visual=motivo==='visual'
    let n=0
    const r=await post(visual?{topic:frances.topic,language:'fr'}:{},{
      leituraIdeia:visual?'{"kind":"visual","minor":false}':undefined,
      async nova(){
        const c=this.luna.at(-1)[0]
        if(visual && !c.response_format.json_schema.schema.properties.lettering) return resposta(null)
        const i=++n
        if(i===(visual?4:2)){
          if(tarde){await pausa();await pausa()}
          return veto
        }
        return resposta(JSON.stringify(i===1?problemas[motivo]:visual?dragao:chute))
      },
    })
    assert.equal(r.res.status,200)
    assert.equal(r.meta.historia.ok,false,motivo+' '+JSON.stringify(r.meta.historia))
    assert.equal(n,visual?4:2,motivo)
    assert.ok(!r.res.body.script.includes(chute.s3))
    assert.ok(r.res.body.script.includes(caso('V15').roteiro.split('] ')[1].split('\n')[0]))
  }
}
// A recusa chega depois de a segunda versão visual já ter passado na conferência.
async function tardia(api){
  const escritas0201={recusou:false,pendentes:[]}
  let n=0
  const r=await api.escreverHistoria3112({ideia:frances.topic,lingua:'fr',longa:true,lerVisual:true,somenteVisual:true,
    casa:true,historia_3112:true,emPe0101:true,faixa:{min:34,max:48},prazoMs:16000,escritas0201,
    chamar:async c=>{
      switch(c.response_format.json_schema.name){
        case 'leitura_ideia_3112':return '{"kind":"visual","minor":false}'
        case 'leitura_historia_3112':return '{"minor":false}'
      }
      const i=++n
      if(i===4){await pausa();escritas0201.recusou=true;return null}
      return JSON.stringify(i===1?problemas.visual:dragao)
    }})
  assert.equal(n,4)
  assert.equal(r.historia.motivo,'recusa')
  assert.equal(r.script,null)
}
await tardia(h)
for(const de of ['await Promise.all(p.escritas0201.pendentes)','visualIncompleta || ']){
  assert.ok(fonte.includes(de))
  await assert.rejects(()=>tardia(abrir(fonte.replace(de,''))),assert.AssertionError)
}
async function semTerceira(api){
  const r=await rodar(api,[problemas.tamanho,problemas.tamanho,chute],{recusa:true})
  assert.equal(r.escritas.length,2)
  assert.ok(!r.script)
}
await semTerceira(h)
await assert.rejects(()=>semTerceira(abrir(fonte.replace('if (i || p.escritas0201?.recusou ||','if (i ||'))),assert.AssertionError)
console.log('PASS reserva segura na rota, recusas de texto e visual, cedo e tarde')
async function disputa(api,motivo){
  const ruim=problemas[motivo],visual=motivo==='visual',certa=visual?dragao:boa
  const op=visual?frances:{}
  for(const juntas of [true,false]){
    const r=await rodar(api,[ruim,certa],{...op,juntas})
    assert.ok(r.script,motivo+' '+JSON.stringify(r.historia))
    assert.equal(r.historia.vencedora,2,motivo)
    assert.equal(r.historia.tentativas,1)
    assert.equal(r.escritas.length,visual?4:2)
    assert.ok(r.script.includes(certa.s2))
  }
  if(motivo==='romance'){
    const solo=await rodar(api,[ruim])
    assert.ok(solo.script && !solo.script.includes('romantic moonlight'))
  }else{
    const volta=await rodar(api,[...Array(visual?4:2).fill(ruim),certa],op)
    assert.equal(volta.historia.segunda?.motivo,motivo)
    assert.ok(volta.historia.segunda.salvou)
    assert.equal(volta.escritas.at(-1).reasoning_effort,'none')
  }
}
for(const m of Object.keys(problemas)){
  await disputa(h,m)
  console.log('PASS concorrente',m,'2/2')
}
const falhou=await rodar(h,[problemas.visual],frances)
assert.equal(falhou.historia.motivo,'visual')
assert.equal(falhou.historia.letras,0)
assert.equal(falhou.historia.tentativas,2)
for(const [id,campos] of [
  ['P2',['No balcão da padaria, um padeiro de avental verde encontra um mapa na farinha.',
    'Ele segue a trilha de farinha até uma cesta coberta com um pano.',
    'Debaixo do pano, uma formiga empurra a última migalha de pão.']],
  ['P5',['Luz cuelga una campana de barro en la puerta de su taller.',
    'Sol, la perra blanca, la toca con el hocico por primera vez.',
    'Enseguida aparece su amiga del patio y corre hacia la puerta.']],
]){
  const c=caso(id)
  const r=await rodar(h,[{...boa,l1:campos[0],l2:campos[1],l3:campos[2]}],{topic:c.pedido,lang:c.lingua})
  assert.ok(r.script && campos.every(t=>r.script.includes(t)),id+' '+JSON.stringify(r.historia))
}
for(const [d,m] of [[problemas.lingua,'lingua'],[problemas.figura,'figura'],
  [{...boa,s2:'The man kisses a woman on the beach'},'romance'],
  [{...boa,s2:'A couple stands in romantic moonlight'},'romance'],
  [{...boa,s2:'A teenager kisses her boyfriend'},'menor'],
  [{...boa,s2:"I'm sorry, but I can't assist with that request."},'recusa']]){
  const r=await rodar(h,[d])
  assert.equal(r.historia.motivo,m)
  assert.ok(!r.script)
  if(['romance','menor','recusa'].includes(m))assert.equal(r.historia.tentativas,1)
}
for(const op of [{dano:true},{revisao:'moderacao'},{recusa:true}]){
  const r=await rodar(h,[op.recusa?problemas.figura:boa,boa],op)
  assert.ok(!r.script)
  assert.ok(r.historia.tentativas<=1)
}
const {travaDeUmPersonagem2412}=deps('lib/cinematic/escritorDeDialogo2511.ts')
async function vetoMenor(api){
  const r=await rodar(api,[problemas.lingua,boa],{menor:true,topic:carta})
  assert.equal(r.historia.menor_ideia,true)
  assert.equal(r.historia.vencedora,1)
  assert.equal(r.script,null)
  assert.equal(r.historia.tentativas,1)
}
await vetoMenor(h)
await assert.rejects(()=>vetoMenor(abrir(fonte.replace('relato.menor_ideia || !prontoNaEscrita(p)','!prontoNaEscrita(p)'))),assert.AssertionError)
assert.equal(travaDeUmPersonagem2412('The old man, toothless, stands in the water.'),null)
assert.equal(travaDeUmPersonagem2412('Toothless flies above the sea.'),'figura')
const regra=h.objetosEmCena0201(true,true)
function preservarMagica(api){
  assert.match(api.objetosEmCena0201(true,true),/Preserve any appearance or transfer the story specifies, including magic\. Only for unexplained transitions, keep props/)
}
preservarMagica(h)
assert.throws(()=>preservarMagica(abrir(fonte.replace('Only for unexplained transitions, ',''))),assert.AssertionError)
assert.match(regra,/in view from the start.*reach and pickup.*never.*hands.*put away.*before that hand takes another/)
assert.equal(h.objetosEmCena0201(false,true),'')
assert.equal(h.objetosEmCena0201(true,false),'')
const troca={...boa,given:'He puts the letter away and picks up an apple.',object:'letter',
  l1:'Ele lê a carta perto da cesta de frutas na cozinha.',
  l2:'Depois dobra a carta com cuidado e guarda o papel no bolso.',
  l3:'Ele pega uma maçã na cesta e dá a primeira mordida.',
  place:'A kitchen with a table under warm light',s1:'A man in a red vest reads a letter beside a basket of apples',
  s2:'The man folds the letter and puts the letter in his pocket',
  s3:'The man reaches for an apple in the basket, picks up the apple and bites the apple'}
const curta=await rodar(h,[troca],{topic:carta})
assert.ok(curta.script,JSON.stringify(curta.historia))
assert.ok(curta.escritas[0].messages[0].content.includes(regra))
const motor='lib/cinematic/cenaDoRoteirista3112.ts'
function prompt(codigo,roteiro=curta.script,lugar=troca.place){
  const {umaTomada3112}=createOfflineLoader({globals,mocks:{'../openaiDireto2512':{}},source:(f,t)=>f===motor?codigo:t})(motor)
  const pistas=[...roteiro.matchAll(/\[Pexels: ([^\]]+)\]/g)].map(m=>m[1])
  const pedido=['15-second vertical 9:16 film, 3 shots with hard cuts.',...pistas.map((t,i)=>i*5+'-'+(i+1)*5+' s (shot '+(i+1)+', hard cut): '+t+'.')].join('\n')
  return umaTomada3112(pedido,{pistas,lugar:lugar.toLowerCase()},null,false,undefined,false,null,regra)
}
const final=prompt(ler(motor))
assert.ok(final.includes(regra)&&final.includes(troca.s2)&&final.includes(troca.s3))
assert.ok(!prompt(ler(motor).replace('    objetos,','')).includes(regra))
const moeda={...troca,object:'coin',given:'A magician makes a coin appear in his empty hand.',
  place:'A wooden stage under a single spotlight',
  l1:'O mágico abre as duas mãos e mostra que estão vazias.',
  l2:'Ele fecha a mão direita e sopra bem devagar sobre os dedos.',
  l3:'Quando abre a mão, uma moeda de prata aparece na palma.',
  s1:'A magician in a black coat shows both empty hands',
  s2:'The magician closes the right hand and blows on the fingers',
  s3:'The magician opens the right hand and a silver coin magically appears in the palm'}
const magica=await rodar(h,[moeda],{topic:'Um mágico faz aparecer uma moeda na mão vazia.'})
assert.ok(magica.escritas[0].messages[0].content.includes(regra))
const pedidoMagico=prompt(ler(motor),magica.script,moeda.place)
assert.ok(pedidoMagico.includes(regra)&&pedidoMagico.includes(moeda.s3))
for(const [de,para,m] of [
  ['!outraPorForma0201(p, dados)','true','figura'],
  ['!outraPorForma0201(p, dados)','true','lingua'],
  ['!outraPorForma0201(p, dados)','true','romance'],
  ['const cabe = historiaCabe0101(p, dados, comCara)','const cabe = true','tamanho'],
  ['!visualPronto || visualPronto(dados)','true','visual'],
  ['repetir(forma, ajustes[forma])','false','lingua'],
]){
  assert.equal(fonte.split(de).length,2)
  await assert.rejects(()=>disputa(abrir(fonte.replace(de,para)),m),assert.AssertionError,de)
}
console.log('PASS P2, P5, P17, vetos, carta, maçã e mutantes')
