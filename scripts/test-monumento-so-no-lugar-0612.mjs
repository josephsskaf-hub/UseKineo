// KINEO-MONUMENTO-SO-NO-LUGAR-0612 — guardião offline + 10 mutantes (Item 14 · caso real 04331408 / 1129-1708).
// Prova que filmes comparativos não colam "Setting: the Great Pyramids of Giza" na cena da Apollo na Lua,
// nem colam um monumento em cenas de outro monumento/fundo do mar, sem gerar falsos positivos em Apollo Fountain,
// lua cheia sobre o Taj Mahal, Gustave Eiffel na Estátua da Liberdade ou cláusulas negativas ("No Egyptian pyramids").
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (n, c) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  FALHA ' + n) } }

const MOD = 'lib/cinematic/monumentoReal.ts'
const carrega = (mut) => createOfflineLoader({ source: (rel, text) => (rel === MOD && mut ? mut(text) : text) })(MOD)
const M = carrega()

const giza = M.lugarPrincipal('Cleopatra lived closer in time to the Apollo Moon landing than to the building of the Great Pyramids of Giza.')
const versailles = M.lugarPrincipal('Drone tour of the Palace of Versailles')
const taj = M.lugarPrincipal('Why Shah Jahan built the Taj Mahal')
const liberty = M.lugarPrincipal('The history of the Statue of Liberty in New York')
const everest = M.lugarPrincipal('Mount Everest compared to the deepest ocean trench on Earth')
const machu = M.lugarPrincipal('Machu Picchu: how the Incas built a city in the clouds')

// (A) Caso real 04331408 / 1129-1708 — Pirâmides de Gizé na Lua
const cenaLua = 'A historic scene of the Apollo Moon landing, astronauts planting the flag on the lunar surface, with Earth visible in the distance.'
const cenaPiramides = 'An aerial view of the majestic Great Pyramids, bathed in golden sunlight, showcasing their grandeur against the vast desert landscape.'
checa('A1 caso real 04331408 c3 (Apollo Moon landing): NAO recebe Setting de Giza nem No Maya pyramids',
  giza?.id === 'giza' &&
  M.ancorarLugarNoPrompt(cenaLua, giza) === cenaLua &&
  !M.ancorarLugarNoPrompt(cenaLua, giza).includes('Great Pyramids') &&
  M.promptTemOLugar(cenaLua, giza) === true)
checa('A2 caso real 04331408 c2 (Great Pyramids): continua ancorado com Setting de Giza',
  M.ancorarLugarNoPrompt(cenaPiramides, giza).startsWith('Setting: the Great Pyramids of Giza, Egypt ('))

// (B) Outros cenários comparativos (outro monumento curado e fundo do mar)
const cenaEiffel = 'Wide shot of the Eiffel Tower rising above Parisian rooftops at dusk.'
const cenaMariana = 'A glowing deep sea research submersible gliding across the dark ocean floor of the Mariana Trench.'
checa('B1 outro monumento curado (Eiffel Tower em filme de Giza) não recebe Setting de Giza',
  M.ancorarLugarNoPrompt(cenaEiffel, giza) === cenaEiffel && M.promptTemOLugar(cenaEiffel, giza) === true)
checa('B2 fundo do mar (Mariana Trench em filme do Everest) não recebe Setting de Mount Everest',
  everest?.id === 'everest' && M.ancorarLugarNoPrompt(cenaMariana, everest) === cenaMariana && M.promptTemOLugar(cenaMariana, everest) === true)

// (C) Contraprovas negativas (zero falso positivo!)
const cenaApolloFountain = 'Low angle shot of the Apollo Fountain, water cascading in the sunlight, surrounded by manicured gardens.'
const cenaFullMoon = 'Symmetrical wide shot of the white marble dome gleaming under the full moon and moonlight.'
const cenaGustaveEiffel = 'Close-up of iron lattice blueprints drawn by Gustave Eiffel in his 1884 workshop.'
const cenaNegativo = 'Ancient stone terraces in the Andes mist. No Egyptian pyramids, no Asian temples.'
checa('C1 Apollo Fountain (Versailles) NAO dispara espaço e continua recebendo Setting de Versailles',
  M.cenaEhOutroLugar0612(cenaApolloFountain, versailles) === false &&
  M.ancorarLugarNoPrompt(cenaApolloFountain, versailles).startsWith('Setting: the Palace of Versailles, France ('))
checa('C2 full moon / moonlight (Taj Mahal) NAO dispara espaço e continua recebendo Setting do Taj Mahal',
  M.cenaEhOutroLugar0612(cenaFullMoon, taj) === false &&
  M.ancorarLugarNoPrompt(cenaFullMoon, taj).startsWith('Setting: the Taj Mahal, Agra, India ('))
checa('C3 Gustave Eiffel (Estátua da Liberdade) NAO dispara Eiffel Tower e continua recebendo Setting da Liberdade',
  M.cenaEhOutroLugar0612(cenaGustaveEiffel, liberty) === false &&
  M.ancorarLugarNoPrompt(cenaGustaveEiffel, liberty).startsWith('Setting: the Statue of Liberty, New York, USA ('))
checa('C4 cláusula negativa "No Egyptian pyramids" (Machu Picchu) NAO dispara Giza',
  M.cenaEhOutroLugar0612(cenaNegativo, machu) === false &&
  M.ancorarLugarNoPrompt(cenaNegativo, machu).startsWith('Setting: Machu Picchu, Peru ('))
checa('C5 cena que cita o próprio monumento + outro elemento continua recebendo âncora (comparação lado a lado)',
  M.cenaEhOutroLugar0612('Split comparison showing the Great Pyramids of Giza next to the Eiffel Tower.', giza) === false)

// (D) OFF = origin/main 1335829cc byte a byte
const MOff = carrega((t) => t.replace("MONUMENTO_SO_NO_LUGAR_0612: ModoMonumentoSoNoLugar0612 = 'all'", "MONUMENTO_SO_NO_LUGAR_0612: ModoMonumentoSoNoLugar0612 = 'off'"))
checa('D1 modo off devolve comportamento 1335829cc byte a byte (ancora até a cena da Lua)',
  MOff.cenaEhOutroLugar0612(cenaLua, giza) === false &&
  MOff.ancorarLugarNoPrompt(cenaLua, giza).startsWith('Setting: the Great Pyramids of Giza, Egypt (') &&
  MOff.promptTemOLugar(cenaLua, giza) === false)

// (M) Mutantes (10/10 devem morrer)
let mortos = 0
const mutantes = [
  ['M1 remove checagem em ancorarLugarNoPrompt', (t) => t.replace('if (cenaEhOutroLugar0612(v, lugar)) return v', 'if (false) return v'),
    (X) => X.ancorarLugarNoPrompt(cenaLua, giza) !== cenaLua],
  ['M2 remove checagem em promptTemOLugar', (t) => t.replace('|| cenaEhOutroLugar0612(prompt, lugar)', ''),
    (X) => X.promptTemOLugar(cenaLua, giza) === false],
  ['M3 off deixa passar filtro', (t) => t.replace("if (modo !== 'all' || !lugar) return false", 'if (!lugar) return false'),
    (X) => X.cenaEhOutroLugar0612(cenaLua, giza, 'off') === true],
  ['M4 espaço deixa passar Lua', (t) => t.replace('if (OUTRO_MUNDO_ESPACO_0612_RE.test(limpo) && !OUTRO_MUNDO_ESPACO_0612_RE.test(metaLugar)) return true', 'if (false) return true'),
    (X) => X.cenaEhOutroLugar0612(cenaLua, giza) === false],
  ['M5 submarino deixa passar Mariana Trench', (t) => t.replace('if (OUTRO_MUNDO_SUBMARINO_0612_RE.test(limpo) && !LUGAR_MARINHO_0612_RE.test(metaLugar)) return true', 'if (false) return true'),
    (X) => X.cenaEhOutroLugar0612(cenaMariana, everest) === false],
  ['M6 outro monumento curado deixa passar Eiffel', (t) => t.replace('if (outro.aliases.test(semPessoaEiffel)) return true', 'if (false) return true'),
    (X) => X.cenaEhOutroLugar0612(cenaEiffel, giza) === false],
  ['M7 quebra proteção Gustave Eiffel', (t) => t.replace("limpo.replace(/\\bGustave\\s+Eiffel\\b/gi, '')", 'limpo'),
    (X) => X.cenaEhOutroLugar0612(cenaGustaveEiffel, liberty) === true],
  ['M8 quebra filtro de cláusula negativa', (t) => t.replace('.filter((f) => !CLAUSULA_NEGATIVA_0612_RE.test(f))', ''),
    (X) => X.cenaEhOutroLugar0612('Ancient stone terraces. No Eiffel Tower.', machu) === true],
  ['M9 quebra proteção quando cena cita próprio lugar', (t) => t.replace('if (limpo.toLowerCase().includes(lugar.chave)) return false', 'if (false) return false'),
    (X) => X.cenaEhOutroLugar0612('Split comparison showing the Great Pyramids of Giza next to the Eiffel Tower.', giza) === true],
  ['M10 Apollo sem número pega Apollo Fountain', (t) => t.replace('apollo\\s+\\d+', 'apollo'),
    (X) => X.cenaEhOutroLugar0612(cenaApolloFountain, versailles) === true],
]
for (const [nome, mut, detecta] of mutantes) {
  const X = carrega(mut)
  const morreu = detecta(X)
  if (morreu) mortos++
  checa(`mutante morto: ${nome}`, morreu)
}

console.log(`\nResumo monumento-so-no-lugar-0612: ${ok} ok · ${falhas.length} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
if (falhas.length > 0 || mortos < mutantes.length) {
  console.error('Falhas:', falhas)
  process.exit(1)
}
