// KINEO-MOTORES-GUIAS-0812 — guardião offline + 14 mutantes (1+ por conserto G1/G2/G3/G7/K1/K2/K3/K4/K7 + isolamento + rota).
// Zero rede, zero banco, zero gasto. Normaliza CRLF para sobreviver ao commit no Windows.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => {
  if (cond) { ok++; console.log('  ok  ' + nome) }
  else { falhas.push(nome); console.log('  FALHA ' + nome) }
}

const MOD_GUIAS = 'lib/cinematic/motoresGuias0812.ts'
const MOD_MULTI = 'lib/cinematic/omniMultiBloco0612.ts'
const MOD_ROTA_MULTI = 'lib/cinematic/omniMultiBlocoRota0612.ts'
const MOD_DESP_MULTI = 'lib/cinematic/omniMultiBlocoDespacho0612.ts'
const MOD_PAG35 = 'lib/cinematic/omniPagante35s0612.ts'
const MOD_GEM = 'lib/cinematic/geminiNaEsteira2511.ts'
const MOD_16S = 'lib/cinematic/fatia16sSemH30612.ts'
const MOD_K4 = 'lib/kling4Trial.ts'
const MOD_ROUTE = 'app/api/generate-video-cinematic/route.ts'

const carrega = (alvo, muts = {}) =>
  createOfflineLoader({
    source: (rel, text) => {
      const norm = text.replace(/\r\n/g, '\n')
      return muts[rel] ? muts[rel](norm) : norm
    },
  })(alvo)

const G = carrega(MOD_GUIAS)
const MULTI = carrega(MOD_MULTI)
const ROTA_MULTI = carrega(MOD_ROTA_MULTI)
const DESP_MULTI = carrega(MOD_DESP_MULTI)
const PAG35 = carrega(MOD_PAG35)
const GEM = carrega(MOD_GEM)
const F16 = carrega(MOD_16S)
const K4 = carrega(MOD_K4)
const ROUTE_SRC = fs.readFileSync(MOD_ROUTE, 'utf8').replace(/\r\n/g, '\n')

// ── Fixtures ──
const REFS_2 = [
  { url: 'https://v3b.fal.media/files/b/clara.jpg', tipo: 'humano', descricao: 'Clara Mercer, 34-year-old detective with dark coat and silver watch' },
  { url: 'https://v3b.fal.media/files/b/bento.jpg', tipo: 'animal', descricao: 'Bento, a small brown terrier dog with a red bandana' },
]

const CENAS_DESIGUAIS_35S = [
  {
    prompt: 'Rainy cobblestone alley where @Image1 kneels beside @Image2 near a brass lantern.',
    voiceover: 'On a rainy autumn evening in 1954 detective Clara Mercer stepped into the narrow cobblestone alley beside her loyal terrier Bento holding a warm brass lantern close to the wet stones.',
    seconds: 12,
    stillUrl: 'https://v3b.fal.media/files/b/s1.jpg',
  },
  {
    prompt: '@Image1 opens a small wooden door inside the clockshop.',
    voiceover: 'Clara opened the workshop door.',
    seconds: 12,
    stillUrl: 'https://v3b.fal.media/files/b/s2.jpg',
  },
  {
    prompt: '@Image2 barks at a stopped grandfather clock while @Image1 inspects the gears.',
    voiceover: 'Bento spotted the stopped clock.',
    seconds: 11,
    stillUrl: 'https://v3b.fal.media/files/b/s3.jpg',
  },
]

const CENAS_45S = [
  { prompt: '@Image1 walks along a foggy pier with @Image2 at dawn.', voiceover: 'At dawn Clara walked along the foggy harbor pier with Bento.', seconds: 15, stillUrl: 'https://v3b.fal.media/files/b/a1.jpg' },
  { prompt: '@Image1 unlocks the lighthouse gate as @Image2 watches the waves.', voiceover: 'She unlocked the rusted lighthouse gate while Bento watched the cold waves.', seconds: 15, stillUrl: 'https://v3b.fal.media/files/b/a2.jpg' },
  { prompt: 'Inside the glass lantern room @Image1 lifts an old brass compass beside @Image2.', voiceover: 'Inside the lantern room she lifted an old brass compass.', seconds: 15, stillUrl: 'https://v3b.fal.media/files/b/a3.jpg' },
]

const CENAS_35S_MULTIPLANO = [
  { prompt: 'Wide harbor shot as @Image1 arrives.', voiceover: 'Clara arrived at the harbor.', seconds: 7 },
  { prompt: 'Close shot of @Image2 sniffing the wooden plank.', voiceover: 'Bento sniffed the wooden plank.', seconds: 7 },
  { prompt: '@Image1 lifts the plank revealing a key.', voiceover: 'Clara lifted the plank and found a key.', seconds: 7 },
  { prompt: '@Image1 walks toward the lighthouse door.', voiceover: 'She walked toward the lighthouse.', seconds: 7 },
  { prompt: '@Image1 and @Image2 look out at sunrise.', voiceover: 'Together they watched the sunrise.', seconds: 7 },
]

const REF_UNICA_2 = {
  nomes: ['Clara Mercer', 'Clara'],
  imageUrl: 'https://v3b.fal.media/files/b/clara.jpg',
  tipo: 'humano',
  frase: 'Keep the face and outfit of @Image1.',
  presenca: [true, true, true],
  segundo: {
    nomes: ['Thomas Vance', 'Thomas'],
    imageUrl: 'https://v3b.fal.media/files/b/thomas.jpg',
    frase: 'Keep the face and outfit of @Image2.',
    presenca: [true, false, true],
  },
}

const K4_PROMPTS = [
  'Clara Mercer opens a brass watch beside Thomas Vance in a dim 1954 clockshop, warm lamp light, no readable text. Mouth closed, no speaking.',
  'Clara Mercer examines tiny golden gears through a magnifying glass on a wooden bench, soft amber shadows, no readable text. Mouth closed, no speaking.',
  'Clara Mercer hands the repaired watch back to Thomas Vance at the doorway as dawn light enters, no readable text. Mouth closed, no speaking.',
]
const K4_VOS = [
  'In 1954 Clara opened the broken brass watch.',
  'She inspected every tiny golden gear.',
  'At dawn she returned the watch to Thomas.',
]

const K4_STILLS = [
  'https://v3b.fal.media/files/b/st1.jpg',
  'https://v3b.fal.media/files/b/st2.jpg',
  null,
]

// ── (A) Modos efetivos das 9 chaves + isolamento total de cliente externo e 'off' ──
const CHAVES_9 = [
  'OMNI_MULTIBLOCO_REF_NATURAL_0812',
  'OMNI_SEM_DIALOGO_E_CAIXA_0812',
  'OMNI_CONTINUO_E_SINCRONIA_0812',
  'OMNI_HERANCA_SEGUNDO_0812',
  'KLING4_SEM_LEGENDA_MUSICA_0812',
  'KLING4_PAPEL_SEM_TRAVAR_ROUPA_0812',
  'KLING4_ELENCO_FECHADO_0812',
  'KLING4_QUADRO_FINAL_FOLHA_0812',
  'KLING4_MID_GESTURE_HARD_CUTS_0812',
]
checa(
  'A1 as 9 chaves existem; G2 (sem diálogo e caixa) em public para todas as contas (KINEO-CONSERTO-LIGA-PARA-TODOS-1112, dono 11/12), G7 (herança) e G1 (referência natural no multibloco) em public para todas as contas (KINEO-LONGO-JA-1112, CEO 11/12 15:37/15:40), G3 internal e as cinco Kling desligadas',
  CHAVES_9.every((k) => G[k] === (k === 'OMNI_SEM_DIALOGO_E_CAIXA_0812' || k === 'OMNI_HERANCA_SEGUNDO_0812' || k === 'OMNI_MULTIBLOCO_REF_NATURAL_0812' ? 'public' : k.startsWith('KLING4_') ? 'off' : 'internal')) && MULTI.OMNI_MULTIBLOCO_SINCRONIA_FALA_0612 === false,
)

checa(
  'A2 guiaMotorLigado0812: internal liga só para casaExata=true; off nunca liga; public liga para todos',
  G.guiaMotorLigado0812('internal', true) === true &&
  G.guiaMotorLigado0812('internal', false) === false &&
  G.guiaMotorLigado0812('off', true) === false &&
  G.guiaMotorLigado0812('public', false) === true,
)

// Isolamento byte-a-byte para cliente externo (casaExata=false) e modo off
const k4Base = K4.buildKling4TrialInput(K4_PROMPTS, [], { voiceovers: K4_VOS, wordsPerSecond: 2.5, referenciaUnica: REF_UNICA_2 })
const k4Cliente = K4.buildKling4TrialInput(K4_PROMPTS, [], { voiceovers: K4_VOS, wordsPerSecond: 2.5, referenciaUnica: REF_UNICA_2, casaExata0812: false })
const k4Off = K4.buildKling4TrialInput(K4_PROMPTS, [], {
  voiceovers: K4_VOS, wordsPerSecond: 2.5, referenciaUnica: REF_UNICA_2, casaExata0812: true,
  modosGuias0812: { k1: 'off', k2: 'off', k3: 'off', k4: 'off', k7: 'off' },
})
checa(
  'A3 Kling 4: cliente externo e todas as chaves off ficam 100% byte-a-byte iguais à base',
  JSON.stringify(k4Cliente) === JSON.stringify(k4Base) && JSON.stringify(k4Off) === JSON.stringify(k4Base),
)

const gem15Base = GEM.geminiDoKling4(k4Base.input, ['Clara Mercer', 'Thomas Vance'])
const gem15Cliente = GEM.geminiDoKling4(k4Base.input, ['Clara Mercer', 'Thomas Vance'], { casaExata: false })
const gem15Off = GEM.geminiDoKling4(k4Base.input, ['Clara Mercer', 'Thomas Vance'], { casaExata: true, modoG2: 'off' })
const k4I2vBase = K4.buildKling4TrialInput(K4_PROMPTS, K4_STILLS, { voiceovers: K4_VOS, wordsPerSecond: 2.5 })
const gemI2vBase = GEM.geminiDoGratis0212('on', k4I2vBase.model, k4I2vBase.input)
const gemI2vCliente = GEM.geminiDoGratis0212('on', k4I2vBase.model, k4I2vBase.input, { casaExata: false })
const gem16Base = F16.adaptarEntradaGemini16x9_0612({ wireModel: k4Base.model, wireInput: k4Base.input, nomesRef: ['Clara Mercer', 'Thomas Vance'] })
const gem16Cliente = F16.adaptarEntradaGemini16x9_0612({ wireModel: k4Base.model, wireInput: k4Base.input, nomesRef: ['Clara Mercer', 'Thomas Vance'], casaExata: false })
checa(
  'A4 Gemini Omni 15 s (ref/i2v/16:9): o cliente externo = a base, COM o G2 (public); o off = a base sem a cláusula, byte a byte (KINEO-CONSERTO-LIGA-PARA-TODOS-1112)',
  JSON.stringify(gem15Cliente) === JSON.stringify(gem15Base) &&
  gem15Base.prompt.includes('No dialogue. No on-screen text, no white text boxes, no subtitles.') && gemI2vCliente.entrada.prompt.includes('No dialogue. No on-screen text, no white text boxes, no subtitles.') && gem16Cliente.entrada.prompt.includes('No dialogue. No on-screen text, no white text boxes, no subtitles.') &&
  !gem15Off.prompt.includes('No dialogue. No on-screen text, no white text boxes, no subtitles.') && JSON.stringify(gem15Off) === JSON.stringify({ ...gem15Base, prompt: gem15Base.prompt.replace(' ' + 'No dialogue. No on-screen text, no white text boxes, no subtitles.', '') }) &&
  JSON.stringify(gemI2vCliente) === JSON.stringify(gemI2vBase) &&
  JSON.stringify(gem16Cliente) === JSON.stringify(gem16Base),
)

// ── (B) Consertos Gemini Omni: G1, G2, G3, G7 ──
const plano45Guias = MULTI.montarBlocosOmni0612({
  casaExata: true,
  guias0812: true,
  segundosAlvo: 45,
  aspecto: '9:16',
  estiloVisual: 'Photorealistic 1950s noir cinema',
  narracaoCompleta: CENAS_45S.map((c) => c.voiceover).join(' '),
  referencias: REFS_2,
  cenas: CENAS_45S,
})
const prompts45 = plano45Guias.blocos.map((b) => String(b.input.prompt))

checa(
  'G1 multi-bloco na casa usa linguagem natural em todos os blocos com ZERO <IMAGE_REF_N> e ZERO @Image',
  plano45Guias !== null &&
  prompts45.length === 3 &&
  prompts45.every((p) => !/<IMAGE_REF_\d+>/.test(p) && !/@Image\d+/.test(p)) &&
  prompts45.every((p) => p.includes('the first reference image') && p.includes('the second reference image')) &&
  prompts45.some((p) => p.includes('the person in the first reference image')) &&
  prompts45.some((p) => p.includes('the animal in the second reference image')),
)

const gem15Casa = GEM.geminiDoKling4(k4Base.input, ['Clara Mercer', 'Thomas Vance'], { casaExata: true })
const gemI2vCasa = GEM.geminiDoGratis0212('on', k4I2vBase.model, k4I2vBase.input, { casaExata: true })
const gem16Casa = F16.adaptarEntradaGemini16x9_0612({ wireModel: k4Base.model, wireInput: k4Base.input, nomesRef: ['Clara Mercer', 'Thomas Vance'], casaExata: true })
const CLAUSULA_G2 = 'No dialogue. No on-screen text, no white text boxes, no subtitles.'
checa(
  'G2 cabeçalho "No dialogue. No on-screen text, no white text boxes, no subtitles." entra no multi-bloco, 15 s ref, 15 s i2v e 15 s 16:9',
  prompts45.every((p) => p.includes(CLAUSULA_G2)) &&
  gem15Casa.prompt.includes(CLAUSULA_G2) &&
  gemI2vCasa.entrada.prompt.includes(CLAUSULA_G2) &&
  gem16Casa.entrada.prompt.includes(CLAUSULA_G2),
)

const plano35Multi = MULTI.montarBlocosOmni0612({
  casaExata: true,
  guias0812: true,
  segundosAlvo: 35,
  aspecto: '16:9',
  estiloVisual: 'Photorealistic coastal cinema',
  narracaoCompleta: CENAS_35S_MULTIPLANO.map((c) => c.voiceover).join(' '),
  referencias: REFS_2,
  cenas: CENAS_35S_MULTIPLANO,
})
const plano35Desigual = MULTI.montarBlocosOmni0612({
  casaExata: true,
  guias0812: true,
  segundosAlvo: 35,
  aspecto: '9:16',
  estiloVisual: 'Photorealistic 1950s noir cinema',
  narracaoCompleta: CENAS_DESIGUAIS_35S.map((c) => c.voiceover).join(' '),
  referencias: REFS_2,
  cenas: CENAS_DESIGUAIS_35S,
})
const plano35DesigualSemG3 = MULTI.montarBlocosOmni0612({
  casaExata: true,
  guias0812: true,
  modosGuias0812: { g3: 'off' },
  segundosAlvo: 35,
  aspecto: '9:16',
  estiloVisual: 'Photorealistic 1950s noir cinema',
  narracaoCompleta: CENAS_DESIGUAIS_35S.map((c) => c.voiceover).join(' '),
  referencias: REFS_2,
  cenas: CENAS_DESIGUAIS_35S,
})
const CLAUSULA_G3 = 'In a single continuous shot, no scene cuts.'
checa(
  'G3 bloco de 1 plano leva "In a single continuous shot, no scene cuts." e bloco de 2+ planos não leva',
  plano45Guias.blocos.every((b) => b.planosCurtos.length === 1 && String(b.input.prompt).includes(CLAUSULA_G3)) &&
  plano35Multi.blocos.some((b) => b.planosCurtos.length >= 2 && !String(b.input.prompt).includes(CLAUSULA_G3)),
)
checa(
  'G3 sincronia de fala V1 ajusta durações dos blocos pela fala na casa (enquanto g3=off fica [12,12,11])',
  JSON.stringify(plano35DesigualSemG3.blocos.map((b) => b.duration)) === '[12,12,11]' &&
  plano35Desigual.blocos[0].duration > 12 &&
  plano35Desigual.blocos.reduce((a, b) => a + b.duration, 0) === 35,
)

checa(
  'G7 herança V2 trava idade, rosto, cabelo e aparência do 1º e do 2º personagem em TODOS os blocos',
  prompts45.every((p) =>
    p.includes('CHARACTER CONTINUITY:') &&
    p.includes('Clara Mercer') &&
    p.includes('Bento') &&
    p.includes('no age drift or face swap'),
  ),
)

// ── (C) Consertos Kling 4: K1, K2, K3, K4, K7 + teto 512 cp ──
const ligadas = { k1: 'internal', k2: 'internal', k3: 'internal', k4: 'internal', k7: 'internal' }
const padraoCasa = (stills, ref) => K4.buildKling4TrialInput(K4_PROMPTS, stills, { voiceovers: K4_VOS, wordsPerSecond: 2.5, referenciaUnica: ref, casaExata0812: true })
checa('K0 sem parâmetro nenhuma guia entra, com folha ou imagem inicial',
  JSON.stringify(padraoCasa([], REF_UNICA_2)) === JSON.stringify(k4Base) &&
  JSON.stringify(padraoCasa(K4_STILLS)) === JSON.stringify(k4I2vBase))
const k4CasaRef = K4.buildKling4TrialInput(K4_PROMPTS, [], {
  voiceovers: K4_VOS, wordsPerSecond: 2.5, referenciaUnica: REF_UNICA_2, casaExata0812: true, modosGuias0812: ligadas,
})
const shotsRef = k4CasaRef.input.multi_prompt.map((s) => s.prompt)
const k4CasaI2v = K4.buildKling4TrialInput(K4_PROMPTS, K4_STILLS, {
  voiceovers: K4_VOS, wordsPerSecond: 2.5, casaExata0812: true, modosGuias0812: ligadas,
})
const shotsI2v = k4CasaI2v.input.multi_prompt.map((s) => s.prompt)

checa(
  'K1 "No subtitles, no background music." entra em todos os planos do Kling 4 (ref2v e i2v)',
  shotsRef.every((p) => p.includes('No subtitles, no background music.')) &&
  shotsI2v.every((p) => p.includes('No subtitles, no background music.')),
)
checa(
  'K2 papel da referência diz o que não herdar sem travar roupa fixa (zero "Keep the face and outfit")',
  shotsRef.every((p) => !p.includes('Keep the face and outfit')) &&
  shotsRef[0].includes('@Image1 defines face and hair only; do not inherit backdrop or fixed wardrobe.') &&
  shotsRef[0].includes('@Image2 defines face and hair only; do not inherit backdrop or fixed wardrobe.'),
)
checa(
  'K3 elenco fechado "EXACT 2 UNIQUE CHARACTERS — NO DUPLICATES." no plano 1 com folha (e ausente em i2v sem folha)',
  shotsRef[0].includes('EXACT 2 UNIQUE CHARACTERS — NO DUPLICATES.') &&
  !shotsI2v[0].includes('UNIQUE CHARACTER'),
)
checa(
  'K4 "Finished-frame output only, no sheet grid or borders." no plano 1 com folha (e ausente em i2v sem folha)',
  shotsRef[0].includes('Finished-frame output only, no sheet grid or borders.') &&
  !shotsI2v[0].includes('Finished-frame output'),
)
checa(
  'K7 "Mid-gesture, hard cuts, no fades." no plano 1 (ref2v e i2v preservando "Scene 1: use the start image.")',
  shotsRef[0].includes('Mid-gesture, hard cuts, no fades.') &&
  shotsI2v[0].startsWith('Scene 1: use the start image. Mid-gesture, hard cuts, no fades.'),
)

// Stress de teto 512 code points com prompt longo + 2 refs + boca + K1/K2/K3/K4/K7
const longPrompt = 'Wide cinematic tracking shot through a grand Victorian train station filled with steam, golden morning sunbeams cutting through glass arches as Clara Mercer runs beside Thomas Vance holding a mysterious leather satchel past luggage carts and vintage clocks, rich film grain, no readable text. Mouth closed, no speaking.'
const k4Stress = K4.buildKling4TrialInput([longPrompt, longPrompt, longPrompt], [], {
  voiceovers: K4_VOS, wordsPerSecond: 2.5, referenciaUnica: REF_UNICA_2, casaExata0812: true, modosGuias0812: ligadas,
})
const stressShots = k4Stress.input.multi_prompt.map((s) => s.prompt)
checa(
  'K_TETO todos os planos com prompt longo + K1/K2/K3/K4/K7 ficam <= 512 code points e preservam cláusulas',
  stressShots.every((p) => Array.from(p).length <= 512) &&
  stressShots[0].includes('EXACT 2 UNIQUE CHARACTERS — NO DUPLICATES.') &&
  stressShots[0].includes('Finished-frame output only, no sheet grid or borders.') &&
  stressShots[0].includes('Mid-gesture, hard cuts, no fades.') &&
  stressShots.every((p) => p.includes('No subtitles, no background music.')),
)

// ── (D) Integração dry_run, despacho, 35 s 16:9 na casa e ligação real em route.ts ──
const ensaio35_16x9 = ROTA_MULTI.montarEnsaioOmniMultiBloco0612({
  casaExata: true,
  guias0812: true,
  segundosAlvo: 35,
  aspecto: '16:9',
  estiloVisual: 'Photorealistic widescreen documentary',
  narracaoCompleta: CENAS_35S_MULTIPLANO.map((c) => c.voiceover).join(' '),
  referencias: REFS_2,
  cenas: CENAS_35S_MULTIPLANO,
})
const via35_16x9Casa = PAG35.resolverViaMultiBloco0612({
  casaExata: true,
  planoServidor: 'creator',
  paganteAtivo: true,
  segundosAlvo: 35,
  aspecto: '16:9',
  ehStandard: true,
  estrelaAtiva: false,
  modoVoz: 'narrated',
})
const desp45 = await DESP_MULTI.despacharOmniMultiBloco0612({
  casaExata: true,
  guias0812: true,
  ehStandard: true,
  estrelaAtiva: false,
  segundosAlvo: 45,
  aspecto: '9:16',
  estiloVisual: 'Photorealistic 1950s noir cinema',
  narracaoCompleta: CENAS_45S.map((c) => c.voiceover).join(' '),
  referencias: REFS_2,
  cenas: CENAS_45S,
  submit: async (_inp, model) => ({ requestId: 'req-ok', model, submittedAt: '2026-12-08T00:00:00Z' }),
})
checa(
  'D1 35 s 16:9 na casa passa hoje via casa_internal, expõe prompt_completo no dry_run e despacha com G1/G2/G3/G7',
  via35_16x9Casa.ativa === true &&
  via35_16x9Casa.via === 'casa_internal' &&
  ensaio35_16x9 !== null &&
  ensaio35_16x9.aspect_ratio === '16:9' &&
  ensaio35_16x9.blocos.every((b) => typeof b.prompt_completo === 'string' && b.prompt_completo.includes(CLAUSULA_G2) && !/<IMAGE_REF_/.test(b.prompt_completo)) &&
  desp45 !== null &&
  desp45.ok === true &&
  desp45.prompts.every((p) => p.includes(CLAUSULA_G2) && p.includes('CHARACTER CONTINUITY:') && !/<IMAGE_REF_/.test(p)),
)

checa(
  'D2 route.ts liga casaExata0812 só no Kling 4 (submit/reserva), aplica G2 via aplicarG2NaPrimeiraLinhaOmni0812 e passa guias0812 no ensaio e despacho',
  ROUTE_SRC.includes('casaExata0812: true') &&
  ROUTE_SRC.includes("if (typeof aplicarG2NaPrimeiraLinhaOmni0812 === 'function') simples0212.entrada.prompt = aplicarG2NaPrimeiraLinhaOmni0812(simples0212.entrada.prompt, { casaExata: casa0812K4 })") && // KINEO-CONSERTO-LIGA-PARA-TODOS-1112 — sem barrar o cliente
  ROUTE_SRC.includes("if (typeof aplicarG2NaPrimeiraLinhaOmni0812 === 'function') entrada.prompt = aplicarG2NaPrimeiraLinhaOmni0812(entrada.prompt, { casaExata: casa0812K4 })") &&
  !/casa0812K4 && typeof aplicarG2NaPrimeiraLinhaOmni0812/.test(ROUTE_SRC) &&
  ROUTE_SRC.includes('guias0812: casaExata0212') &&
  G.aplicarG2NaPrimeiraLinhaOmni0812('15-second vertical 9:16 film.\n0-5 s: shot 1', { casaExata: true }) === `15-second vertical 9:16 film. ${CLAUSULA_G2}\n0-5 s: shot 1` &&
  G.aplicarG2NaPrimeiraLinhaOmni0812('15-second vertical 9:16 film.\n0-5 s: shot 1', { casaExata: false }) === `15-second vertical 9:16 film. ${CLAUSULA_G2}\n0-5 s: shot 1` &&
  G.aplicarG2NaPrimeiraLinhaOmni0812('15-second vertical 9:16 film.\n0-5 s: shot 1', { casaExata: false, modo: 'off' }) === '15-second vertical 9:16 film.\n0-5 s: shot 1',
)

// ── (M) Mutantes — 14 mutantes (1+ por cada um dos 9 consertos + isolamento + 16:9 + rota) ──
function testaMutante(nome, alvo, muts, fn) {
  const m = carrega(alvo, muts)
  let passou = false
  try { passou = fn(m) } catch { passou = false }
  checa(`M_${nome} morre`, !passou)
}

testaMutante('G1_ref_natural_off', MOD_MULTI, {
  [MOD_GUIAS]: (s) => s.replace("export const OMNI_MULTIBLOCO_REF_NATURAL_0812: ModoMotorGuia0812 = 'public'", "export const OMNI_MULTIBLOCO_REF_NATURAL_0812: ModoMotorGuia0812 = 'off'"),
}, (M) => {
  const p = M.montarBlocosOmni0612({ casaExata: true, guias0812: true, segundosAlvo: 45, aspecto: '9:16', narracaoCompleta: CENAS_45S.map((c) => c.voiceover).join(' '), referencias: REFS_2, cenas: CENAS_45S })
  return p.blocos.every((b) => !/<IMAGE_REF_\d+>/.test(String(b.input.prompt)))
})

testaMutante('G2_sem_dialogo_off', MOD_MULTI, {
  [MOD_GUIAS]: (s) => s.replace("export const OMNI_SEM_DIALOGO_E_CAIXA_0812: ModoMotorGuia0812 = 'public'", "export const OMNI_SEM_DIALOGO_E_CAIXA_0812: ModoMotorGuia0812 = 'off'"),
}, (M) => {
  const p = M.montarBlocosOmni0612({ casaExata: true, guias0812: true, segundosAlvo: 45, aspecto: '9:16', narracaoCompleta: CENAS_45S.map((c) => c.voiceover).join(' '), referencias: REFS_2, cenas: CENAS_45S })
  return p.blocos.every((b) => String(b.input.prompt).includes(CLAUSULA_G2))
})

testaMutante('G3_continuo_removido', MOD_MULTI, {
  [MOD_GUIAS]: (s) => s.replace('return OMNI_CLAUSULA_PLANO_CONTINUO_0812', "return ''"),
}, (M) => {
  const p = M.montarBlocosOmni0612({ casaExata: true, guias0812: true, segundosAlvo: 45, aspecto: '9:16', narracaoCompleta: CENAS_45S.map((c) => c.voiceover).join(' '), referencias: REFS_2, cenas: CENAS_45S })
  return p.blocos.every((b) => String(b.input.prompt).includes(CLAUSULA_G3))
})

testaMutante('G3_sincronia_v1_off', MOD_MULTI, {
  [MOD_GUIAS]: (s) => s.replace('return guiaMotorLigado0812(opts.modo ?? OMNI_CONTINUO_E_SINCRONIA_0812, opts.casaExata)', 'return false'),
}, (M) => {
  const p = M.montarBlocosOmni0612({ casaExata: true, guias0812: true, segundosAlvo: 35, aspecto: '9:16', narracaoCompleta: CENAS_DESIGUAIS_35S.map((c) => c.voiceover).join(' '), referencias: REFS_2, cenas: CENAS_DESIGUAIS_35S })
  return p.blocos[0].duration > 12
})

testaMutante('G7_heranca_segundo_off', MOD_MULTI, {
  [MOD_GUIAS]: (s) => s.replace("export const OMNI_HERANCA_SEGUNDO_0812: ModoMotorGuia0812 = 'public'", "export const OMNI_HERANCA_SEGUNDO_0812: ModoMotorGuia0812 = 'off'"),
}, (M) => {
  const p = M.montarBlocosOmni0612({ casaExata: true, guias0812: true, segundosAlvo: 45, aspecto: '9:16', narracaoCompleta: CENAS_45S.map((c) => c.voiceover).join(' '), referencias: REFS_2, cenas: CENAS_45S })
  return p.blocos.every((b) => String(b.input.prompt).includes('CHARACTER CONTINUITY:'))
})

testaMutante('K1_sem_legenda_musica_off', MOD_K4, {
  [MOD_GUIAS]: (s) => s.replace('m.k1 ?? KLING4_', 'KLING4_'),
}, (M) => {
  const out = M.buildKling4TrialInput(K4_PROMPTS, [], { voiceovers: K4_VOS, wordsPerSecond: 2.5, referenciaUnica: REF_UNICA_2, casaExata0812: true, modosGuias0812: ligadas })
  return out.input.multi_prompt.every((s) => s.prompt.includes('No subtitles, no background music.'))
})

testaMutante('K2_papel_sem_roupa_off', MOD_K4, {
  [MOD_GUIAS]: (s) => s.replace('m.k2 ?? KLING4_', 'KLING4_'),
}, (M) => {
  const out = M.buildKling4TrialInput(K4_PROMPTS, [], { voiceovers: K4_VOS, wordsPerSecond: 2.5, referenciaUnica: REF_UNICA_2, casaExata0812: true, modosGuias0812: ligadas })
  return out.input.multi_prompt.every((s) => !s.prompt.includes('Keep the face and outfit'))
})

testaMutante('K3_elenco_fechado_off', MOD_K4, {
  [MOD_GUIAS]: (s) => s.replace('m.k3 ?? KLING4_', 'KLING4_'),
}, (M) => {
  const out = M.buildKling4TrialInput(K4_PROMPTS, [], { voiceovers: K4_VOS, wordsPerSecond: 2.5, referenciaUnica: REF_UNICA_2, casaExata0812: true, modosGuias0812: ligadas })
  return out.input.multi_prompt[0].prompt.includes('EXACT 2 UNIQUE CHARACTERS — NO DUPLICATES.')
})

testaMutante('K4_quadro_final_off', MOD_K4, {
  [MOD_GUIAS]: (s) => s.replace('m.k4 ?? KLING4_', 'KLING4_'),
}, (M) => {
  const out = M.buildKling4TrialInput(K4_PROMPTS, [], { voiceovers: K4_VOS, wordsPerSecond: 2.5, referenciaUnica: REF_UNICA_2, casaExata0812: true, modosGuias0812: ligadas })
  return out.input.multi_prompt[0].prompt.includes('Finished-frame output only, no sheet grid or borders.')
})

testaMutante('K7_mid_gesture_off', MOD_K4, {
  [MOD_GUIAS]: (s) => s.replace('m.k7 ?? KLING4_', 'KLING4_'),
}, (M) => {
  const out = M.buildKling4TrialInput(K4_PROMPTS, [], { voiceovers: K4_VOS, wordsPerSecond: 2.5, referenciaUnica: REF_UNICA_2, casaExata0812: true, modosGuias0812: ligadas })
  return out.input.multi_prompt[0].prompt.includes('Mid-gesture, hard cuts, no fades.')
})

testaMutante('chave_nasce_public', MOD_GUIAS, {
  [MOD_GUIAS]: (s) => s.replace("export const OMNI_CONTINUO_E_SINCRONIA_0812: ModoMotorGuia0812 = 'internal'", "export const OMNI_CONTINUO_E_SINCRONIA_0812: ModoMotorGuia0812 = 'public'"),
}, (M) => CHAVES_9.every((k) => M[k] === (k === 'OMNI_SEM_DIALOGO_E_CAIXA_0812' || k === 'OMNI_HERANCA_SEGUNDO_0812' || k === 'OMNI_MULTIBLOCO_REF_NATURAL_0812' ? 'public' : 'internal'))) // KINEO-CONSERTO-LIGA-PARA-TODOS-1112

testaMutante('vazamento_cliente_externo', MOD_GUIAS, {
  [MOD_GUIAS]: (s) => s.replace("return modo === 'internal' && casaExata === true", "return modo === 'internal'"),
}, (M) => M.guiaMotorLigado0812('internal', false) === false)

testaMutante('G2_16x9_removido', MOD_16S, {
  [MOD_16S]: (s) => s.replace("aplicarCabecalhoSemDialogoOmni0812(cabecaPartes.join(' '), { casaExata: args.casaExata === true, modo: args.modoG2 })", "cabecaPartes.join(' ')"),
}, (M) => {
  const r = M.adaptarEntradaGemini16x9_0612({ wireModel: k4Base.model, wireInput: k4Base.input, nomesRef: ['Clara Mercer', 'Thomas Vance'], casaExata: true })
  return r.entrada.prompt.includes(CLAUSULA_G2)
})

testaMutante('G2_primeira_linha_omni', MOD_GUIAS, {
  [MOD_GUIAS]: (s) => s.replace('return `${aplicarCabecalhoSemDialogoOmni0812(prompt.slice(0, idx), opts)}${prompt.slice(idx)}`', 'return prompt'),
}, (M) => M.aplicarG2NaPrimeiraLinhaOmni0812('15-second vertical 9:16 film.\n0-5 s: shot 1', { casaExata: true }).includes(CLAUSULA_G2))

// KINEO-CONSERTO-LIGA-PARA-TODOS-1112 [dono 11/12 ~13:20] — o G2 chega ao CLIENTE: a chave e cada chamador
testaMutante('G2_volta_a_internal_cliente_perde', MOD_MULTI, {
  [MOD_GUIAS]: (s) => s.replace("export const OMNI_SEM_DIALOGO_E_CAIXA_0812: ModoMotorGuia0812 = 'public'", "export const OMNI_SEM_DIALOGO_E_CAIXA_0812: ModoMotorGuia0812 = 'internal'"),
}, (M) => {
  const p = M.montarBlocosOmni0612({ casaExata: false, guias0812: false, segundosAlvo: 45, aspecto: '9:16', narracaoCompleta: CENAS_45S.map((c) => c.voiceover).join(' '), referencias: REFS_2, cenas: CENAS_45S })
  return p.blocos.every((b) => String(b.input.prompt).includes(CLAUSULA_G2))
})
testaMutante('G2_multibloco_volta_atras_de_habilitarGuias', MOD_MULTI, {
  [MOD_MULTI]: (s) => s.replace("const cabecalhoFinal = aplicarCabecalhoSemDialogoOmni0812(cabecalhoPartes.join(' '), { casaExata: casa0812, modo: modos0812.g2 })", "const cabecalhoFinal = habilitarGuias0812 ? aplicarCabecalhoSemDialogoOmni0812(cabecalhoPartes.join(' '), { casaExata: casa0812, modo: modos0812.g2 }) : cabecalhoPartes.join(' ')"),
}, (M) => {
  const p = M.montarBlocosOmni0612({ casaExata: false, guias0812: false, segundosAlvo: 45, aspecto: '9:16', narracaoCompleta: CENAS_45S.map((c) => c.voiceover).join(' '), referencias: REFS_2, cenas: CENAS_45S })
  return p.blocos.every((b) => String(b.input.prompt).includes(CLAUSULA_G2))
})
testaMutante('G2_15s_volta_a_barrar_cliente', MOD_GEM, {
  [MOD_GEM]: (s) => s.split("const cabeca = aplicarCabecalhoSemDialogoOmni0812(cabecaBase, { casaExata: opcoes.casaExata === true, modo: opcoes.modoG2 })").join("const cabeca = opcoes.casaExata === true ? aplicarCabecalhoSemDialogoOmni0812(cabecaBase, { casaExata: true, modo: opcoes.modoG2 }) : cabecaBase"),
}, (M) => M.geminiDoKling4(k4Base.input, ['Clara Mercer', 'Thomas Vance']).prompt.includes(CLAUSULA_G2) && M.geminiDoGratis0212('on', k4I2vBase.model, k4I2vBase.input).entrada.prompt.includes(CLAUSULA_G2))
testaMutante('G2_16x9_volta_a_barrar_cliente', MOD_16S, {
  [MOD_16S]: (s) => s.replace("aplicarCabecalhoSemDialogoOmni0812(cabecaPartes.join(' '), { casaExata: args.casaExata === true, modo: args.modoG2 })", "(args.casaExata === true ? aplicarCabecalhoSemDialogoOmni0812(cabecaPartes.join(' '), { casaExata: true, modo: args.modoG2 }) : cabecaPartes.join(' '))"),
}, (M) => M.adaptarEntradaGemini16x9_0612({ wireModel: k4Base.model, wireInput: k4Base.input, nomesRef: ['Clara Mercer', 'Thomas Vance'] }).entrada.prompt.includes(CLAUSULA_G2))

console.log(`\nResumo test-motores-guias-0812: ${ok} ok, ${falhas.length} falha(s)`)
if (falhas.length > 0) process.exit(1)
