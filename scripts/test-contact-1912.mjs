// Synthetic payloads only. Never submit a job or require credentials.
import assert from 'node:assert/strict'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({evaluationTimeoutMs: 20000})
const {aplicarOmni15Nota95_0812: stage} = load('lib/cinematic/omni15Nota95_0812.ts')
const {montarBlocosOmni0612: plan} = load('lib/cinematic/omniMultiBloco0612.ts')
const {ancoraDaHistoria: anchor} = load('lib/kidsCartoon/kidsCartoon.ts')
const {actionFraming,matchMovement} = load('lib/cinematic/actionFraming.ts')
const {doorRevealDirection: reveal} = load('lib/cinematic/omni15Continuity.ts')
const tail = ', no readable text, letters, numbers, labels or signage anywhere in the frame. Mouth closed, no speaking.'
const walk = ['The fox runs past a tree','The fox runs through a field']
const open = 'The dragon opens the blue door with a golden key'
const script = 'O dragão abre a porta azul com uma chave dourada.'
const raw = (shot, header) => [header,'0-5 s (shot 1, hard cut): '+shot+tail,
  '5-10 s (shot 2, hard cut): A yellow butterfly emerges.'+tail,
  '10-15 s (shot 3, hard cut): The butterfly rests.'+tail].join('\n')
function direct(shot=open,line=script,ctx={},header='15-second vertical film.') {
  const input = raw(shot,header)
  const prompt = stage(input,{look:'animated3d',casaExata:false,falas:[line,'Lá dentro brilha uma luz.','Uma borboleta voa pela porta.'],...ctx})
  assert.deepEqual(prompt.match(/^\d+-\d+ s \(shot .*?\):/gm),input.match(/^\d+-\d+ s \(shot .*?\):/gm))
  assert.equal(prompt.split(tail).length,4)
  return prompt.split('\n')[0]
}
let tests=0, failures=0
function check(name,fn){
  tests++
  try { fn() } catch(err) { failures++; console.error('FAIL',name,err.message.slice(0,140)) }
}
check('key tip before turn',()=>assert.match(direct(),/Shot 1: .*keyhole.*turn/i))
check('no handle cue',()=>assert.doesNotMatch(direct(),/handle moves|already underway/))
check('no early reveal',()=>assert.doesNotMatch(reveal(['She opened the door. Inside she found a key.']),/key/i))
check('nobody opens',()=>assert.equal(reveal(['Nadie abre la puerta. Dentro hay luz.']),''))
check('no handoff',()=>assert.doesNotMatch(reveal(['The fox found a key. The rabbit opened the door. Inside was a lamp.']),/handoff|handle|turn/))
check('movement suffix',()=>assert.match(matchMovement(walk.map(s=>s+tail),'A raposa corre.'),/match screen direction/))
check('framing suffix',()=>assert.equal(actionFraming('The rabbit turns a key'+tail),'Close-up'))
check('anchor verb',()=>assert.equal(anchor('The dragon turns the key.').objeto,'key'))
check('anchor determiner',()=>assert.equal(anchor('The fox grabs his ball.').objeto,'ball'))
check('preserve colour',()=>assert.equal(anchor('The fox grabs the ball. His red ball glows.').objeto,'red ball'))
check('preserve adjectives',()=>assert.equal(anchor('A striped colorful mitten.').objeto,'striped colorful mitten'))
const {contactDirection: cue} = load('lib/cinematic/propContact.ts')
for (const phrase of [script,'El dragón abre la puerta azul con la llave.',open,'Abre la puertita con la llave.']) {
  for (const look of ['animated3d','anime','photoreal']) for (const casaExata of [true,false]) {
    check('key '+look+' '+phrase,()=>{
      const header=direct(open,phrase,{look,casaExata},'15-second vertical film. The provided image is the first frame of shot 1.')
      assert.match(header,/Shot 1: Align .*keyhole/)
      assert.equal(header.split('keyhole').length,2)
    })
  }
}
check('guard',()=>assert.match(cue('Natural animal anatomy, no human limbs, no human characters. '+open+tail,script,1),/keyhole/))
check('seated',()=>assert.match(cue('The fox turns the key in the lock.','A raposa gira a chave na fechadura.',1),/seated/))
check('no reinsertion',()=>assert.doesNotMatch(cue('The fox turns the key in the lock.',script,1),/keyhole/))
check('manual',()=>assert.doesNotMatch(direct(open,script,{manualShots:true}),/keyhole/))
check('no story match',()=>assert.doesNotMatch(direct(open,script,{falas:[script]}),/keyhole/))
check('original lens',()=>assert.equal(actionFraming('POV. The fox turns a key'+tail),null))
check('real negation',()=>assert.equal(matchMovement([walk[0]+' but never stops'+tail,walk[1]+tail],'A fox.'),''))
check('turn',()=>assert.equal(matchMovement(walk.map(s=>s+tail),'The fox turns around.'),''))
check('press',()=>assert.match(cue('The fox presses a red button.','Ela aperta o botão vermelho.',2),/^Shot 2: Show the press/))
check('pick up',()=>assert.match(cue('The fox picks up the ball.','Recoge la pelota.',3),/^Shot 3: Show contact before lifting/))
check('same action',()=>assert.match(cue(open,'Ela acha a chave e abre a porta.',1),/If using the key/))
for(const [shot,line] of [
  [open,'The fox finds a key and opens a book. The wind opens the door.'],
  ['The fox finds a key and opens a book. The wind opens the door.',script],
  [open,'Ela acha a chave e abre o livro. O vento abre a porta.'],
  ['The wizard lifts the box with magic.','O mago levanta a caixa.'],
  ['The wizard lifts the box.','O mago levanta a caixa com magia.'],
  ['A crane lifts a box.','Levanta la caja.'],
  ['The fox lifts the coin.','Levanta la moneda con un imán.'],
  ['The fox presses a button remotely.','Aperta o botão.'],
  ['The fox picks up a ball.','Ninguém pega a bola.'],
  ['Nobody lifts the box.','Ele pega a caixa.'],
  ['The fox picks up a box.','A caixa levita e ele pega a caixa.'],
  ['The fox lifts a coin.','Pega a bola.'],['The fox presses the switch.','Aperta o botão.'],
  ['The fox lifts a paw beside the ball.','Levanta a bola.'],['The fox turns the key over in her paw.','Gira a chave.'],
  [open,'No usa la llave. Abre la puerta.'],[open,'The fox looks at the key. The wind opens the door.'],
  [open,'A chave ficou no chão. Ela abriu a porta.'],[open,'Ela tenta abrir a porta com a chave.'],
  [open,'Antes de abrir la puerta con la llave, el dragón bosteza.'],[open,'Ele não abre a porta com a chave.'],
  [open,'He opens the door with his paw, then plays with a key.'],[open,'She opens the blue door. Inside she plays with a key.'],
  [open,'He opens the door with a key in his pocket.'],[open,'He almost opens the door with the key.'],
  [open,'She opens the door with a key card.'],[open,'Abre a porta com a chave de fenda.'],
  [open,'She opens the door with a key but it stays shut.'],
  [open,'He opens the door with the key and walks through the green door.'],
  ['The fox never opens the door with a key.',script],['The key glitters.',script],
  [open,'A chave brilhava na mesa.'],['The fox turns the key into a bird.','She turns the key into a bird.'],
]) check('abstain '+line,()=>assert.equal(cue(shot+tail,line,2),''))
for (const segundosAlvo of [30,35,45,60]) for (const aspecto of ['9:16','16:9']) for (const cartoon of [true,false]) {
  const vis=['The fox looks up.',open+'.','A moth flies away.','The fox rests.','A tree sways.','The sun rises.']
  const lines=['A raposa olha para cima.',script,'A mariposa voa.','Ela descansa.','Uma árvore balança.','O sol nasce.']
  const args={segundosAlvo,aspecto,modo:'public',...(cartoon?{cartoon:{}}:{}),narracaoCompleta:lines.join(' '),
    cenas:vis.map((prompt,i)=>({prompt,voiceover:lines[i],seconds:segundosAlvo/vis.length}))}
  check('long '+[segundosAlvo,aspecto,cartoon],()=>{
    const blocks=plan(args).blocos
    assert.equal(blocks.reduce((n,b)=>n+b.duration,0),segundosAlvo)
    const uses=blocks.flatMap(b=>b.planosCurtos).filter(p=>p.cenaIndice===1)
    assert.ok(uses.length)
    let cues=0
    for (const b of blocks) {
      assert.ok(b.input.prompt.length<=20000)
      for (const m of b.input.prompt.split('\n')[0].matchAll(/Shot (\d+): Align the tip/g)) {
        assert.equal(b.planosCurtos[Number(m[1])-1].cenaIndice,1)
        cues++
      }
    }
    assert.equal(cues,uses.length===1 ? 1 : 0)
    for (const override of [{manualShots:true},{narracaoCompleta:'Other story.'}]) {
      for(const b of plan({...args,...override}).blocos) assert.doesNotMatch(b.input.prompt,/Align the tip/)
    }
  })
}
console.log({tests,failures})
if(failures) process.exitCode=1
