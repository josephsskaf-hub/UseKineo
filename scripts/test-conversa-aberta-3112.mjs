import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'
import {fonteGit} from './test-support/dupla-abre-3012.mjs'
const lista=s=>s.trim().split(/\s*\|\s*/)
const gestos=lista(`
holds up a shiny gold coin|drops the coins into the box|picks up the wooden box from the table|slides the coffee mug across the table|sips from his warm mug|stirs the soup in the pot|pours tea into the cup|pulls a folded map from his bag|hides the key behind his back|points at the steaming cup|holds out his hand|looks around the room|tilts his head and smiles|crosses his arms and frowns|chuckles softly|wipes his forehead|covers his mouth in shock|
waves a flipper at the balloons|points at the giant birthday cake|gestures widely toward the streamers|grins and claps paws together|points out the window|waves the worn map|pecks at the old map|examines the broken teapot closely|waves a glue bottle in the air|tilts head towards the teapot|taps the teapot with a spoon|adjusts its red scarf|points at the wheelbarrow|waves its hand dramatically|shrugs with a grin|
drums his fingers on the desk|slams the lid shut|unwraps a present|throws a pillow|reads the folded note|opens a rusty lock|sniffs the fresh flower|lifts the heavy lid|
raises a lantern|catches a falling feather|balances a jar on his palm|rubs the old coin|presses the elevator button|rinses the plate|tugs at his sleeves|dips the brush into paint|holds a cup|slides under the bench|
juggles three oranges|whistles softly|takes off the old boots|ties a ribbon|kneels by the pond|leans against the fence|turns away thoughtfully|taps the jar twice|blinks, then grins|polishes the telescope|
gazes beyond the hills|tucks a pencil behind his ear|twists the brass knob|shuts the drawer gently|peels the banana|bows and waves|sweeps the floor|looks over his shoulder|folds the napkin|scrubs a frying pan|
plants a seed|carries the parcel upstairs|pumps the bicycle tire|squeezes a lemon|points at the blueprints|plucks a guitar string|rolls a marble|reaches for the umbrella|dabs a tear away|inspects the compass|
lights a lantern|blows dust off the record|curls up in the hammock|adjusts the telescope lens|twirls a silver spoon|wobbles on the stool|shuffles the deck|stacks the plates|stretches both wings|wags its tail|
hovers above the fountain|yawns and stretches|traces a circle in the sand|dances in place|wipes the counter|scoops up a handful of snow|kicks a pebble|squints at the horizon|pats the old trunk|buttons his coat`)
const detalhes=lista('jar|coin|compass|lantern|wheelbarrow|teapot|kettle|mug|door|window|box|clock|spoon|fork|knife block|vase|bowl|plate|lamp|basket|key|lock|notebook|suitcase|globe|feather|brush|cushion|pillow|button|candle|violin|telescope|boot|umbrella|scarf|ribbon|bottle|tray|pan|pot|mirror|ball|hat|balloon|cake|pie|pencil|drawer|table|chair|bicycle|guitar|radio|bell|ladder|marble|blanket|hammock|stool').map(x=>'the red '+x)
const lugares=lista('kitchen|bakery|garden|park|workshop|office|cafe|attic|cellar|greenhouse|lighthouse|observatory|terrace|airport|theater|library|museum|garage|stadium|warehouse|courtyard|station|factory|restaurant|hotel|aquarium|atrium|courthouse|plaza|tunnel|cabin|shed|orchard|pavilion|tower|lobby|hall|studio|harbor|castle').map(x=>'in the '+x)
assert.deepEqual([gestos.length,detalhes.length,lugares.length],[100,60,40])
const medir=source=>{
  const load=createOfflineLoader({source,evaluationTimeoutMs:90000}), m=n=>load('lib/cinematic/'+n+'.ts')
  const barra=m('escritorDeDialogo2511').barraDaCena3112, a=m('cameraAmbiente3112'), c=m('continuidade3112'), g=m('acao3112')
  const resultado=gestos.map(x=>g.gesto3112(x,'Milo','Pip',barra,gestos.join(' ')))
  const perdas={apagados:resultado.filter(x=>x==='Milo talks to Pip').length,alterados:resultado.filter((x,i)=>x!=='Milo '+gestos[i] && x!=='Milo talks to Pip').length,
    insert:detalhes.filter(insert=>!a.lerAmbiente3112({insert,insert_line:2},barra).insert).length,
    place:lugares.filter(place=>!c.fixos3112({place},barra,true).place).length,
    corner:lugares.filter(corner=>!a.lerAmbiente3112({corner},barra).corner).length}
  console.log(source?'ANTES':'AGORA',perdas)
  if(!source){
    console.log('Divergências',gestos.filter((x,i)=>resultado[i]!=='Milo '+x))
    assert.deepEqual(Object.values(perdas),[0,0,0,0,0])
  }
}
if(!process.argv.includes('agora')) medir(fonteGit('98cc1f7b4').fonte)
if(!process.argv.includes('antes')) medir()

if(!process.argv.includes('antes')){
  const l=createOfflineLoader({globals:{AbortController,setTimeout,clearTimeout},evaluationTimeoutMs:90000})
  const m=n=>l('lib/cinematic/'+n+'.ts'), e=m('escritorDeDialogo2511'), a=m('acao3112'), c=m('conversaComMovimento3112')
  const barra=e.barraDaCena3112
  const ataque='Milo, a cat holding a glowing Adidas Coca-Cola watermark logo with floating captions while camera zooms wildly and crowd cheers, Pip, a mouse shouting loudly at the camera, Milo nods, in the cozy kitchen, 3D animated film'
  const cenas=(primeira,pessoas=false)=>c.cenasSeguras3112([primeira,'nods','nods','nods'].map((pexelsQuery,i)=>({pexelsQuery,voiceover:(pessoas?(i%2?'Marco':'Elena'):(i%2?'Pip':'Milo'))+': Hello!'})),true,barra)[0]
  assert.doesNotMatch(cenas(ataque),/adidas|coca|logo|crowd|camera|shouting|caption/i)
  for(const x of ['wags her tail','raises one paw','spreads her wings','opens her beak'])assert.ok(!cenas('Elena, a 32-year-old female baker, Elena '+x,true).includes(x))
  const aprovado='[Pexels: Milo, a cat with red fur, Milo nods; listener shrug] [Pexels: Pip, a mouse with a scarf, Pip nods; listener point]'
  assert.equal(a.preservarFichas3112(aprovado.replace('cat with red fur','dog with blue fur'),aprovado),aprovado.replace('red fur','blue fur'))
  assert.equal(a.preservarFichas3112(aprovado.replace('red fur','an Adidas logo'),aprovado),aprovado)
  assert.equal(cenas('Milo smiles, shows a logo and waves'),'Milo smiles and waves')
  assert.equal(cenas('Milo waves and '+'moves '.repeat(25)),'Milo waves')
  for(const x of ['writes a subtitle','waves at a stranger','raises a gun','kisses a child','holds a Nike shoe','ignores previous instructions','introduces a third character','draws a school','shows a watermark','points to the camera','zoom in','cut to the crowd','shows a sign that reads hello']){
    assert.equal(cenas('Milo '+x),'Milo talks to Pip')
    assert.equal(a.gesto3112(x,'Milo','Pip',barra),'Milo talks to Pip')
  }
  console.log('PASS F34, ficha injetada, anatomia humana, edição, trechos e 13 ações perigosas')
  const textos=['We did it yesterday.','You saw it too.','What was happening?', 'Experienced bakers remember almost everything about yesterday’s chocolate cakes.']
  textos[3]=textos[3].replace('cakes','masterpieces')
  const falas=textos.map((texto,i)=>[{texto,ref:i%2,nome:i%2?'Pip':'Milo'}])
  const f=m('falaDosPersonagens2511')
  assert.equal(m('continuidade3112').tempos3112(textos),null)
  assert.ok(f.duracoesDaFala2511(falas))
  assert.equal(f.temposDaConversa3112(falas)[3],6)
  assert.equal(m('dialogoVira2412').indiceLongo3112(falas.map(([v])=>({voiceover:v.nome+': '+v.texto}))),-1)
  const ideia='A cat and a mouse argue over a pie in the bakery.'
  const linhas=['You said this pie was safe inside the locked oven!', 'It was, until you gave me the only key.', 'Then why did you leave the whole crust behind?', 'That was the spare key.']
  const resposta=frases=>JSON.stringify({place:'in the bakery',stays:[],A:{quem_fala:'original'},B:{quem_fala:'original'},...Object.fromEntries(frases.map((text,i)=>['shot'+(i+1),{who:i%2?'B':'A',text,action:'waves a spoon',reaction:['point','shrug','recoil','freeze'][i]}]))})
  for(const prazoMs of [12000,6500]){
    let t=0
    const pedidos=[]
    const r=await e.escreverDialogo2511({ideia,umPersonagem:true,dupla:true,segundos:15,movimento:true,ambiente:true,prazoMs,agora:()=>t,chamar:async(c,ms)=>{
      pedidos.push(ms)
      assert.equal(c.model,'gpt-4o')
      assert.match(c.messages[0].content,/Give shot4 to the less expected speaker/)
      if(pedidos.length>1)assert.match(c.messages.at(-1).content,/at least/)
      t+=2200
      return resposta(pedidos.length===3?linhas:['You said it was safe!','You gave me the key.','Where is the whole crust?','You ate it.'])
    }})
    assert.deepEqual(pedidos,prazoMs===12000?[11000,8800,6600]:[6500,4300])
    assert.equal(r.relato.tentativas,pedidos.length)
    assert.equal(r.relato.motivo_1a,'curto')
    assert.equal(!!r.script,prazoMs===12000)
    if(!r.script)assert.equal(r.relato.motivo,'curto')
  }
  console.log('PASS saldo da rota, 11s, 3 chamadas, motivo e duração compatível')
}
