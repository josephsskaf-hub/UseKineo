// Planos, adaptadores e reservas reais, sem envio.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { filmar } from './test-support/filme-com-ficha-2712.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const arquivo = 'lib/kling4QuatroPlanos.ts'
const autor = 'lib/cinematic/cenaDoRoteirista3112.ts'
const load = createOfflineLoader()
const base = new Map([arquivo, autor, 'app/api/generate-video-cinematic/route.ts'].map(f =>
  [f, execFileSync('git', ['show', '2c1378ec8:' + f], { encoding: 'utf8', maxBuffer:5e6 })]))
const anterior = createOfflineLoader({ source: (f,t) => base.get(f) ?? t })
const { promptDaSecao, PLANO_DA_FALA_TETO } = load(arquivo)
const { pistasDoRoteirista3112, cenasInteiras0101, umaTomada3112, LETREIRO_0101 } = load(autor)
const { textSafetySuffix } = load('lib/cinematic/sceneStyle.ts')
const { fraseUnicaDeSuperficie } = load('lib/cinematic/superficieSemTexto.ts')
const { buildKling4TrialInput } = load('lib/kling4Trial.ts')
const { geminiDoKling4, geminiDoGratis0212 } = load('lib/cinematic/geminiNaEsteira2511.ts')
const { traduzirVidu3112 } = load('lib/cinematic/reservaVidu3112.ts')
const historico = anterior(arquivo).promptDaSecao
const antigaTomada = anterior(autor).umaTomada3112
const historias = [
  ['relojoaria','watchmaker','clock shop beside walnut shelves','lifts a tiny silver pendulum','notices a sparrow swinging beneath it','gently hangs a second swing for its mate'],
  ['livraria','bookseller','book shop beside a reading chair','opens a thick green volume','catches a folded bird falling from it','lets the paper bird fly out through the door'],
  ['farmácia','pharmacist','pharmacy beside a window sign','pulls a silk glove from a drawer','spots its twin on the handle','ties both gloves together in a bow'],
  ['bar','bartender','bar beside tall bottles and a menu','spins an empty glass on the counter','catches a cherry dropping from above','slides the glass under the next cherry'],
  ['correios','clerk','post office beside a stamp and packages','balances a parcel on a scale','hears a tiny bell inside the parcel','rings a matching bell in reply'],
  ['escola à noite','caretaker','empty school at night beside a chalkboard','turns a chair upside down','finds a nest under the seat','sets the chair gently back on the floor'],
  ['museu','curator','museum beside a bronze plaque','raises a hand toward a marble bust','sees the marble eyelids slowly close','lowers a velvet shade over the bust'],
  ['feira','vendor','market stall beside a price sign','rolls a pale pear toward a basket','sees it roll back up the slope','builds a ramp to let the pear jump'],
  ['estação','porter','train station beside a platform sign','sets a suitcase beside a pillar','sees its little wheels start turning','runs after it and catches the handle'],
  ['cozinha','cook','kitchen beside spice jars and a label','shakes a handful of flour into the air','spots tiny paw prints on the counter','offers a biscuit to the emerging kitten'],
  ['rádio','host','radio studio beside a glowing screen','winds a reel of brown tape by hand','hears a faint whistle from the reel','whistles back into the silver microphone'],
  ['biblioteca','librarian','library beside a tall book stand','lifts a red ribbon from the carpet','follows the ribbon around a corner','ties it around a sleeping puppy'],
  ['praia','surfer','quiet beach beside a smooth boulder','holds a pink shell to one ear','hears a crab tapping from inside','lowers the shell into a tide pool'],
  ['bosque','hiker','pine forest beside a fallen trunk','pulls a thorn from a leather boot','sees a brown squirrel reach for it','offers the thorn to the waiting squirrel'],
  ['caverna','climber','deep cave beside a stone arch','taps a hollow rock with a pebble','hears a second tap from the darkness','uncovers a tiny stream behind the rock'],
  ['jardim','gardener','rose garden beside a wooden gate','untangles a vine from a rake','finds a small flower growing on the handle','plants the rake beside a rose bush'],
  ['ponte','fisherman','wooden bridge beside a low railing','casts a fishing line over the rail','pulls a wet straw hat from the water','puts the hat on with a broad grin'],
  ['celeiro','farmer','hay barn beside a wooden ladder','opens a small wicker basket','sees a yellow chick jump out','guides the chick under a waiting hen'],
]
const protecao = 'no readable text, letters, numbers, labels or signage anywhere in the frame'
const url = 'https://example.org/frame.jpg'
const medir = t => Array.from(t).length
const falhas = [[],[]]
for (const [n,[nome,papel,local,...gestos]] of historias.entries()) {
  const escrita = n < 12
  const lugar = 'in the ' + local + ' near the open doorway, where soft amber light falls across the worn stone floor'
  const acoes = gestos.map(g => 'The tall ' + papel + ' in a dark green coat and brown leather boots ' + g)
  const falas = gestos.map(g => 'Our ' + papel + ' ' + g + '.')
  const segments = acoes.map((a,i) => ({ pexelsQuery:a + ', ' + lugar, voiceover:falas[i] }))
  const cena = pistasDoRoteirista3112({ classico:true, narrado:true, segundos:15 }, { hasMarkers:true, segments })
  assert.equal(cena?.lugar,lugar,nome)
  const planos = segments.map((s,i) => {
    const descricao = cena.pistas[i]
    const longa = textSafetySuffix(descricao)
    assert.equal(Boolean(longa),escrita,nome)
    const p = 'Photoreal film. ' + descricao + ', ' + protecao + longa + '. ' + fraseUnicaDeSuperficie(descricao) + ' Mouth closed, no speaking.'
    const parte = { ...s, descricao }
    const antes = historico(p,parte)
    // Fora da assinatura, a descrição e a seção sem descrição mantêm cada byte.
    assert.equal(promptDaSecao(p,parte),antes)
    assert.equal(promptDaSecao(p,s),historico(p,s))
    const hoje = promptDaSecao(p,parte,{ lugarAutor:lugar })
    assert.ok(medir(hoje)<=PLANO_DA_FALA_TETO && hoje.includes(acoes[i]) && hoje.includes(protecao),hoje)
    assert.equal(antes.includes('This shot shows only this moment:'),escrita,nome + ' ' + antes)
    return { antes, hoje }
  })
  for (const ficha of [false,true]) {
    const timing = { manualShots:true, voiceovers:falas, wordsPerSecond:3, fotoManda3112:cena.fotoManda }
    const sujeito = 'The ' + papel
    if (ficha) timing.referenciaUnica = { imageUrl:url, nomes:[sujeito], frase:'Keep the face and outfit of @Image1.', presenca:[true,true,true] }
    const adaptar = versao => {
      const wire = buildKling4TrialInput(planos.map(p=>p[versao]),ficha?[]:[url],timing)
      wire.input.multi_prompt.forEach(({prompt},i)=>{
        assert.ok(medir(prompt)<=512,prompt)
        if (versao==='hoje') assert.ok(prompt.includes(acoes[i]),prompt)
      })
      return ficha ? geminiDoKling4(wire.input,[sujeito],{referenciaNatural:true}) : geminiDoGratis0212('on',wire.model,wire.input).entrada
    }
    const confere = prompt => prompt.includes('ONE single continuous shot') &&
      acoes.every((a,i)=>prompt.split('\n')[i+1]?.includes(a))
    // Isole o teto antigo, sem reintroduzir a exigência de o novo cabeçalho ser menor.
    const compartilhado = adaptar('antes').prompt
    const velho = umaTomada3112(compartilhado,cena,papel,true)
    if (escrita && ficha) assert.equal(antigaTomada(compartilhado,cena,papel),compartilhado)
    if (!confere(velho)) falhas[Number(ficha)].push(nome)
    const entrada = adaptar('hoje')
    let motivo
    const inteiro = cenasInteiras0101(entrada.prompt,cena,t=>t)
    const prompt = umaTomada3112(inteiro,cena,papel,true,m=>{ motivo=m })
    assert.equal(motivo,'uma')
    assert.ok(confere(prompt),prompt)
    assert.match(prompt,/travels with the character/)
    assert.doesNotMatch(prompt,/hard cut|This shot shows only|any writing on it|Every bottle|Every page/)
    assert.ok(prompt.includes(ficha ? lugar : 'The provided image is the first frame'))
    // A proteção contra letreiros vai uma vez, no cabeçalho, e só onde há superfície com escrita.
    assert.equal(prompt.split(LETREIRO_0101).length-1,Number(escrita),nome)
    assert.ok(!escrita || prompt.split('\n')[0].includes(LETREIRO_0101))
    const vidu = traduzirVidu3112({...entrada,prompt})
    assert.ok(vidu.ok && confere(vidu.pedido.input.prompt),nome)
  }
  console.log(nome,'OK com e sem ficha')
}
for (const lista of falhas) assert.deepEqual(lista,historias.slice(0,12).map(h=>h[0]))
console.log('OK teto anterior perde exatamente as 12 histórias com escrita nos dois modos')

const lugar = 'in the quiet shop beside a tall tower of empty blue bottles and the open window'
const acao = 'The woman slowly lifts a green glass, then slides it across the counter with both hands'
const pista = acao + ', ' + lugar
const cena = { lugar, pistas:[pista,pista,pista] }
const semLugar = ['15-second vertical 9:16 film, 3 shots with hard cuts.',
  ...['0-5','5-10','10-15'].map((t,i)=>t+' s (shot '+(i+1)+', hard cut): '+acao+'.')].join('\n')
const decidir = (p,esperado) => {
  let motivo
  const saida = umaTomada3112(p,cena,null,false,m=>{ motivo=m })
  assert.equal(motivo,esperado)
  if (esperado!=='uma') assert.equal(saida,p)
  return saida
}
assert.ok(decidir(semLugar,'uma').split('\n')[0].includes(lugar))
decidir(semLugar.replace('3 shots','2 shots'),'formato')
decidir(semLugar.replace('5-10','6-10'),'intervalo')
decidir(semLugar.replace('10-15','10-14'),'duracao')
decidir(semLugar.replace(acao+'.',lugar),'acao_vazia')

{
  // Pista que perdeu o nome de terceiro: aquele plano fica como estava, os outros vão inteiros.
  const tres = semLugar.replaceAll(acao+'.','Photoreal film. This shot shows only this moment: She smiles. Keep the face and outfit of the person in the first reference image. Keep the face and outfit of the person in the second reference image.')
  const saida = cenasInteiras0101(tres,{ ...cena, pistas:[pista,null,pista] },t=>t).split('\n')
  assert.ok(saida[1].includes(pista) && saida[3].includes(pista))
  assert.equal(saida[2],tres.split('\n')[2])
  // As duas referências continuam presas aos seus donos.
  for (const n of [1,3]) assert.equal(saida[n].match(/Keep the face and outfit of/g).length,2)
  assert.equal(saida[0].split(LETREIRO_0101).length-1,1)
  assert.ok(!saida.slice(1).join(' ').includes(LETREIRO_0101))
  // A reserva curta já tinha perdido a frase longa: a pista decide. E a ficha não sobra no fim do plano.
  const loja = { ...cena, lugar:'in the quiet book shop beside a wooden window sign and shelves of old books' }
  const naLoja = acao + ', ' + loja.lugar
  const ficha = '15-second vertical 9:16 film, 3 shots with hard cuts. REFERENCES: The first reference image shows The woman.\n' +
    ['0-5','5-10','10-15'].map((x,i)=>x+' s (shot '+(i+1)+', hard cut): The woman smiles. Identity: The woman.').join('\n')
  const limpa = umaTomada3112(cenasInteiras0101(ficha,{ ...loja, pistas:[naLoja,naLoja,naLoja] },x=>x+'. Identity: The woman'),loja)
  assert.equal(limpa.split(LETREIRO_0101).length-1,1)
  assert.ok(!limpa.includes('Identity:'),limpa)
  console.log('OK plano sem pista, duas referências, letreiro pela pista e fim de plano sem ficha')
}

const voz = 'She wants to surprise a friend.'
const plano = (n,descricao=pista) => promptDaSecao('Photoreal film. Identity: The woman wearing ' +
  'green '.repeat(n)+'silk. '+protecao+textSafetySuffix('menu')+'. Mouth closed, no speaking.',
  {descricao,voiceover:voz,pexelsQuery:descricao},{lugarAutor:lugar})
const primeiro = plano(8)
assert.ok(primeiro.includes(acao) && primeiro.includes('any writing') && !primeiro.includes(lugar),primeiro)
const segundo = plano(21)
assert.ok(segundo.includes(acao) && !segundo.includes('any writing'),segundo)
const terceiro = plano(35)
assert.ok(terceiro.includes(acao.split(',')[0]+'.') && !terceiro.includes('then slides'),terceiro)
const ultimo = plano(35,pista.replace(', then',' and then'))
assert.ok(ultimo.includes('This shot shows only this moment:'),ultimo)
for(const p of [primeiro,segundo,terceiro,ultimo]) assert.ok(medir(p)<=430 && p.includes(protecao),p)
const restaurado = cenasInteiras0101(semLugar.replaceAll(acao+'.',ultimo),cena,t=>t)
assert.equal(decidir(restaurado,'uma').split(acao).length,4)
console.log('OK ordem da redução, cena independente da reserva e motivos de retorno')

// A mesma entrada nas duas revisões, com todas as opções públicas da respectiva rota.
async function comparar(nome,executar) {
  const envios = []
  for (const source of [(f,t)=>base.get(f) ?? t, (_,t)=>t]) {
    const r = await executar(source)
    assert.equal(r.status,200,nome)
    assert.equal(r.json.cena_do_roteirista,undefined)
    const motor = r.pedidos.filter(x=>x.metodo==='POST' && /gemini-omni|kling|seedance|minimax/.test(x.url))
    assert.ok(motor.length,nome)
    envios.push(JSON.stringify([motor.map(x=>x.corpo),r.json.kling4_trial?.kling4_reserva,r.json.voiceover_script]))
  }
  assert.ok(envios[0]===envios[1],nome)
  console.log('OK pedido byte a byte',nome)
}
const h = {
  ideia:'A paper kite collects the first drops of rain.',
  falas:['A pale kite rises above the valley in the morning sun.',
    'A small cloud follows its tail across the grassy fields.',
    'The first drops of rain turn the pale paper blue.',
    'A sudden gust of wind carries the wet kite far above the highest trees.',
    'A hidden patch of sunlight shines through the thin paper wings as they slowly dry.',
    'The blue kite casts a moving shadow on the river and the ducks follow it downstream.'],
  visuais:['a pale kite','a little cloud','rain on paper','tall trees','sunlit wings','river below'],
  elenco:{protagonist:null,supporting:[]},
}
for (const [nome,duration,script_mode] of [['outro roteiro',15,'ai'],['texto colado',15,'verbatim'],['30 s',30,'verbatim']]) {
  const falas = h.falas.slice(0,duration/5)
  const script = nome==='texto colado' ? falas.join(' ') : falas.map((s,i)=>
    (i===0?'HOOK':i===falas.length-1?'PAYOFF':'MICRO REWARD '+i)+': [Pexels: '+h.visuais[i]+'] '+s).join('\n\n')
  const diz = t => /You are a cinematographer/.test(t)
    ? JSON.stringify({descriptions:h.visuais.map(v=>'A wide view of '+v+' high above the valley under a bright sky in early morning light.')})
    : null
  await comparar(nome,async source=>(await filmar({...h,falas},{source,script,diz,corpo:{duration,script_mode}})).r)
}
const idea = 'A fox negotiates for a slice of pie in a cartoon'
const fala = await load('lib/cinematic/escritorDeDialogo2511.ts').escreverDialogo2511({
  ideia:idea,segundos:15,regua:'cliente',umPersonagem:true,
  chamar:async()=>JSON.stringify({ speakers:[{role:'fox',name:'',age:40,gender:'man',look:'orange fur and a green vest'}],
    shots:[['points to the pie','Can you save me a little slice?'],['holds up a pear','I brought a sweet pear from my garden.'],
      ['looks inside his bag','Wait, I have two more right here.'],['grins at the table','Take all three for one slice of pie.']]
      .map(([g,line])=>({cue:'Fox '+g,lines:[{speaker:'Fox',line}]})) }),
})
assert.ok(fala.script,fala.relato.motivo)
await comparar('conversa',async source=>{
  const r = await pedirFilme({email:'cliente@example.org',script:fala.script,idea,source})
  assert.equal(r.fala,'falado')
  return r
})
