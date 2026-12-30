import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { filmar, PESSOA } from './test-support/filme-com-ficha-2712.mjs'

// A rota completa, inclusive o último tratamento de cada pedido. Todos os serviços são simulados.
const h = {
  ideia: 'A 3D animated short about a flower shop. Nadia is a gardener in a yellow vest. Milo is a painter with a red apron.',
  elenco: { protagonist: PESSOA('Nadia', { role_text: 'gardener', role_en: 'gardener', gender_if_stated: 'female' }), supporting: [PESSOA('Milo', { role_text: 'painter', role_en: 'painter', gender_if_stated: 'male' })] },
  falas: ['Nadia, the gardener, arrived early in the morning to prepare the store.', 'Nadia opened the old wooden windows to the square.', 'Nadia set the last blue vase on the table.', 'Then all the tulips bloomed at the same time.', 'Milo, the painter, was already in the garden with the seeds.', 'Milo took one last look at the beds of tulips.', 'Milo tied a golden ribbon around the last bouquet and headed out for the market just before noon.'],
  visuais: ['Nadia walks into an empty shop at the market', 'Nadia opens the wooden windows onto the empty street', 'Nadia places a blue vase on a wooden table', 'Rows of red tulips open in the morning light', 'Milo takes a seed bag from a rusty wheelbarrow', 'Milo walks past a long row of red tulips', 'Milo ties a golden ribbon around a bouquet of tulips'],
}
const chave = /CLIENTE_OMNI_ELENCO_2912: boolean = (?:true|false)/
const base = '82920e47727bc452abb8ca6dcff34d9e6cb54cf1'
const git = (...args) => execFileSync('git', ['--no-lazy-fetch', ...args], {encoding:'utf8',maxBuffer:5e6})
const mudaram = new Set(git('diff','--name-only',base,'--','app','lib').trim().split('\n'))
const daMain = (rel,t) => mudaram.has(rel) ? git('show',base+':'+rel) : t
const origem = (ligada) => (rel, texto) => {
  if (ligada === undefined) return texto
  if (rel !== 'lib/cinematic/quemAparece2812.ts') return texto
  assert.equal(texto.split(chave).length, 2)
  return texto.replace(chave, 'CLIENTE_OMNI_ELENCO_2912: boolean = ' + ligada)
}
async function rodar(historia, ligada, { look = 'animated3d', quebra, falha = false, duration = 30 } = {}) {
  const leituras = []
  const x = await filmar(historia, { corpo: { look, look_source: 'create_film', duration }, source: ligada === base ? daMain : origem(ligada), quebra, diz: (t, c) => {
    if (!/camera operator/.test(t)) return null
    const { cenas, elenco } = JSON.parse(c.messages[1].content)
    leituras.push(cenas)
    if (falha) return '{}'
    return JSON.stringify({ cenas: cenas.map(({ cena, CENA }) => ({ cena, camera: 'a florist', nomes: elenco.filter(p => CENA.includes(p.nome)).map(p => p.nome) })) })
  } })
  const motor = x.r.mundo.registro.filter(y => y.tipo === 'rede' && y.metodo === 'POST' && /\/google\/gemini-omni|\/kling|\/seedance\/|\/minimax/.test(y.url))
  assert.ok(motor.length, 'nenhum envio ao motor')
  const planos = motor.reduce((total, m) => total + (m.corpo.multi_prompt?.length ?? Math.max(1, (m.corpo.prompt?.match(/\(shot \d+, hard cut\)/g) ?? []).length)), 0)
  const q = x.r.json.quality_snapshot
  const prova = { elenco: q.characters, fotos: x.pedidos, referencias: q.characterReferences, motor }
  return { prova, bytes: JSON.stringify(motor), planos, video: x.video, fotos: x.refs.length, evento: x.r.evento('quem_aparece_2812')[0], leituras }
}
// O primeiro pedido usa a chave do arquivo, sem intervenção do teste.
const antes = await rodar(h), principal = await rodar(h,base)
function comparar(a, b) {
  for (const k of Object.keys(b.prova)) {
    assert.equal(JSON.stringify(a.prova[k]), JSON.stringify(b.prova[k]), k + ' diferente da main')
  }
}
assert.equal(antes.prova.elenco.length, 2)
assert.ok(antes.prova.fotos.length >= 2)
assert.match(antes.bytes, /Identity: Nadia/)
assert.match(antes.bytes, /Identity: Milo/)
assert.match(antes.bytes, /Mouth closed, no speaking[.]/)
comparar(antes, principal)
const vazia = { ...h, visuais: [...h.visuais] }
vazia.visuais[3] = 'An empty wooden chair stands in the quiet shop. No people, no human figures and no faces anywhere in this shot.'
const cadeira = await rodar(vazia)
comparar(cadeira, await rodar(vazia, base))
const detalhe = cadeira.video.flatMap(b => b.prompt.split('\n')).find(p => p.includes('wooden chair'))
assert.match(detalhe, /No people, no human figures and no faces anywhere in this shot[.]/)
assert.doesNotMatch(detalhe, /Mouth closed|Identity:/)
const depois = await rodar(h, true)
assert.notEqual(depois.bytes, principal.bytes)
console.log('Cliente 30 s igual à main', base)
assert.equal(antes.fotos, 2)
assert.equal(antes.evento.modo, 'observa')
assert.equal(depois.evento.modo, 'vale')
assert.equal(depois.evento.tentativas, 1)
assert.deepEqual(antes.video.map(b => b.imagens.length), [2, 2])
assert.deepEqual(depois.video.map(b => b.imagens), [['folha-nadia-1'], ['folha-milo-1']])
assert.ok(depois.leituras[0].at(-1).CENA.includes(h.visuais.at(-1)))
assert.ok(depois.video.at(-1).prompt.includes(h.visuais.at(-1)))
for (const [i, b] of depois.video.entries()) {
  assert.doesNotMatch(b.prompt, i ? /Nadia/i : /Milo/i)
  assert.match(b.prompt, i ? /Milo/i : /Nadia/i)
}
const falhou = await rodar(h, true, { falha: true })
assert.equal(falhou.evento.tentativas, 1)
assert.equal(falhou.bytes, antes.bytes)
console.log('3D, duas fotos: 2 + 2 → 1 + 1. Falha sem nova consulta mantém o pedido.')

// Sorteio repetível da cena, posição e cor. Só contam os planos efetivamente enviados.
let semente = 2912
const sorteia = xs => { semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0; return xs[Math.floor(semente / 2 ** 32 * xs.length)] }
let total = 0
for (let i = 0; i < 10; i++) {
  const visuais = h.visuais.map(t => t + ' near a ' + sorteia(['green', 'yellow', 'blue', 'purple']) + ' ' + sorteia(['gate', 'wall', 'bench', 'chair']) + ' at ' + sorteia(['dawn', 'sunrise', 'noon']))
  const op = i % 2 ? { look: 'photoreal' } : { look: sorteia(['animated3d', 'anime']), quebra: p => /Character reference sheet/i.test(p) && /Milo/i.test(p) }
  const filme = { ...h, visuais, ideia: i % 2 ? h.ideia.replace('3D animated', 'photorealistic') : h.ideia }
  const a = await rodar(filme, false, op), b = await rodar(filme, true, op)
  if (!(i % 2)) assert.ok(b.fotos < 2, 'a recusa de uma folha não foi simulada')
  assert.equal(b.evento?.modo, 'vale')
  assert.equal(b.leituras.length, 1)
  assert.equal(b.planos, a.planos)
  assert.equal(a.evento?.modo, 'observa')
  assert.doesNotMatch(b.video[0].prompt, /Milo/i)
  assert.doesNotMatch(b.video[1].prompt, /Nadia/i)
  total += b.planos
  console.log(i + 1, op.look, b.fotos, b.planos, 'com elenco por bloco')
}
assert.ok(total >= 60)
console.log('Planos sorteados, elenco por bloco:', total)

const desenho = await rodar({ ...h, ideia: h.ideia.replace('3D animated', 'anime') }, true, { look: 'anime' })
assert.equal(desenho.evento.modo, 'vale')
assert.deepEqual(desenho.video.map(b => b.imagens), depois.video.map(b => b.imagens))
const curta = { ...h, visuais: [h.visuais[0], h.visuais[4], 'Nadia and Milo greet a visitor by the door'],
  falas: [h.falas[0], h.falas[4], 'They opened the shop together and welcomed the first visitor.'] }
const sem = await rodar(curta, false, { duration: 15 }), com = await rodar(curta, true, { duration: 15 })
assert.equal(com.evento.modo, 'observa')
assert.equal(com.bytes, sem.bytes)
console.log('Desenho com duas fotos por filme e uma por bloco. Pedidos iguais em 15 s.')
