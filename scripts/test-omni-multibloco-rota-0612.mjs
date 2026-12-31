// KINEO-OMNI-MULTIBLOCO-ROTA-0612 — guardião offline + execução real do buildCreatomateSource (Item 8 · Missão 10x · 06/12).
// Prova executando o código real de lib/cinematic/omniMultiBlocoRota0612.ts + lib/compose.ts (buildCreatomateSource)
// e verificando a ligação em app/api/generate-video-cinematic/route.ts:
//   (A) OFF, !casaExata e duration<=15 retornam null (origin/main byte a byte; dry_run 15 s intacto);
//   (B) dry_run 17 s ([9,8]), 30 s 16:9 ([15,15]) e 54 s ([14,14,13,13]) montam prévia completa com custo e compose_preview;
//   (C) buildCreatomateSource REAL sobre os 2 blocos (17 s) e 4 blocos (54 s) produz clipes em sequência com volume '0%',
//       UMA faixa de voz contínua, legendas contínuas e resolução exata (9:16 e 16:9);
//   (D) route.ts liga montarEnsaioOmniMultiBloco0612 dentro de body.dry_run === true com OMNI_MULTIBLOCO_0612 e casaExata0212;
//   (M) 7/7 mutantes morrem.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (n, c) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  FALHA ' + n) } }

const MOD = 'lib/cinematic/omniMultiBlocoRota0612.ts'
const COMPOSE = 'lib/compose.ts'
const ROUTE = 'app/api/generate-video-cinematic/route.ts'

const carrega = (mut) => createOfflineLoader({
  source: (rel, text) => (rel === MOD && mut ? mut(text) : text),
})(MOD)
const carregaCompose = () => createOfflineLoader({
  globals: { console: { log() {}, warn() {}, error() {} }, process: { env: {} } },
  mocks: {
    '@/lib/narration/elevenlabs': { generateElevenLabsTTS: () => { throw new Error('offline') } },
    '@/lib/narration/elevenlabs-voice-id': { resolveElevenLabsVoiceId: () => 'v' },
    '@/lib/supabase/admin': { createAdminClient: () => { throw new Error('offline') } },
  },
})(COMPOSE)

const M = carrega()
const C = carregaCompose()
const ROTA = fs.readFileSync(ROUTE, 'utf8').replace(/\r\n/g, '\n')

const MARY_17S = {
  casaExata: true,
  segundosAlvo: 17,
  aspecto: '9:16',
  estiloVisual: 'Photorealistic 19th-century maritime cinema',
  narracaoCompleta: 'The ghost ship Mary Celeste was found drifting with no crew aboard. Its wooden deck stood empty. Inside the cabin, the logbook lay open on the table.',
  cenas: [
    { prompt: 'Wide shot of the 1872 wooden sailing ship Mary Celeste drifting in Atlantic fog.', voiceover: 'The ghost ship Mary Celeste was found drifting with no crew aboard.', seconds: 6, stillUrl: 'https://fal.test/mc1.jpg' },
    { prompt: 'Tracking shot across the deserted wooden deck with slack ropes.', voiceover: 'Its wooden deck stood empty.', seconds: 6 },
    { prompt: 'Dim 1872 wooden cabin with brass compass and open logbook.', voiceover: 'Inside the cabin, the logbook lay open on the table.', seconds: 5 },
  ],
}

const JULES_54S = {
  casaExata: true,
  segundosAlvo: 54,
  aspecto: '9:16',
  estiloVisual: 'Photorealistic 1980s sports documentary',
  narracaoCompleta: 'Football most famous golden trophy vanished without a trace. Brazil won the Jules Rimet Cup permanently in 1970. In December 1983 thieves broke into the headquarters in Rio and stole it. Investigators suspect it was melted down into gold bars. Police arrested suspects yet the trophy never reappeared. Years earlier in 1966 a dog named Pickles rescued it in London.',
  referencias: [{ url: 'https://fal.test/pickles.jpg', tipo: 'animal', descricao: 'Pickles, a black and white mixed-breed dog' }],
  cenas: [
    { prompt: 'Packed 1970 stadium cheering as the golden cup rises under floodlights.', voiceover: 'Football most famous golden trophy vanished without a trace. Brazil won the Jules Rimet Cup permanently in 1970.', seconds: 9 },
    { prompt: 'Dusk exterior of the 1983 Rio headquarters with plain unmarked stone facade.', voiceover: 'In December 1983 thieves broke into the headquarters in Rio and stole it.', seconds: 9 },
    { prompt: 'Dark furnace glowing orange as molten gold pours into a crucible.', voiceover: 'Investigators suspect it was melted down into gold bars.', seconds: 9 },
    { prompt: '1980s detective desk with magnifying glass and blank manila folder.', voiceover: 'Police arrested suspects yet the trophy never reappeared.', seconds: 9 },
    { prompt: '1966 rainy London hedge where @Image1 sniffs a golden trophy cup.', voiceover: 'Years earlier in 1966 a dog named Pickles rescued it in London.', seconds: 9 },
    { prompt: 'Warm sunset over an empty football pitch.', voiceover: 'The mystery endures to this day.', seconds: 9 },
  ],
}

// (A) Chave OFF, !casaExata e duration<=15 devolvem null (origin/main byte a byte)
checa('A1 chave padrão é internal', M.OMNI_MULTIBLOCO_0612 === 'internal')
checa('A2 modo off devolve null mesmo para conta da casa', M.montarEnsaioOmniMultiBloco0612({ ...MARY_17S, modo: 'off' }) === null)
checa('A3 internal com casaExata=false devolve null (cliente intacto)', M.montarEnsaioOmniMultiBloco0612({ ...MARY_17S, casaExata: false }) === null)
checa('A4 duração 15 s devolve null (dry_run 15 s intacto byte a byte)', M.montarEnsaioOmniMultiBloco0612({ ...MARY_17S, segundosAlvo: 15 }) === null)

// (B) Prévia dry_run para 17 s, 30 s 16:9 e 54 s
const e17 = M.montarEnsaioOmniMultiBloco0612(MARY_17S)
const e30 = M.montarEnsaioOmniMultiBloco0612({ ...MARY_17S, segundosAlvo: 30, aspecto: '16:9' })
const e54 = M.montarEnsaioOmniMultiBloco0612(JULES_54S)
checa('B1 dry_run 17 s produz 2 blocos [9,8] com compose_preview e custo',
  e17 !== null && e17.blocos_qtd === 2 && JSON.stringify(e17.blocos_segundos) === '[9,8]' &&
  e17.compose_preview.kling4TrialEngine === null && e17.compose_preview.audioNativoDosClipes === 'muted')
checa('B2 dry_run 30 s 16:9 produz 2 blocos [15,15] em 16:9',
  e30 !== null && e30.aspect_ratio === '16:9' && JSON.stringify(e30.blocos_segundos) === '[15,15]' && e30.compose_preview.aspect === '16:9')
checa('B3 dry_run 54 s produz 4 blocos [14,14,13,13] todos com tem_referencia=true',
  e54 !== null && e54.blocos_qtd === 4 && JSON.stringify(e54.blocos_segundos) === '[14,14,13,13]' && e54.blocos.every((b) => b.tem_referencia === true))

// (C) Execução REAL do buildCreatomateSource (lib/compose.ts) sobre 2 blocos (16,8 s → 18 s com margem) e 4 blocos (53,6 s → 55 s com margem)
const baseMod = createOfflineLoader()('lib/cinematic/omniMultiBloco0612.ts')
const dur17ComMargem = M.segundosComMargemCompose0612(16.8) // 18 s ([9,9], útil 17,68 s > 16,8 s → zero flash de reciclagem)
const dur54ComMargem = M.segundosComMargemCompose0612(53.6) // 55 s ([14,14,14,13], útil 54,36 s > 53,6 s → zero flash)
const plano17 = baseMod.montarBlocosOmni0612({ ...MARY_17S, segundosAlvo: dur17ComMargem, modo: 'internal' })
const plano54 = baseMod.montarBlocosOmni0612({ ...JULES_54S, segundosAlvo: dur54ComMargem, modo: 'internal' })
const plano30 = baseMod.montarBlocosOmni0612({ ...MARY_17S, segundosAlvo: 30, aspecto: '16:9', modo: 'internal' })
const plano17Exato = baseMod.montarBlocosOmni0612({ ...MARY_17S, modo: 'internal' })

const ci17 = M.montagemComposeOmniMultiBloco0612({ plano: plano17, clipUrls: ['https://fal.test/b1.mp4', 'https://fal.test/b2.mp4'], voiceoverUrl: 'https://supa.test/vo17.mp3', realAudioDuration: 16.8 })
const src17 = C.buildCreatomateSource(ci17)
const videos17 = src17.elements.filter((el) => el.type === 'video')
const audios17 = src17.elements.filter((el) => el.type === 'audio' && el.source === 'https://supa.test/vo17.mp3')
const textos17 = src17.elements.filter((el) => el.type === 'text')
checa('C1 compose REAL 16,8 s com margem (18 s = [9,9], útil 17,68 s): exatamente 2 vídeos mudos (zero flash), 1 voz contínua e legendas em 9:16',
  dur17ComMargem === 18 && ci17.tempoUtilSegundos === 17.68 &&
  src17.width === 1080 && src17.height === 1920 &&
  videos17.length === 2 && videos17.every((v) => v.volume === '0%') &&
  videos17[0].source === 'https://fal.test/b1.mp4' && videos17[1].source === 'https://fal.test/b2.mp4' &&
  videos17[1].time > videos17[0].time && audios17.length === 1 && textos17.length >= 2)

const ci54 = M.montagemComposeOmniMultiBloco0612({
  plano: plano54,
  clipUrls: ['https://fal.test/j1.mp4', 'https://fal.test/j2.mp4', 'https://fal.test/j3.mp4', 'https://fal.test/j4.mp4'],
  voiceoverUrl: 'https://supa.test/vo54.mp3',
  realAudioDuration: 53.6,
})
const src54 = C.buildCreatomateSource(ci54)
const videos54 = src54.elements.filter((el) => el.type === 'video')
const audios54 = src54.elements.filter((el) => el.type === 'audio' && el.source === 'https://supa.test/vo54.mp3')
checa('C2 compose REAL 53,6 s com margem (55 s = [14,14,14,13], útil 54,36 s): exatamente 4 vídeos mudos em ordem (zero flash) e 1 voz contínua',
  dur54ComMargem === 55 && ci54.tempoUtilSegundos === 54.36 &&
  videos54.length === 4 && videos54.every((v) => v.volume === '0%') &&
  videos54.map((v) => v.source).join(',') === 'https://fal.test/j1.mp4,https://fal.test/j2.mp4,https://fal.test/j3.mp4,https://fal.test/j4.mp4' &&
  audios54.length === 1)

const ci30 = M.montagemComposeOmniMultiBloco0612({ plano: plano30, clipUrls: ['https://fal.test/a1.mp4', 'https://fal.test/a2.mp4'], voiceoverUrl: 'https://supa.test/vo30.mp3', realAudioDuration: 29.5 })
const src30 = C.buildCreatomateSource(ci30)
checa('C3 compose REAL 30 s 16:9 gera canvas 1920x1080 com 2 blocos mudos',
  src30.width === 1920 && src30.height === 1080 && src30.elements.filter((el) => el.type === 'video').length === 2)

checa('C4 montagemCompose recusa quantidade errada de URLs ou URL não-https',
  M.montagemComposeOmniMultiBloco0612({ plano: plano17, clipUrls: ['https://fal.test/b1.mp4'], voiceoverUrl: 'https://supa.test/vo17.mp3' }) === null &&
  M.montagemComposeOmniMultiBloco0612({ plano: plano17, clipUrls: ['file:///bad', 'https://fal.test/b2.mp4'], voiceoverUrl: 'https://supa.test/vo17.mp3' }) === null)

// (D) Ligação real em app/api/generate-video-cinematic/route.ts
const idxDry = ROTA.indexOf('if (body.dry_run === true && (contaDaCasaNoEnsaio2412 || isDryRunAccount(user.email)))')
const idxCall = ROTA.indexOf('const ensaioOmniMultiBloco0612 = montarEnsaioOmniMultiBloco0612(')
const idxSpread = ROTA.indexOf('...(ensaioOmniMultiBloco0612 ? { omni_multibloco_0612: ensaioOmniMultiBloco0612 } : {}),')
checa('D1 route.ts liga montarEnsaioOmniMultiBloco0612 exclusivamente dentro de dry_run === true com OMNI_MULTIBLOCO_0612 e casaExata0212',
  ROTA.includes("import { OMNI_MULTIBLOCO_0612, montarEnsaioOmniMultiBloco0612 } from '@/lib/cinematic/omniMultiBlocoRota0612'") &&
  idxDry > 0 && idxCall > idxDry && idxSpread > idxCall &&
  ROTA.slice(idxCall, idxSpread).includes('modo: contaDaCasaNoEnsaio2412 ? viaMultiBloco0612.modoDespacho : OMNI_MULTIBLOCO_0612') &&
  ROTA.slice(idxCall, idxSpread).includes('relatorioComoCliente: !!contaDaCasaNoEnsaio2412,') &&
  ROTA.slice(idxCall, idxSpread).includes('guias0812: casaExata0212,') &&
  ROTA.slice(idxCall, idxSpread).includes('casaExata: casaExata0212'))

// (M) Mutantes — 7/7 devem morrer
let mortos = 0
const mutantes = [
  ['M1 ignora modo off e força internal', (t) => t.replace('const modo = args.modo ?? OMNI_MULTIBLOCO_0612', "const modo = 'internal'"),
    (X) => X.montarEnsaioOmniMultiBloco0612({ ...MARY_17S, modo: 'off' }) !== null],
  ['M2 ignora casaExata=false', (t) => t.replace('casaExata: args.casaExata,', 'casaExata: true,'),
    (X) => X.montarEnsaioOmniMultiBloco0612({ ...MARY_17S, casaExata: false }) !== null],
  ['M3 marca kling4TrialEngine como kling4 (quebra multi-clipe no compose)', (t) => t.replace('kling4TrialEngine: null,', "kling4TrialEngine: 'kling4' as unknown as null,"),
    (X) => X.contratoComposeOmniMultiBloco0612(plano17).kling4TrialEngine !== null],
  ['M4 remove checagem de contagem de clipUrls', (t) => t.replace('clipUrls.length !== plano.blocos.length', 'false'),
    (X) => X.montagemComposeOmniMultiBloco0612({ plano: plano17, clipUrls: ['https://fal.test/b1.mp4'], voiceoverUrl: 'https://supa.test/vo17.mp3' }) !== null],
  ['M5 aceita URL file:// nos clipes', (t) => t.replace('/^https?:\\/\\//i.test(u.trim())', 'true'),
    (X) => X.montagemComposeOmniMultiBloco0612({ plano: plano17, clipUrls: ['file:///bad', 'https://fal.test/b2.mp4'], voiceoverUrl: 'https://supa.test/vo17.mp3' }) !== null],
  ['M6 troca clipSeconds por fixo [15,15]', (t) => t.replace('const clipSeconds = plano.blocos.map((b) => b.duration)', 'const clipSeconds = [15, 15]'),
    (X) => JSON.stringify(X.contratoComposeOmniMultiBloco0612(plano17Exato).clipSeconds) !== '[9,8]'],
  ['M7 perde tem_referencia nos blocos de Jules Rimet', (t) => t.replace('Array.isArray(b.input.image_urls) && b.input.image_urls.length > 0', 'false'),
    (X) => !X.montarEnsaioOmniMultiBloco0612(JULES_54S).blocos.every((b) => b.tem_referencia === true)],
  ['M8 remove margem de 0,16 s/bloco (voltaria flash de reciclagem em 16,8 s)', (t) => t.replace('export const OMNI_PERDA_POR_BLOCO_COMPOSE_S = 0.16', 'export const OMNI_PERDA_POR_BLOCO_COMPOSE_S = 0'),
    (X) => X.segundosComMargemCompose0612(16.8) !== 18],
]
for (const [nome, mut, check] of mutantes) {
  const X = carrega(mut)
  const morreu = check(X)
  if (morreu) mortos++
  checa(`mutante morto: ${nome}`, morreu)
}

console.log(`\nResumo omni-multibloco-rota-0612: ${ok} ok · ${falhas.length} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
if (falhas.length) { console.error('Falhas:', falhas); process.exit(1) }
