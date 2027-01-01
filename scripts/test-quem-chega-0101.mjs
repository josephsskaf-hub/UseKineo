// node scripts/test-quem-chega-0101.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { salaHistoria } from './test-support/sala-historia-3112.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { antesDeAbrir0101, modoChegada0101, modoQuemChega0101 } from './test-support/modos-historia-0101.mjs'
import crypto from 'node:crypto'
import vm from 'node:vm'
import { syncBuiltinESMExports } from 'node:module'

const BASE = '83b2969d3'
const ler = f => readFileSync(f, 'utf8').replaceAll('\r', '')
const base = f => execFileSync('git', ['show', BASE + ':' + f], { encoding: 'utf8', maxBuffer: 8e6 }).replaceAll('\r', '')
const [chave, historia, tomada] = ['lib/quemChega0101.ts', 'lib/historia3112.ts', 'lib/cinematic/cenaDoRoteirista3112.ts']
// O lugar de chegada tem guardião próprio.
const fontes = new Map([chave, historia, tomada].map(f => [f, modoChegada0101('off')(f, ler(f))]))
const carregar = (trocas = {}) => createOfflineLoader({ globals: { AbortController, AbortSignal, setTimeout, clearTimeout }, source: (f, t) => trocas[f] ?? fontes.get(f) ?? t })
const comModo = modo => fontes.get(chave).replace(/= '(?:internal|public)'$/m, `= '${modo}'`)

const { quemChega0101, QUEM_CHEGA_0101 } = carregar()(chave)
assert.ok(['internal','public'].includes(QUEM_CHEGA_0101))
for (const casa of [true, false, undefined]) {
  assert.equal(quemChega0101(casa, 'off'), false)
  assert.equal(quemChega0101(casa, 'internal'), casa === true)
  assert.equal(quemChega0101(casa, 'public'), true)
}

// O escritor: o mesmo pedido de antes com a chave fechada; uma aparência repetida com ela aberta.
const ideia = 'A waiter drops a tray and a cook from next door picks it up.'
async function pedido(modo, { casa = true, emPe0101 = true, min = 34, fonte, antigo } = {}) {
  const visto = []
  // O escritor fiel abriu depois da base: o mesmo modo dos dois lados.
  const aberto = t => t.replace(/^(export const ESCRITOR_FIEL_0101: .* = )'(?:off|internal|public)'$/m, "$1'public'")
  const trocas = antigo ? { [historia]: aberto(base(historia)) } : { [chave]: comModo(modo), [historia]: aberto(fonte ?? fontes.get(historia)) }
  const h = carregar(trocas)(historia)
  await h.escreverHistoria3112({ casa, emPe0101, ideia, lingua: 'en', prazoMs: 9000, faixa: { min, max: 48 },
    chamar: async c => {
      if (c.response_format.json_schema.name === 'leitura_ideia_3112') return '{"kind":"story","minor":false}'
      visto.push(c)
      return null
    } })
  assert.ok(visto.length)
  return visto[0].messages[0].content
}
const regra = /Call each person by their role, hair, build and one garment with its colour/
function conferirUniforme(texto) {
  assert.doesNotMatch(texto, /No two of them share a garment or a colour/)
  assert.doesNotMatch(texto, /same occupation/)
  assert.match(texto, /distinct garments and colours unless the idea says they wear the same clothes or uniform/)
  assert.match(texto, /repeat the same garment and colour for both, even in different roles\. Tell them apart by hair, beard, build or age/)
}
async function provaEscritor(fonte) {
  for (const emPe0101 of [true, false]) for (const min of [34, 41]) for (const casa of [true, false]) {
    const antes = await pedido(null, { casa, emPe0101, min, antigo: true })
    assert.equal(await pedido('off', { casa, emPe0101, min, fonte }), antes)
    const interno = await pedido('internal', { casa, emPe0101, min, fonte })
    const aberto = await pedido('public', { casa, emPe0101, min, fonte })
    // Sem a abertura em movimento (estrela, criança, avatar, dupla, ficha própria), nada muda.
    if (!emPe0101) { assert.equal(interno, antes); assert.equal(aberto, antes); continue }
    if (!casa) assert.equal(interno, antes)
    for (const texto of [casa ? interno : null, aberto].filter(Boolean)) {
      assert.match(texto, /The colour stands out against whoever holds or wears it, and the shots repeat it/)
      assert.match(texto, regra)
      assert.match(texto, /For an animal or robot use its kind, colour, size and markings/)
      assert.match(texto, /Repeat exactly those words every time the same one is seen/)
      conferirUniforme(texto)
      assert.match(texto, /s1, s2, s3: what the camera sees in each shot, 10 to 18 words each/)
      assert.match(texto, / Whoever arrives comes in from the side of the picture\./)
      assert.doesNotMatch(texto, /same looks every time|looks different from the first one/)
      assert.ok(texto.includes('s1 is that first move.'))
      assert.ok(texto.includes(min < 40 ? '36 to 42 words together' : '41 to 44 words together'))
    }
  }
}
await provaEscritor(fontes.get(historia))

// O motor: a ficha repetida sai da última cena e quem chega não herda a referência.
const cena = { lugar: 'a quiet toy shop under amber lights', acoes: ['', '', ''] }
const planos = [
  '0-5 s (shot 1, hard cut): Photoreal film. The night guard walks between the shelves in a quiet toy shop under amber lights. Identity: The night guard. Story beat (visual context only): "He hears it."',
  '5-9 s (shot 2, hard cut): Photoreal film. The night guard follows the train. Identity: The night guard.. Story beat (visual context only): "He follows it."',
  '9-15 s (shot 3, hard cut): Photoreal film. White-haired owner in a green coat rolls the train; guard finds him. Identity: The night guard.. Story beat (visual context only): "The owner grins."',
]
const cabeca = ref => '15-second vertical 9:16 film, 3 shots with hard cuts. ' + (ref ? (ref === 'natural' ? 'REFERENCES: The first reference image shows The night guard.' : 'REFERENCES: <IMAGE_REF_0> is The night guard.') : 'The provided image is the first frame of shot 1.') +
  ' Every hard cut advances the action.'.repeat(30)
function provarIniciais(h) {
  for (const nome of ['Dr. Mara J. Bell in a white coat','Dr. Mara J. R. Bell in a white coat']) {
    const linhas = planos.map(p => p.replaceAll('The night guard',nome))
    linhas[0] = linhas[0].split(' Identity:')[0].toLowerCase()
    linhas[2] = linhas[2].replace(/ Story beat.*$/, '')
    const texto = [cabeca('natural').replace('The night guard',nome),...linhas].join('\n')
    const tomar = t => h.umaTomada3112(t,cena,'bell',false,undefined,'person')
    const saida = tomar(texto)
    assert.doesNotMatch(saida.split('\n')[3], /Identity:|Bell in a white coat/)
    assert.ok(saida.includes('REFERENCES: The first reference image shows '+nome+'.'))
    assert.match(saida,/follows the train\. Story beat/)
    assert.match(saida,/guard finds him\. If someone/)
    const outra = nome.replace('Bell','Ford')
    assert.ok(tomar(texto.replaceAll('Identity: '+nome,'Identity: '+outra)).includes('Identity: '+outra+'.'))
  }
}
function provarPapeis(h) {
  const tomar = (primeiro,ultimo,papel) => {
    const pistas = [primeiro+' turns around','She drops a tray',ultimo+' steps forward']
    const linhas = planos.map((p,i)=>p.split('film. ')[0]+'film. '+pistas[i]+'.')
    return h.umaTomada3112([cabeca('natural').replace('The night guard',primeiro),...linhas].join('\n'),{...cena,pistas},papel,false,undefined,'person')
  }
  for (const papel of ['waiter','firefighter']) {
    const antes = 'Tall bald '+papel+' in a blue vest'
    const outro = 'Short bearded '+papel+' in a blue vest'
    for (const artigo of ['','The ','A ']) for (const prefixo of ['','She greets ','At the door, ']) {
      const mesmo = tomar('The '+antes,prefixo+artigo+antes,papel)
      assert.ok(mesmo.includes('There is only ONE '+papel),prefixo+artigo+antes)
      const dois = tomar('The '+antes,prefixo+artigo+outro,papel)
      assert.doesNotMatch(dois,/only ONE/)
      assert.match(dois,/a face distinct from the one in the first reference image/)
      assert.doesNotMatch(dois,/never those of/)
    }
    const diferentes = tomar(antes,'She greets '+outro.replace('blue','green'),papel)
    assert.doesNotMatch(diferentes,/only ONE/)
    assert.match(diferentes,/never those of the first reference image/)
    assert.match(tomar(antes,'Short bearded '+papel,papel),/never those of the first reference image/)
  }
}
// Para cada regressão, a mesma prova precisa falhar na revisão examinada.
const revisada = f => execFileSync('git',['show','15d459ac0:'+f],{encoding:'utf8'})
const motorAntes = carregar({[tomada]:revisada(tomada)})(tomada)
for (const prova of [provarIniciais,provarPapeis]) {
  assert.throws(()=>prova(motorAntes),{code:'ERR_ASSERTION'})
  prova(carregar()(tomada))
}
const antesDoUniforme = await pedido('internal',{fonte:revisada(historia)})
assert.throws(()=>conferirUniforme(antesDoUniforme),{code:'ERR_ASSERTION'})
console.log('PASS iniciais, artigo e uniforme com três contraprovas contra 15d459ac0')

const casaQuatro = new Map([historia,chave,tomada].map(f=>[f,execFileSync('git',['show','3f1602672:'+f],{encoding:'utf8'})]))
const anteriorUniforme = carregar(Object.fromEntries(casaQuatro))(tomada)
const atualUniforme = carregar()(tomada)
const pedidoAnterior = await pedido('internal',{fonte:casaQuatro.get(historia)})
assert.throws(()=>conferirUniforme(pedidoAnterior),{code:'ERR_ASSERTION'})
const garcom = 'The bald waiter in a red apron'
const cozinheira = 'The red-haired cook in a red apron'
const clienteDeAzul = 'The customer in a blue jacket'
const avental = 'Um garçom careca derruba uma bandeja. Uma cozinheira ruiva chega e a recolhe. Ambos usam o mesmo avental vermelho do restaurante.'
for (const [caso,primeiro,segundo,ultimo,igual] of [
  [avental,garcom,garcom,cozinheira,true],
  ['três pessoas',garcom,clienteDeAzul,cozinheira,true],
  ['tecido entre a cor e a peça',garcom.replace('red apron','blue denim apron'),garcom.replace('red apron','blue denim apron'),cozinheira.replace('red apron','blue denim apron'),true],
  ['outro tecido',garcom.replace('red apron','blue denim apron'),garcom.replace('red apron','blue denim apron'),cozinheira.replace('red apron','blue leather apron'),false],
  ['só a cor',garcom,garcom,cozinheira.replace('apron','coat'),false],
  ['só os dois coadjuvantes combinam',garcom,clienteDeAzul,'The cook in a blue jacket',false],
  ['sem roupa na chegada',garcom,garcom,'The red-haired cook',false],
  ['sem roupa na abertura','The bald waiter','The bald waiter',cozinheira,false],
]) {
  const pistas = [primeiro+' drops a tray',segundo+' looks down',ultimo+' comes in and picks up the tray']
  const linhas = planos.map((p,i)=>p.split('film. ')[0]+'film. '+pistas[i]+'.')
  const texto = [cabeca('natural').replace('The night guard',primeiro),...linhas].join('\n')
  const tomar = h => h.umaTomada3112(texto,{...cena,pistas},'waiter',false,undefined,'person')
  const antes = tomar(anteriorUniforme), agora = tomar(atualUniforme)
  assert.match(antes,/never those of the first reference image/,caso)
  assert.equal(agora,igual ? antes.replace('never those of','a face distinct from the one in') : antes,caso)
}
console.log('PASS uniforme entre ofícios, três pessoas, só cor e roupa ausente contra 3f1602672')
function provaMotor(fonte) {
  const h = carregar({ [tomada]: fonte })(tomada), antigo = carregar({ [tomada]: base(tomada) })(tomada)
  const montar = (linhas, papel, tipo = 'person') => h.umaTomada3112([cabeca('natural'), ...linhas].join('\n'), cena, papel, false, undefined, tipo)
  for (const titulo of ['Dr', 'Mr', 'Mrs', 'Ms', 'St', 'Jr', 'Sr', 'Capt', 'Sgt']) {
    const nome = titulo + '. Mara in a white coat'
    const linhas = planos.map(p => p.replaceAll('The night guard', nome.toLowerCase()).replace(/Identity: .*?\.{1,2} Story/, 'Identity: ' + nome + '. Story'))
    linhas[0] = linhas[0].split(' Identity:')[0]
    linhas[2] = linhas[2].replace(/ Story beat.*$/, '')
    const saida = montar(linhas, 'mara')
    assert.doesNotMatch(saida, /Identity:|Mara in a white coat/)
    assert.match(saida, /follows the train\. Story beat/)
    assert.match(saida, /guard finds him\. If someone/)
    const pelaFoto = [cabeca(false),linhas[0],linhas[1].replace(/film\. .*? Story beat/, 'film. Identity: ' + nome + ', exactly the same person as in the opening image. She turns. Story beat'),linhas[2]].join('\n')
    assert.match(h.umaTomada3112(pelaFoto,cena,'mara',false,undefined,'person'), /5-9 s: still the same shot, She turns\. Story beat/)
    const outra = 'Identity: ' + titulo + '. Lia in a green coat.'
    assert.ok(montar([linhas[0], ...linhas.slice(1).map(p => p.replace('Identity: ' + nome + '.', outra))], 'mara').includes(outra))
  }
  for (const papel of ['waiter','man']) {
    const antes = 'The bald ' + papel + ' in a red apron'
    const cenas = planos.map(p => p.replaceAll('The night guard', antes))
    const trocar = quem => montar([...cenas.slice(0,2), cenas[2].replace('White-haired owner in a green coat', quem)], papel)
    assert.ok(trocar(antes.toLowerCase()).includes('There is only ONE ' + papel))
    for (const outro of ['The tall bearded ' + papel + ' in a green vest', antes.replace('red','green'), antes.replace('bald','tall')])
      assert.doesNotMatch(trocar(outro), /only ONE/)
    assert.doesNotMatch(montar(cenas,null), /only ONE/)
  }
  for (const tipo of ['animal','robot']) {
    const saida = montar(planos, 'guard', tipo)
    assert.match(saida, /colour, size and markings written for them and never those of the first reference image/)
    assert.doesNotMatch(saida, /hair, build and clothes/)
  }
  for (const ref of ['etiqueta', 'natural', false]) for (const emPe of [true, false]) {
    const texto = [cabeca(ref), ...planos].join('\n')
    const hoje = antigo.umaTomada3112(texto, cena, 'guard', emPe)
    assert.notEqual(hoje, texto)
    assert.equal(h.umaTomada3112(texto, cena, 'guard', emPe), hoje)
    assert.equal(h.umaTomada3112(texto, cena, 'guard', emPe, undefined, false), hoje)
    const novo = h.umaTomada3112(texto, cena, 'guard', emPe, undefined, true)
    assert.doesNotMatch(novo, /\.\.(?:\s|$)/)
    if (ref) assert.ok(!novo.includes('Identity: '), 'a ficha do primeiro não volta na cena de quem chega')
    assert.match(novo, /walk in from the edge of the frame, with the hair, build and clothes written for them/)
    assert.equal(novo.includes('and never those of <IMAGE_REF_0>'), ref === 'etiqueta')
    assert.equal(novo.includes('and never those of the first reference image'), ref === 'natural')
    if (ref === 'natural') assert.ok(!novo.includes('<IMAGE_REF_0>'), 'a etiqueta só aparece quando o cabeçalho a define')
    assert.match(novo, /; everyone stays in frame until the end\.$/)
    assert.match(novo, /White-haired owner in a green coat rolls the train/)
    // Ficha no fim da linha sai; reticências ficam.
    const seco = [cabeca(ref), planos[0], planos[1].replace('follows the train.', 'waits... then follows the train.').replace(/ Story beat.*$/, ''), planos[2].replace(/ Story beat.*$/, '')].join('\n')
    const limpo = h.umaTomada3112(seco, cena, 'guard', emPe, undefined, true)
    if (ref) assert.ok(!limpo.includes('Identity: '), 'a ficha no fim da linha também sai')
    assert.ok(limpo.includes('waits... then'))
    // O texto maior não desfaz a tomada única.
    let motivo
    const curto = h.umaTomada3112([cabeca(ref).slice(0, 190), ...planos].join('\n'), cena, 'guard', emPe, m => { motivo = m }, true)
    assert.match(curto, /ONE single continuous shot/)
    assert.equal(motivo, 'uma')
  }
}
provaMotor(fontes.get(tomada))

const mutar = async (nome, fonte, de, para, prova) => {
  const nova = fonte.replace(de, para)
  assert.notEqual(nova, fonte, nome)
  let vivo = true
  try { await prova(nova) } catch (e) { if (e.code !== 'ERR_ASSERTION') throw e; vivo = false }
  assert.equal(vivo, false, 'sobreviveu: ' + nome)
}
const H = fontes.get(historia), M = fontes.get(tomada)
await mutar('escritor sempre', H, '!!p.emPe0101 && quemChega0101(p.casa)', '!!p.emPe0101', provaEscritor)
await mutar('sem exclusão', H, '!!p.emPe0101 && quemChega0101(p.casa)', 'quemChega0101(p.casa)', provaEscritor)
await mutar('escritor nunca', H, '!!p.emPe0101 && quemChega0101(p.casa)', 'false', provaEscritor)
await mutar('sem repetir', H, 'Repeat exactly those words every time the same one is seen', 'Vary the words', provaEscritor)
await mutar('ponto dobrado', M, 'if (quemChega) acao = acao.replace', 'if (false) acao = acao.replace', provaMotor)
await mutar('reticências', M, '(?<!\\.)', '', provaMotor)
await mutar('fim da linha', M, '(?: +|$)', ' +', provaMotor)
await mutar('caixa', M, 'abertura.includes(quem.toLowerCase())', 'abertura.includes(quem)', provaMotor)
await mutar('abreviação', M, 'Dr|Mr', 'Xr|Mr', provaMotor)
await mutar('dois do mesmo papel', M, 'distintas.size > 1', 'false', provaMotor)
await mutar('robô', M, "quemChega === 'robot'", 'false', provaMotor)
await mutar('motor sempre', M, 'const aparencia = quemChega ?', 'const aparencia = true ?', provaMotor)
await mutar('herda a referência', M, "' and never those of ' + referencia", "''", provaMotor)
await mutar('etiqueta solta', M, "'the first reference image'", "'<IMAGE_REF_0>'", provaMotor)
console.log('PASS QUEM-CHEGA-0101 · chave, escritor curto e cheio, motor com e sem referência, 14 mutantes')

// O segundo pai do merge contém a história longa sem as mudanças de quem chega.
const anteriores = new Map([historia, tomada, 'app/api/generate-script/route.ts',
  'app/api/generate-video-cinematic/route.ts', 'lib/cinematic/falaLongaGratis2212.ts'].map(f =>
  [f, execFileSync('git', ['show', 'b453ac978:' + f], { encoding: 'utf8', maxBuffer: 8e6 })]))
const anterior = (f,t) => anteriores.get(f) ?? t
const casa = carregar()('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const cliente = 'cliente@example.org', uid = '11111111-1111-4111-8111-111111111111'
const principal = 'The tall bald waiter in a red apron'
const historiaCurta = {
  kind:'story', pose:'seated', given:ideia, object:'tray', why:'The cook needs the tray.',
  l1:'The waiter drops a silver tray on the floor beside his chair.',
  l2:'He reaches down and tries to grab it with his left hand.',
  l3:'The cook from next door picks it up and runs away.',
  place:'A quiet dining room with wooden tables under soft morning light',
  s1:principal + ' drops a silver tray beside his chair',
  s2:principal + ' reaches out for the tray',
  s3:'The short bearded cook in a green vest picks up the tray',
}
const instante = Date.now()
class Relogio extends Date {
  constructor(...args) { super(...(args.length ? args : [instante])) }
  static now() { return instante }
}
const relogio = { Date:Relogio, performance:{now:()=>0} }
const sala = source => salaHistoria({source, casa, ideia, relogio, ligado:{historia_3112:true},
  texto:JSON.stringify(historiaCurta), velho:historiaCurta.l1, okIdeia:'{"kind":"story","minor":false}', okHistoria:'{"minor":false}'})
const baseQuatro = (f,t) => casaQuatro.get(f) ?? t
const fechada = modoQuemChega0101('internal'), aberta = modoQuemChega0101('public')
const agora = sala(modoQuemChega0101('internal',antesDeAbrir0101())), antes = sala(anterior), antesQuatro = sala(baseQuatro)
const bytes = r => JSON.stringify([r.res,r.atuais,r.luna,r.eventos,r.saidas])
const escrever = (arrival,extra={}) => ({nova:()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify({...historiaCurta,arrival,...extra})}}]})})
const interno = await agora({},escrever('person'))
assert.equal(interno.prova?.chegada_0101,'person',JSON.stringify(interno.meta?.historia))
assert.equal(interno.prova.pose_0101,'seated')
assert.ok(interno.luna[1][0].response_format.json_schema.schema.required.includes('arrival'))
const solo = await agora({},escrever('none',{s3:principal+' picks up the silver tray'}))
assert.ok(solo.prova && !solo.prova.chegada_0101)
for (const b of [{sem_movimento_0101:true},{characterId:'foto'},{estrela:true},{kids_cartoon:true},{kids_order:true},{cartoon_pair_frame:true}]) {
  const r = await agora(b,escrever(undefined,{pose:undefined}))
  assert.ok(r.prova && !r.prova.chegada_0101)
  assert.doesNotMatch(r.luna[1][0].messages[0].content,regra)
}
// A comparação atual conserva as chaves reais de história longa, luz e chegada visível.
const producao = new Map([historia,chave,tomada].map(f=>[f,execFileSync('git',['show','e45385c40:'+f],{encoding:'utf8'})]))
const naBase = (f,t) => producao.get(f) ?? t
const era = sala(naBase), casaHoje = sala(fechada), paraTodos = sala(aberta)
const topic = 'A waiter drops a tray beside his chair in a busy restaurant. He reaches for it with his left hand, but a cook comes through the kitchen door and picks it up first. Both wear the same red apron.'
const chegada = escrever('person',{given:topic,s3:cozinheira+' comes in and picks up the tray'})
const longa = await casaHoje({topic},chegada)
const semRegra = await era({topic})
const corpo = r=>r.luna.find(([c])=>c.response_format.json_schema.name==='historia_3112')[0]
const sistema = r=>corpo(r).messages[0].content
const esquema = r=>corpo(r).response_format.json_schema.schema
assert.equal(bytes(await casaHoje({},chegada)),bytes(await era({},chegada)))
assert.ok(semRegra.prova && !semRegra.prova.chegada_0101 && !esquema(semRegra).properties.arrival)
function conferirLonga(r) {
  assert.equal(r.prova?.chegada_0101,'person',JSON.stringify(r.meta?.historia))
  assert.ok(esquema(r).required.includes('arrival'))
  assert.deepEqual([...esquema(r).properties.arrival.enum],['person','animal','robot','none'])
  const texto=sistema(r)
  assert.match(texto,/Use only characters in the idea/)
  assert.match(texto,/Keep every supplied name unchanged.*hair, age, clothes, colour, build and species/)
  assert.match(texto,/Fill in only what is missing.*hair, build and one garment with its colour/)
  assert.match(texto,/Marta, a slim grey-haired woman in a green coat/)
  assert.match(texto,/Repeat exactly the same descriptive words.*240 characters.*out of given and narration/)
  assert.match(texto,/Respect shared clothing and uniforms even across different roles/)
  assert.match(texto,/Never use a semicolon or a colon/)
  assert.match(texto,/When the story ends at a spot/)
  const prefixo=texto.split('\nOnly in s1')[0].replace('except arrival ("none") and pose','except pose')
  assert.equal(prefixo,sistema(semRegra))
  assert.equal(corpo(r).messages[1].content,'LANGUAGE: English\nIDEA: <idea>'+topic+'</idea>')
  const voz=r.res.body.script.replace(/\[Pexels: [^\]]+\]/g,'')
  assert.doesNotMatch(voz,/bald|red-haired|apron/)
  assert.equal(r.res.body.script.split(principal).length,3)
}
conferirLonga(longa)
assert.throws(()=>conferirLonga(semRegra),{code:'ERR_ASSERTION'})
for(const b of [{sem_movimento_0101:true},{characterId:'foto'},{estrela:true},{kids_cartoon:true},{kids_order:true},{cartoon_pair_frame:true},{series_parent_video_id:'anterior'}]){
  const op=escrever(undefined,{pose:undefined})
  const r=await casaHoje({topic,...b},op)
  assert.equal(bytes(r),bytes(await era({topic,...b},op)))
  assert.ok(!r.prova?.chegada_0101)
}
for(const [t,minor] of [[topic,true],['A schoolboy watches. '+topic,false]]){
  const r=await casaHoje({topic:t},{leituraIdeia:JSON.stringify({kind:'story',minor}),
    dano:'{"harm":false,"exposure":false}',lerMenor:()=>({choices:[{finish_reason:'stop',message:{content:'{"romance_com_menor":false,"sexual_com_menor":false,"duvida":false}'}}]})})
  const escritas=r.luna.filter(([c])=>c.response_format.json_schema.name==='historia_3112')
  assert.equal(!!esquema(r).properties.arrival,minor)
  assert.equal(!!r.meta.historia.aparencia_desfeita,minor)
  assert.ok(!escritas.at(-1)[0].response_format.json_schema.schema.properties.arrival && !r.prova?.chegada_0101)
}
const pistaDe = n => principal+' lifts '+ 'x'.repeat(n-[...principal+' lifts , '+historiaCurta.place].length)
for (const n of [240,241]) {
  const r=await casaHoje({topic},escrever('person',{s1:pistaDe(n)}))
  assert.equal(r.meta.historia.motivo,n===240?'ok':'formato')
}
console.log('PASS longa, voz, 240/241, exclusões e curta da casa byte a byte contra e45385c40')

// O resumo given continua correto mesmo quando o nome foi trocado nas falas e nas pistas.
const marta='Marta, a waitress with long black hair and a yellow apron, drops a tray beside her chair in a busy restaurant. Marta tries to catch it, but a cook comes through the kitchen door and picks it up first.'
const ficha=nome=>escrever('person',{given:marta,
  l1:nome+' drops a silver tray on the floor beside her chair.',
  l2:'She reaches down and tries to grab it with her left hand.',
  s1:nome+', '+(nome==='Rita'?'a bald waitress in a red apron':'a waitress with long black hair and a yellow apron')+' drops a tray',
  s2:nome+' reaches out for the tray',
})
const antesDoNome=execFileSync('git',['show','62a518f96:'+historia],{encoding:'utf8'})
const semConferencia=sala(modoQuemChega0101('internal',(f,t)=>f===historia?antesDoNome:t))
const trocada=await semConferencia({topic:marta},ficha('Rita'))
assert.equal(trocada.meta.historia.ok,true)
assert.match(trocada.res.body.script,/Rita/)
for(const nome of ['Marta','Rita']){
  let chamadas=0
  const r=await casaHoje({topic:marta},{nova:()=>ficha(++chamadas<=2?'Rita':nome).nova()})
  assert.equal(chamadas,3)
  const pedidos=r.luna.filter(([c])=>c.response_format.json_schema.name==='historia_3112')
  assert.match(pedidos.at(-1)[0].messages.at(-1).content,/Keep the original names/)
  assert.equal(r.meta.historia.segunda.motivo,'nome')
  assert.equal(r.meta.historia.segunda.salvou,nome==='Marta')
  assert.equal(r.meta.historia.motivo,nome==='Marta'?'ok':'nome')
  assert.doesNotMatch(r.res.body.script,/Rita/)
  if(nome==='Marta') assert.match(r.res.body.script,/Marta/)
}
const {trocouNome0101}=carregar()('lib/quemChegaLonga0101.ts')
assert.ok(trocouNome0101('Marta waits. Marta leaves.',['Rita waits.','Rita leaves.']))
assert.ok(trocouNome0101('The cook sees Érica.',['The cook sees Júlia.']))
assert.ok(trocouNome0101('A cozinheira ajuda Paulo em São Paulo.',['A cozinheira ajuda Francisco em São Paulo.']))
for(const [origem,falas,pistas] of [
  [marta,'The waitress drops a tray.','The cook picks it up.'],
  [marta,'Marta drops a tray.','The cook helps Rita.'],
  [marta,'The cook helps Rita.','Marta drops a tray.'],
  [marta,'On Monday I leave for Paris in January.','The train reaches London.'],
  [marta,'The waitress drops a tray.','The cook sees Marta and Rita.'],
  ['A train leaves Paris on Friday in March.','The cook sees Rita.','A train arrives.'],
  ['A train leaves São Paulo.','The cook sees Rita.','A train arrives.'],
  ['Marta waits for a train.','The cook sees Rita.','A train arrives.'],
  ['تنتظر مارتا القطار في المحطة','The cook sees Rita.','A train arrives.'],
]) assert.equal(trocouNome0101(origem,[falas,pistas]),false,falas)
console.log('PASS Marta trocada por Rita em 62a518f96, correção única, falha repetida e nove inocentes')

// Mesmos relógio, sementes e identificadores nas duas revisões. Compare os recibos inteiros.
async function filme(r,email=casa,corpo={},source=fechada,prova=r.prova) {
  const executar = vm.runInNewContext, data = Date, uuid = crypto.randomUUID
  let seq = 0
  globalThis.Date = Relogio
  crypto.randomUUID = ()=>'00000000-0000-4000-8000-'+String(++seq).padStart(12,'0')
  syncBuiltinESMExports()
  vm.runInNewContext = (code,ctx,opts)=>executar(code,{...ctx,...relogio,Math:Object.assign(Object.create(Math),{random:()=>0.5})},opts)
  try {
    const chamadas = []
    const x = await pedirFilme({email,source,script:r.res.body.script,idea:ideia,segundosDaVoz:14,
      perfil:{plan:'creator',has_paid:true,video_credits:400,trial_status:null},
      corpo:{script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film',...corpo},
      tabelas:{events:[{user_id:uid,name:'script_proof_2212',metadata:prova}]},
      iaAntes:(t,p)=>{
        chamadas.push(p)
        if(p.response_format?.json_schema?.name==='abertura_3112') return JSON.stringify({main:principal,kind:'human',gender:'man'})
        if(/return its CAST/.test(t)) return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
        if(/props master of a short film/.test(t)) return '{"object":null}'
        if(/continuity supervisor/.test(t)) return '{"scenes":[]}'
        if(/You are the casting director/.test(t)) return '{"characters":[]}'
      }})
    assert.equal(x.status,200)
    const envio = x.pedidos.find(p=>/gemini-omni/.test(p.url))?.corpo
    const prompt = (typeof envio==='string'?JSON.parse(envio):envio)?.prompt
    assert.match(prompt,/ONE single continuous shot/)
    assert.ok(x.claim.some(e=>e.metadata?.response?.kling4_trial?.kling4_reserva?.input))
    return {prompt,bytes:JSON.stringify([x.pedidos,chamadas,x.json,x.claim,x.credito,x.saldo,x.tabelas.events])}
  } finally {
    vm.runInNewContext=executar
    globalThis.Date=data
    crypto.randomUUID=uuid
    syncBuiltinESMExports()
  }
}
for (const [email,b] of [[cliente,{}],[casa,{como_cliente:true}]]) {
  const op = {user:{id:uid,email}}
  const r = await agora(b,op), velho = await antes(b,op)
  assert.ok(r.prova && !r.prova.chegada_0101)
  assert.equal(bytes(r),bytes(velho))
  assert.equal(bytes(r),bytes(await antesQuatro(b,op)))
  const x = await filme(r,email,b), y = await filme(velho,email,b,anterior)
  assert.equal(x.bytes,y.bytes)
  assert.equal(x.bytes,(await filme(r,email,b,baseQuatro)).bytes)
  assert.doesNotMatch((await filme(interno,email,b)).prompt,/written for them/)
}
console.log('PASS cliente e como_cliente byte a byte nos dois POSTs contra b453ac978 e 3f1602672')
for(const [email,b] of [[cliente,{}],[casa,{como_cliente:true}]]) {
  const op={user:{id:uid,email}}
  for(const pedido of [b,{topic,...b}]) {
    const r=await casaHoje(pedido,op), antigo=await era(pedido,op)
    assert.equal(bytes(r),bytes(antigo))
    assert.ok(r.prova && !r.prova.chegada_0101)
    const extra={...b,original_idea:pedido.topic??ideia}
    assert.equal((await filme(r,email,extra)).bytes,(await filme(antigo,email,extra,naBase)).bytes)
  }
  const publico=await paraTodos({topic,...b},{...op,...chegada})
  conferirLonga(publico)
  const extra={...b,original_idea:topic}
  assert.match((await filme(publico,email,extra,aberta)).prompt,/hair, build and clothes written for them/)
  assert.doesNotMatch((await filme(publico,email,extra)).prompt,/written for them/)
}
console.log('PASS internal e public nas duas rotas, cliente e como_cliente contra e45385c40')
assert.match((await filme(interno)).prompt,/hair, build and clothes written for them/)
const restaurante = await agora({topic:avental},escrever('person',{
  given:avental,why:'The cook helps the waiter.',l3:'The red-haired cook walks in and picks up the tray for him.',
  s3:cozinheira+' walks in and picks up the tray',
}))
conferirUniforme(restaurante.luna[1][0].messages[0].content)
assert.equal(restaurante.prova?.chegada_0101,'person')
const pedidoRestaurante = (await filme(restaurante,casa,{original_idea:avental})).prompt
assert.match(pedidoRestaurante,/red-haired cook in a red apron/)
assert.doesNotMatch(pedidoRestaurante,/never those of/)
const dupla = 'Two waiters wear red aprons. One drops a tray and the other picks it up.'
const uniformizados = await agora({topic:dupla},escrever('person',{
  given:dupla,why:'The second waiter helps.',l3:'A second waiter picks it up and hands it back to him.',
  s3:'Short bearded waiter in a red apron picks up the tray',
}))
conferirUniforme(uniformizados.luna[1][0].messages[0].content)
const juntos = (await filme(uniformizados,casa,{original_idea:dupla})).prompt
assert.match(juntos,/Short bearded waiter in a red apron/)
assert.doesNotMatch(juntos,/only ONE|never those of/)
const longaNoMotor=(await filme(longa,casa,{original_idea:topic})).prompt
assert.match(longaNoMotor,/hair, build and clothes written for them/)
assert.doesNotMatch(longaNoMotor,/Identity:|never those of/)
const pistasLongas=[...longa.res.body.script.matchAll(/\[Pexels: ([^\]]+)\]/g)].map(m=>m[1])
const planosLongos=planos.map((p,i)=>p.split('film. ')[0]+'film. '+pistasLongas[i]+'. Identity: '+principal+'.')
const comRef=[cabeca('natural').replace('The night guard',principal),...planosLongos].join('\n')
const motorLongo=pistas=>atualUniforme.umaTomada3112(comRef,{...cena,pistas},'waiter',false,undefined,longa.prova.chegada_0101)
assert.match(motorLongo(pistasLongas),/a face distinct from the one in the first reference image/)
assert.doesNotMatch(motorLongo(pistasLongas),/Identity:|never those of/)
assert.match(motorLongo([...pistasLongas.slice(0,2),historiaCurta.s3]),/never those of the first reference image/)
assert.doesNotMatch((await filme(interno,casa,{},undefined,{...interno.prova,sha256:'outro'})).prompt,/written for them/)
for (const [tipo,quem] of [['animal','The small brown dog with white spots'],['robot','The small blue robot with silver stripes']]) {
  const r = await agora({},escrever(tipo,{s3:quem+' picks up the tray'}))
  assert.equal(r.prova.chegada_0101,tipo)
  const {prompt} = await filme(r,casa,{look:'animated3d'})
  assert.match(prompt,/colour, size and markings written for them/)
  assert.doesNotMatch(prompt,/hair, build and clothes/)
}
console.log('PASS roteiro até o motor · pessoa sentada, longa, prova divergente, animal e robô')
