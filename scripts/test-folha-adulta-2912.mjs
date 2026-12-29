// FOLHA-ADULTA-2912 — no filme em 3D de gente grande, a folha de um personagem sai gente, não boneco. Desenho infantil, bicho, criatura e filme de foto ficam letra por letra como eram.
// Offline: as funções são as do produto; quem lê e quem gera a folha são de mentira.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const FOLHA = 'lib/cinematic/folhaDePersonagem.ts', JUIZ = 'lib/cinematic/juizDaFolha2411.ts'
const carrega = (trocas = {}) => createOfflineLoader({ env: { OPENAI_API_KEY: 'offline' }, source: (p, s) => { const q = p.replace(/\\/g, '/'), t = Object.entries(trocas).find(([k]) => q.endsWith(k)); return t ? t[1](s.replace(/\r\n/g, '\n')) : s } })
const uma = (de, para) => (s) => { assert.equal(s.split(de).length, 2, 'a troca muda um lugar só: ' + de.slice(0, 70)); return s.replace(de, () => para) }
const antes = carrega({ [FOLHA]: uma('${lookDaFolha2912(lookPhrase, ficha)}, sharp focus', '${lookPhrase}, sharp focus') })(FOLHA)

const pessoa = (nome, canonica, tipo = 'humano', genero = null) => ({ nome, nucleo: nome, tipo, canonica, origem: 'autor', protagonista: true, genero })
const GENTE = [pessoa('Victor Hale', 'Victor Hale is a man, exactly as the author wrote', 'humano', 'man'), pessoa('Nora Pike', 'Nora Pike is a woman in her fifties, a county detective, curly red hair, a brown wool coat', 'humano', 'woman'), pessoa('Bruno', 'Bruno is a sixteen-year-old student in a denim jacket', 'humano', 'man')]
const OUTROS = [pessoa('Teo', 'Teo is a seven-year-old boy in a yellow raincoat', 'humano', 'man'), pessoa('Rusty', 'Rusty is a small brown dog with a torn ear', 'animal'), pessoa('Orb', 'Orb is a glowing blue spirit', 'criatura')]

export async function prova(load) {
  let n = 0
  const ok = (v, m) => { assert.ok(v, m); n++ }
  const F = load(FOLHA), J = load(JUIZ), E = load('lib/cinematic/estiloBlocos2412.ts')
  const claro = E.LOOK_3D_ADULTO_2812, escuro = 'cinematic 3D animated film look, realistic environments, moody low-key lighting, deep shadows, muted desaturated colors, not photorealistic, ' + E.GENTE_ADULTA_2812
  const comuns = ['photorealistic, ultra-detailed', 'polished 3D animated film look, soft rounded shapes, bright saturated colors, not photorealistic', '2D anime style, clean lines', 'watercolor storybook illustration', 'cinematic 3D animated film look, realistic environments, moody low-key lighting, not photorealistic']
  // 1. gente no 3D adulto: gente de verdade, com o tom do filme e o que o autor escreveu
  for (const look of [claro, escuro]) for (const f of GENTE) {
    const p = F.promptDaFolha(f, { lookPhrase: look })
    ok(p.includes('a real human being of exactly the described age') && p.includes('Not a caricature, not a doll'), 'a folha pede gente')
    ok(!/3D animated film look|not photorealistic/i.test(p), 'e não pede desenho')
    ok(p.includes(f.canonica) && p.includes('one single frame') && p.includes(E.GENTE_ADULTA_2812), 'a ficha do autor e as regras da folha continuam')
    for (const parte of look === escuro ? ['moody low-key lighting', 'deep shadows', 'muted desaturated colors'] : ['detailed natural materials', 'natural light and colors']) ok(p.includes(parte), 'o tom do filme fica: ' + parte)
    ok(!/flat|combed|short hair/i.test(p.replace(f.canonica, '')), 'nenhum cabelo inventado por cima do que o autor disse')
  }
  // 2. tudo o mais, letra por letra
  for (const f of [...GENTE, ...OUTROS]) for (const look of comuns) ok(F.promptDaFolha(f, { lookPhrase: look }) === antes.promptDaFolha(f, { lookPhrase: look }), 'outro estilo não muda: ' + look)
  for (const f of OUTROS) for (const look of [claro, escuro]) ok(F.promptDaFolha(f, { lookPhrase: look }) === antes.promptDaFolha(f, { lookPhrase: look }), 'bicho, criatura e criança não mudam')
  ok(F.promptDaFolha(GENTE[0], null) === antes.promptDaFolha(GENTE[0], null), 'sem estilo, a folha de sempre')
  // 3. o conferente: gente passa, boneco volta com o pedido certo; nos outros estilos é o de antes
  const leitura = (meio) => ({ meio, personagens: 1, tracos: [], forma: null })
  const julga = async (f, look, meios, foto = false) => { const pedidos = []; let k = 0
    const r = await J.julgarAFolha({ ficha: f, url: 'https://x.invalid/1.jpg', filmeFotorreal: foto, lookPhrase: look }, { ler: async () => ({ leitura: leitura(meios[Math.min(k++, meios.length - 1)]), custoUsd: 0, erro: null }), gerar: async (i) => { pedidos.push(i); return 'https://x.invalid/2.jpg' } })
    return { url: r.url, pedidos } }
  for (const look of [claro, escuro]) {
    const a = await julga(GENTE[0], look, ['photo_or_realistic_render'])
    ok(a.url?.endsWith('1.jpg') && a.pedidos.length === 0, 'a folha de gente serve na primeira, sem pagar outra')
    const b = await julga(GENTE[1], look, ['cartoon_3d', 'photo_or_realistic_render'])
    ok(b.url?.endsWith('2.jpg') && b.pedidos.length === 1 && b.pedidos[0].includes('a real human being') && !/not photorealistic|3D animated film look/i.test(b.pedidos[0]), 'o boneco volta, e a nova folha é pedida como gente')
    for (const f of OUTROS.slice(0, 2)) { const c = await julga(f, look, ['cartoon_3d'])
    ok(c.url?.endsWith('1.jpg') && c.pedidos.length === 0, 'a criança e o cachorro em 3D continuam servindo como eram') }
  }
  const d = await julga(GENTE[0], comuns[1], ['cartoon_3d']), e = await julga(GENTE[0], comuns[1], ['photo_or_realistic_render', 'photo_or_realistic_render'])
  ok(d.url?.endsWith('1.jpg') && e.url === null, 'no desenho de sempre, boneco serve e foto não')
  const g = await julga(GENTE[0], comuns[0], ['photo_or_realistic_render'], true)
  ok(g.url?.endsWith('1.jpg'), 'no filme de foto, foto serve')
  return n
}

const total = await prova(carrega())
const mutantes = [
  ['a folha volta ao estilo do filme', { [FOLHA]: uma('${lookDaFolha2912(lookPhrase, ficha)}, sharp focus', '${lookPhrase}, sharp focus') }],
  ['bicho entra junto', { [FOLHA]: uma("|| ficha.tipo !== 'humano' || ehCrianca", '|| ehCrianca') }],
  ['criança entra junto', { [FOLHA]: uma(" || ehCrianca2612(ficha)) return lookPhrase", ') return lookPhrase') }],
  ['todo 3D vira gente', { [FOLHA]: uma('if (!lookPhrase.includes(GENTE_ADULTA_2812) ||', 'if (!/3D/.test(lookPhrase) ||') }],
  ['o tom do filme some', { [FOLHA]: uma('GENTE_ADULTA_2812, ...tom]', 'GENTE_ADULTA_2812]') }],
  ['o conferente recusa gente', { [JUIZ]: uma('real = args.filmeFotorreal || lookDela !== args.lookPhrase', 'real = args.filmeFotorreal') }],
  ['a folha nova é pedida como desenho', { [JUIZ]: uma('instrucaoDaFolhaNova(v1, lookDela)', 'instrucaoDaFolhaNova(v1, args.lookPhrase)') }],
]
for (const [nome, trocas] of mutantes) {
  let caiu = false
  try { await prova(carrega(trocas)) } catch (err) { if (err?.code !== 'ERR_ASSERTION' || /a troca muda/.test(err.message)) throw err; caiu = true }
  assert.ok(caiu, 'a contraprova tem de reprovar: ' + nome)
}
console.log(`Folha adulta: ${total} conferências, ${mutantes.length}/${mutantes.length} contraprovas`)
