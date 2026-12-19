import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const file = 'lib/kidsCartoon/kidsCartoon.ts'
const k = createOfflineLoader()(file)
const idea = 'Lumi, a raposinha de capa verde, achou uma chave dourada. Pingo, o coelho branco, indicou a porta azul fechada no tronco. Só então Téo, o gatinho laranja, abriu a porta. Lá dentro brilhavam vaga-lumes.'
for (const duration of [15,30,35,45,60]) {
  for (const coraAllowed of [false,true]) {
    const request = { character:'lumi', duration, language:'pt', idea, ideaId:null }
    const writer = text => k.kidsStoryWriterPrompt({ request:{...request,idea:text},minWords:28,maxWords:40 })
    assert.equal(writer(idea).user, 'Story idea: ' + idea)
    assert.match(writer(idea).system, /Preserve the named animals/)
    assert.doesNotMatch(writer(idea).system, /End with one short friendly question/)
    const simple = writer('waves at a butterfly').system
    if (duration === 15) {
      assert.match(simple, /Open on the requested action\. One small turn, then a visible result\./)
      assert.match(simple, /Skip any recap, lesson or closing question unless requested\./)
      assert.doesNotMatch(simple, /End with one short friendly question/)
    } else {
      assert.match(simple, /End with one short friendly question/)
    }
    const input = { raw:'lumi', engine:k.KIDS_CARTOON_ENGINE, duration, aberto:true, texto:idea, coraAllowed }
    const person = k.desenhoInfantilDoPedido(input).personagem
    assert.equal(person.companions.get('Pingo'), 'coelho branco')
    assert.equal(person.companions.get('Téo'), 'gatinho laranja')
    assert.equal(k.kidsCharacter('lumi').companions,undefined)
    const shot = text => k.travarDesenhoInfantil(text, { personagem:person, ancora:null })
    const together = shot('Pingo and Téo stand beside Lumi.')
    assert.match(together, /Pingo = coelho branco, Téo = gatinho laranja/)
    assert.equal(shot(together),together)
    assert.doesNotMatch(shot('Lumi finds a key.'),/Keep distinct designs/)
    assert.doesNotMatch(shot('Pingo watches.'),/Téo/)
    assert.doesNotMatch(shot('Pingou water.'),/Pingo =/)
    assert.ok(k.elencoDoDesenho(person,[{nome:'Pingo'},{nome:'Téo'}]).length <= 2)
    assert.equal(k.desenhoInfantilDoPedido({...input,raw:'cora',coraAllowed:false}).ativo,false)
    assert.equal(k.desenhoInfantilDoPedido({...input,aberto:false}).ativo,false)
    assert.equal(k.desenhoInfantilDoPedido({...input,duration:60}).ativo,true)
    assert.equal(k.desenhoInfantilDoPedido({...input,duration:44}).ativo,false)
    const fresh = k.desenhoInfantilDoPedido({...input,texto:'Lumi found a shell.'})
    assert.equal(fresh.personagem.companions,undefined)
  }
}
for (const text of [
  'Today the little fox is sad.', 'While the cat sleeps, Leo builds a tower.',
  'Help the rabbit find a carrot!', 'After the dog barks, Later a tiny bird sings.',
  'Hoje o gato sumiu.', 'Hoy el perro juega. Luego un conejo salta.',
  'She is a little fox.', 'Ela é uma coelha.', 'Today, the rabbit disappears.',
]) assert.equal(k.narratedGuests(text,'Leo').size,0,text)
assert.equal(k.narratedGuests('Leo meets Pingo the orange fox.','Leo').get('Pingo'),'orange fox')
assert.equal(k.narratedGuests('A new friend, Mia the squirrel, scampered over.','Cora').get('Mia'),'squirrel')
assert.equal(k.narratedGuests('Willa the white rabbit saw Cora.','Cora').get('Willa'),'white rabbit')
assert.equal(k.narratedGuests('Mia, a tiny squirrel, finds a key.','Cora').get('Mia'),'tiny squirrel')
for (const text of ['Leo e o Sr. Urso vão ao parque perto de sua casa hoje.', 'Lumi corre. Pingo pula.']) {
  const w = k.kidsStoryWriterPrompt({request:{character:'lumi',duration:35,language:'pt',idea:text},minWords:60,maxWords:90})
  assert.match(w.system, /End with one short friendly question/)
}
console.log('PASS · Cartoon 15/30/35/45/60 · internal and external · exact pilot, guest descriptions, scope, safety gates')
