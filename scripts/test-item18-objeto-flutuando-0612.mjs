// KINEO-CRITICO-OBJETO-FLUTUANDO-0612 — guardião offline + 8 mutantes (Item 18 · caso real 0512-1833 Kapa).
// Prova executando lib/cinematic/criticoStill.ts real:
//  (A) Chave CRITICO_OBJETO_FLUTUANDO_0612 = false devolve b35946cce byte a byte;
//  (B) ON: modos observador e folha cobrem "floating or disconnected objects defying gravity";
//  (C) ON: leitura reprova floating/floating_object/levitating/disconnected (veredito e observação) como 'artefato';
//  (D) ON: instrução positiva de regeração pede "physically grounded on solid surfaces" sem palavras negativas nem "floating"/"statue";
//  (E) Enforce regera o still da placa flutuando sobre o mar (0512-1833) e aprova o still novo;
//  (M) 8/8 mutantes mortos.
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (n, c) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  FALHA ' + n) } }

const F = 'lib/cinematic/criticoStill.ts'
const globals = { AbortController, setTimeout: () => 0, clearTimeout() {}, Date, Math, JSON, Promise, process: { env: {} } }
const carrega = (mut) => createOfflineLoader({ globals, source: (rel, text) => (rel === F && mut ? mut(text) : text) })(F)

const C = carrega()
const OFF = carrega((t) => t.replace('export const CRITICO_OBJETO_FLUTUANDO_0612: boolean = true', 'export const CRITICO_OBJETO_FLUTUANDO_0612: boolean = false'))

const resp = (obj) => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(obj) } }], usage: { prompt_tokens: 900, completion_tokens: 90 } }) })
const fila = (lista) => { const pedidos = []; let i = 0; const f = async (_u, init) => { pedidos.push(JSON.parse(init.body)); return resp(lista[Math.min(i++, lista.length - 1)]) }; f.pedidos = pedidos; return f }
const obs = (o) => ({ seen: 'coastal cliff waves', medium: 'photo', people_visible: 0, anatomy_defect: false, garbled_text: false, artifact: false, subject_kind_ok: true, era_violation: false, main_person_looks: '', origin_mismatch: false, reason: '', ...o })
const entrada = { indice: 0, url: 'https://f/kapa.jpg', mostra: 'Dramatic ocean waves crashing against a steep coastal cliff beside a warning post on solid rock', fala: 'Waves crash against the coastal cliff.', prompt: 'Film visual medium: photorealistic, ultra-detailed. Ocean waves crashing against a steep coastal cliff.', seed: 1833 }

async function run() {
  // (A) OFF = b35946cce byte a byte
  checa('A1 OFF: sem menção a floating/disconnected nas rubricas e instrução artefato igual a b35946cce',
    !/floating or disconnected/i.test(OFF.STILL_CRITIC_SISTEMA_OBSERVA) &&
    !/floating or disconnected/i.test(OFF.STILL_CRITIC_IDENTIDADE) &&
    OFF.instrucaoDoCritico(['artefato']) === 'One clean, coherent upright photograph with a level horizontal horizon, every object whole, solid and separate, and any visible figure fully clothed.')
  checa('A2 OFF: floating/disconnected ignorados em veredito e observação',
    OFF.lerRespostaDoCritico(JSON.stringify({ verdict: 'FAIL', issues: ['floating'], reason: 'wooden board floating over sea', score: 20 }))?.veredito === 'PASS' &&
    OFF.lerObservacaoDoCritico(JSON.stringify(obs({ floating_object: true, disconnected_object: true })), OFF.contextoDoCritico0311(entrada.prompt))?.veredito === 'PASS')

  // (B) ON: rubricas cobrem objeto flutuando nos 2 modos
  checa('B1 ON: STILL_CRITIC_SISTEMA_OBSERVA e STILL_CRITIC_IDENTIDADE cobrem floating or disconnected objects defying gravity',
    /floating or disconnected objects defying gravity/i.test(C.STILL_CRITIC_SISTEMA_OBSERVA) &&
    /floating or disconnected objects defying gravity/i.test(C.STILL_CRITIC_IDENTIDADE))

  // (C) ON: leitura reprova nos 2 formatos
  const rObsArt = await C.chamarCritico(entrada, entrada.url, { timeoutMs: 6000, apiKey: 'k', fetchImpl: fila([obs({ artifact: true, reason: 'wooden sign floating in mid-air over ocean' })]) })
  const rObsFloat = await C.chamarCritico(entrada, entrada.url, { timeoutMs: 6000, apiKey: 'k', fetchImpl: fila([obs({ floating_object: true, reason: 'disconnected board hovering over waves' })]) })
  const rObsDisc = await C.chamarCritico(entrada, entrada.url, { timeoutMs: 6000, apiKey: 'k', fetchImpl: fila([obs({ disconnected_object: true, reason: 'sign hovering unsupported' })]) })
  const rVerFloat = C.lerRespostaDoCritico(JSON.stringify({ verdict: 'FAIL', issues: ['floating_object'], reason: 'sign hovering in mid-air', score: 15 }))
  const rVerDisc = C.lerRespostaDoCritico(JSON.stringify({ verdict: 'FAIL', issues: ['disconnected'], reason: 'unsupported plank over water', score: 15 }))
  checa('C1 observador: artifact / floating_object / disconnected_object viram FAIL artefato',
    rObsArt.veredito === 'FAIL' && rObsArt.problemas.join() === 'artefato' &&
    rObsFloat.veredito === 'FAIL' && rObsFloat.problemas.join() === 'artefato' &&
    rObsDisc.veredito === 'FAIL' && rObsDisc.problemas.join() === 'artefato')
  checa('C2 veredito: issues floating_object e disconnected viram FAIL artefato',
    rVerFloat?.veredito === 'FAIL' && rVerFloat.problemas.join() === 'artefato' &&
    rVerDisc?.veredito === 'FAIL' && rVerDisc.problemas.join() === 'artefato')

  // (D) ON: instrução positiva sem palavras negativas nem "floating"/"statue"
  const inst = C.instrucaoDoCritico(['artefato'])
  checa('D1 instrução artefato pede physically grounded on solid surfaces sem palavras negativas nem floating/statue',
    /physically grounded on solid surfaces/i.test(inst) &&
    !/\b(?:no|not|without|never|avoid|floating|levitating|hovering|disconnected|statue|nude|rotated)\b/i.test(inst))

  // (E) Enforce regera caso 0512-1833 e aprova a nova
  const filme = C.novoFilmeDoCritico('enforce')
  let promptRegen = ''
  const rEnf = await C.criticarStill(entrada, {
    filme,
    gerarStill: async (p) => { promptRegen = p; return 'https://f/kapa-grounded.jpg' },
    apiKey: 'k',
    agora: () => 0,
    fetchImpl: fila([obs({ floating_object: true, reason: 'wooden board floating over ocean' }), obs({ medium: 'photo' })]),
  })
  checa('E1 enforce regera still 0512-1833 com instrução grounded e aprova o novo',
    rEnf.url === 'https://f/kapa-grounded.jpg' && rEnf.relato.regeracoes === 1 && /physically grounded on solid surfaces/.test(promptRegen))

  // (M) 8 Mutantes
  let mortos = 0
  const mutantes = [
    ['M1 chave desligada', (t) => t.replace('export const CRITICO_OBJETO_FLUTUANDO_0612: boolean = true', 'export const CRITICO_OBJETO_FLUTUANDO_0612: boolean = false'),
      (M) => !/floating or disconnected/.test(M.STILL_CRITIC_SISTEMA_OBSERVA)],
    ['M2 remove floating do observador', (t) => t.replace(", or floating or disconnected objects defying gravity in mid-air without support", ''),
      (M) => !/floating or disconnected/.test(M.STILL_CRITIC_SISTEMA_OBSERVA)],
    ['M3 remove floating do modo folha', (t) => t.replace(' Also flag as "artifact" any floating or disconnected objects defying gravity (such as a sign, board or prop hovering unsupported in mid-air).', ''),
      (M) => !/floating or disconnected/.test(M.STILL_CRITIC_IDENTIDADE)],
    ['M4 ignora floating no mapa de problemas', (t) => t.replace("floating: 'artefato', ", ''),
      (M) => M.lerRespostaDoCritico(JSON.stringify({ verdict: 'FAIL', issues: ['floating'], reason: 'x', score: 20 }))?.veredito !== 'FAIL'],
    ['M5 ignora floating_object na observação', (t) => t.replace('sim(j.floating_object) || ', ''),
      (M) => M.lerObservacaoDoCritico(JSON.stringify(obs({ floating_object: true })), M.contextoDoCritico0311(entrada.prompt))?.veredito !== 'FAIL'],
    ['M6 ignora disconnected_object na observação', (t) => t.replace(' || sim(j.disconnected_object)', ''),
      (M) => M.lerObservacaoDoCritico(JSON.stringify(obs({ disconnected_object: true })), M.contextoDoCritico0311(entrada.prompt))?.veredito !== 'FAIL'],
    ['M7 remove physically grounded da instrução artefato', (t) => t.replace(' Every prop and object physically grounded on solid surfaces.', ''),
      (M) => !/physically grounded/.test(M.instrucaoDoCritico(['artefato']))],
    ['M8 vaza floating_object mesmo com chave false', (t) => t.replace('CRITICO_OBJETO_FLUTUANDO_0612 && (sim(j.floating_object)', 'true && (sim(j.floating_object)').replace('export const CRITICO_OBJETO_FLUTUANDO_0612: boolean = true', 'export const CRITICO_OBJETO_FLUTUANDO_0612: boolean = false'),
      (M) => M.lerObservacaoDoCritico(JSON.stringify(obs({ floating_object: true })), M.contextoDoCritico0311(entrada.prompt))?.veredito === 'FAIL'],
  ]
  for (const [nome, mut, check] of mutantes) {
    const M = carrega(mut)
    const morreu = check(M)
    if (morreu) mortos++
    checa(`mutante morto: ${nome}`, morreu)
  }

  console.log(`\nResumo item18-objeto-flutuando-0612: ${ok} ok · ${falhas.length} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
  if (falhas.length) { console.error('Falhas:', falhas); process.exit(1) }
}

run().catch((err) => { console.error(err); process.exit(1) })
