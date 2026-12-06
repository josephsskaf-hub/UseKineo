import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const baseDir='lib/ads/cena/'
const policy=baseDir+'produtoSemEtiqueta.ts'
const lock='export const STUDIO_ADS_ETIQUETA_0612 = false'
const product='https://fixture.invalid/product.png'
const presenter='https://fixture.invalid/actor.png'
const chosen='https://fixture.invalid/approved-still.png'
function run(on,mutation) {
  let mutated=false
  const load=createOfflineLoader({source:(file,raw)=>{
    let text=raw
    if(file===policy && on){assert.ok(text.includes(lock));text=text.replace(lock,lock.replace('false','true'))}
    if(file===mutation?.file){assert.ok(text.includes(mutation.before),'alvo');text=text.replace(mutation.before,mutation.after);mutated=true}
    return text
  }})
  const video=load(baseDir+'escolhaVideo.ts')
  const still=load(baseDir+'adapters.ts')
  const shots=load(baseDir+'escolhaShots.ts')
  const out=[]
  for(const brand of ['','ACME • Original 25']) {
    const prompt=brand?'Keep the product marked '+brand+'.':'Use the plain cutlery organizer.'
    const photo=still.cenaKeyframeRequest({productUrl:product,actorUrl:presenter,prompt,attempt:2})
    assert.deepEqual(Array.from(photo.input.image_urls),[product,presenter])
    assert.ok(photo.input.prompt.includes(prompt),'identidade de entrada')
    if(on){assert.match(photo.input.prompt,/Keep existing logos and lettering exactly/,'marca genuína');assert.match(photo.input.prompt,/no new sticker, paper label, printed tag or lettering/,'superfície da foto')}
    out.push(photo)
  }
  for(const [sample,talk] of [[true,false],[false,false],[false,true]]) {
    const copy=['Olhe: ACME.','Printed tag & label.','Pronto!']
    const shotPrompts=shots.escolhaShotPrompts('other','product',talk?copy:undefined,'en')
    const plan={voice_mode:talk?'talking':'narrated',input:{foto:product,language:'en',voice_mode:talk?'talking':'narrated'},
      videoPrompt:'Use the exact organizer.',segmentPrompts:['One','Two'],escolha:{marker:'KINEO-ADS-ESCOLHA-2310',shotPrompts,...(sample?{sample:'KINEO-AMOSTRA-ANUNCIO-2410'}:{})}}
    const [request]=video.escolhaVideoRequests(plan,talk?'kling3':'kling4',chosen), multi=request.input.multi_prompt
    assert.equal(request.input.start_image_url,chosen)
    if(!talk) assert.equal(request.input.resolution,'720p')
    assert.equal(JSON.stringify(multi.map(x=>Number(x.duration))),JSON.stringify(sample?[3,3,2]:[5,5,5]))
    for(const [i,{prompt}] of multi.entries()) {
      assert.ok(Array.from(prompt).length<=512,'limite do fornecedor')
      if(on && !talk){assert.match(prompt,/Keep original marks/,'marca no vídeo');assert.match(prompt,/no new sticker, paper label, printed tag or lettering/,'proteção em cada tomada');assert.match(prompt,/WIDE|MEDIUM|CLOSE/i,'ação da tomada')}
      if(talk)assert.ok(prompt.includes(copy[i]),'fala literal')
    }
    out.push(request)
  }
  if(mutation)assert.ok(mutated)
  return createHash('sha256').update(JSON.stringify(out)).digest('hex')
}
const expected='9b6badf29655bda6ebc08e0b2cbbb288941e33c28ac63efaec995c1dade8b41f'
assert.equal(run(false),expected,'paridade dos pedidos completos com a base 0982cde96')
run(true)
for(const mutation of [
 {file:baseDir+'adapters.ts',before:'productSurfaceStill(`Reference image',after:'(`Reference image',reason:'marca genuína'},
 {file:baseDir+'escolhaVideo.ts',before:'productSurfaceShot(prompt, escolhaShotPromptFit)',after:"index === 2 ? prompt : productSurfaceShot(prompt, escolhaShotPromptFit)",reason:'marca no vídeo'},
 {file:policy,before:'Keep existing logos and lettering exactly.',after:'Remove existing lettering.',reason:'marca genuína'},
 {file:policy,before:'Blank areas stay plain: no new sticker, paper label, printed tag or lettering.',after:'Add a sticker.',reason:'proteção em cada tomada'},
]) assert.throws(()=>run(true,mutation),new RegExp(mutation.reason))
console.log('PASS · paridade OFF · foto e três tomadas · etiqueta real e produto liso · fala · 8 e 15 s · 4 mutantes')

