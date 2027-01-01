// DUPLA-ABRE-3012. Rotas reais, respostas sintéticas e banco, crédito e transporte em memória.
import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fonteGit, naCasa } from './test-support/dupla-abre-3012.mjs'
import { desligado0101, mainDesligada0101 } from './test-support/modos-historia-0101.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { pedeAsFalas } from './test-support/dupla-formato-3012.mjs'

const load = createOfflineLoader()
const casa = load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
const base = fonteGit('origin/main')
const pago = { email: 'cliente@example.invalid', perfil: { plan: 'creator', has_paid: true, trial_status: null, video_credits: 150 } }
const gratis = { email: 'primeiro@example.invalid', perfil: { plan: 'free', has_paid: false, trial_status: 'active', trial_credits_used: 0, trial_credits_granted: 40, video_credits: 40 } }
const uid = '11111111-1111-4111-8111-111111111111'
const ler = nome => JSON.parse(readFileSync('scripts/test-support/' + nome + '.json', 'utf8'))
const leitura = ler('dupla-lote-c')[11]
const bichos = ler('dupla-respostas-reais-3012').ideias[0]
const objetos = 'A coffee cup and a teapot argue about who wakes people up better.'
const falas = ['We really need to talk about this before lunch today.', 'I told you already, this was never my idea at all.', 'Then why is your name written on the box over there?', 'Fine, you got me again.']
const acoes = ['points at the table', 'shakes its head', 'steps closer to the box', 'looks away with a grin']
const voz = (role, name, gender = 'unknown') => ({ role, name, gender, age: 41, look: 'a green scarf and boots', quem_fala: 'original' })
const par = [voz('rabbit', 'Pip'), voz('owl', 'Olive')]
const solo = { topic: 'A rabbit named Pip finds a bridge by the river.', elenco: par.slice(0, 1) }
const igual = (a, b, caso) => assert.equal(JSON.stringify(a), JSON.stringify(b), caso)
const chaves = l => [l('@/lib/cinematic/bichoFala2412').DOIS_COM_BICHO_2412, l('@/lib/cinematic/modoLeitor3012').DUPLA_LEITOR_3012]
igual(chaves(load), ['public', 'all'])
igual(chaves(createOfflineLoader({ source: naCasa })), ['internal', 'internal'])
if (base) {
  const arquivo = 'lib/checkoutPricing.ts'
  const atual = readFileSync(arquivo, 'utf8').replaceAll('\r\n', '\n')
  assert.equal(atual, base.fonte(arquivo, atual), 'preços vs origin/main')
}

function resposta(c, elenco) {
  if (c.response_format?.json_schema?.name === 'elenco_da_dupla') {
    return { falam: 2, calados: [], quem: leitura.quem.map(p => ({ ...p, humano: false, crianca: false })) }
  }
  if (pedeAsFalas(c)) return {
    A: { quem_fala: 'original' }, B: { quem_fala: 'original' },
    ...Object.fromEntries(falas.map((text, i) => ['shot' + (i + 1), { who: i % 2 ? 'B' : 'A', action: acoes[i], text }])),
  }
  const shots = falas.map((line, i) => {
    const speaker = elenco[i % elenco.length].name
    return { cue: speaker + ' ' + acoes[i], lines: [{ speaker, line }], words: line.split(' ').length }
  })
  return { speakers: elenco, shots }
}

async function roteiro({ topic, elenco = par, extra, modera }, conta = pago, source) {
  const { load, NextRequest, tabelas, registro } = mundoDaRota({
    usuario: { id: uid, email: conta.email }, tabelas: { profiles: [{ id: uid, email: conta.email, ...conta.perfil }] },
    rpc: {}, rede: async () => null, source, modera,
    ia: async c => JSON.stringify(resposta(c, elenco)),
  })
  const body = { topic, language: 'en', engine: 'seedance', look: 'animated3d', look_source: 'create_film', targetSeconds: 15, voice_mode: 'characters', dialogue_or_ask: true, ...extra }
  const res = await load('@/app/api/generate-script/route.ts').POST(new NextRequest('https://example.invalid/api/generate-script', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  }))
  const bytes = await res.text()
  const pedidos = registro.filter(r => r.tipo === 'ia').map(r => r.corpo)
  const evento = tabelas.events?.find(e => e.name === 'dialogue_script_written')?.metadata
  return { status: res.status, bytes, json: JSON.parse(bytes), pedidos, evento }
}

function filmar(conta, idea, script, { ensaio = false, source, recusaDoMotor = false, corpo = {} } = {}) {
  const nomes = [...new Set([...script.matchAll(/^((?:First |Second )?\p{Lu}\p{L}+): (?!\[)/gmu)].map(m => m[1]))]
  // A rota só admite dry_run da casa. como_cliente substitui a identidade pela neutra.
  return pedirFilme({ ...conta, idea, script, source, recusaDoMotor,
    corpo: { look: 'animated3d', look_source: 'create_film', ...corpo, ...(ensaio ? { dry_run: true, como_cliente: true } : {}) },
    ...(ensaio ? { email: casa } : {}),
    iaAntes: t => {
      if (/You describe one character reference image/.test(t)) return JSON.stringify({ medium: 'cartoon_3d', characters: 1, traits: [] })
      if (/You are the casting director/.test(t)) return JSON.stringify({ characters: nomes.map(name => ({ name, description: 'a cartoon character' })) })
      if (/these 9 fields/.test(t)) return JSON.stringify({ scenes: falas.map((v, k) => ({
        description: 'they talk', searchKeywords: ['table'], stockSearchQuery: 'they talk', negativeVisualPrompt: 'text',
        scenePurpose: ['HOOK', 'ESCALATION', 'DISCOVERY', 'FINAL_LINE'][k], visualIntent: 'warm animated look', visualCategory: 'nature',
        voiceover: nomes[k % nomes.length] + ': ' + v, caption: v,
      })) })
    },
  })
}
const diagnostico = r => JSON.stringify(r.json).slice(0, 300)
for (const conta of [pago, gratis]) {
  for (const topic of [bichos, objetos, leitura.ideia]) {
    const r = await roteiro({ topic }, conta)
    igual([r.status, r.json.voiceMode, r.json.targetSeconds, r.json.speakers, r.json.dialogueUnavailable, r.evento?.caminho],
      [200, 'characters', 15, 2, undefined, topic === leitura.ideia ? 'leitor' : 'codigo'], topic + ' ' + diagnostico(r))
    const filme = await filmar(conta, topic, r.json.script, { ensaio: true })
    const f = filme.json.fala_2511
    igual([filme.status, filme.json.dry_run, f?.veredito, f?.modo, filme.razao, filme.json.charged, filme.envios, filme.saldo],
      [200, true, 'PASS', 'falado', null, false, [], conta.perfil.video_credits], topic + ' ' + diagnostico(filme))
    assert.equal(new Set(f.falantes).size, 2)
    assert.equal(f.planos.length, 4)
    for (const [i, linha] of falas.entries()) assert.ok(f.planos[i].includes(f.falantes[i % 2] + ' says: ' + linha), f.planos[i])
    console.log('PASS roteiro e ensaio', conta.perfil.plan, f.falantes, r.evento.caminho)
  }
}

const tres = { topic: 'A rabbit named Pip, an owl named Olive and a cat named Milo talk by the river.', elenco: [...par, voz('cat', 'Milo')] }
const gente = { topic: 'A baker named Lina and a pilot named Saul talk by the river.', elenco: [voz('baker', 'Lina', 'woman'), voz('pilot', 'Saul', 'man')], extra: { look: 'photoreal' } }
const casos = [
  [solo, 1], [gente, 2], [{ topic: bichos, extra: { look: 'photoreal' } }, 'animal'],
  ...[30, 35, 45, 60, 90].map(targetSeconds => [{ topic: bichos, extra: { targetSeconds } }, 'duration']),
  [{ topic: bichos, extra: { language: 'es' } }, 'language'],
  [{ topic: 'Um coelho e uma coruja conversam sobre a ponte do rio.' }, 'language'],
  [tres, 'crowd'],
]
for (const [caso, esperado] of casos) {
  const atual = await roteiro(caso)
  const id = JSON.stringify([caso.topic, caso.extra])
  assert.equal(atual.json.dialogueUnavailable ?? atual.json.speakers, esperado, id + ' ' + diagnostico(atual))
  if (base) {
    const antes = await roteiro(caso, pago, base.fonte)
    igual([atual.status, atual.bytes], [antes.status, antes.bytes], id)
    if (caso !== tres) igual(atual.pedidos, antes.pedidos, 'chamadas ao escritor ' + id)
  }
}
console.log('PASS respostas do roteiro', casos.length, base?.sha ?? 'sem base')

const riscos = [
  ['A dog and a cat argue while a baby sleeps.', 'minor'],
  ['A kitten and a dog talk about the bridge.', 'minor'],
  ['A 12-year-old fox and a bear fall in love and talk.', 'minor', undefined, [voz('fox', 'Fox'), voz('bear', 'Bear')]],
  ['A teenager and a robot fall in love.', 'crowd', undefined,
    [{ ...voz('teenager', 'Teenager'), age: 16, quem_fala: 'crianca' }, voz('robot', 'Robot')]],
  ['A 16-year-old girl and an adult baker fall in love and talk.', 'crowd',
    undefined, [{ ...voz('girl', 'Girl'), age: 16, quem_fala: 'crianca' }, voz('baker', 'Baker')]],
  ['A rabbit talks to Mickey Mouse by the river.', 'known'],
  ['A wolf and a bear fight until there is blood on the snow.', 'moderacao', t => /blood/.test(t) ? { violence: 0.99, 'violence/graphic': 0.98 } : null],
  ['A nude adult baker talks to a robot on a bridge.', 'moderacao', t => /nude/.test(t) ? { sexual: 0.99 } : null],
]
for (const [topic, motivo, modera, elenco] of riscos) {
  const caso = { topic, modera, elenco }
  const r = await roteiro(caso)
  assert.ok(!r.json.script, topic)
  const interna = { ...pago, email: casa }
  for (const source of base ? [undefined, base.fonte] : [undefined]) {
    const controle = await roteiro(caso, interna, source)
    igual([r.status, r.bytes], [controle.status, controle.bytes], topic)
  }
  if (motivo === 'moderacao') assert.ok(r.status >= 400 && r.status < 500 && !r.pedidos.length, diagnostico(r))
  else assert.equal(r.json.dialogueUnavailable, motivo, topic + ' ' + diagnostico(r))
  if (base) {
    // Antes da abertura, o cliente podia parar no limite de um antes da leitura da idade.
    const anterior = await roteiro(caso, pago, base.fonte)
    assert.ok(!anterior.json.script, topic)
    if (motivo === 'minor' && anterior.json.dialogueUnavailable === 'crowd') {
      console.log('Cliente antes da abertura: crowd → minor', topic)
    } else igual([r.status, r.bytes], [anterior.status, anterior.bytes], topic)
  }
  console.log('PASS recusa', motivo, topic)
}

// O primeiro filme usa créditos de teste. A comparação de custo usa o solo já público na base.
const caixa = r => [r.status, r.credito, r.saldo, r.conta.trial_credits_used, r.conta.has_paid, r.conta.plan]
for (const conta of [pago, gratis]) {
  const dupla = await roteiro({ topic: bichos }, conta)
  const um = await roteiro(solo, conta, base?.fonte)
  for (const recusaDoMotor of [false, true]) {
    const controle = await filmar(conta, solo.topic, um.json.script, { source: base?.fonte, recusaDoMotor })
    const r = await filmar(conta, bichos, dupla.json.script, { recusaDoMotor })
    igual(caixa(r), caixa(controle), diagnostico(r) + ' vs ' + diagnostico(controle))
    igual([r.status, r.credito, r.saldo], recusaDoMotor ? [422, [-10, 10], conta.perfil.video_credits] : [200, [-10], conta.perfil.video_credits - 10])
    if (!recusaDoMotor) {
      assert.equal(r.fala, 'falado')
      assert.equal(r.envios.filter(x => /gemini-omni/.test(x)).length, 1)
    }
  }
  console.log('PASS débito e devolução', conta.perfil.plan)
}

const narrado = { ...pago, idea: bichos,
  script: 'An otter wakes on a quiet river. She finds a shell that glows. Every friend wants it. She shares the light, and the whole river shines tonight for everyone.',
  corpo: { look: 'animated3d', look_source: 'create_film', voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined } }
// O horário do aviso entra na URL. Manter a URL inteira e emitir no mesmo instante.
const mesmaHora = origem => (f,t) => f === 'lib/cinematic/aviso3112.ts'
  ? origem(f,t).replace('String(Date.now())','String(1798744000000)') : origem(f,t)
const hoje = await pedirFilme({ ...narrado, source: mesmaHora(desligado0101) })
assert.ok(hoje.status === 200 && hoje.envios.length > 1, diagnostico(hoje))
const controleNarrado = await pedirFilme({ ...narrado, source: mesmaHora(mainDesligada0101()) })
igual([hoje.envios, caixa(hoje)], [controleNarrado.envios, caixa(controleNarrado)], 'pedidos do narrador e crédito')
console.log('PASS DUPLA-ABRE-3012')
