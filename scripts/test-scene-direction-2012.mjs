// Unit and dispatch tests, synthetic inputs only. Real adapter, no network.
// No customer prompts, grades or billed requests.
import { strict as assert } from 'node:assert'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader({evaluationTimeoutMs:25000})
const {directSceneSequence} = load('lib/cinematic/propContinuity.ts')
const {inspectSceneSequence, inspectFinalShots} = load('lib/cinematic/finalShotAudit.ts')
const {referenciasDaCena: select} = load('lib/cinematic/herancaPersonagem0612.ts')
const {aplicarOmni15Nota95_0812: finish} = load('lib/cinematic/omni15Nota95_0812.ts')
const {despacharOmniMultiBloco0612: dispatch} = load('lib/cinematic/omniMultiBlocoDespacho0612.ts')
const {cartoonShotPolicy} = load('lib/cinematic/cartoonShotContinuity.ts')
const {deriveStyleAnchor} = load('lib/cinematic/sceneStyle.ts')
const {promptDaCenaKling4} = load('lib/cinematic/cenaKling4.ts')
const names = ['Preta','Guilhermina','Amora']
const coats = [
  'a dog with black fur; appearance anchors: brown eyes, green collar',
  'a dog with brown fur; appearance anchors: green eyes, red collar',
  'a dog with white fur; appearance anchors: black ears, pink collar',
]
const cast = names.map((nome,i)=>({nome, tipo:'animal',nucleo:nome,protagonista:i===0,canonica:nome+', '+coats[i]}))
const photos = names.map((nome,i)=>({nome,url:'https://example.invalid/approved-'+i+'.jpg'}))
const snapshot = {characters:cast,characterReferences:photos,sourceGenerationId:'original',
  approvedStills:[{url:'https://example.invalid/bad-final-frame.jpg'}],portraitUrl:'https://example.invalid/anonymous.jpg'}
const source = {origemVideoId:'aaaa1111-1111-1111-1111-111111111111',donoVideoUserId:'owner',solicitanteUserId:'owner',snapshot}
const scene = {nomes:['Amora','Preta'],revisaoAprovada:'original',editada:false}
const initial = JSON.stringify(source)
for (const order of [[2],[2,0],[1,2],[0,1],[1],[0],[2,1]]) {
  const memory = select(source,{...scene,nomes:order.map(i=>names[i])})
  assert.equal(memory.status,'planejado')
  for (const [k,i] of order.entries()) {
    const ref = memory.referencias[k]
    assert.equal(ref.url,photos[i].url)
    assert.equal(ref.descricao,cast[i].canonica)
    assert.equal(ref.ehAnimal,true)
  }
}
assert.equal(select(source,{...scene,nomes:names}).status,'limite')
for (const change of [{editada:true},{revisaoAprovada:'other'},{nomes:['Amora','amora']},{nomes:['Mia']},{nomes:[]}])
  assert.equal(select(source,{...scene,...change}).status,'revisar')
for (const change of [
  {characters:[...cast,cast[0]]},{characters:cast.slice(1)},{characterReferences:[]},
  {characterReferences:[...photos,{nome:names[0],url:photos[2].url}]},
  {characterReferences:[...photos,{nome:'Mia',url:photos[2].url}]},
  {characterReferences:[...photos,{nome:names[0],url:'https://example.invalid/other.jpg'}]},
  {sourceGenerationId:'next-episode'},
]) assert.equal(select({...source,snapshot:{...snapshot,...change}},scene).status,'revisar')
assert.equal(select({...source,solicitanteUserId:'other'},scene).status,'revisar')
assert.equal(JSON.stringify(source),initial)
console.log('PASS 7 named reference orders and 14 stop cases')

const header = '15-second vertical 9:16 film, 4 shots with hard cuts. The provided image is the first frame of shot 1. No dialogue.'
const actions = ['Preta holds the red key.','Guilhermina holds the blue ball.','Amora lifts the yellow book.','Preta opens the green box.']
const cards = cast.map(c=>'Identity: '+c.canonica+'. ')
const parts = actions.map((line,i)=>(cards[i]??'')+line)
const raw = [header,...['0-4','4-8','8-12','12-15'].map((time,i)=>time+' s (shot '+(i+1)+', hard cut): 3D animated film. '+parts[i])].join('\n')
const sections = actions.map(s=>({voiceover:s,pexelsQuery:s,descricao:s}))
const ctx = {look:'animated3d',casaExata:false,manualShots:false,openingStillOnly:true,noVisualReference:false,
  falas:actions,plannerShots:cartoonShotPolicy(actions.join(' '),null,false,[]),shotSources:{groups:[[0],[1],[2],[3]],sections}}
const output = finish(raw,ctx)
assert.equal(inspectSceneSequence(raw,actions)[3].evidence,'unresolved')
assert.ok(output.includes(cards[0]+actions[3]),'restore original dog on return')
assert.equal(inspectSceneSequence(output,actions)[3].evidence,'aligned')
assert.equal(inspectFinalShots(output,actions).checked,4)
assert.ok(inspectSceneSequence(output.replace(cards[0]+actions[3],cards[2]+actions[3]),actions)[3].differences.includes('actor'))
for (const extra of ['Final shot: she closes it.', 'Mouth closed, no speaking. Another dog lifts the ball.',
  'Story beat (voice-over added later): "She opens it." She closes it.']) {
  const altered = output.replace(actions[3],actions[3]+' '+extra)
  assert.equal(inspectSceneSequence(altered,actions)[3].evidence,'unresolved')
}
for (const change of [{manualShots:true},{preserveEditorMotion:true},{openingStillOnly:false},
  {plannerShots:cartoonShotPolicy(actions.join(' '),'A new ending.',false,[])},
  {shotSources:{...ctx.shotSources,groups:[[1],[0],[2],[3]]}}]) {
  assert.equal(finish(raw,{...ctx,...change}),finish(raw,{...ctx,...change,shotSources:undefined}))
}
for (const last of [cards[2]+actions[3],cards[0].replace('black fur','red fur')+actions[3],actions[3].replace('Preta','Amora'),
    actions[3].replace('Preta','She'),'Maybe '+actions[3]]) {
  assert.equal(directSceneSequence([...parts.slice(0,3),last],actions,null),undefined)
}
console.log('PASS 15s three dogs, previously unseen prop, untrusted text, edits and invalid returns')
for (const words of [
  ['Preta segura a chave vermelha.','Guilhermina segura a bola azul.','Amora levanta o livro amarelo.','Preta abre a caixa verde.'],
  ['Preta sostiene la llave roja.','Guilhermina sostiene la pelota azul.','Amora levanta el libro amarillo.','Preta abre la caja verde.'],
]) {
  const visuals = words.map((line,i)=>(cards[i]??'')+line)
  assert.equal(directSceneSequence(visuals,words,null)[3],cards[0]+words[3])
  const args = {...ctx,falas:words,plannerShots:cartoonShotPolicy(words.join(' '),null,false,[]),
    shotSources:{...ctx.shotSources,sections:words.map(s=>({voiceover:s,pexelsQuery:s,descricao:s}))}}
  const actual = finish(actions.reduce((r,line,i)=>r.replace(line,words[i]),raw),args)
  assert.ok(actual.includes(cards[0]+words[3]))
}
for (const line of ['Preta hands the key to Amora.','Preta never opens the box.',
  'Preta changes her collar.','Preta entrega a chave para Amora.','Preta no abre la caja.']) {
  assert.equal(directSceneSequence([...parts.slice(0,3),line],[...actions.slice(0,3),line],null),undefined)
}
console.log('PASS 15s PT/ES returns, 5 excluded transfers, negations and wardrobe changes')

async function film(seconds,cenas,options={}) {
  const original=cenas.map(c=>c.voiceover).join(' ')
  const sent=[]
  const result=await dispatch({
    modo:'public',casaExata:false,ehStandard:true,estrelaAtiva:false,segundosAlvo:seconds,aspecto:'9:16',
    palavrasPorSegundo:2.4,manualShots:false,openingStillOnly:true,cenas,narracaoCompleta:original,
    confirmsSequence:cartoonShotPolicy(original,null,false,[]).confirmsSequence,
    ...options,submit:async(input,model)=>{sent.push(input.prompt);return{requestId:'offline',model}},
  })
  assert.ok(result.ok)
  assert.equal(result.narracoes.join(' '),original)
  assert.equal(sent.length,Math.ceil(seconds/15))
  assert.deepEqual([...result.prompts],sent)
  return {result,all:sent.join('\n')}
}
for (const seconds of [30,35,45,60]) {
  const indexes=seconds===35||seconds===45 ? [0,1,3]:[0,1,2,3]
  const shots=indexes.map(i=>({voiceover:actions[i],prompt:parts[i],seconds:seconds/indexes.length}))
  for (const cartoon of [undefined,{lead:{sheet:cast[0].canonica}}]) {
    const {all}=await film(seconds,shots,{cartoon,revisarBlocos1112:async({blocos})=>({
      prompts:blocos.map(b=>b.prompt.replaceAll(cards[0].trim(),cards[2].trim())),
      narracoes:blocos.map(b=>b.narracaoDoBloco)})})
    assert.ok(all.includes(actions[3]+' '+cards[0].trim()),'rebind dog across blocks '+seconds+' '+!!cartoon)
    assert.ok(all.includes(actions[0]+' '+cards[0].trim()),'preserve the first card too')
    assert.doesNotMatch(all,/Match the returning subject to shot/)
    for(const opts of [{manualShots:true},{confirmsSequence:()=>false},
      {referencias:[{url:photos[1].url,descricao:cast[1].canonica}]}]) {
      const kept=await film(seconds,shots,{cartoon,...opts})
      assert.ok(!kept.all.includes(actions[3]+' '+cards[0].trim()))
    }
  }
}
console.log('PASS 8 Film/Cartoon returns across blocks, 24 protected controls')

for (const seconds of [30,35,45,60]) {
  const start='The girl opens the blue box.'
  const middle='The boy holds the red key.'
  const changed='The girl closes the blue box.'
  const lines=[start,middle,'The woman lifts the yellow ball.','The man holds the green hat.'].slice(0,Math.ceil(seconds/15))
  const shots = lines.map(voiceover=>({voiceover,prompt:voiceover,seconds:seconds/lines.length}))
  const revise={revisarBlocos1112:async({blocos})=>({
    prompts:blocos.map(b=>b.prompt.replace(start,changed).replace(middle,'Medium shot. '+middle)),
    narracoes:blocos.map(b=>b.narracaoDoBloco),
  })}
  const {all,result}=await film(seconds,shots,revise)
  assert.ok(all.includes(start) && !all.includes(changed) && all.includes('Medium shot. '+middle))
  assert.equal(result.shotAudit.mismatched,0)
  const unbound=await film(seconds,shots,{...revise,confirmsSequence:()=>false})
  assert.ok(unbound.all.includes(changed))
}
console.log('PASS 4 local reviewer reversals corrected, camera preserved, 4 unconfirmed left alone')

const counts = {defects:0,timed:0,untimed:0,controls:0}
for (const seconds of [30,35,45,60]) for (const look of ['photoreal','animated3d','anime']) {
  for(const reverse of [false,true]){
    const right='The girl opens the red box.', wrong='The girl closes the red box.'
    const lines=['The sun shines on the grass.','The girl waits in the garden.',right,'The girl smiles.']
    const style=deriveStyleAnchor(lines.join(' '),undefined,look)
    const cenas=lines.map((voiceover,i)=>({voiceover,prompt:promptDaCenaKling4(i===2&&reverse?wrong:voiceover,style,i),
      seconds:seconds/4,stillUrl:i===0||i===2?'https://example.invalid/frame'+i+'.png':null}))
    const options={cartoon:look==='animated3d'?{lead:{sheet:'A girl in a yellow jacket.'}}:undefined,
      revisarBlocos1112:async({blocos})=>({prompts:blocos.map(b=>b.prompt),narracoes:blocos.map(b=>b.narracaoDoBloco)})}
    const {result,all}=await film(seconds,cenas,options)
    assert.ok(all.includes(reverse?wrong:right))
    const extra=result.untimedSceneChecks??[]
    const conflicts=extra.filter(s=>s.evidence==='conflict')
    const timed=result.shotAudit.mismatched
    assert.equal(timed+conflicts.length,Number(reverse),'reversed '+seconds+' '+look)
    assert.doesNotMatch(JSON.stringify(extra),/girl|box|http|garden/)
    if (reverse) {
      counts.defects++
      counts.timed+=timed
      counts.untimed+=conflicts.length
      if (conflicts.length) {
        const [err]=conflicts
        assert.equal(err.index,2)
        assert.ok(err.differences.includes('action'))
        assert.ok(err.start>0 && err.start<err.end && err.end<=seconds)
        for (const o of [{manualShots:true},{confirmsSequence:()=>false},{confirmsSequence:undefined}]) {
          const kept=await film(seconds,cenas,{...options,...o})
          assert.equal(kept.result.untimedSceneChecks,undefined)
        }
      }
    } else counts.controls++
  }
}
assert.ok(counts.untimed>0)
console.log('PASS separated temporal and scene diagnostics',counts)

// A literal duplicate in the middle must not erase a confirmed transfer.
// Count only the visual body, never the words embedded in the narration.
const {repeatedMiddleBeat} = load('lib/cinematic/shotFidelity.ts')
const key = ['The girl holds the red key.','The girl gives the red key to the boy.','The boy carries the red key.']
const entries = [key,
  ['The fox holds the blue ball.','The fox lifts the blue ball.','The fox carries the blue ball.'],
  ['The girl holds the red box.','The girl opens the red box.','The girl carries the red box.']]
const copy = (seq,source=0)=>[seq[0],seq[source],...seq.slice(2)]
for (const script of [
  key,
  ['A menina segura a chave vermelha.','A menina entrega a chave vermelha ao menino.','O menino carrega a chave vermelha.'],
  ['La niña sostiene la llave roja.','La niña entrega la llave roja al niño.','El niño lleva la llave roja.'],
]) {
  for (const source of [0,2]) assert.equal(repeatedMiddleBeat(copy(key,source),script).text,key[1])
}
for (const [visual,script] of [
  [key,key], [copy(key),copy(key)], [copy(key),[key[0],key[1].replace('the boy','a boy'),key[2]]],
  [copy(key),[key[0],key[1].replace('gives','never gives'),key[2]]],
  [copy(key),[key[0],key[1].replace('The girl','She'),key[2]]],
  [copy(key),[key[0],key[1].replace('red','blue'),key[2]]],
  [copy(key),[key[0],key[1].replace('boy','fox'),key[2]]],
  [copy(key),[key[0],key[1].replace('key','ball'),key[2]]],
  [copy(key),[key[0],key[1].replace('.','?'),key[2]]],
  [[key[0],key[0]+' @Image2',key[2]],key], [[key[0],key[0]+' She smiles.',key[2]],key],
  [[key[0],key[0],key[0]],key], [[key[0],key[0].replace('holds','lifts'),key[2]],key],
  [[...copy(key),key[2]],[...key,key[2]]],
  [[key[0],key[0].replace('girl','woman'),key[2]],key],
]) assert.equal(repeatedMiddleBeat(visual,script),undefined)

let middleChecks=0, protectedCuts=0
for (const seconds of [15,30,35,45,60]) for (const look of ['photoreal','animated3d','anime']) {
  for (const opening of [false,true]) for (const trio of entries) {
    const lines=[...trio,'The boy smiles.'], visual=copy(lines), story=lines.join(' ')
    const policy=cartoonShotPolicy(story,null,false,[])
    const body=s=>s.split('\n').filter(line=>line.includes('hard cut):')).map(row=>row.split(' Story beat (')[0])
    let rows
    if (seconds===15) {
      const base=opening ? header : header.replace(' The provided image is the first frame of shot 1.','')
      const medium=look==='animated3d'?'3D animated':look==='anime'?'Anime':'Photoreal'
      const input=[base,...['0-4','4-8','8-12','12-15'].map((time,i)=>time+' s (shot '+(i+1)+', hard cut): '+medium+' film. '+visual[i])].join('\n')
      const shotSources={groups:[[0],[1],[2],[3]],sections:lines.map(s=>({voiceover:s,pexelsQuery:s,descricao:s}))}
      const options={...ctx,look,openingStillOnly:opening,noVisualReference:!opening,falas:lines,plannerShots:policy,shotSources}
      rows=body(finish(input,options))
      if (trio===key) for (const opt of [{manualShots:true},{preserveEditorMotion:true},
        {plannerShots:cartoonShotPolicy(story,'A different title.',false,[])},{shotSources:undefined},
        {shotSources:{...shotSources,groups:[[1],[0],[2],[3]]}},
        {shotSources:{...shotSources,groups:[[0,1],[],[2],[3]]}},
        {shotSources:{...shotSources,sections:shotSources.sections.map((s,i)=>i===1?{...s,descricao:'Only a shadow.'}:s)}},
        {openingStillOnly:false,noVisualReference:false}]) {
        assert.ok(body(finish(input,{...options,...opt}))[1].includes(trio[0]))
        protectedCuts++
      }
    } else {
      const style=deriveStyleAnchor(story,undefined,look)
      const scenes=lines.map((voiceover,i)=>({voiceover,prompt:promptDaCenaKling4(visual[i],style,i),
        seconds:seconds/4,stillUrl:i===0&&opening?'https://example.invalid/first.png':null}))
      const cartoon=look==='animated3d'?{lead:{sheet:'A girl in a yellow jacket.'}}:undefined
      // Even a later reviewer trying to repeat the opening must preserve the gesture.
      const {all,result}=await film(seconds,scenes,{cartoon,revisarBlocos1112:async({blocos})=>({
        prompts:blocos.map(b=>b.prompt.replace(trio[1],trio[0])),narracoes:blocos.map(b=>b.narracaoDoBloco)})})
      rows=body(all)
      assert.equal(result.clipSeconds.reduce((a,b)=>a+b,0),seconds)
      if (trio===key) for (const opt of [{manualShots:true},{confirmsSequence:()=>false},
        {referencias:[{url:photos[0].url,descricao:'Approved image'}]},
        {cenas:scenes.map((s,i)=>i===1?{...s,stillUrl:'https://example.invalid/second.png'}:s)}]) {
        const kept=await film(seconds,scenes,{cartoon,...opt})
        assert.ok(!body(kept.all).some(s=>s.includes(trio[1])))
        protectedCuts++
      }
    }
    assert.ok(rows[0].includes(lines[0]) && rows[1].includes(lines[1]) && rows[2].includes(lines[2]))
    assert.equal(rows.filter(s=>s.includes(lines[1])).length,1)
    middleChecks++
  }
}
console.log('PASS confirmed middle action, protected shots and 21 direct checks', {middleChecks,protectedCuts})
