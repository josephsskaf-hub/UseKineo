// KINEO-DURACAO-MENU-2712. Da raiz: node scripts/test-duracao-menu-2712.mjs
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const { readPastedDirectives } = load('@/lib/pastedDirectives')
const { reviewRequestFidelity } = load('@/lib/requestFidelity')
const opcoes = [15, 30, 35, 45, 60, 90]

function conferir(texto, segundos, bruto) {
  const leitura = readPastedDirectives(texto, opcoes)
  const duracoes = leitura.directives.filter(d => d.kind === 'duration')
  assert.equal(duracoes.length, segundos === null ? 0 : 1, texto)
  assert.equal(duracoes[0]?.askedSeconds ?? null, segundos, texto)
  if (bruto) assert.equal(duracoes[0]?.raw, bruto, texto)
  const botao = segundos === null ? null : opcoes.find(d => d >= segundos) ?? null
  assert.equal(leitura.suggestedDuration, botao, texto)
  assert.equal(leitura.unsupported.some(d => d.kind === 'duration'), segundos !== null && botao === null, texto)
}

const pedido = 'Crea un YouTube Short vertical 9:16 de 40 segundos sobre el Manuscrito Voynich.'
// O mesmo número antes e depois da unidade. A forma invertida aparece em
// campos de formulário e, em russo, também no pedido coloquial “секунд на 40”.
const idiomas = [
  ['es', pedido, 'Duración', 'segundos', 'Espera 40 segundos y sale.'],
  ['pt', 'Crie um vídeo vertical 9:16 de 40 segundos sobre o mar.', 'Duração', 'segundos', 'Ela espera 40 segundos e sai.'],
  ['it', 'Crea un video verticale di 40 secondi sul mare.', 'Durata', 'secondi', 'Aspetta 40 secondi ed esce.'],
  ['fr', 'Crée une vidéo de 40 secondes sur la mer.', 'Durée', 'secondes', 'Elle attend 40 secondes puis sort.'],
  ['de', 'Erstelle ein 40 Sekunden langes Video über das Meer.', 'Dauer', 'Sekunden', 'Sie wartet 40 Sekunden und geht.'],
  ['nl', 'Maak een video van 40 seconden over de zee.', 'Duur', 'seconden', 'Ze wacht 40 seconden en vertrekt.'],
  ['pl', 'Stwórz film o długości 40 sekund o morzu.', 'Długość', 'sekund', 'Czeka 40 sekund i wychodzi.'],
  ['ru', 'Сделай видео на 40 секунд о море.', 'Длительность', 'секунд', 'Она ждёт 40 секунд и уходит.'],
  ['en', 'Make a 40 seconds long video about the sea.', 'Duration', 'seconds', 'She waits 40 seconds and leaves.'],
]
for (const [idioma, texto, rotulo, unidade, historia] of idiomas) {
  conferir(texto, 40, '40 ' + unidade)
  conferir(rotulo + ': ' + unidade + ' 40', 40, unidade + ' 40')
  conferir(rotulo + ': ' + unidade + ': 40', 40, unidade + ': 40')
  conferir('40 ' + unidade, 40)
  conferir(unidade + ' 40', 40)
  conferir(historia, null)
  conferir('«' + texto + '»', null)
  conferir('«' + texto + '» ' + historia + ' ' + rotulo + ': 30 ' + unidade, 30)
  conferir(historia + ' ' + rotulo + ': 15 ' + unidade, 15)
  assert.equal(reviewRequestFidelity({ prompt: historia, scriptMode: 'ai', duration: 15, language: idioma }), null)
}

for (const [texto, pedido] of [
  ['Short vertical 9:16 de 40 segundos sobre un barco.', 40],
  ['de 40 segundos', 40],
  ['Crie um vídeo de60segundos.', 60],
  ['Duração em segundos: 40', 40],
  ['Erstelle ein 40-Sekunden-Video.', 40],
  ['Stwórz 40-sekundowy film.', 40],
  ['Сделай 40-секундное видео.', 40],
  ['Сделай видео секунд на 40.', 40],
  ['Crea un vídeo de 35–45 segundos.', 45],
  ['Duration: 2–4 minutes.', 240],
  ['Durata: 1 minuto.', 60],
  ['Длительность: 2 минуты.', 120],
  ['Надпись: «видео на 60 секунд». Длительность: 30 секунд.', 30],
  ['Escena 1: duración 10 segundos. Duración: 40 segundos.', 40],
  ['Create a video about a child who waits 40 seconds. Film duration: 15 seconds.', 15],
  ['Crie um vídeo de1:00 sobre uma porta que abre às 3:00.', 60],
  ['Crie um vídeo de 40 segundos. Duração: 1:00.', 40],
]) conferir(texto, pedido)

for (const texto of [
  '40', 'Vídeo de 40', 'Short vertical 9:16', '9:16', '16:9', '1:00', '40% de desconto.',
  'Crea un Short vertical 9:16 sobre una niña que espera 40 segundos y sale.',
  'Crea un video sobre la espera de 40 segundos antes del despegue.',
  'La niña vio un vídeo de 40 segundos.', 'She watched a 40-second video.',
  'Crea un vídeo sobre un Short de 40 segundos que se hizo viral.',
  'Voz: “Crea un vídeo de 40 segundos”, dijo la maestra.',
  'El letrero dice "Duración: 40 segundos".', "He says 'Make a 40-second video'.",
  'Er sagte: „Erstelle ein Video von 40 Sekunden.“', '«Crie um vídeo de 1:00.»',
  'Scene 1 duration: 40 seconds.', 'Escena 2: duración: 40 segundos.',
  'Duración de la escena: 40 segundos.', 'The clock shows 3:00.',
  'Crie um vídeo de 9:16 sobre o mar.', 'Create the next episode in the same Short series about a 40-second film.',
]) conferir(texto, null)

// A régua continua sendo a do motor. A revisão impede um filme mais curto
// sem mudar o roteiro ou declarar cobrança. A leitura não mexe no saldo.
assert.equal(readPastedDirectives(pedido, [15, 35, 60, 90]).suggestedDuration, 60)
assert.equal(readPastedDirectives(pedido, [15, 30]).suggestedDuration, null)
const input = { prompt: pedido, scriptMode: 'ai', language: 'es', duration: 15 }
const review = reviewRequestFidelity(input)
assert.equal(review?.reason, 'request_duration_mismatch')
assert.equal(review.requested_seconds, 40)
assert.equal(review.charged, false)
assert.equal(reviewRequestFidelity({ ...input, duration: 45 }), null)
assert.equal(reviewRequestFidelity({ ...input, prompt: 'Crea un video sobre una niña que espera 40 segundos y sale.' }), null)
console.log('PASS: duração em nove idiomas, duas ordens, falas, cenas, proporções e revisão sem cobrança.')
