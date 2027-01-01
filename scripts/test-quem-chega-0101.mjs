// node scripts/test-quem-chega-0101.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const BASE = '83b2969d3'
const ler = f => readFileSync(f, 'utf8').replaceAll('\r', '')
const base = f => execFileSync('git', ['show', BASE + ':' + f], { encoding: 'utf8', maxBuffer: 8e6 }).replaceAll('\r', '')
const [chave, historia, tomada] = ['lib/quemChega0101.ts', 'lib/historia3112.ts', 'lib/cinematic/cenaDoRoteirista3112.ts']
const fontes = new Map([chave, historia, tomada].map(f => [f, ler(f)]))
const carregar = (trocas = {}) => createOfflineLoader({ globals: { AbortController, AbortSignal, setTimeout, clearTimeout }, source: (f, t) => trocas[f] ?? fontes.get(f) ?? t })
const comModo = modo => fontes.get(chave).replace(/= '(?:internal|public)'$/m, `= '${modo}'`)

const { quemChega0101, QUEM_CHEGA_0101 } = carregar()(chave)
assert.ok(['internal', 'public'].includes(QUEM_CHEGA_0101))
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
const regra = /Call each person, animal or robot by their role plus one look: hair or build, and one garment in its own colour/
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
      assert.match(texto, /Repeat exactly those words every time the same one is seen/)
      assert.match(texto, /No two of them share a garment or a colour/)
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
function provaMotor(fonte) {
  const h = carregar({ [tomada]: fonte })(tomada), antigo = carregar({ [tomada]: base(tomada) })(tomada)
  for (const ref of ['etiqueta', 'natural', false]) for (const emPe of [true, false]) {
    const texto = [cabeca(ref), ...planos].join('\n')
    const hoje = antigo.umaTomada3112(texto, cena, 'guard', emPe)
    assert.notEqual(hoje, texto)
    assert.equal(h.umaTomada3112(texto, cena, 'guard', emPe), hoje)
    assert.equal(h.umaTomada3112(texto, cena, 'guard', emPe, false), hoje)
    const novo = h.umaTomada3112(texto, cena, 'guard', emPe, true)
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
    const limpo = h.umaTomada3112(seco, cena, 'guard', emPe, true)
    if (ref) assert.ok(!limpo.includes('Identity: '), 'a ficha no fim da linha também sai')
    assert.ok(limpo.includes('waits... then'))
    // Perto do limite vale a frase curta, e o filme segue em uma tomada.
    const medida = antigo.umaTomada3112(texto, cena, 'guard', emPe).length
    const justo = [cabeca(ref).slice(0, Math.max(0, cabeca(ref).length - (texto.length - medida) + 12)), ...planos].join('\n')
    const curto = h.umaTomada3112(justo, cena, 'guard', emPe, true)
    assert.match(curto, /ONE single continuous shot/)
  }
}
provaMotor(fontes.get(tomada))

const mutar = async (nome, fonte, de, para, prova) => {
  const nova = fonte.replace(de, para)
  assert.notEqual(nova, fonte, nome)
  let vivo = true
  try { await prova(nova) } catch { vivo = false }
  assert.equal(vivo, false, 'sobreviveu: ' + nome)
}
const H = fontes.get(historia), M = fontes.get(tomada)
await mutar('escritor sempre', H, '= !!p.emPe0101 && quemChega0101(p.casa)', '= !!p.emPe0101', provaEscritor)
await mutar('sem exclusão', H, '= !!p.emPe0101 && quemChega0101(p.casa)', '= quemChega0101(p.casa)', provaEscritor)
await mutar('escritor nunca', H, '= !!p.emPe0101 && quemChega0101(p.casa)', '= false', provaEscritor)
await mutar('sem repetir', H, 'Repeat exactly those words every time the same one is seen', 'Vary the words', provaEscritor)
await mutar('ponto dobrado', M, 'if (quemChega) acao = acao.replace', 'if (false) acao = acao.replace', provaMotor)
await mutar('reticências', M, '(?<!\\.)', '', provaMotor)
await mutar('fim da linha', M, 'if (ref && quemChega) acao', 'if (false) acao', provaMotor)
await mutar('sem volta curta', M, "comAparencia : chegada('')", 'comAparencia : comAparencia', provaMotor)
await mutar('motor sempre', M, 'const comAparencia = quemChega ?', 'const comAparencia = true ?', provaMotor)
await mutar('herda a referência', M, "' and never those of ' + referencia", "''", provaMotor)
await mutar('etiqueta solta', M, "'the first reference image'", "'<IMAGE_REF_0>'", provaMotor)
console.log('PASS QUEM-CHEGA-0101 · chave, escritor curto e cheio, motor com e sem referência, 11 mutantes')
