// Histórias sintéticas. Compara as duas partes com os trechos exatos do original.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader()
const { limiteDoRoteiro } = load('lib/create/roteiroLongo')
const { segundosDaVoz2512, vozCabeNo15 } = load('lib/create/vozDeVerdade2512')
const lenta = 'Speed: 0.7\n'
const fim = 'Under the old stone bridge a little fox kept looking for the missing lantern '.repeat(6).trim()
function dividir(inicio, resto = fim, language = 'en', espaco = ' ') {
  const script = inicio + espaco + resto
  const r = limiteDoRoteiro({ script, engine: 'seedance', language, duration: 15, opcoes: [15], saldo: null, custo: () => 1 })
  assert.equal(r?.tipo, 'divide', language)
  assert.equal(r.parte1, inicio, language)
  assert.equal(r.parte2, (inicio.startsWith('Speed:') ? lenta : '') + resto, language)
}

const curta = 'The tide turned.'
const forte = curta + ' At the edge of the misty harbour, a quiet lighthouse keeper followed the silver footprints across the wooden bridge until he found a little boat glowing softly under the moonlight.'
assert.equal(vozCabeNo15(forte, 'en'), false)
assert.ok(segundosDaVoz2512(forte, 'en', 'devagar') <= 17.8)
dividir(forte)
const cheia = forte.replace(' glowing softly under the moonlight', ' at sea')
dividir(cheia, 'Rain poured from the dark sky. ' + fim)
// A primeira frase curta pede continuação. Uma pausa que não atinge o mínimo também.
dividir(cheia)
dividir('[camera: ' + 'pan slowly across the empty beach '.repeat(28) + ']\n' + cheia.replace('turned.', 'turned'))
const trecho = cheia.slice(0, -1)
for (const pausa of [',', ';', ':', '—', '–']) dividir(trecho + pausa, fim, 'en', pausa === '—' ? '' : ' ')
dividir(cheia.replace('a little boat at sea.', 'a boat. “Wait!”').replace('silver', '3.5 silver'))
dividir(trecho, 'and ' + fim)
// Uma letra minúscula pode fechar a frase. Iniciais e títulos antes do nome não fecham.
for (const [lingua, frase] of [
  ['ru', 'Старый смотритель с маяка увидел маленький мерцающий свет на другом берегу реки и тихо спросил у друзей на старой деревянной лодке кто оставил там этот фонарь. Это был я.'],
  ['pl', 'W starej bibliotece na końcu naszej ulicy mała dziewczynka znalazła mapę i pożółkły list od ukochanego dziadka a na samym dole kartki ktoś kiedyś napisał tylko jedną literę w.'],
  ['cs', 'Ve staré knihovně na konci naší ulice malá dívka našla velkou mapu města a zažloutlý dopis od dědy a na druhé straně papíru nakonec zahlédla poslední malé písmeno k.'],
]) dividir(frase, (frase + ' ').repeat(4).trim(), lingua)
for (const nome of ['J. R. Smith', 'Mr. Ito', 'St. Pancras', 'mR. Ito']) dividir(trecho + ' ' + nome + ',')
dividir('गाँव सो गया। खामोश पहाड़ियों के बीच नदी के उस पार दूर जंगल में एक रोशनी चमक रही थी और दो बच्चे जंगल की तरफ बढ़ते हुए रास्ते पर छोटे पत्थर छोड़ते जा रहे थे।', 'नदी के उस पार दूर जंगल में एक रोशनी चमक रही थी '.repeat(8).trim(), 'hi')
dividir('عاد الطائر؟ بحث الصياد عن الطائر في كل ركن من أركان الغابة حتى وجد ريشة بيضاء على ضفة النهر الهادئ وسمع صوتا خفيفا يشبه أغنية قديمة كانت أمه ترددها في ليالي الشتاء الطويلة والباردة؟', 'بحث الصياد عن الطائر في كل ركن من أركان الغابة '.repeat(8).trim(), 'ar')
dividir('پھر بارش ہوئی۔ وہ پرانی ندی کے کنارے اپنے چھوٹے گھر کی طرف گیا اور راستے میں اسے ایک ننھا پرندہ ملا جس کے پروں پر بارش کے قطرے درختوں کی شاخوں سے چھن کر آتی چاند کی روشنی میں چمک رہے تھے۔', 'وہ پرانی ندی کے کنارے اپنے چھوٹے گھر کی طرف گیا '.repeat(8).trim(), 'ur')
dividir('「星が消えた。」小さな船は霧の中で明かりを探しながら川を下っていったが、やがて遠い岬の灯台が夜の海に再び静かに光り始めた。', '小さな船は霧の中で明かりを探しながら川を下っていった'.repeat(8), 'ja', '')
dividir('小船到了，天上的星星落在远处漆黑的海面上，船长站在甲板上默默地看着远方被晨雾笼罩的小岛，等待第一缕阳光照亮山顶上的白色灯塔，', '天上的星星落在远处漆黑的海面上'.repeat(10), 'zh', '')
dividir('ฝนหยุดแล้ว! เรือใบลำเล็กแล่นไปตามลำน้ำที่เงียบสงบ ผ่านหมู่บ้านเล็ก ๆ กลางหุบเขาและป่าไม้สีเขียวที่ปกคลุมด้วยหมอกในยามเช้า!', 'เรือใบลำเล็กแล่นไปตามลำน้ำที่เงียบสงบ'.repeat(10), 'th', '')
// A frase terminaria acima do teto da voz lenta. A pausa ou a conjunção preserva o ritmo e o texto.
for (const [lingua, antes, depois] of [
  ['fi', 'Vanhan kivisillan alla punainen kettu katseli kuuta ja kuunteli hiljaisen metsäpuron solinaa aivan yksin joka kesäilta,', 'kunnes aurinko nousi metsän takaa.'],
  ['it', 'Sul vecchio ponte di legno una piccola volpe guardava la luna e seguiva le luci dorate delle barchette che tornavano in porto', 'ma nessuno la vide quella sera.'],
]) {
  assert.equal(vozCabeNo15(lenta + antes + ' ' + depois, lingua), false, lingua)
  assert.equal(vozCabeNo15(lenta + antes, lingua), true, lingua)
  dividir(lenta + antes, depois + ' ' + (antes + ' ' + depois + ' ').repeat(4).trim(), lingua)
}
const rio = '川沿いの小道をたどって古い灯台の明かりを探しに行きました'.repeat(10)
const semEspaco = limiteDoRoteiro({ script: rio, engine: 'seedance', language: 'ja', duration: 15, opcoes: [15], saldo: null, custo: () => 1 })
assert.equal(semEspaco.parte1 + semEspaco.parte2, rio)
const semPonto = limiteDoRoteiro({ script: fim, engine: 'seedance', language: 'en', duration: 15, opcoes: [15], saldo: null, custo: () => 1 })
assert.equal(semPonto.parte1 + ' ' + semPonto.parte2, fim)
console.log('OK · frase inteira, ritmo forte, pausas, frase curta e continuidade')
