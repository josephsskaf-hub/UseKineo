// FICHA-VESTE-A-HISTORIA-3112 · quem não teve a roupa descrita se veste pela história, e não por uma lista de roupas de hoje.
// Sem rede e sem gasto: as mensagens e as respostas do modelo são simuladas. A ligação na rota tem guardião próprio (test-ficha-veste-rota-3112).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const F = 'lib/cinematic/folhaDePersonagem.ts', A = 'lib/cinematic/personagemAjuste.ts', E = 'lib/cinematic/elencoEpoca.ts'
const ler = f => readFileSync(f, 'utf8').replaceAll('\r', '')
const lista = (arquivo, nome) => Function('return ' + ler(arquivo).match(new RegExp(`const ${nome} = (\\[[^\\]]*\\])`))[1])()
const listas = [...lista(F, 'ROUPA_CRIANCA'), ...lista(F, 'ROUPA_ADULTO'), ...lista(E, 'ROUPA_CRIANCA'), ...lista(E, 'ROUPA_ADULTO'), ...lista(E, 'ROUPA_VELHO')]
assert.ok(listas.length >= 24)
const gente = (canonica, origem = 'deterministica') => ({ nome: 'the monk', nucleo: 'monk', tipo: 'humano', canonica, origem, protagonista: true, genero: null })
const ROTEIRO = 'A monk rings the bell of an alpine monastery during a snowstorm.'
const HABITO = 'the monk, a man in his early thirties with messy brown hair, a round face, wearing a coarse dark brown wool habit with a hood, a rope belt and leather sandals'

async function prova(mut) {
  const load = createOfflineLoader({ globals: { AbortController, setTimeout, clearTimeout }, source: (f, s) => mut?.[0] === f ? s.replaceAll('\r', '').replace(mut[1], () => mut[2]) : s })
  const folha = load(F), ajuste = load(A)
  // toda roupa sorteada das duas camadas sai do rascunho; o resto da ficha fica
  for (const roupa of listas) for (const fim of ['', '; origin: a Tibetan person', '. A silver ring'])
    assert.equal(folha.rascunhoSemRoupa3112(gente(`the monk, a man in their early thirties with short dark hair, freckles and a small nose, wearing ${roupa}${fim}`)),
      `the monk, a man in their early thirties with short dark hair, freckles and a small nose${fim}`, roupa)
  // o que não foi sorteado não sai
  for (const ficha of [gente('the monk, wearing a brown leather jacket and dark jeans', 'autor'), gente('the monk, a man, wearing period-accurate medieval clothing'), gente('the monk, a man, wearing a red silk robe'),
    { ...gente('the wolf, wearing a red t-shirt and blue shorts'), tipo: 'animal' }, { ...gente('the robot, wearing a red t-shirt and blue shorts'), tipo: 'criatura' }])
    assert.equal(folha.rascunhoSemRoupa3112(ficha), ficha.canonica)
  // criança e adolescente ficam com a roupa de hoje no rascunho: ali ela também é proteção
  for (const quem of ['Clara, a girl about nine years old', 'the student, a person about sixteen years old', 'Tom, a boy about nine years old', 'the kid, a child about nine years old']) for (const roupa of listas) {
    const ficha = gente(`${quem} with curly black hair, freckles and a small nose, wearing ${roupa}`)
    assert.equal(folha.rascunhoSemRoupa3112(ficha), ficha.canonica)
  }
  // a ficha de verdade do roteiro passa pelo mesmo caminho
  const elenco = ajuste.elencoDoRoteiro('A monk rings the bell. The monk hears the storm. He lights a candle.')
  assert.equal(elenco.length, 1); assert.match(elenco[0].canonica, /wearing/)
  const antes = JSON.stringify(elenco)
  // desligado: a mesma mensagem de sempre
  const semA = folha.mensagensDoCasting(ROTEIRO, elenco), semB = folha.mensagensDoCasting(ROTEIRO, elenco, false)
  assert.equal(JSON.stringify(semA), JSON.stringify(semB)); assert.ok(semA[1].content.includes(elenco[0].canonica)); assert.doesNotMatch(semA[0].content, /names no outfit/)
  const com = folha.mensagensDoCasting(ROTEIRO, elenco, true)
  assert.match(com[0].content, /names no outfit needs one from you/); assert.match(com[0].content, /keep exactly those garments/); assert.match(com[0].content, /modest/)
  assert.doesNotMatch(com[1].content, /wearing/); assert.equal(com[0].content.replace(/A human draft that names no outfit.*?Keep every outfit modest\. /, ''), semA[0].content)
  assert.equal(JSON.stringify(elenco), antes, 'a ficha do filme não muda ao montar a mensagem')
  // a chamada: as duas leituras (com e sem o pedido) vestem; desligado, nenhuma
  for (const opts of [{}, { veste: true }, { pedido: 'A monk in the snow' }, { pedido: 'A monk in the snow', veste: true }]) {
    const corpos = []
    const fetchImpl = async (_, p) => { corpos.push(JSON.parse(p.body))
      return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ characters: [{ name: elenco[0].nome, grown_up: true, adult_proof: '', description: HABITO }] }) } }] }) } }
    const r = await ajuste.elencoComCastingAjuste(ROTEIRO, elenco, { ...opts, fetchImpl, apiKey: 'k' })
    assert.equal(corpos.length, opts.pedido ? 2 : 1)
    for (const c of corpos) { assert.equal(/names no outfit/.test(c.messages[0].content), opts.veste === true); assert.equal(/wearing/.test(c.messages[1].content), opts.veste !== true) }
    assert.match(r.elenco[0].canonica, /wool habit/); assert.equal(r.casting, 'modelo')
  }
  // falhou: o filme fica com a ficha inteira de hoje, com roupa
  for (const veste of [false, true]) {
    const r = await ajuste.elencoComCastingAjuste(ROTEIRO, elenco, { veste, fetchImpl: async () => ({ ok: false }), apiKey: 'k' })
    assert.equal(r.elenco[0].canonica, elenco[0].canonica)
  }
  // quem recebe: a casa antes, o ensaio como cliente só quando pede, e todos quando abrir
  const liga = ajuste.fichaLeOPedidoLigada2812
  for (const [o, interno, publico] of [[{ casa: false }, false, true], [{ casa: false, pedido: true }, false, true], [{ casa: true }, true, true], [{ casa: true, pedido: false }, false, false],
    [{ casa: true, comoCliente: true }, false, true], [{ casa: true, comoCliente: true, pedido: true }, true, true]]) {
    assert.equal(liga(o, 'internal'), interno); assert.equal(liga(o, 'public'), publico); assert.equal(liga(o, 'off'), false)
  }
  assert.ok(['internal', 'public'].includes(folha.FICHA_VESTE_A_HISTORIA_3112))
}
// "twenty-five-year-old" não é criança; "five-year-old" é.
const idade = Function('return ' + ler(A).match(/const MENOR_NA_FICHA_2812_RE = (\/.*?\/iu)/)[1])()
for (const s of ['a twenty-five-year-old woman', 'a thirty-seven-year-old man', 'a forty five-year-old nurse', 'a woman in her thirties', 'a boyish man of 30']) assert.ok(!idade.test(s), s)
for (const s of ['a five-year-old', 'a nine-year-old girl', 'a boy', 'the kid, a child', 'a 16-year-old student', 'aged 12', 'a seventeen year old']) assert.ok(idade.test(s), s)
await prova()
const mutantes = [
  [F, '...ROUPA_CRIANCA, ...ROUPA_ADULTO, ', ''], [F, ', ...ROUPAS_DA_EPOCA_3112]', ']'], [F, "&& e.origem !== 'autor' && !MENOR", '&& !MENOR'], [F, "e.tipo === 'humano' && e.origem !== 'autor' &&", "e.origem !== 'autor' &&"],
  [F, ' && !MENOR_NO_RASCUNHO_3112_RE.test(e.canonica.split(/ wearing /i)[0])', ''], [F, 'veste ? rascunhoSemRoupa3112(e) : e.canonica', 'e.canonica'], [F, "(veste ? REGRA_DA_ROUPA_3112 : '') +", ''], [F, 'veste = false /* FICHA', 'veste = true /* FICHA'],
  [A, "'mitica'), veste)", "'mitica'))"], [A, ', opts?.veste === true)', ')'], [A, '{ ...opts, pedido: undefined }', '{ fetchImpl: opts.fetchImpl, apiKey: opts.apiKey }'],
]
for (const m of mutantes) {
  assert.equal(ler(m[0]).split(m[1]).length, 2, 'alvo único ' + m[1])
  await assert.rejects(() => prova(m), e => e.code === 'ERR_ASSERTION', 'sobreviveu ' + m[1])
}
console.log('PASS FICHA-VESTE-A-HISTORIA-3112', listas.length, 'roupas,', mutantes.length, 'mutantes mortos')
