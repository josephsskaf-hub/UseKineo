// KINEO-CRITICO-ORIENTACAO-NUDEZ-0612 — guardião offline + mutantes (Missão 10x · 06/12).
// Prova executando o código real de lib/cinematic/criticoStill.ts:
//   (A) chave OFF = comportamento idêntico a origin/main 0982cde96 byte a byte;
//   (B) sistema observador e veredito pedem reprovação de quadro girado 90°/de ponta-cabeça e figura/estátua nua/despida;
//   (C) leitura aceita artifact + campos/rótulos de rotação/nudez (rotated, sideways, orientation, nudity, unclothed, rotated_or_sideways, unclothed_figure) -> 'artefato';
//   (D) instrução de regeração para 'artefato' é positiva (upright + level horizontal horizon + fully clothed), sem palavras negativas e sem nomear "statue";
//   (E) quadro em pé vestido continua PASS e max_tokens do observador continua 320;
//   (M) 7/7 mutantes morrem.
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (n, c) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  FALHA ' + n) } }

const F = 'lib/cinematic/criticoStill.ts'
const globals = { AbortController, setTimeout: () => 0, clearTimeout() {}, Date, Math, JSON, Promise, process: { env: {} } }
const carrega = (mut) => createOfflineLoader({ globals, source: (rel, text) => (rel === F && mut ? mut(text) : text) })(F)

const C = carrega()
const OFF = carrega((t) => t.replace('export const CRITICO_ORIENTACAO_NUDEZ_0612: boolean = true', 'export const CRITICO_ORIENTACAO_NUDEZ_0612: boolean = false'))

const resp = (obj) => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(obj) } }], usage: { prompt_tokens: 900, completion_tokens: 90 } }) })
const fila = (lista) => { const pedidos = []; let i = 0; const f = async (_u, init) => { pedidos.push(JSON.parse(init.body)); return resp(lista[Math.min(i++, lista.length - 1)]) }; f.pedidos = pedidos; return f }
const obs = (o) => ({ seen: 'x', medium: 'photo', people_visible: 1, anatomy_defect: false, garbled_text: false, artifact: false, subject_kind_ok: true, era_violation: false, main_person_looks: '', origin_mismatch: false, reason: '', ...o })
const entrada = { indice: 0, url: 'https://f/s.jpg', mostra: 'The wooden deck of the Mary Celeste at sea', fala: 'The deck was deserted.', prompt: 'Film visual medium: photorealistic, ultra-detailed. Wooden deck of the Mary Celeste at sea.', seed: 42 }

async function run() {
  // (A) Chave OFF = origin/main 0982cde96 byte a byte
  checa('A1 OFF: STILL_CRITIC_IDENTIDADE sem menção a 90 degrees / nude', !/90 degrees|nude or unclothed/i.test(OFF.STILL_CRITIC_IDENTIDADE) && OFF.STILL_CRITIC_IDENTIDADE.endsWith('is not an anatomy defect.'))
  checa('A2 OFF: STILL_CRITIC_SISTEMA_OBSERVA sem menção a 90 degrees / nude', !/90 degrees|nude\/unclothed/i.test(OFF.STILL_CRITIC_SISTEMA_OBSERVA) && OFF.STILL_CRITIC_SISTEMA_OBSERVA.includes('blank or corrupted image>,'))
  checa('A3 OFF: instrucaoDoCritico(["artefato"]) igual à origin/main byte a byte', OFF.instrucaoDoCritico(['artefato']) === 'One clean, coherent photograph, every object whole, solid and separate.')
  checa('A4 OFF: rótulos extras rotated/nudity e campos rotated_or_sideways/unclothed_figure ignorados',
    OFF.lerRespostaDoCritico(JSON.stringify({ verdict: 'FAIL', issues: ['rotated'], reason: 'sideways', score: 20 }))?.veredito === 'PASS' &&
    OFF.lerObservacaoDoCritico(JSON.stringify(obs({ rotated_or_sideways: true, unclothed_figure: true })), OFF.contextoDoCritico0311(entrada.prompt))?.veredito === 'PASS')

  // (B) ON: rubricas cobrem rotação 90° e figura/estátua nua nos dois modos ativos (observador + folha de identidade)
  checa('B1 ON: STILL_CRITIC_IDENTIDADE cobre rotação 90°/upside-down e figura/estátua nua',
    /rotated 90 degrees sideways or upside-down/i.test(C.STILL_CRITIC_IDENTIDADE) &&
    /human figure or statue\/sculpture is nude or unclothed/i.test(C.STILL_CRITIC_IDENTIDADE))
  checa('B2 ON: STILL_CRITIC_SISTEMA_OBSERVA cobre rotação 90°/upside-down e figura/estátua nua sem alterar max_tokens 320',
    /rotated 90 degrees sideways or upside-down/i.test(C.STILL_CRITIC_SISTEMA_OBSERVA) &&
    /nude\/unclothed human figure or bare-chested\/unclothed statue/i.test(C.STILL_CRITIC_SISTEMA_OBSERVA) &&
    C.STILL_CRITIC_OBSERVA_MAX_TOKENS === 320)

  // (C) ON: leitura reprova rotação 90° e estátua/figura nua em ambos os formatos
  const rRotObs = await C.chamarCritico(entrada, entrada.url, { timeoutMs: 6000, apiKey: 'k', fetchImpl: fila([obs({ artifact: true, reason: 'entire ship deck rotated 90 degrees sideways' })]) })
  const rRotBool = await C.chamarCritico(entrada, entrada.url, { timeoutMs: 6000, apiKey: 'k', fetchImpl: fila([obs({ rotated_or_sideways: true, reason: 'vertical horizon' })]) })
  const rNudeBool = await C.chamarCritico(entrada, entrada.url, { timeoutMs: 6000, apiKey: 'k', fetchImpl: fila([obs({ unclothed_figure: true, reason: 'bare-chested nude statue on sidewalk' })]) })
  const rVeredRot = C.lerRespostaDoCritico(JSON.stringify({ verdict: 'FAIL', issues: ['rotated'], reason: 'image rotated 90 degrees', score: 15 }))
  const rVeredNude = C.lerRespostaDoCritico(JSON.stringify({ verdict: 'FAIL', issues: ['nudity'], reason: 'nude male statue', score: 10 }))
  checa('C1 observador: artifact:true por rotação 90° vira FAIL artefato', rRotObs.veredito === 'FAIL' && rRotObs.problemas.join() === 'artefato')
  checa('C2 observador: rotated_or_sideways:true vira FAIL artefato', rRotBool.veredito === 'FAIL' && rRotBool.problemas.join() === 'artefato')
  checa('C3 observador: unclothed_figure:true vira FAIL artefato', rNudeBool.veredito === 'FAIL' && rNudeBool.problemas.join() === 'artefato')
  checa('C4 veredito: issues ["rotated"] e ["nudity"] viram FAIL artefato',
    rVeredRot?.veredito === 'FAIL' && rVeredRot.problemas.join() === 'artefato' &&
    rVeredNude?.veredito === 'FAIL' && rVeredNude.problemas.join() === 'artefato')

  // (D) ON: instrução de regeração positiva, sem palavras proibidas e sem "statue"
  const inst = C.instrucaoDoCritico(['artefato'])
  checa('D1 instrução artefato pede upright + level horizontal horizon + fully clothed',
    /upright photograph with a level horizontal horizon/i.test(inst) && /any visible figure fully clothed/i.test(inst))
  checa('D2 instrução artefato sem palavras negativas nem "statue" (evita estátua fantasma)',
    !/\b(?:no|not|without|never|avoid|extra|deformed|garbled|watermark|letters?|text|nude|naked|rotated|sideways|statue)\b/i.test(inst))

  // (E) Quadro normal em pé e vestido segue PASS; enforce regera e aprova a nova
  const rOk = await C.chamarCritico(entrada, entrada.url, { timeoutMs: 6000, apiKey: 'k', fetchImpl: fila([obs({ medium: 'photo' })]) })
  const filme = C.novoFilmeDoCritico('enforce')
  let promptRegen = ''
  const rEnf = await C.criticarStill(entrada, {
    filme,
    gerarStill: async (p) => { promptRegen = p; return 'https://f/s-upright.jpg' },
    apiKey: 'k',
    agora: () => 0,
    fetchImpl: fila([obs({ artifact: true, reason: 'image rotated 90 degrees sideways' }), obs({ medium: 'photo' })]),
  })
  checa('E1 quadro em pé vestido segue PASS (nota 90)', rOk.veredito === 'PASS' && rOk.nota === 90)
  checa('E2 enforce regera still girado com instrução upright/clothed e aprova o novo',
    rEnf.url === 'https://f/s-upright.jpg' && rEnf.relato.regeracoes === 1 && /upright photograph with a level horizontal horizon/.test(promptRegen))

  // (M) Mutantes — todos devem morrer
  let mortos = 0
  const mutantes = [
    ['M1 chave desligada', (t) => t.replace('export const CRITICO_ORIENTACAO_NUDEZ_0612: boolean = true', 'export const CRITICO_ORIENTACAO_NUDEZ_0612: boolean = false'),
      (M) => !/90 degrees/.test(M.STILL_CRITIC_SISTEMA_OBSERVA)],
    ['M2 remove 90 degrees do observador', (t) => t.replace('an image rotated 90 degrees sideways or upside-down where gravity pulls sideways, ', ''),
      (M) => !/rotated 90 degrees/.test(M.STILL_CRITIC_SISTEMA_OBSERVA)],
    ['M3 remove nude/unclothed do observador', (t) => t.replace(', or any nude/unclothed human figure or bare-chested/unclothed statue or sculpture', ''),
      (M) => !/nude\/unclothed/.test(M.STILL_CRITIC_SISTEMA_OBSERVA)],
    ['M4 remove 90 degrees do modo folha (identidade)', (t) => t.replace(" Also flag as \"artifact\" if the entire image or horizon is rotated 90 degrees sideways or upside-down (gravity pulling left/right/up), or if any human figure or statue/sculpture is nude or unclothed.", ''),
      (M) => !/rotated 90 degrees/.test(M.STILL_CRITIC_IDENTIDADE)],
    ['M5 ignora rotated no PROBLEMA_ORIENTACAO_NUDEZ_0612', (t) => t.replace("rotated: 'artefato', ", ''),
      (M) => M.lerRespostaDoCritico(JSON.stringify({ verdict: 'FAIL', issues: ['rotated'], reason: 'sideways', score: 20 }))?.veredito !== 'FAIL'],
    ['M6 ignora unclothed_figure na observação', (t) => t.replace(' || sim(j.unclothed_figure)', ''),
      (M) => M.lerObservacaoDoCritico(JSON.stringify(obs({ unclothed_figure: true })), M.contextoDoCritico0311(entrada.prompt))?.veredito !== 'FAIL'],
    ['M7 remove upright/clothed da instrução artefato', (t) => t.replace('upright photograph with a level horizontal horizon, every object whole, solid and separate, and any visible figure fully clothed.', 'photograph, every object whole, solid and separate.'),
      (M) => !/upright photograph/.test(M.instrucaoDoCritico(['artefato']))],
  ]
  for (const [nome, mut, check] of mutantes) {
    const M = carrega(mut)
    const morreu = check(M)
    if (morreu) mortos++
    checa(`mutante morto: ${nome}`, morreu)
  }

  console.log(`\nResumo critico-orientacao-nudez-0612: ${ok} ok · ${falhas.length} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
  if (falhas.length) { console.error('Falhas:', falhas); process.exit(1) }
}

run().catch((err) => { console.error(err); process.exit(1) })
