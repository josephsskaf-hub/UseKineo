// NOME-DE-QUEM-FALA-2612 — "🎙️ Narrador: …", "Leo: —¡No te preocupes!": o nome de quem fala não é lido em voz alta nem vai à legenda, para todas as contas.
// Histórias nossas. Sem rede.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (t) => t.replace(/\r\n/g, '\n'), ler = (f) => lf(fs.readFileSync(f, 'utf8'))
const LEI = 'lib/scriptParser.ts', MOD = 'lib/cinematic/omni15Nota95_0812.ts'
/** O que a rota faz com o texto, na mesma ordem: lê o roteiro e tira os nomes. */
const vozDe = (L) => { const { parseUserScript } = L(LEI), M = L(MOD); return (t, falado = false) => { let v = parseUserScript(t).narration; if (M.falaSemRotuloLigada0812({ casaExata: false, falado })) { const r = M.rotulosDeFalante0812(v); if (r.length) v = M.semRotulosDeFalante0812(v, r) } return v } }

const CONTO = 'Había una vez un zorro llamado Nilo junto al lago.\n\n🎙️ Luna: —¡Ayuda! ¡No puedo brillar!\n\n🎙️ Nilo: —¡No te preocupes! Yo te acompaño.\n\n🎙️ Narrador: Nilo cantó bajito y contó las olas. Brilló. Subió... 🎙️ Narrador: De pronto, la luna abrió los ojos. 🎙️ Luna: —¡Gracias, Nilo! Desde aquella noche, Nilo saluda a su amiga.'
const LE = [ // [texto, o que a voz não pode dizer, o que tem de continuar]
  [CONTO, [/narrador/i, /Luna:/, /Nilo:/, /🎙/u], ['¡Ayuda! ¡No puedo brillar!', 'Yo te acompaño', 'De pronto, la luna abrió los ojos', '¡Gracias, Nilo!', 'Nilo cantó bajito']],
  ['HOOK (0-2s): [Pexels: lake] 🎤 Narrator: A lake sleeps under the moon.\n\nPAYOFF: [Pexels: moon] The wind stops. 🎤 Narrator: The moon wakes up.', [/narrator/i, /🎤/u], ['A lake sleeps under the moon', 'The moon wakes up']],
  ['The bell rings at noon. Keeper: "Who rang the bell?" Mara: "I did, before I was born!" The door closes.', [/Keeper:/, /Mara:/], ['Who rang the bell?', 'I did, before I was born!', 'The door closes']],
  ['The night shift ends at 6. Boss: You are hired. Stickman: In the dark? The lift goes up.', [/Boss:/, /Stickman:/], ['ends at 6.', 'You are hired', 'In the dark?']],
  ['Text: "5:30am" Kudzi: "Where is my shoe?" Rudo: "Under the couch!" The bus leaves.', [/Kudzi:/, /Rudo:/], ['Where is my shoe?', 'Under the couch!']],
  ['The storm hits the tower. Boy: Where is the lamp? Girl: Under the stairs. The sea is loud.', [/Boy:/, /Girl:/], ['Where is the lamp?', 'Under the stairs']],
  ['The tide falls. Kudzi: Is the boat gone? Rudo: Then we swim! Kudzi: It is cold. The gulls laugh.', [/Kudzi:/, /Rudo:/], ['Is the boat gone?', 'Then we swim!', 'It is cold']],
  ['Gece olur. Anlatıcı: Rüzgar eser. Elif: Kapı açık kaldı. Işık söner.', [/Anlatıcı:/, /Elif:/], ['Rüzgar eser', 'Kapı açık kaldı']],
  ['El lago duerme en silencio. Narrador: La luna despierta. El viento para.', [/Narrador:/], ['El lago duerme en silencio', 'La luna despierta']],
  ['Baba: Kapıyı kim açtı? Elif: Ben açtım baba! Rüzgar eser.', [/Baba:/, /Elif:/], ['Kapıyı kim açtı?', 'Ben açtım baba!']],
]
const FICA = [ // nada disto é gente falando, ou não há prova: o nome é a informação
  'Ofertas da semana. Mensal: -10% no primeiro mês. Anual: -30% no primeiro ano.', 'Two rooms. Kitchen: - white tiles. Garden: - tall grass.',
  'Temos duas opções. Mensal: você paga vinte dólares. Anual: cento e oitenta dólares.', 'Dois destinos. Paris: você pode subir na Torre Eiffel. Roma: visite o Coliseu ao amanhecer.', 'Morning habits. Do: drink your water right away. Avoid: checking your phone in bed.',
  'Old ideas. Myth: "you only use half of your brain!" Truth: "you use all of it!"', 'One year apart. Antes: "¡no puedo correr!" Después: "¡corro todo el parque!"', 'Bread for beginners. Ingredients: "do you have flour?" Step: "mix it, my friend!" The bread rises alone.', 'Places nobody left. 1. Paradise: "are you ready to swim?" 2. Glass City: "look at you in the windows!"',
  'Daily calories. Man: you need 2500 a day. Woman: you need 2000 a day.', 'Two cities, two names. Paris: "the city of light". Rome: "the eternal city".', 'Two plans. Basic: do you travel alone? Family: do you travel with kids?', 'The storm hits the tower. Boy: The lamp goes out. Girl: The stairs are gone. The sea is loud.', 'Compare the two. Paris: a river and a tower. Rome: a river and an arena. Paris: bread. Rome: pasta!',
  'Three places nobody left. 1. Paradise: beaches and quiet water. 2. Glass City: cars without drivers. 3. Ice Planet: storms every night.',
  'Ingredients: flour and salt. Step: mix with warm water. The bread rises alone.', 'Antes: una calle vacía. Después: una plaza llena de gente.',
  'The clock stops at 10:30. Nobody moves. One rule: never open the red door.',   'Vamos esclarecer uma dúvida. Mito: morcegos são cegos. Verdade: morcegos enxergam.', 'One old question about bats. Myth: bats are blind. Reality: bats can see.', 'Mito: los murciélagos son ciegos. Realidad: los murciélagos ven.', 'Myth: are bats blind? Truth: bats can see.',
  'Two houses share one wall. Kitchen: white tiles and a window. Garden: tall grass and a gate.', 'The map has two towns. Northport: ships leave at dawn. Southport: ships never come back.', 'Bread for beginners. Ingredients: do you have flour and salt? Step: mix it, my friend! The bread rises alone.', 'Antes: ¿una calle vacía? Después: ¡una plaza llena de gente!', 'Places nobody left. 1. Paradise: are you ready to swim? 2. Glass City: look at you in the windows!',
  'The sign had one word left. Remember: the lake is deeper at night.', 'A lighthouse keeper opens his mic 🎙️ and tells the storm a secret.',
]
function suite(trocas = {}) {
  const L = createOfflineLoader({ source: (r, t) => lf(trocas[r] ?? t) }), voz = vozDe(L)
  for (const [t, fora, dentro] of LE) { const v = voz(t); for (const re of fora) assert.ok(!re.test(v), 'a voz leria ' + re + ': ' + v.slice(0, 160)); for (const x of dentro) assert.ok(v.includes(x), 'a fala sumiu: ' + x + ' em ' + v.slice(0, 200)) }
  for (const t of FICA) { const v = voz(t); assert.equal(v.replace(/\s+/g, ' ').trim(), t.replace(/\s+/g, ' ').trim(), 'mudou o que não é diálogo: ' + t.slice(0, 60)) }
  assert.ok(/Keeper:/.test(voz(LE[2][0], true)), 'no filme falado o nome escolhe a voz e fica')
}
suite()
const rota = ler('app/api/generate-video-cinematic/route.ts')
assert.ok(rota.includes("parsedScript.narration = semRotulosDeFalante0812(parsedScript.narration, r0812)") && rota.includes('voiceover: semRotulosDeFalante0812(s.voiceover, r0812), caption: semRotulosDeFalante0812(s.caption, r0812)'), 'a rota limpa a voz, a fala de cada cena e a legenda')

const muda = (f, de, para) => { const t = ler(f); assert.equal(t.split(de).length, 2, 'alvo único: ' + de.slice(0, 60)); return { [f]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(LEI, ".toString().replace(MICROFONE_ANTES_DO_NOME_2612, '')", '.toString()'), muda(LEI, '(?=[*_]{0,2}\\p{Lu}[^\\n:.!?]{0,40}[:：])', ''), muda(LEI, '🎙\\uFE0F?|🎤|', '🎙\\uFE0F?|'),
  muda(MOD, "OMNI15_FALA_SEM_ROTULO_0812: ModoMotorGuia0812 = 'public'", "OMNI15_FALA_SEM_ROTULO_0812: ModoMotorGuia0812 = 'internal'"), muda(MOD, '(?<!(?:^|[\\n.!?…»"”])\\s*\\d{1,2})[.!?…»"”][ \\t]+)(', '[.!?…»"”][ \\t]+)('), muda(MOD, '(?<!(?:^|[\\n.!?…»"”])\\s*\\d{1,2})', '(?<!\\d)'),
  muda(MOD, 'ingredient(?:s|es|e)?|steps?|', ''), muda(MOD, '|before|after|antes|después|depois', ''), muda(MOD, 'return ctx.falado !== true && ', 'return '), muda(MOD, 'gente.length >= 2 && nomes.length >= 2 && prova && falam * 2 >= gente.length ? nomes : []', 'nomes'), muda(MOD, ' && falam * 2 >= gente.length', ''), muda(MOD, '(PAPEL_QUE_FALA_2612.test(g.nome) && !TEM_MEDIDA_2612.test(g.fala))', 'false'),
  muda(MOD, ' && !TEM_MEDIDA_2612.test(g.fala)', ''), muda(MOD, 'const prova = gente.some(forte) || (gente.length > nomes.length && nomes.length >= 2)', 'const prova = gente.some(forte) || gente.some(fraco)'), muda(MOD, ' || (gente.length > nomes.length && nomes.length >= 2)', ''), muda(MOD, 'NARRA_2612.test(g.nome) || ABRE', 'ABRE'), muda(MOD, '(?:["“«¡¿]\\s*\\p{L}|\\p{Lu}|\\p{Lo})/u', '\\S/u'), muda(MOD, '(fraco(g) && (ABRE_COM_ASPAS_2612', '(true && (ABRE_COM_ASPAS_2612'), muda(MOD, '(TITULO_DE_LISTA_2612.test(m[2]) ? [] : [', '(false ? [] : ['),
]
let pegos = 0
for (const [i, m] of MUTANTES.entries()) { let caiu = false; try { suite(m) } catch { caiu = true } if (caiu) pegos++; else console.error('NÃO PEGO: ' + (i + 1)) }
console.log(`NOME-DE-QUEM-FALA-2612: ${LE.length} diálogos, ${FICA.length} que não são · ${pegos}/${MUTANTES.length} contraprovas reprovadas`)
if (pegos !== MUTANTES.length) process.exit(1)
