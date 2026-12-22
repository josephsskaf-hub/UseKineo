// Offline checks only. Use synthetic scenes, intercept every submit and keep
// comparison without timing separate from time-aligned coverage.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
globalThis.fetch=()=>{ throw new Error('Network disabled in this test') }
const file='lib/cinematic/shotFidelity.ts'
const header='15-second vertical 9:16 film, 4 shots with hard cuts. The provided image is the first frame of shot 1. No dialogue.'
const body=prompt=>prompt.split('\n').filter(row=>row.includes('hard cut):')).map(row=>row.split(' Story beat (')[0])
const load=createOfflineLoader({evaluationTimeoutMs:25000})
const {aplicarOmni15Nota95_0812:finish}=load('lib/cinematic/omni15Nota95_0812.ts')
const {despacharOmniMultiBloco0612:dispatch}=load('lib/cinematic/omniMultiBlocoDespacho0612.ts')
const {cartoonShotPolicy}=load('lib/cinematic/cartoonShotContinuity.ts')
const {deriveStyleAnchor}=load('lib/cinematic/sceneStyle.ts')
const {promptDaCenaKling4}=load('lib/cinematic/cenaKling4.ts')
const {inspectSceneSequence,inspectFinalShots}=load('lib/cinematic/finalShotAudit.ts')
async function run(seconds,look,opening,lines,visual,protect){
  const story=lines.join(' '), policy=cartoonShotPolicy(story,null,false,[])
  const manualShots=protect==='manual'
  const untrusted=protect==='untrusted'
  const ref=protect==='reference'
  const shared={casaExata:false,manualShots,openingStillOnly:opening&&!ref}
  if(seconds===15){
    const base=opening||ref?header:header.replace(' The provided image is the first frame of shot 1.','')
    const medium=look==='animated3d'?'3D animated':look==='anime'?'Anime':'Photoreal'
    const input=[base,...['0-4','4-8','8-12','12-15'].map((time,i)=>time+' s (shot '+(i+1)+', hard cut): '+medium+' film. '+visual[i])].join('\n')
    const shotSources={groups:[[0],[1],[2],[3]],sections:lines.map(s=>({voiceover:s,pexelsQuery:s,descricao:s}))}
    const options={...shared,look,noVisualReference:!opening&&!ref,falas:lines,plannerShots:untrusted?cartoonShotPolicy(story,'A different script.',false,[]):policy,shotSources,preserveEditorMotion:protect==='edition'}
    const p=finish(input,options)
    return {prompts:[p],rows:body(p),clip:[15],audit:inspectFinalShots(p,lines),detailed:inspectSceneSequence(p,lines)}
  }
  const style=deriveStyleAnchor(story,undefined,look)
  const cenas=lines.map((voiceover,i)=>({voiceover,prompt:promptDaCenaKling4(visual[i],style,i),
    seconds:seconds/lines.length,stillUrl:i===0&&opening?'https://example.invalid/first.png':null}))
  const cartoon=look==='animated3d'?{lead:{sheet:'A fox in a yellow jacket.'},...(protect==='edition'?{editor:{matches:()=>false}}:{})}:undefined
  const sent=[]
  const result=await dispatch({
    ...shared,modo:'public',ehStandard:true,estrelaAtiva:false,segundosAlvo:seconds,aspecto:'9:16',
    palavrasPorSegundo:2.4,cenas,narracaoCompleta:story,cartoon,
    referencias:ref?[{url:'https://example.invalid/approved.png',descricao:'Approved image'}]:undefined,
    confirmsSequence:untrusted?()=>false:policy.confirmsSequence,
    revisarBlocos1112:async({blocos})=>({prompts:blocos.map(b=>b.prompt),narracoes:blocos.map(b=>b.narracaoDoBloco)}),
    submit:async(input,model)=>{sent.push(input.prompt);return{requestId:'offline',model}},
  })
  assert.ok(result?.ok)
  assert.equal(result.narracoes.join(' '),story)
  assert.equal(sent.length,Math.ceil(seconds/15))
  assert.deepEqual([...result.prompts],sent);assert.equal(result.clipSeconds.reduce((s,x)=>s+x,0),seconds)
  return {prompts:sent,rows:sent.flatMap(body),clip:[...result.clipSeconds],audit:result.shotAudit,detailed:result.untimedSceneChecks}
}


const after={run,repair:load(file).repeatedMiddleBeat,summary:load('lib/cinematic/omniMultiBlocoDespacho0612.ts').untimedAuditSummary}
const { explicitTransfer }=load('lib/cinematic/propPlacement.ts')
const cases=[
 ['mug',['The woman holds the red mug.','The woman sets the red mug on the counter.','The woman picks up the red mug from the counter.','The woman carries the red mug.'],2,'The woman picks up the red mug from the floor.'],
 ['two',['The woman holds two red mugs.','The woman sets the red mug on the counter.','The woman picks up the red mug from the counter.','The woman carries the red mug.'],2,'The woman picks up the red mug from the floor.'],
 ['hat',['The man holds the yellow hat.','The man gives the yellow hat to the woman.','The woman wears the yellow hat.','The woman smiles.'],2,'The man wears the yellow hat.'],
 ['ring',['The woman holds the silver ring.','The woman drops the silver ring on the floor.','The woman picks up the silver ring from the floor.','The woman pockets the silver ring.'],2,'The woman picks up the silver ring from the counter.'],
 ['actual',['The woman holds the blue box.','The woman opens the blue box.','The woman carries the blue box.','The woman smiles.'],1,'The woman closes the blue box.']
]
const base=cases[0][1],hat=cases[2][1],wrong=cases[0][3],loose=base.with(2,wrong),confused=hat.with(2,cases[2][3])
let ambiguous=0, checks=0, flagged=0, protectedCount=0
const veto=(frames,words)=>{assert(!after.repair(frames,words),JSON.stringify(frames));ambiguous++}
for (const ambiguousCue of ['The woman does not pick up the red mug from the counter.', 'The woman picks up two red mugs from the counter.', 'The woman picks up a second red mug from the counter.', 'The woman picks up the red mug from the counter and puts it on the table.', 'The woman picks up the red mug from the counter?', 'Does the woman take the red mug?', 'The woman might pick up the red mug from the counter.', 'She picks up the red mug from the counter.', 'The woman picks up the mug from the counter.', 'The man picks up the red mug from the counter.', 'The woman picks up the red cup from the counter.', 'The woman picks up the red mug from the shelf.', 'The boy says: “The woman picks up the red mug from the counter.”','The woman picks up the red mug from the counter. She smiles.', 'The woman picks up the red mug on the counter.', 'The woman puts the red mug from the counter.', '@image1', '','The woman picks up the red mug from the counter.\n', 'The woman picks up the red mug from the counter. '+ 'x'.repeat(256)]){
 veto(loose,base.with(2,ambiguousCue))
 if(ambiguousCue.endsWith('from the shelf.'))assert.equal(after.repair(base.with(2,ambiguousCue),base)?.text,base[2])
 else veto(base.with(2,ambiguousCue),base)
}
for(const cue of ['The man gives the yellow hat to the boy.', 'The boy gives the yellow hat to the woman.', 'The man gives the green hat to the woman.', 'The man gives the yellow hat.', 'The man looks at the woman.', 'The man smiles.','The man gives the yellow hat to her.', 'The man gives the yellow hat to the man.']){
 veto(confused.with(1,cue),hat.with(1,cue))
}
for(const cue of ['The woman gives the yellow hat to the man.', 'The man smiles.', 'The woman still wears two hats.'])veto(confused.with(3,cue),hat.with(3,cue))
for(const cue of ['The woman carries the green mug.', 'The man watches the red mug.', 'The woman smiles.', 'The woman grabs another mug.'])veto(loose.with(3,cue),base.with(3,cue))
for(const cue of ['The woman drops the red mug on the table.','The woman sets the blue mug on the counter.', 'The woman sets the red mug on the floor.', 'The woman carries the red mug.', 'The girl puts the red mug on the counter.'])veto(loose.with(1,cue),base.with(1,cue))
for (const suffix of [' Avoid extra people.', ' (written on the mug)', ' @image1', ' http://example.invalid', ' The woman runs.', ' No people.', ' The man smiles.', ' Do not change the setting.',' Caption: 88',' The woman never does this.','!'])veto(loose.with(2,wrong+suffix),base)
veto(loose.with(1,base[1].replace('counter','chair')),base)
veto(loose.slice(1,3),base.slice(1,3));veto(loose.slice(0,3),base.slice(0,3));veto(loose.slice(2),base)
for(const layer of ['Photoreal','Anime','3D animated','Illustrated']){
 const prefix=layer+' film. Medium shot. ',suffix=' Mouth closed, no speaking.'
 const shots=loose.map(l=>prefix+l+suffix)
 const fix=after.repair(shots,base,()=> 'Medium shot')
 assert.equal(fix?.text,prefix+base[2]+suffix);assert.equal(fix?.index,2)
 protectedCount++
}
for(const [k,verb,synonym] of [[1,'sets','puts'],[1,'sets','places'],[2,'picks up','takes'],[2,'picks up','lifts']]){
 const alt=base.with(k,base[k].replace(verb,synonym))
 for(const look of ['photoreal','anime','animated3d'])for(const pair of [[alt,base],[base,alt]]){
  const {audit}=await after.run(15,look,true,pair[0],pair[1],'manual')
  assert.equal(audit?.checked,4);assert.equal(audit?.mismatched,0);checks++
 }
}
for(const [k,value,field] of [[1,base[1].replace('sets','drops'),'action'],[1,base[1].replace('counter','desk'),'place'],[2,wrong,'place'],[2,wrong.replace('woman','man'),'actor'],[2,base[2].replace('red','green'),'color'],[2,base[2].replace('mug','phone'),'object']]){
 const {detailed}=await after.run(15,'photoreal',true,base,base.with(k,value),'manual')
 assert.equal(detailed[k].evidence,'conflict');assert(detailed[k].differences.includes(field));flagged++
}
const {audit}=await after.run(15,'photoreal',true,hat,hat.with(2,'The woman wears the hat.'),'manual')
assert.equal(audit?.checked,3);assert.equal(audit?.skipped,1)
let out={ambiguous,protectedCount,checks,flagged,unresolved:audit.skipped}

const ring=cases[3][1]
assert(explicitTransfer(hat))
assert(explicitTransfer(ring))
for(const denied of [
 hat.with(3,'The man smiles.'),hat.with(3,'The woman gives the yellow hat to the man.'),
 hat.with(2,'The woman does not wear the yellow hat.'),hat.with(1,'The man might give the yellow hat to the woman.'),
 ring.with(1,'The woman drops the silver ring on the floor?'),ring.with(1,'The woman drops a second silver ring on the floor.'),
 ring.with(2,'The woman picks up the silver ring from the chair.'),ring.with(2,'She picks up the silver ring from the floor.'),
 ring.with(2,'The girl picks up the silver ring from the floor.'),ring.with(3,'The woman pockets the gold ring.'),
])assert.equal(explicitTransfer(denied),false)

for(const d of [15,30,35,45,60]){
 for(const [name,lines,k,bad] of cases){
  if(name==='actual') continue
  const shots=lines.with(k,bad)
  const normal=await run(d,'photoreal',true,lines,shots)
  if(name==='two') {
    assert.ok(normal.rows[k].includes(bad))
    continue
  }
  const clean=await run(d,'photoreal',true,lines,lines)
  assert.deepEqual(normal.prompts,clean.prompts)
  assert.ok(normal.rows[k].includes(lines[k]))
  assert.equal(normal.audit.mismatched,0)
  assert.equal(normal.audit.checked+normal.audit.skipped,4)
  if(d>15){
    const other=after.summary(normal.detailed).comparacao_roteiro_sem_tempo_v1
    assert.equal(other?.aligned,normal.audit.skipped)
    assert.equal(other.conflict,0)
    assert.equal(other.unresolved,0)
    assert.ok(normal.audit.skipped > 0)
  }
  for(const guard of ['manual','reference','untrusted']){
    const locked=await run(d,'photoreal',true,lines,shots,guard)
    assert(locked.rows[k].includes(bad),guard+' changed shot '+name)
    if(d>15 && guard!=='reference')assert.equal(locked.detailed,undefined)
  }
 }
}
console.log('Contact, handoffs and independent scene checks, five durations. Offline checks passed.',out)

const compass=['The diver holds the silver compass.','The diver sets the silver compass on the bench.',
 'The diver picks up the silver compass from the bench.','The diver carries the silver compass.']
// A nearby ambiguous action must veto even an otherwise obvious correction.
// Exercise both the storyboard and its visual interpretation independently.
const complexContacts = [
 "The fox places the brass compass into the owl's talons.",
 'The fox extends the brass compass, but the owl pulls back.',
 'The compass slips into the moss, and an otter picks it up.',
 "The brass compass appears only in the puddle's reflection.",
 'The otter hands the brass compass back to the fox.',
 "The fox swaps the brass compass for the owl's silver key.",
]
for (const line of complexContacts) {
 const wrongColor=compass.with(2,compass[2].replace('silver','gold'))
 for (const i of [0,1,3]) {
   const script=compass.with(i,line)
   assert.equal(explicitTransfer(script),false)
   veto(wrongColor.with(i,line),script)
   veto(wrongColor,script)
   veto(wrongColor.with(i,line),compass)
 }
}
console.log('Six uncertain contact scenarios kept intact in all 54 placements.')
let restoredColors=0, untouched=0
for(const k of [1,2]) {
 const broken=compass.with(k,compass[k].replace('silver','gold'))
 for(const seconds of [15,30,35,45,60])for(const opening of [false,true]){
  const clean=await run(seconds,'photoreal',opening,compass,compass)
  const fixed=await run(seconds,'photoreal',opening,compass,broken)
  assert.ok(fixed.rows[k].includes(compass[k]),'compass '+seconds+'s / '+k+' / opening='+opening)
  assert.deepEqual(fixed.prompts,clean.prompts)
  assert.equal(fixed.audit.mismatched,0)
  restoredColors++
  for(const mode of ['reference','manual','untrusted']){
   const locked=await run(seconds,'photoreal',opening,compass,broken,mode)
   assert(locked.rows[k].includes(broken[k]),mode)
   untouched++
  }
 }
 for(const cue of ['Another diver holds the silver compass.','A reflection in the mirror holds the silver compass.',
   'The diver holds the silver compass in red light.','The diver holds two silver compasses.',
   'The diver holds the gold compass.','The diver moves the silver compass to her other hand.']){
   veto(broken.with(0,cue),compass.with(0,cue))
 }
 veto(broken.with(k,broken[k].replace('bench','desk')),compass)
 veto(broken.with(k,broken[k].replace('diver','woman')),compass)
 veto(broken.with(3,compass[3].replace('silver','gold')),compass)
}
console.log({restoredColors,untouched,ambiguous})
