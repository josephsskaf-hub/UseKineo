// KINEO-N3-CASOS-COMUNS-0312 [CEO 03/12, lista N3: "casos comuns byte a byte iguais à main"] — guardião.
// Pessoa sem profissão (Alex Carter, duas formas), homem com barba pedida (Marcus Reed, duas formas), mãe com guarda-chuva, cachorro e gato
// (live-action, desenho, conto infantil e linha de estilo) e um plano sem época: a ficha, o texto curto do Kling 4 com e sem "no readable text"
// e aplicarEpocaVisual saem byte a byte iguais ao código da main d28f26db6 (git show dos 4 arquivos tocados pelo N3). 25 saídas.
// Exceção única e nomeada (N3-f, CEO 03/12: "lugar e ação do roteiro têm prioridade"): a saída 4 — texto curto do Alex Carter "opens an old letter
// in a quiet kitchen" — perdia o lugar na main; ela tem de trazer "in a quiet kitchen" e manter as âncoras (clean-shaven), e o resto fica igual.
// Mutante: todo nome fora da tabela perde o clean-shaven (o Alex Carter muda).
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const BASE = 'd28f26db6'
const lf = (s) => s.replace(/\r\n/g, '\n')
const ARQS = ['lib/cinematic/filmQuality.ts', 'lib/cinematic/epocaVisual2411.ts', 'lib/cinematic/elencoTrava.ts', 'lib/cinematic/seresFieis.ts']
const antigo = Object.fromEntries(ARQS.map((a) => [a, execFileSync('git', ['show', `${BASE}:${a}`], { encoding: 'utf8' })]))
const roda = (ld) => {
  const T = ld('@/lib/cinematic/elencoTrava.ts'), S = ld('@/lib/cinematic/seresFieis.ts'), Q = ld('@/lib/cinematic/filmQuality.ts'), A = ld('@/lib/cinematic/sceneStyle.ts'), E = ld('@/lib/cinematic/epocaVisual2411.ts')
  const foto = A.deriveStyleAnchor('photorealistic documentary', undefined, 'photoreal'), des = A.deriveStyleAnchor('3D Pixar animated film for kids')
  const L = (o) => JSON.stringify({ age_range: '', hair: '', facial_hair: '', skin_tone: '', clothing: '', coat: '', size: '', ...o })
  const out = []
  const pessoa = (nome, desc, pedido, leit, genero = null) => {
    const f = T.travarEstiloDaFicha({ nome, nucleo: nome.split(' ').pop(), tipo: 'humano', canonica: `${nome}, ${desc}`, origem: 'autor', protagonista: true, genero }, foto, pedido)
    const c = T.fichaComAncoras(f, T.lerAncoras(L(leit))).canonica
    const cena = `Film visual medium: photorealistic, ultra-detailed. Wide shot. ${pedido} The same main character appears in this scene, consistent design: ${c}. 9:16 vertical framing, smooth camera motion, no readable text, letters, numbers, labels or signage anywhere in the frame, same photorealistic look in every scene`
    out.push(c, Q.promptCurtoDoFilmeKling4(cena, foto), Q.promptCurtoDoFilmeKling4(cena.replace(', no readable text, letters, numbers, labels or signage anywhere in the frame', ''), foto))
  }
  pessoa('Alex Carter', 'a young man in a grey hoodie', 'Alex Carter walks through a rainy city street at night, looking for his lost dog.', { age_range: '25-35', hair: 'short brown', facial_hair: 'none', skin_tone: 'light', clothing: 'grey hoodie' })
  pessoa('Alex Carter', 'exactly as the author wrote', 'Alex Carter opens an old letter in a quiet kitchen.', { age_range: '25-35', hair: 'short brown', facial_hair: 'none', skin_tone: 'light' })
  pessoa('Marcus Reed', 'a fisherman with a thick red beard', 'Marcus Reed hauls a net onto his small boat at dawn on a grey sea.', { age_range: '40-50', hair: 'red', facial_hair: 'thick red beard', skin_tone: 'fair', clothing: 'yellow rain jacket' })
  pessoa('Marcus Reed', 'a bearded man', 'Marcus Reed reads a newspaper on a park bench.', { age_range: '40-50', hair: 'dark', facial_hair: 'full dark beard', skin_tone: 'tan' })
  pessoa('Sofia Vega', 'a mother holding an umbrella', 'Sofia Vega and young Leo run across a rain-slicked square at dusk.', { age_range: '30-40', hair: 'long dark wavy', facial_hair: 'none', skin_tone: 'warm olive' })
  for (const [nome, esp] of [['Barnaby', 'dog'], ['Luna', 'cat']]) {
    const f = { nome, nucleo: esp, tipo: 'animal', canonica: `${nome}, a friendly ${esp} with true ${esp} anatomy`, origem: 'deterministica', protagonista: true, genero: null }
    out.push(T.travarEstiloDaFicha(f, foto, `${nome} the ${esp} chases a ball in the park.`).canonica, T.travarEstiloDaFicha(f, des, `${nome} the ${esp} chases a ball in the park.`).canonica)
    out.push(S.descricaoFielDoSer({ nome, tipo: 'animal', especie: esp, corDita: null, corSorteada: 'sky blue', pequeno: true, infantil: true }))
    out.push(T.linhaDeEstilo({ tipo: 'animal', nucleo: esp, canonica: `a ${esp}` }, foto))
  }
  const semEpoca = 'Film visual medium: photorealistic, ultra-detailed. Wide shot. A woman walks her dog along a quiet beach at sunset, waves rolling in. 9:16 vertical framing, no readable text, letters, numbers, labels or signage anywhere in the frame'
  out.push(E.aplicarEpocaVisual(semEpoca, undefined), Q.promptCurtoDoFilmeKling4(semEpoca, foto))
  return out
}
const velho = roda(createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => antigo[r] ?? t }))
const EXCECAO_F = 4
const difs = (troca) => {
  const novo = roda(createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => (troca && r === 'lib/cinematic/elencoTrava.ts' ? troca(lf(t)) : t) }))
  if (!/in a quiet kitchen/.test(novo[EXCECAO_F]) || /in a quiet kitchen/.test(velho[EXCECAO_F]) || !/clean-shaven/.test(novo[EXCECAO_F])) return [`saída ${EXCECAO_F} (N3-f) sem o lugar ou sem as âncoras: ${novo[EXCECAO_F]}`]
  return novo.map((s, i) => (i !== EXCECAO_F && s !== velho[i] ? `saída ${i}\n  main: ${velho[i]}\n  novo: ${s}` : '')).filter(Boolean)
}
const d = difs(null)
if (d.length) { console.error(`FAIL casos comuns diferentes da main ${BASE}\n` + d.join('\n')); process.exit(1) }
console.log(`ok · ${velho.length - 1} saídas dos casos comuns = ${BASE} byte a byte; a saída ${EXCECAO_F} ganhou o lugar (N3-f)`)
const src = lf(fs.readFileSync('lib/cinematic/elencoTrava.ts', 'utf8'))
const mut = (s) => s.replace('&& nomeEmAFeminino0312(f.nome)', '&& true')
if (mut(src) === src) { console.error('MUTANTE NÃO APLICOU'); process.exit(1) }
if (!difs(mut).length) { console.error('MUTANTE VIVO: todo nome fora da tabela perde o clean-shaven'); process.exit(1) }
console.log('morto · todo nome fora da tabela perde o clean-shaven')
console.log('PASS · 1 mutante morto')
process.exit(0)
