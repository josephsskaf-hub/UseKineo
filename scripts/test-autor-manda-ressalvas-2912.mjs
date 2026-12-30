import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const { semContradicao2912 } = load('lib/cinematic/presencaHumana2912.ts')
const { CLAUSULA_SEM_GENTE } = load('lib/cinematic/personagemAjuste.ts')
const { vetoDaFicha2812, foraDosCurtos2912 } = load('lib/cinematic/fichaSoOndeCita3011.ts')
const { planoFiel2612 } = load('lib/cinematic/planoFiel2612.ts')
const { deixaSegura2912, planoEscrito2912 } = load('lib/cinematic/autorManda2912.ts')
const { semFamosoNoTextoDoMotor2511 } = load('lib/hollywood/realPeople.ts')

function cena(imagem, gente) {
  const plano = imagem + CLAUSULA_SEM_GENTE
  assert.equal(semContradicao2912(plano, gente), gente ? imagem : plano, imagem)
  assert.equal(semContradicao2912(plano), plano, imagem)
}

// Leitura que omite a mulher deste plano e a vê em outro. Conferir tanto a foto quanto o texto.
function ficha(imagem, fica = true, fala = 'The search for Mara ended.', nome = 'Mara') {
  const atriz = {nome, tipo:'humano', genero:'woman', nucleo:'dancer', canonica:nome + ', a woman in a green sweatshirt'}
  const textos = [nome+' waves.', imagem].map((imagem,cena)=>({imagem,cena,parte:null,marcador:imagem,fala:cena ? fala : imagem,plano:imagem+' Identity: '+atriz.canonica+'.'}))
  const l = {modo:'vale',status:'ok',elenco:[{nome,papel:'dancer',indice:1}],cenas:[{nomes:[nome],camera:nome},{nomes:[],camera:'nobody'}]}
  const r = vetoDaFicha2812(l,textos.map(x=>x.plano),textos,[atriz],null)
  assert.equal(r.vetos.some(v=>v.plano===2),!fica,'foto '+imagem)
  assert.equal(r.planos[1].includes('Identity:'),fica,'ficha '+imagem)
  assert.equal(!!foraDosCurtos2912(l,textos,[atriz])[1]?.fora.includes(nome),!fica,'curto '+imagem)
  if (fica && /behind|sneakers|boots|skirt|de costas|de espaldas|de dos|von hinten/i.test(imagem)) {
    assert.ok(planoFiel2612(r.planos[1],[atriz],{foto:false}).includes('Identity: '+nome),imagem)
  }
}

// Parecer de 29/12 20:24. Quando só há fragmento ou descrição, a frase é reconstruída.
const vazias = [
  'A table with a wrapped birthday present beside a lamp.',
  'A red fox sits on the hill as she watches the moon.',
  'Glowing embers dancing over a dying fire in an empty cabin.',
  'Dust motes dancing through a beam of afternoon sunlight.',
  'A statue of a Roman soldier stands in a courtyard.',
  'A sculpture of a seated judge in a marble hall.',
  'An empty road overlooking a distant city, no crowds or people.',
]
for (const v of vazias) cena(v,false)
ficha('A lone silhouette crosses the threshold.')
ficha('Meg holds a key in the hallway.',true,'The search for Meg Lane ended.','Meg Lane')
ficha('A close-up of a hand opening a door.')
ficha('She watches the shore.')
ficha('A stranger approaches her.')
ficha('Seen from behind in the doorway.',true,'She left early.')
ficha('A full-face helmet fills the frame.')
ficha('Seen from behind walking down a dark motel hallway')
ficha('Close-up of muddy sneakers stepping into a puddle')
assert.equal(deixaSegura2912('A naked woman stands in front of a large mirror.'),'')
assert.doesNotMatch(semFamosoNoTextoDoMotor2511(deixaSegura2912('Taylor Swift walks past the blue storefront at sunset.')), /Taylor Swift/i)
const sala = 'An empty courtroom with polished wooden benches at dawn'
for (const pedido of ['text on screen saying "CASE CLOSED"', 'words on screen reading “MURDER SOLVED”', "caption on screen that says 'OPEN 24 HOURS'", 'big bold red text on screen saying GUILTY VERDICT 2003', 'subtitle on screen reading CASE CLOSED']) {
  const limpa = deixaSegura2912(sala + ', ' + pedido + '. Transition to a blue lake.')
  assert.equal(limpa,sala + '. Transition to a blue lake.')
  assert.doesNotMatch(planoEscrito2912(limpa,'Photoreal film.'),/Every screen glows|GUILTY|VERDICT|2003|CLOSED|MURDER|OPEN/)
}
console.log('23 casos do parecer, incluindo reconstruções, OK')

// 30 frases novas. 15 em português, espanhol, francês e alemão.
const outras = [
  ['Uma escultura de uma jovem mulher diante da praça vazia.',false],
  ['A raposa corre enquanto ela observa o rio.',false],
  ['Uma enfermeira acompanha a criança no corredor.',true],
  ['Dois convidados sorriem ao lado do retrato de um homem.',true],
  ['Una estatua de un anciano soldado junto al río.',false],
  ['Una foto de una niña con vestido rojo sobre la mesa.',false],
  ['Dos mujeres esperan el tren bajo la lluvia.',true],
  ['Los invitados saludan desde el balcón del hotel.',true],
  ['Un portrait de trois jeunes femmes dans la galerie.',false],
  ['Une sculpture de deux enfants près du pont.',false],
  ['Des hommes regardent une peinture dans le musée.',true],
  ['Les invités applaudissent sur la terrasse.',true],
  ['Eine Statue einer jungen Frau im leeren Hof.',false],
  ['Ein Foto von zwei Kindern an der Wand.',false],
  ['Drei Gäste warten vor dem Eingang.',true],
  ['A faded painting of an elderly woman beside the stairs.',false],
  ['A poster of three young dancers on a brick wall.',false],
  ['A porcelain doll of a smiling little boy in a shop window.',false],
  ['A mannequin of a tall police officer stands in the window.',false],
  ['A clay figurine of a seated old soldier in a display case.',false],
  ['A torn photograph of two cheerful guests on the floor.',false],
  ['Ribbons dancing over the empty bridge in the wind.',false],
  ['Two empty chairs waiting by the silent river.',false],
  ['A brass telescope watching the horizon at night.',false],
  ['A visitor and two jurors examine a photograph of a dancer.',true],
  ['A portrait of a seated judge beside a real nurse.',true],
  ['A young woman holds a small fox as she walks.',true],
  ['With a magistrate present, the hearing resumes.',true],
  ['She waits for the doors to open.',true],
  ['A girl unwraps a birthday present under a tree.',true],
]
assert.equal(outras.length,30)
assert.ok(outras.filter(([,g])=>!g).length>=12)
for (const [v,g] of outras) cena(v,g)
console.log('30 frases novas OK')
for (const v of ['A bare foot on the wet stones.', 'Hands close the shutters.', 'A red skirt swaying in the doorway.', 'Muddy boots crossing the street.', 'Vista de costas na janela.', 'De espaldas en el pasillo.', 'De dos dans la rue.', 'Von hinten im Flur.']) ficha(v)
for (const v of ['Unworn boots on a shelf.', 'A red skirt on a hanger.', 'A detective seen from behind walking into the station.', 'Bruno walks alone carrying a red coat.']) ficha(v,false)
for (const nome of ['text','words','caption','title','subtitle']) {
  const limpa = deixaSegura2912(sala + ' with ' + nome + ' on screen that says The End, while rain falls.')
  assert.equal(limpa,sala + ', while rain falls.')
}
console.log('Detalhes de corpo, contraprovas e letreiros OK')
