// KINEO-OMNI-MULTIBLOCO-FRASE-0612 — guardião offline + 10 mutantes (conserto pós-teste 35 s 2d88af31).
// Prova executando lib/cinematic/omniMultiBloco0612.ts real sobre o roteiro EXATO de 35 s (4 cenas para 5 frases, 3 blocos [12,12,11]):
//  (A) Chave OFF reproduz 8752b9430 byte a byte (Bloco 3 com 1 plano só, sem píer/baú separados nem 2 nomes vinculados);
//  (B) ON: Bloco 3 desdobra em 2 planos separados com hard cut (0–6 s píer + tábua + chave com Clara E Thomas; 6–11 s farol + baú de latão com Clara);
//  (C) ON: Bloco 2 e Bloco 3 shot 1 vinculam EXPLICITAMENTE os dois nomes (<IMAGE_REF_0> e <IMAGE_REF_1>) em primeiro plano quando a frase cita os dois;
//  (D) ON: shot que cita só Clara NÃO injeta Thomas;
//  (E) ON: salto de ambiente (oficina interna → píer externo) adiciona HARD CUT TO THE NEW LOCATION preservando CONTINUING IMMEDIATELY AFTER;
//  (F) Fragmento curto (< 5 palavras) funde com vizinho e horários/abreviações ("3:17", "Mr.") não quebram frase;
//  (M) 10/10 mutantes mortos.
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (n, c, det = '') => {
  if (c) { ok++; console.log('  ok  ' + n) }
  else { falhas.push(det ? `${n} (${det})` : n); console.log('  FALHA ' + n + (det ? ` — ${det}` : '')) }
}

const MOD = 'lib/cinematic/omniMultiBloco0612.ts'
const carrega = (mut) => createOfflineLoader({ source: (rel, text) => (rel === MOD && mut ? mut(text) : text) })(MOD)
const M = carrega()
const OFF = carrega((t) => t.replace('OMNI_MULTIBLOCO_PLANO_POR_FRASE_0612: boolean = true', 'OMNI_MULTIBLOCO_PLANO_POR_FRASE_0612: boolean = false'))

const ROTEIRO_35S_2D88AF31 = {
  segundosAlvo: 35,
  aspecto: '9:16',
  estiloVisual: 'Photorealistic 1954 noir mystery cinema',
  narracaoCompleta:
    'In a rain-soaked coastal town in 1954, Detective Clara Mercer stepped into a clockmaker workshop at midnight. ' +
    'Behind the wooden counter stood elderly watchmaker Thomas Vance, holding a brass pocket watch stopped at 3:17. ' +
    'Clara studied the watch beneath a warm oil lamp while Thomas pointed to a faded harbor map. ' +
    'Out on the foggy wooden pier, Clara and Thomas lifted a plank and pulled up a rusted iron key. ' +
    'Inside the abandoned lighthouse, Clara turned the iron key in a brass chest.',
  referencias: [
    { url: 'https://v3b.fal.media/files/b/clara.jpg', tipo: 'humano', descricao: 'Clara Mercer' },
    { url: 'https://v3b.fal.media/files/b/thomas.jpg', tipo: 'humano', descricao: 'Thomas Vance' },
  ],
  // Exatamente como o planejador 35 s entregou no 2d88af31: 4 cenas para 5 frases (cenas[3] juntou píer + farol!)
  cenas: [
    {
      prompt: 'Photoreal film. Period setting: 1954. Rain-soaked coastal street at midnight as Detective Clara Mercer opens the wooden glass door and steps into a clockmaker workshop. Mouth closed, no speaking.',
      voiceover: 'In a rain-soaked coastal town in 1954, Detective Clara Mercer stepped into a clockmaker workshop at midnight.',
      seconds: 9,
    },
    {
      prompt: 'Photoreal film. Period setting: 1954. Behind the wooden counter stands elderly watchmaker Thomas Vance holding a brass pocket watch stopped at 3:17. Mouth closed, no speaking.',
      voiceover: 'Behind the wooden counter stood elderly watchmaker Thomas Vance, holding a brass pocket watch stopped at 3:17.',
      seconds: 9,
    },
    {
      prompt: 'Photoreal film. Period setting: 1954. Clara studies the brass pocket watch beneath a warm oil lamp while Thomas points to a faded harbor map on the wooden desk. Mouth closed, no speaking.',
      voiceover: 'Clara studied the watch beneath a warm oil lamp while Thomas pointed to a faded harbor map.',
      seconds: 9,
    },
    {
      prompt: 'Photoreal film. Period setting: 1954. Inside a dark rusted iron doorway, Clara turns an old iron key in a heavy rusted lock. Mouth closed, no speaking.',
      voiceover: 'Out on the foggy wooden pier, Clara and Thomas lifted a plank and pulled up a rusted iron key. Inside the abandoned lighthouse, Clara turned the iron key in a brass chest.',
      seconds: 8,
    },
  ],
}

// (A) Chave OFF reproduz o comportamento antigo (1 plano no Bloco 3, sem vínculo dos 2 nomes)
const pOff = OFF.montarBlocosOmni0612({ ...ROTEIRO_35S_2D88AF31, modo: 'internal', casaExata: true })
checa('A1 OFF: Bloco 3 fica com 1 plano só (reproduz defeito de 2d88af31) e sem HARD CUT TO THE NEW LOCATION',
  pOff && pOff.blocos.length === 3 &&
  pOff.blocos[2].planosCurtos.length === 1 &&
  !String(pOff.blocos[2].input.prompt).includes('HARD CUT TO THE NEW LOCATION'))

// (B) ON: Bloco 3 desdobra em 2 planos separados (píer+tábua+chave e farol+baú) com timestamps fechando 0..11 s
const pOn = M.montarBlocosOmni0612({ ...ROTEIRO_35S_2D88AF31, modo: 'internal', casaExata: true })
const b1 = pOn.blocos[0], b2 = pOn.blocos[1], b3 = pOn.blocos[2]
checa('B1 ON: 3 blocos [12,12,11], Bloco 3 desdobra cena 4 em 2 planos separados fechando 0..11 s',
  pOn.blocos.length === 3 &&
  JSON.stringify(pOn.blocos.map((b) => b.duration)) === '[12,12,11]' &&
  b3.planosCurtos.length === 2 &&
  b3.planosCurtos[0].start === 0 &&
  b3.planosCurtos[0].end === b3.planosCurtos[1].start &&
  b3.planosCurtos[1].end === 11,
  JSON.stringify(b3.planosCurtos))

checa('B2 ON: Bloco 3 plano 1 tem píer/tábua/chave e plano 2 tem farol/baú de latão (<= 512 chars cada)',
  /foggy wooden pier/i.test(b3.planosCurtos[0].prompt) &&
  /lifted a plank/i.test(b3.planosCurtos[0].prompt) &&
  /rusted iron key/i.test(b3.planosCurtos[0].prompt) &&
  /abandoned lighthouse/i.test(b3.planosCurtos[1].prompt) &&
  /brass chest/i.test(b3.planosCurtos[1].prompt) &&
  b3.planosCurtos.every((p) => Array.from(p.prompt).length <= 512),
  b3.planosCurtos.map((p) => p.prompt).join(' || '))

// (C) ON: planos que citam Clara E Thomas vinculam AMBOS em primeiro plano
const todosPlanos = pOn.blocos.flatMap((b) => b.planosCurtos)
const planoMesa = todosPlanos.find((p) => /harbor map/i.test(p.prompt))
const planoThomas = todosPlanos.find((p) => /behind the wooden counter/i.test(p.prompt))
checa('C1 ON: plano da mesa (mapa) e Bloco 3 shot 1 (píer) vinculam Both Clara Mercer (<IMAGE_REF_0>) and Thomas Vance (<IMAGE_REF_1>)',
  Boolean(planoMesa) &&
  planoMesa.prompt.includes('Both Clara Mercer (<IMAGE_REF_0>) and Thomas Vance (<IMAGE_REF_1>) clearly visible together') &&
  b3.planosCurtos[0].prompt.includes('Both Clara Mercer (<IMAGE_REF_0>) and Thomas Vance (<IMAGE_REF_1>) clearly visible together'),
  `mesa=${planoMesa?.prompt} | b3s1=${b3.planosCurtos[0].prompt}`)

// (D) ON: planos que citam SÓ um personagem NÃO injetam o outro
checa('D1 ON: cena só Clara não injeta <IMAGE_REF_1>; cena só Thomas não injeta <IMAGE_REF_0>; Bloco 3 shot 2 (só Clara no farol) não injeta <IMAGE_REF_1>',
  todosPlanos.length === 5 &&
  b1.planosCurtos[0].prompt.includes('<IMAGE_REF_0>') && !b1.planosCurtos[0].prompt.includes('<IMAGE_REF_1>') &&
  Boolean(planoThomas) && planoThomas.prompt.includes('<IMAGE_REF_1>') && !planoThomas.prompt.includes('<IMAGE_REF_0>') &&
  b3.planosCurtos[1].prompt.includes('<IMAGE_REF_0>') && !b3.planosCurtos[1].prompt.includes('<IMAGE_REF_1>'))

// (E) ON: mudança de ambiente (oficina interna → píer externo) adiciona HARD CUT TO THE NEW LOCATION preservando CONTINUING IMMEDIATELY AFTER
checa('E1 ON: Bloco 3 recebe HARD CUT TO THE NEW LOCATION e preserva CONTINUING IMMEDIATELY AFTER + headwear/outfit lock',
  String(b3.input.prompt).includes('CONTINUING IMMEDIATELY AFTER:') &&
  String(b3.input.prompt).includes('HARD CUT TO THE NEW LOCATION IN SHOT 1 BELOW') &&
  (String(b2.input.prompt).includes('headwear and outfit identical') || String(b2.input.prompt).includes('Keep the same outfit and headwear too, except work gear the story puts on'))) // reancorado 09/12 (KINEO-OMNI-LONGO-ACAO-PRIMEIRO-0912): a trava de figurino continua; só o equipamento que a história veste pode entrar

// (F) Parser de frases: preserva abreviações ("Mr.", "Dr.") e horários ("3:17") e absorve frase curta < 5 palavras
const fAbrev = M.frasesDeAcaoDaCena0612('Mr. Thomas Vance held the watch at 3:17. No one spoke. Inside the lighthouse Clara unlocked the chest.')
checa('F1 frasesDeAcaoDaCena0612 preserva Mr./3:17 e funde frase curta (<5 pal) sem criar plano morto',
  fAbrev.length === 2 && fAbrev[0].includes('Mr. Thomas Vance') && fAbrev[0].includes('No one spoke.') && fAbrev[1].includes('lighthouse'),
  JSON.stringify(fAbrev))

// (M) 10 Mutantes
let mortos = 0
const mutantes = [
  ['M1 chave desligada (volta ao bug 2d88af31)', (t) => t.replace('OMNI_MULTIBLOCO_PLANO_POR_FRASE_0612: boolean = true', 'OMNI_MULTIBLOCO_PLANO_POR_FRASE_0612: boolean = false'),
    (X) => X.montarBlocosOmni0612({ ...ROTEIRO_35S_2D88AF31, modo: 'internal', casaExata: true }).blocos[2].planosCurtos.length < 2],
  ['M2 desabilita desdobramento multi-frase', (t) => t.replace('frases.length >= 2 && slotsLivres > 0', 'false'),
    (X) => X.montarBlocosOmni0612({ ...ROTEIRO_35S_2D88AF31, modo: 'internal', casaExata: true }).blocos[2].planosCurtos.length < 2],
  ['M3 remove vínculo de 2 personagens juntos', (t) => t.replace('if (citadas.length >= 2)', 'if (false)'),
    (X) => !X.montarBlocosOmni0612({ ...ROTEIRO_35S_2D88AF31, modo: 'internal', casaExata: true }).blocos[2].planosCurtos[0].prompt.includes('Both Clara Mercer')],
  ['M4 remove vínculo de personagem único', (t) => t.replace('clausula = `${citadas[0].nome} (<IMAGE_REF_${citadas[0].idx}>) clearly visible in the foreground.`', "clausula = ''"),
    (X) => !X.montarBlocosOmni0612({ ...ROTEIRO_35S_2D88AF31, modo: 'internal', casaExata: true }).blocos[2].planosCurtos[1].prompt.includes('<IMAGE_REF_0>')],
  ['M5 vaza Thomas em cena que só cita Clara', (t) => t.replace('if (info && !vetoDaFoto2812(refs[i], semFoto2812) && citaPresente2812(alvoTexto, refs[i]))', 'if (info)'),
    (X) => X.montarBlocosOmni0612({ ...ROTEIRO_35S_2D88AF31, modo: 'internal', casaExata: true }).blocos[2].planosCurtos[1].prompt.includes('<IMAGE_REF_1>')],
  ['M6 ignora abreviação Mr. e quebra no ponto', (t) => t.replace('if (ABREV_FIM_FRASE_RE.test(pedaco) && fim < limpo.length) continue', ''),
    (X) => X.frasesDeAcaoDaCena0612('Inside the dim 1954 workshop stood Mr. Thomas Vance holding a brass pocket watch at midnight.').length > 1],
  ['M7 cria plano morto para frase curta (< 5 palavras)', (t) => t.replace('MIN_PALAVRAS_FRASE_PLANO = 5', 'MIN_PALAVRAS_FRASE_PLANO = 1'),
    (X) => X.frasesDeAcaoDaCena0612('Mr. Thomas Vance held the watch at 3:17. No one spoke. Inside the lighthouse Clara unlocked the chest.').length > 2],
  ['M8 perde HARD CUT TO THE NEW LOCATION ao sair da oficina para o píer', (t) => t.replace('mudaDeLugarNoBloco0612(planosCurtos[0]?.prompt ?? \'\', ultimoPromptAnterior)', 'false'),
    (X) => !String(X.montarBlocosOmni0612({ ...ROTEIRO_35S_2D88AF31, modo: 'internal', casaExata: true }).blocos[2].input.prompt).includes('HARD CUT TO THE NEW LOCATION')],
  ['M9 perde Period setting 1954 ao desdobrar frase', (t) => t.replace('const epoca = /Period setting:\\s*[^.;]+\\./i.exec(promptPai)?.[0]', 'const epoca = null'),
    (X) => !X.montarBlocosOmni0612({ ...ROTEIRO_35S_2D88AF31, modo: 'internal', casaExata: true }).blocos[2].planosCurtos[0].prompt.includes('Period setting: 1954.')],
  ['M10 remove trava headwear and outfit identical', (t) => t.replace('face, age, hair, headwear and outfit identical', 'appearance'),
    (X) => !String(X.montarBlocosOmni0612({ ...ROTEIRO_35S_2D88AF31, modo: 'internal', casaExata: true }).blocos[1].input.prompt).includes('headwear and outfit identical')],
]

for (const [nome, mut, detecta] of mutantes) {
  const X = carrega(mut)
  const morreu = detecta(X)
  if (morreu) mortos++
  checa(`mutante morto: ${nome}`, morreu)
}

console.log(`\nResumo omni-multibloco-frase-0612: ${ok} ok · ${falhas.length} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
if (falhas.length > 0 || mortos < mutantes.length) { console.error('Falhas:', falhas); process.exit(1) }
