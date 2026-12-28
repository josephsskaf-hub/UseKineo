// Histórias sintéticas. Compara as duas partes com os trechos exatos do original.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const load = createOfflineLoader()
const { limiteDoRoteiro } = load('lib/create/roteiroLongo')
const { segundosDaVoz2512, vozCabeNo15 } = load('lib/create/vozDeVerdade2512')
const fim = 'Under the old stone bridge a little fox kept looking for the missing lantern '.repeat(6).trim()
function dividir(inicio, resto = fim, language = 'en', espaco = ' ') {
  const script = inicio + espaco + resto
  const r = limiteDoRoteiro({ script, engine: 'seedance', language, duration: 15, opcoes: [15], saldo: null, custo: () => 1 })
  assert.equal(r?.tipo, 'divide', language)
  assert.equal(r.parte1, inicio, language)
  assert.equal(r.parte2, resto, language)
}

const curta = 'The tide turned.'
dividir(curta)
dividir('[camera: ' + 'pan slowly across the empty beach '.repeat(28) + ']\n' + curta)
for (const pausa of [',', ';', ':', '—', '–']) dividir(curta + ' As the lighthouse went dark' + pausa, fim, 'en', pausa === '—' ? '' : ' ')
dividir('The boat cost 3.5 coins. “Wait!”', fim)
dividir('गाँव सो गया।', 'नदी के उस पार दूर जंगल में एक रोशनी चमक रही थी '.repeat(8).trim(), 'hi')
dividir('عاد الطائر؟', 'بحث الصياد عن الطائر في كل ركن من أركان الغابة '.repeat(8).trim(), 'ar')
dividir('پھر بارش ہوئی۔', 'وہ پرانی ندی کے کنارے اپنے چھوٹے گھر کی طرف گیا '.repeat(8).trim(), 'ur')
dividir('「星が消えた。」', '小さな船は霧の中で明かりを探しながら川を下っていった'.repeat(8), 'ja', '')
dividir('小船到了，', '天上的星星落在远处漆黑的海面上'.repeat(10), 'zh', '')
dividir('ฝนหยุดแล้ว!', 'เรือใบลำเล็กแล่นไปตามลำน้ำที่เงียบสงบ'.repeat(10), 'th', '')

const forte = curta + ' At the edge of the misty harbour, a quiet lighthouse keeper followed the silver footprints across the wooden bridge until he found a little boat glowing softly under the moonlight.'
assert.equal(vozCabeNo15(forte, 'en'), false)
assert.ok(segundosDaVoz2512(forte, 'en', 'devagar') <= 17.8)
dividir(forte)
const cheia = forte.replace(' glowing softly under the moonlight', ' at sea')
dividir(cheia, 'Rain poured from the dark sky. ' + fim)
dividir(curta + ' The sea turned blue,', 'and ' + fim)
const rio = '川沿いの小道をたどって古い灯台の明かりを探しに行きました'.repeat(10)
const semEspaco = limiteDoRoteiro({ script: rio, engine: 'seedance', language: 'ja', duration: 15, opcoes: [15], saldo: null, custo: () => 1 })
assert.equal(semEspaco.parte1 + semEspaco.parte2, rio)
const semPonto = limiteDoRoteiro({ script: fim, engine: 'seedance', language: 'en', duration: 15, opcoes: [15], saldo: null, custo: () => 1 })
assert.equal(semPonto.parte1 + ' ' + semPonto.parte2, fim)
console.log('OK · frase inteira, ritmo forte, pausas, frase curta e continuidade')
