// Offline, optional test portrait outside the project. No upload or debit.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createOfflineLoader} from './test-support/offline-ts-loader.mjs'
const template=readFileSync('components/kidsCartoon/KidsCartoonTemplate.tsx','utf8')
assert.match(template,/const pairInput = coraAllowed && character === 'cora' && duration === 35 && \([\s\S]*?ref=\{pairFile\}/)
assert.match(template,/moldura\(\{\s*pairInput,/)
assert.match(readFileSync('components/create/CaixaNovaDoCartoon.tsx','utf8'),/\{k\.pairInput\}\s*<p className="cx-custo-linha"/)
const L=createOfflineLoader()
const {checkedPair,pairShot}=L('lib/kidsCartoon/pair1312.ts')
const K=L('lib/kidsCartoon/kidsCartoon.ts')
const dispatch=L('lib/cinematic/omniMultiBlocoDespacho0612.ts').despacharOmniMultiBloco0612
const story='Cora the brown capybara and Mia, a cheerful golden squirrel, spotted a tiny key. Cora turned the key in the old oak. A little door opened onto the sea. Mia spun the striped top and made the waves dance.'
const frame=process.argv[2]?'data:image/jpeg;base64,'+readFileSync(process.argv[2]).toString('base64'):'data:image/jpeg;base64,dGVzdA=='
if(process.argv[2])assert.ok(checkedPair(frame,true,'cora',35,story) === frame)
for(const args of [[frame,false,'cora',35,story],[frame,true,'mia',35,story],[frame,true,'cora',15,story],[frame,true,'cora',35,'Cora and Mia the girl'],[frame+'abc',true,'cora',35,story],['https://example.com',true,'cora',35,story]])assert.ok(checkedPair(...args) === null)
const req={raw:'cora',duration:35,aberto:true,texto:story}
assert.equal(K.desenhoInfantilDoPedido(req).ativo,false)
const p=K.desenhoInfantilDoPedido({...req,coraAllowed:true}).personagem
const cast=K.elencoDoDesenho(p,[{nome:'Mia',tipo:'humano',canonica:'Mia the girl'}])
assert.equal(cast[1].tipo,'animal')
assert.match(cast[1].canonica,/golden squirrel/)
assert.equal(K.kidsCharacter('mia').kind.en,'Girl')
const scenes=story.split('. ').map((line,i)=>({prompt:'3D animated film. '+line,voiceover:line+'.',seconds:9,stillUrl:'https://example.invalid/frame'+i}))
const base={modo:'internal',casaExata:true,ehStandard:true,estrelaAtiva:false,segundosAlvo:35,aspecto:'9:16',cenas:scenes,narracaoCompleta:story}
const sent=[]
const submit=async (input,model)=>{sent.push({input,model});return {requestId:'fixture-'+sent.length,model,submittedAt:'2026-12-13T15:00:00Z'}}
const normal=await dispatch({...base,submit})
assert.equal(normal.ok,true)
assert.ok(sent.every(({input})=>!input.image_urls))
sent.length=0
const res=await dispatch({...base,privatePair:frame,submit})
assert.equal(res.ok,true)
assert.equal(sent.length,3)
assert.deepEqual(res.clipSeconds,normal.clipSeconds)
assert.deepEqual(res.narracoes,normal.narracoes)
assert.ok(!JSON.stringify(res).includes('base64'))
for(const {model,input} of sent){
  assert.match(model,/reference-to-video$/)
  assert.equal(input.image_urls.length,1)
  assert.ok(input.image_urls[0] === frame)
  assert.equal(input.image_url,undefined)
  assert.match(input.prompt,/Cora, larger warm brown capybara/)
  assert.match(input.prompt,/Mia, smaller golden squirrel/)
  assert.match(input.prompt,/shot 1/)
}
let calls=0
const err=await dispatch({...base,privatePair:frame,submit:async()=>{calls++;throw {http:422}}})
assert.equal(err.ok,false)
assert.equal(calls,3)
assert.throws(()=>pairShot({prompt:'x'.repeat(20001)},frame))
console.log('PASS · founder gate, guest identity, unchanged narration and timing, three reference requests, no inline image in receipt, 422 no blind retry')

// This dispatch uses synthetic scenes. No frames or credits are sent to a provider.
assert.ok(sent.every(({input})=>input.prompt.includes('vertical, built into the living tree trunk')))
assert.ok(sent.every(({input})=>input.prompt.includes('SHOT TIMING:')))
assert.equal(sent.filter(({input})=>input.prompt.includes('Final shot of the whole film')).length,1)
assert.ok(sent[2].input.prompt.includes('Final shot of the whole film'))
const {pairContinuity}=L('lib/kidsCartoon/pair1312.ts')
const a='An otter carries a golden key. A moth brushes dry leaves aside.'
const b='She spots a keyhole in the old tree. The otter turns the key.'
const c='A door opens onto a sparkling sea. They build their stage.'
const rule=(before,current,story=[a,b,c].join(' '))=>pairContinuity({story,before,current,last:false})
const start=rule('',a), middle=rule(a,b), end=rule(a+' '+b,c)
for (const r of [start,middle,end]){
  assert.match(r,/ground unbroken/)
  assert.match(r,/One small golden key/)
  assert.match(r,/Stay outdoors/)
}
assert.match(start,/still closed/)
assert.match(middle,/Turn the key once/)
assert.match(end,/already happened/)
assert.doesNotMatch(end,/still closed/)
assert.doesNotMatch(rule('',a,a+' '+b+' She finds a second door.'),/SET:/)
assert.doesNotMatch(rule('',a,a+' The door is a hatch in the ground.'),/SET:/)
assert.doesNotMatch(rule('',a,a+' '+b+' '+c+' They walk inside.'),/Stay outdoors/)
assert.doesNotMatch(rule('',a,a+' '+b+' '+c+' It closed.'),/still closed/)
console.log('PASS · location shared, key sequence, no interior jump, final beat once, no lock on conflicting stories')
