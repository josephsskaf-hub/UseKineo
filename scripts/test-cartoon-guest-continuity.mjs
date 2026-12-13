import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const file = 'lib/kidsCartoon/kidsCartoon.ts'
const k = createOfflineLoader()(file)
const idea = 'Lumi, a raposinha de capa verde, achou uma chave dourada. Pingo, o coelho branco, indicou a porta azul fechada no tronco. Só então Téo, o gatinho laranja, abriu a porta. Lá dentro brilhavam vaga-lumes.'
for (const duration of [15,35]) {
  for (const coraAllowed of [false,true]) {
    const request = { character:'lumi', duration, language:'pt', idea, ideaId:null }
    const writer = text => k.kidsStoryWriterPrompt({ request:{...request,idea:text},minWords:28,maxWords:40 })
    assert.equal(writer(idea).user, 'Story idea: ' + idea)
    assert.match(writer(idea).system, /Preserve the named animals/)
    assert.doesNotMatch(writer(idea).system, /End with one short friendly question/)
    assert.match(writer('waves at a butterfly').system, /End with one short friendly question/)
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
    assert.equal(k.desenhoInfantilDoPedido({...input,duration:60}).ativo,false)
    const fresh = k.desenhoInfantilDoPedido({...input,texto:'Lumi found a shell.'})
    assert.equal(fresh.personagem.companions,undefined)
  }
}
console.log('PASS · Cartoon 15/35 · internal and external · exact pilot, guest descriptions, scope, safety gates')
