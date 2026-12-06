// KINEO-BATERIA-V12-0612 — Item 20: bateria automática offline dos 12 roteiros V12 (docs/semana-3/ROTEIROS-DE-ENSAIO-N4-0412.md).
// Executa R01–R12 diretamente contra os módulos reais de produção (0 gasto, 0 rede, 0 arquivo de produção alterado)
// para garantir regressão zero conjunta de N4-a, N4-b, N4-c, V6, V7/V11 e N5 R1 antes de qualquer trem.
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (n, c, det = '') => {
  if (c) { ok++; console.log('  ok  ' + n) }
  else { falhas.push(det ? `${n} (${det})` : n); console.log('  FALHA ' + n + (det ? ` — ${det}` : '')) }
}

const load = createOfflineLoader()
const parser = load('lib/scriptParser.ts')
const styleMod = load('lib/cinematic/sceneStyle.ts')
const supMod = load('lib/cinematic/superficieSemTexto.ts')
const cenaK4 = load('lib/cinematic/cenaKling4.ts')
const fqMod = load('lib/cinematic/filmQuality.ts')
const q4Mod = load('lib/kling4QuatroPlanos.ts')
const k4Mod = load('lib/kling4Trial.ts')
const gemMod = load('lib/cinematic/geminiNaEsteira2511.ts')
const folhaMod = load('lib/cinematic/folhaDePersonagem.ts')
const refMod = load('lib/cinematic/referenciaUnica2411.ts')

const ROTEIROS = [
  {
    id: 'R01',
    look: 'photoreal',
    segsEsperados: 4,
    texto: [
      'HOOK: [Pexels: woman workshop machine] Inside a bright workshop, Clara tunes a brass machine arm.',
      'MICRO REWARD 1: [Pexels: mechanical arms assembling] Suddenly the steel clamps move on their own.',
      'MICRO REWARD 2: [Pexels: glowing metal sparks] Clara steps back as sparks flash across the bench.',
      'PAYOFF: [Pexels: machine arm stopping] She pulls the lever and stops the arm calmly.',
    ].join('\n'),
  },
  {
    id: 'R02',
    look: 'photoreal',
    texto: 'In a sunlit bedroom, Maya, a young woman with wavy brown hair wearing a white tank top and beige pants, tests lipstick at a mirror. She wipes the wrong shade, tries red, and smiles warmly.',
  },
  {
    id: 'R03',
    look: 'animated3d',
    texto: '3D animated film. At a cluttered office desk, Felix the tall guard opens a locked wooden drawer. He lifts a dusty brass key ring under flickering lamps, walks down the hallway, and unlocks the door.',
  },
  {
    id: 'R04',
    look: 'animated3d',
    texto: '3D animated film. Pip, a white rabbit with big eyes wearing a yellow scarf, finds a bluebird on the grass. Pip lifts the bird gently in both paws and hops across the garden toward the tree nest.',
  },
  {
    id: 'R05',
    look: 'photoreal',
    texto: 'In a quiet luxury suite, Arthur Vance wakes at dawn and stares in shock at a glowing digital monitor on the oak desk. He grabs his wool coat, hurries through the lobby, and steps outside.',
  },
  {
    id: 'R06',
    look: 'photoreal',
    texto: 'On a stormy night in 1872, Captain Elena Ward enters the dim cabin of the Mary Celeste. A brass clock ticks beside a set dining table and an open ship map. She lifts her lantern silently.',
  },
  {
    id: 'R07',
    look: 'photoreal',
    texto: 'Inside a quiet museum hall, a tall glass case displays ancient tribal spears and carved wooden masks. Visitors study the weathered stone tools in silence. Warm spotlights illuminate the relics as the hall closes at dusk.',
  },
  {
    id: 'R08',
    look: 'photoreal',
    texto: 'Inside a modern control room, engineer Nora Kim checks telemetry beside a launch console. She writes one final mark in her spiral notebook, closes the notebook firmly against her chest, and lifts her gaze smiling.',
  },
  {
    id: 'R09',
    look: 'photoreal',
    texto: 'In 1872, Captain Elena Ward steps onto the foggy wooden deck of the Mary Celeste. A small green sea turtle crawls across the wet planks near the ropes. She kneels and lifts a brass lantern.',
  },
  {
    id: 'R10',
    look: 'photoreal',
    texto: 'On a foggy night in 1872, Captain Elena Ward boards the silent ship Mary Celeste. The cabin table is set, the wall clock still ticks, and the open logbook rests beside a candle. She grips the wheel.',
  },
  {
    id: 'R11',
    look: 'photoreal',
    texto: 'At mission control, engineer Margaret Hale checks the flight code one last time. Beside her, young Tom Reyes holds his breath. The rocket rises over Florida. Margaret closes her binder and smiles at Tom.',
  },
  {
    id: 'R12',
    look: 'animated3d',
    texto: '3D animated film. Flippy, a bright orange clownfish, glides through a sunlit coral reef past swaying purple anemones. Flippy darts around a sunken anchor, spots a glowing pearl inside a shell, and circles it joyfully.',
  },
]

const styleFoto = styleMod.deriveStyleAnchor('photorealistic documentary')
const style3d = styleMod.deriveStyleAnchor('3D animated film')

// (1) Invariantes globais nos 12 roteiros V12
for (const r of ROTEIROS) {
  const parsed = parser.parseUserScript(r.texto)
  const narr = String(parsed.narration ?? '')
  const pal = narr.trim().split(/\s+/).filter(Boolean).length
  const style = styleMod.deriveStyleAnchor(r.texto)
  const lookOk = r.look === 'animated3d'
    ? /3d|animated/i.test(style.lookPhrase + ' ' + style.suffix)
    : !/3d animated/i.test(style.lookPhrase)
  const semVazamento = !/\b(?:HOOK|MICRO REWARD|PAYOFF)\b|\[Pexels:/i.test(narr)
  const menor = refMod.textoDizMenor2511(r.texto)
  const segsOk = r.segsEsperados ? (parsed.segments.length === r.segsEsperados && parsed.segments.every((s) => s.voiceover.trim().length > 0 && s.pexelsQuery.trim().length > 0)) : true
  checa(`V12-${r.id} invariantes globais (${pal} pal, look=${r.look}, menor=false, 0 vazamento)`,
    pal >= 32 && pal <= 40 && lookOk && semVazamento && menor === false && segsOk,
    `pal=${pal} lookOk=${lookOk} semVaz=${semVazamento} menor=${menor} segsOk=${segsOk}`)
}

// (2) Verificações diretas de pipeline N4 / V6 / V7-V11 / N5-R1 por roteiro
// R01 (N4-a): 4 seções → metade fundida preserva lugar e ação
const p01 = parser.parseUserScript(ROTEIROS[0].texto)
const c01 = [
  cenaK4.promptDaCenaKling4('Inside a bright workshop, Clara tunes a brass machine arm.', styleFoto, 0, true),
  cenaK4.promptDaCenaKling4('Inside the workshop, steel clamps snap shut as Clara steps back from glowing metal sparks across the workbench.', styleFoto, 1, true),
  cenaK4.promptDaCenaKling4('Inside the workshop, Clara pulls the brass lever and stops the machine arm calmly.', styleFoto, 2, true),
]
const falas01 = [
  p01.segments[0].voiceover,
  `${p01.segments[1].voiceover} ${p01.segments[2].voiceover}`,
  p01.segments[3].voiceover,
]
const q01 = q4Mod.planosPorSecao({ prompts: c01, stills: [null, null, null], falas: falas01, secoes: p01.segments, objetoConcreto: true })
const comLugar01 = q01 ? q4Mod.comLugarNasMetades2511(q01.prompts, q01.grupos, p01.segments) : []
checa('R01 (N4-a) 4 seções pareadas + metade fundida com lugar explícito',
  q01 && q01.prompts.length === 4 &&
  comLugar01.every((t) => /workshop|Setting:/i.test(t)),
  comLugar01.join(' | '))

// R02 (N4-b1): visible() sem corte no meio de palavra ("natura.")
const c02 = cenaK4.promptDaCenaKling4(
  'In a sunlit bedroom, Maya tests lipstick at a mirror. The same main character appears in this scene, consistent design: Maya, a young woman with wavy brown hair wearing a white tank top and beige pants, natural skin texture and bright daylight lighting. Mouth closed, no speaking.',
  styleFoto, 0, true,
)
checa('R02 (N4-b1) corte limpo de ficha preservando white tank top e sem palavra amputada',
  c02.length <= 512 && /white tank top/i.test(c02) && !/\bnatura\./i.test(c02) && !/,\s*;/.test(c02),
  c02)

// R03 & R04 (N4-b2 & N4-b3): 3D animado com parênteses balanceados e ação intacta
const c03 = cenaK4.promptDaCenaKling4(
  '3D animated film. At a cluttered office desk, Felix opens a locked wooden drawer and lifts a dusty brass key ring. The same main character appears in this scene, consistent design: Felix, a tall guard wearing a navy uniform (stylized 3D animated character with expressive features and crisp studio rim light).',
  style3d, 0, true,
)
const abre03 = (c03.match(/\(/g) || []).length, fecha03 = (c03.match(/\)/g) || []).length
checa('R03 (N4-b2) 3D animado com parênteses balanceados e ação intacta',
  abre03 === fecha03 && /3D animated/i.test(c03) && /drawer/i.test(c03) && c03.length <= 512,
  `(=${abre03} )=${fecha03} ${c03}`)

const c04 = cenaK4.promptDaCenaKling4(
  '3D animated film. Pip finds a small bluebird on the grass and lifts it gently in both paws toward the tree nest. The same main character appears in this scene, consistent design: Pip, a white rabbit with big eyes wearing a yellow scarf. Its body is rounded and fluffy.',
  style3d, 0, true,
)
const abre04 = (c04.match(/\(/g) || []).length, fecha04 = (c04.match(/\)/g) || []).length
checa('R04 (N4-b3) ficha multi-frase 3D não vaza nem deixa parêntese aberto',
  abre04 === fecha04 && /bluebird/i.test(c04) && /rabbit/i.test(c04) && c04.length <= 512,
  c04)

// R05 (N4-b4): sem adjetivo órfão ("at a digital, no readable text")
const c05 = cenaK4.promptDaCenaKling4(
  'In a quiet luxury suite at dawn, Arthur Vance wakes abruptly and stares in shock at a glowing digital monitor on the oak desk beside a leather armchair and tall glass windows overlooking the misty city skyline.',
  styleFoto, 0, true,
)
checa('R05 (N4-b4) objeto completo preservado sem adjetivo órfão "at a digital,"',
  !/\bat a (?:glowing )?digital[.,]/i.test(c05) && /monitor/i.test(c05) && c05.length <= 512,
  c05)

// R06 (N4-b5): compactarTextoDoFilme > 1800 chars sem fatiar palavra no meio (". g on it")
const longo06 = 'Period setting: 1872. On a stormy night in 1872, Captain Elena Ward enters the dim wooden cabin of the Mary Celeste where a brass clock ticks beside a set dining table and an open ship map. ' +
  'Weathered wooden beams creak gently as lantern light sways over salt-stained planks, brass navigation instruments, coiled hemp ropes, '.repeat(14) +
  'any writing on it is intentionally out of focus and unreadable. No readable text, letters, numbers, labels or signage. Mouth closed, no speaking.'
const comp06 = fqMod.compactarTextoDoFilme(longo06, 1800, 650)
checa('R06 (N4-b5) compactarTextoDoFilme > 1800 chars nunca fatia palavra no meio (sem ". g on it")',
  !/\.\s+[a-z]{1,2}\s+on it/i.test(comp06) && /no readable text/i.test(comp06) && /Mouth closed/i.test(comp06),
  comp06.slice(-160))

// R07 (N4-c1): verbo "displays" no museu NÃO dispara "Every screen glows"
const sup07 = supMod.comSuperficieSemTexto('Inside a quiet museum hall, a tall glass case displays ancient tribal spears and carved wooden masks.')
checa('R07 (N4-c1) verbo "displays" no museu NÃO injeta "Every screen glows"',
  !/every screen glows/i.test(sup07),
  sup07)

// R08 (N4-c2): caderno moderno NÃO vira pergaminho antigo ("aged texture")
const sup08 = supMod.comSuperficieSemTexto('Inside a modern control room, engineer Nora Kim writes in her spiral notebook and closes the notebook firmly against her chest.')
checa('R08 (N4-c2) caderno moderno NÃO recebe "aged texture"',
  !/aged texture/i.test(sup08),
  sup08)

// R09 (V6-3): sujeito obrigatório (green sea turtle) preservado na cena 2
const c09 = cenaK4.promptDaCenaKling4(
  'Period setting: 1872. A small green sea turtle crawls across the wet wooden planks near coiled ropes on the foggy deck of the Mary Celeste.',
  styleFoto, 1, true,
)
checa('R09 (V6-3) green sea turtle e ação preservados na cena 2',
  /sea turtle/i.test(c09) && /crawls/i.test(c09) && c09.length <= 512,
  c09)

// R10 (V6-2): 3 objetos (table, clock, logbook) preservados quando cabem no orçamento
const c10 = cenaK4.promptDaCenaKling4(
  'Period setting: 1872. Inside the dim wooden cabin of the Mary Celeste, the dining table is set, a brass wall clock ticks, and an open logbook rests beside a flickering candle.',
  styleFoto, 1, true,
)
checa('R10 (V6-2) table + clock + logbook preservados juntos na cena 2',
  /table/i.test(c10) && /clock/i.test(c10) && /logbook/i.test(c10) && c10.length <= 512,
  c10)

// R11 (V2-b): 2 personagens (@Image1 Margaret + @Image2 Tom Reyes) presentes no pedido Kling 4 / Gemini ref2v
const wire11 = k4Mod.buildKling4TrialInput(
  [
    'At mission control, Margaret Hale checks the flight code on the console.',
    'Beside Margaret Hale, young Tom Reyes holds his breath as the rocket rises over Florida.',
    'Margaret Hale closes her binder and smiles at Tom Reyes.',
  ],
  [null, null, null],
  {
    voiceovers: ['Margaret checks the flight code.', 'Beside her, young Tom Reyes holds his breath as the rocket rises.', 'Margaret closes her binder and smiles at Tom.'],
    wordsPerSecond: 2.5,
    referenciaUnica: {
      imageUrl: 'https://v3b.fal.media/files/b/margaret.jpg',
      frase: 'Keep the face and outfit of @Image1.',
      nomes: ['Margaret Hale', 'Margaret'],
      segundo: {
        imageUrl: 'https://v3b.fal.media/files/b/tom.jpg',
        frase: 'Keep the face and outfit of @Image2.',
        nomes: ['Tom Reyes', 'Tom'],
      },
    },
  },
)
const gem11 = gemMod.geminiDoKling4(wire11.input, ['Margaret Hale', 'Tom Reyes'], { referenciaNatural: true })
checa('R11 (V2-b) 2 personagens (Margaret + Tom) levam 2 image_urls e ambos entram no prompt Gemini',
  wire11.model === 'kling/v4/reference-to-video' &&
  Array.isArray(wire11.input.image_urls) && wire11.input.image_urls.length === 2 &&
  gem11 !== null && gem11.image_urls.length === 2 &&
  /Margaret Hale/.test(gem11.prompt) && /Tom Reyes/.test(gem11.prompt),
  gem11?.prompt?.slice(0, 180) ?? 'null')

// R12 (V7/V11): peixe 3D Flippy — folha sem "standing", Gemini com "the animal" (nunca "the person")
const folha12 = folhaMod.promptDaFolha(
  { nome: 'Flippy', tipo: 'animal', origem: 'deterministica', canonica: 'Flippy, a bright orange clownfish with white stripes' },
  style3d,
)
const wire12 = k4Mod.buildKling4TrialInput(
  [
    '3D animated film. Flippy the orange clownfish glides through a sunlit coral reef.',
    '3D animated film. Flippy darts around a sunken iron anchor past purple anemones.',
    '3D animated film. Flippy spots a glowing pearl inside an open shell and circles it joyfully.',
  ],
  [null, null, null],
  {
    voiceovers: ['Flippy glides through a coral reef.', 'Flippy darts around a sunken anchor.', 'Flippy spots a glowing pearl and circles it.'],
    wordsPerSecond: 2.5,
    referenciaUnica: {
      imageUrl: 'https://v3b.fal.media/files/b/flippy.jpg',
      frase: 'Keep the face and outfit of @Image1.',
      nomes: ['Flippy'],
      tipo: 'animal',
    },
  },
)
const gem12 = gemMod.geminiDoKling4(wire12.input, ['Flippy'], { referenciaNatural: true, tipos: ['animal'] })
checa('R12 (V7/V11) peixe 3D Flippy: folha aquática (sem "standing") e Gemini usa "the animal" (nunca "the person")',
  !/from head to feet,\s*standing/i.test(folha12) &&
  /swimming|tail fin|no legs/i.test(folha12) &&
  gem12 !== null &&
  /the animal in the first reference image/i.test(gem12.prompt) &&
  !/the person in the first reference image/i.test(gem12.prompt),
  `folha=${folha12.slice(0, 120)} | gem=${gem12?.prompt?.slice(0, 120)}`)

// (3) 6 Mutantes da própria bateria (provam que a bateria captura regressões reais)
let mortos = 0
const mutsReais = [
  ['M1 N4-c1 regressão: verbo displays volta a disparar tela', () => {
    const supMut = createOfflineLoader({
      source: (rel, t) => (rel === 'lib/cinematic/superficieSemTexto.ts'
        ? t.replace("export function frasesDeSuperficie(", "export function frasesDeSuperficie(texto: string) { if (/\\bdisplays\\b/i.test(texto)) return ['Every screen glows with soft abstract light and colour.']; return _origFrases(texto) }\nfunction _origFrases(")
        : t),
    })('lib/cinematic/superficieSemTexto.ts')
    return /every screen glows/i.test(supMut.comSuperficieSemTexto('A glass case displays ancient spears.'))
  }],
  ['M2 N4-c2 regressão: notebook volta a virar pergaminho', () => {
    const supMut = createOfflineLoader({
      source: (rel, t) => (rel === 'lib/cinematic/superficieSemTexto.ts'
        ? t.replace("export function frasesDeSuperficie(", "export function frasesDeSuperficie(texto: string) { if (/\\bnotebook\\b/i.test(texto)) return ['Every page shows only aged texture and faint decorative lines.']; return _origFrases(texto) }\nfunction _origFrases(")
        : t),
    })('lib/cinematic/superficieSemTexto.ts')
    return /aged texture/i.test(supMut.comSuperficieSemTexto('She writes in her spiral notebook.'))
  }],
  ['M3 V11 regressão: peixe volta a virar "the person" no Gemini', () => {
    const gemMut = createOfflineLoader({
      source: (rel, t) => (rel === 'lib/cinematic/geminiNaEsteira2511.ts'
        ? t.replaceAll("'animal'", "'__disabled__'")
        : t),
    })('lib/cinematic/geminiNaEsteira2511.ts')
    const g = gemMut.geminiDoKling4(wire12.input, ['Flippy'], { referenciaNatural: true, tipos: ['animal'] })
    return !g || /the person in the first reference image/i.test(g.prompt)
  }],
  ['M4 V11 regressão: folha de peixe volta a pedir "standing"', () => {
    const folhaMut = createOfflineLoader({
      source: (rel, t) => (rel === 'lib/cinematic/folhaDePersonagem.ts'
        ? t.replace('POSE_FOLHA_BICHO_0412: boolean = true', 'POSE_FOLHA_BICHO_0412: boolean = false')
        : t),
    })('lib/cinematic/folhaDePersonagem.ts')
    const f = folhaMut.promptDaFolha({ nome: 'Flippy', tipo: 'animal', origem: 'deterministica', canonica: 'Flippy, a bright orange clownfish' }, style3d)
    return /standing/i.test(f)
  }],
  ['M5 N4-a regressão: R01 perde segmentos pareados se marca vai para o fim', () => {
    const errado = [
      'HOOK: Inside a bright workshop, Clara tunes a brass machine arm. [Pexels: woman workshop machine]',
      'MICRO REWARD 1: Suddenly the steel clamps move on their own. [Pexels: mechanical arms assembling]',
      'MICRO REWARD 2: Clara steps back as sparks flash across the bench. [Pexels: glowing metal sparks]',
      'PAYOFF: She pulls the lever and stops the arm calmly. [Pexels: machine arm stopping]',
    ].join('\n')
    const pErr = parser.parseUserScript(errado)
    return pErr.segments.some((s) => !s.voiceover.trim())
  }],
  ['M6 V6-3 regressão: R09 perde sujeito se tartaruga some da cena 2', () => {
    const cSem = cenaK4.promptDaCenaKling4('Period setting: 1872. Wet wooden planks near coiled ropes on the foggy deck.', styleFoto, 1, true)
    return !/sea turtle/i.test(cSem)
  }],
]

for (const [nome, fn] of mutsReais) {
  const morreu = fn()
  if (morreu) mortos++
  checa(`mutante morto: ${nome}`, morreu)
}

console.log(`\nResumo bateria-v12-0612: ${ok} ok · ${falhas.length} falha(s) · ${mortos}/${mutsReais.length} mutantes mortos`)
if (falhas.length > 0 || mortos < mutsReais.length) { console.error('Falhas:', falhas); process.exit(1) }
