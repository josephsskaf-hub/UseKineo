// KINEO-VOLUME-DA-VOZ-2412 — a voz do filme sai no volume das redes, sem estourar e sem mudar de duração. Offline: a "fala" é gerada aqui.
// Executa o nivelador e a generateTTS reais, com a OpenAI simulada; cada contraprova troca uma linha e tem de reprovar.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/audioVolume2412.ts', COMPOSE = 'lib/compose.ts'
const TAXA = 24000
const troca = (rel, par) => (r, texto) => {
  if (!par || r !== rel) return texto
  const t = texto.replace(/\r\n/g, '\n')
  assert.equal(t.split(par[0]).length, 2, 'contraprova sem alvo único: ' + par[0].slice(0, 70))
  return t.replace(par[0], () => par[1])
}
const lame = await import('@breezystack/lamejs')
const carrega = (rel, par, mocks = {}) => createOfflineLoader({ source: troca(rel, par), mocks: { '@breezystack/lamejs': lame, ...mocks }, evaluationTimeoutMs: 20000 })(rel)

/** Sílabas de uma voz grave com ataques fortes e pausas, no volume pedido (pico das vogais). */
function fala(segundos, forca) {
  const n = Math.round(segundos * TAXA), r = new Int16Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / TAXA, s = t % 0.25, frase = t % 3
    if (frase > 2.5) continue
    const env = Math.min(1, s / 0.01) * Math.exp(-s * 9) * (Math.floor(t / 0.25) % 5 === 0 ? 1 : 0.55)
    let v = 0
    for (let h = 1; h <= 12; h++) v += Math.sin(2 * Math.PI * 118 * h * t + h) / h
    r[i] = Math.round(32767 * forca * env * v / 2.2)
  }
  return r
}
function wav(amostras, taxa = TAXA) {
  const b = Buffer.alloc(44 + amostras.length * 2)
  b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(0xffffffff, 4); b.write('WAVEfmt ', 8, 'latin1'); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22)
  b.writeUInt32LE(taxa, 24); b.writeUInt32LE(taxa * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34)
  b.write('data', 36, 'latin1'); b.writeUInt32LE(0xffffffff, 40) // como a voz em fluxo: tamanho desconhecido
  for (let i = 0; i < amostras.length; i++) b.writeInt16LE(amostras[i], 44 + i * 2)
  return b
}
const real = (a) => Float32Array.from(a, (v) => v / 32768)
/** Pico entre amostras, medido por fora do módulo: a onda refeita 8 vezes mais fina pelo seno cardinal. */
function picoPorFora(a) {
  let p = 0
  for (let i = 40; i < a.length - 40; i++) {
    if (Math.abs(a[i]) < 18000) continue
    for (let f = 0; f < 8; f++) { let v = 0; for (let k = -31; k <= 32; k++) { const t = f / 8 - k; v += (a[i + k] ?? 0) * (t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t)) * (0.5 + 0.5 * Math.cos((Math.PI * t) / 33)) } p = Math.max(p, Math.abs(v)) }
  }
  return 20 * Math.log10(p / 32768)
}

function nivelador(M) {
  // a régua: seno de 997 Hz com pico em 0 dBFS num canal só dá -3,01 LUFS (a referência da norma), em qualquer taxa
  for (const taxa of [24000, 44100, 48000]) {
    const seno = Float32Array.from({ length: taxa * 3 }, (_, i) => Math.sin((2 * Math.PI * 997 * i) / taxa))
    assert.ok(Math.abs(M.medirLufs2412(seno, taxa) + 3.01) < 0.1, `régua a ${taxa}`)
  }
  // pausa longa com fundo baixinho não abaixa a medida (portão)
  const comPausa = new Float32Array(TAXA * 12); for (let i = 0; i < comPausa.length; i++) comPausa[i] = (i < TAXA * 3 ? 0.1 : 0.002) * Math.sin((2 * Math.PI * 997 * i) / TAXA)
  assert.ok(Math.abs(M.medirLufs2412(comPausa, TAXA) + 23.01) < 0.5)
  for (const forca of [0.2, 0.4, 0.9]) {
    const amostras = fala(9, forca), r = M.nivelarVoz2412({ amostras, taxa: TAXA })
    assert.equal(r.amostras.length, amostras.length) // a legenda e os cortes seguem a mesma voz
    const lufs = M.medirLufs2412(real(r.amostras), TAXA)

    assert.ok(lufs >= -16 && lufs <= -14, `força ${forca}: ${lufs.toFixed(1)} LUFS`)
    assert.ok(picoPorFora(r.amostras) <= -1.7, `força ${forca}: pico ${picoPorFora(r.amostras).toFixed(2)}`)
    assert.ok(r.amostras.every((v, i) => (amostras[i] === 0 ? v === 0 : true))) // pausa continua muda
  }
  // gravação quase muda sobe no máximo 20 dB: não vira chiado alto
  const fraca = M.nivelarVoz2412({ amostras: fala(6, 0.02), taxa: TAXA }).relato
  assert.ok(fraca.ganhoDb <= 20 && fraca.depois < -20)
  // o volume desce e volta sem degrau: o ganho de uma amostra para a outra muda menos de 2%
  const x = fala(6, 0.25), y = M.nivelarVoz2412({ amostras: x, taxa: TAXA }).amostras
  let antes = null
  for (let i = 0; i < x.length; i++) { if (Math.abs(x[i]) < 1500) { antes = null; continue } const g = y[i] / x[i]; if (antes !== null) assert.ok(Math.abs(g / antes - 1) < 0.02, `degrau em ${i}`); antes = g }
  const mudo = M.nivelarVoz2412({ amostras: new Int16Array(TAXA), taxa: TAXA })
  assert.ok(mudo.amostras.every((v) => v === 0))
}
nivelador(carrega(MOD))

const COM_PARTES = 'HOOK: [Pexels: tower]\nThe tower rang once before dawn.\nMICRO REWARD 1: [Pexels: square]\nThe bakers ran into the square to listen.\nPAYOFF: [Pexels: bell]\nAnd the bell never rang again.'
async function voz(par, { resposta = () => wav(fala(3, 0.1)), roteiro = 'The tower rang once before dawn, and the bakers ran into the square to listen.', vertical } = {}) {
  const pedidos = []
  const C = carrega(COMPOSE, par, {
    '@/lib/vozGeminiServidor2212': { narrarComGemini2212: async () => null }, // VOZ-INGLES-TEMPO-2612 — a Gemini não respondeu: a voz da casa grava, no volume de sempre
    '@/lib/openai': { OPENAI_TTS_TIMEOUT_MS: 1, OPENAI_WHISPER_TIMEOUT_MS: 1, buildCaptionSegments: () => [], pickHighlightWord: () => '',
      openai: { audio: { speech: { create: async (b) => { pedidos.push(b); const r = resposta(b, pedidos.length); return { arrayBuffer: async () => r.buffer.slice(r.byteOffset, r.byteOffset + r.length) } } } } } },
  })
  return { C, pedidos, audio: Buffer.from(await C.generateTTS(roteiro, 1, vertical, 'free', 'en')) }
}
const ehMp3 = (b) => b[0] === 0xff && (b[1] & 0xe0) === 0xe0
async function caminho(par) {
  // uma vez: um pedido só, em WAV, no modelo de sempre; volta MP3 com a mesma duração
  const um = await voz(par)
  assert.equal(um.pedidos.length, 1); assert.equal(um.pedidos[0].response_format, 'wav'); assert.equal(um.pedidos[0].model, 'tts-1-hd')
  assert.ok(ehMp3(um.audio)); assert.ok(Math.abs(um.C.estimateMp3DurationSeconds(um.audio) - 3) < 0.15)
  // por partes: os trechos viram um MP3 só, na ordem, com a duração somada
  const partes = await voz(par, { roteiro: COM_PARTES, vertical: 'mystery', resposta: (_b, n) => wav(fala(n, 0.1)) })
  assert.ok(partes.pedidos.length >= 2); assert.ok(partes.pedidos.every((p) => p.response_format === 'wav'))
  const soma = partes.pedidos.reduce((s, _p, i) => s + i + 1, 0)
  assert.ok(ehMp3(partes.audio)); assert.ok(Math.abs(partes.C.estimateMp3DurationSeconds(partes.audio) - soma) < 0.2)
  // o fornecedor devolveu MP3: passa como veio, sem segundo pedido
  const mp3 = Buffer.from([0xff, 0xfb, 0x90, 0x00, 1, 2, 3, 4])
  const veioMp3 = await voz(par, { resposta: () => mp3 })
  assert.equal(veioMp3.pedidos.length, 1); assert.ok(veioMp3.audio.equals(mp3))
  // WAV que não dá para tratar nunca vai ao filme como se fosse MP3: grava uma vez do jeito de antes
  const ruim = await voz(par, { resposta: (b) => (b.response_format === 'wav' ? wav(new Int16Array(10)) : mp3) })
  assert.equal(ruim.pedidos.length, 2); assert.equal('response_format' in ruim.pedidos[1], false); assert.ok(ruim.audio.equals(mp3))
  // a voz baixa guardada antes não volta pelo cache
  assert.notEqual(um.C.VOICEOVER_ENGINE_VERSION, 'v2-push93-section-ellipsis')
}
await caminho()
// a voz dos filmes fora do inglês passa pelo mesmo volume antes do MP3
assert.match(fs.readFileSync(new URL('../lib/vozGeminiServidor2212.ts', import.meta.url), 'utf8'), /volumeDaVozLigado2412\(\) \? nivelarVoz2412\(noRitmo\) : noRitmo, mp3 = await gravarMp32212\(pronto\)/)

const contra = [
  [nivelador, MOD, 'export const ALVO_LUFS_2412 = -15', 'export const ALVO_LUFS_2412 = -25'],
  [nivelador, MOD, 'return p > teto ? teto / p : 1', 'return 1'],
  [nivelador, MOD, 'atual = Math.min(valor[fila[de]], atual + (1 - atual) * volta)', 'atual = valor[i]'],
  [nivelador, MOD, 'const portao = lufs(media(audiveis)) - 10', 'const portao = -999'],
  [nivelador, MOD, 'y[i] = x[i] * ganho * (soma / Math.min(i + 1, L + 1))', 'y[i] = Math.max(-teto, Math.min(teto, x[i] * ganho))'],
  [caminho, COMPOSE, "{ response_format: 'wav' as const } : {}", '{} : {}'],
  [caminho, COMPOSE, '    if (nivelada) return nivelada\n', ''],
  [caminho, COMPOSE, "if (trechos.every((t) => t.toString('latin1', 0, 4) !== 'RIFF')) return", 'return'],
  [caminho, COMPOSE, "'v3-volume-2412'", "'v2-push93-section-ellipsis'"],
]
for (const [prova, rel, de, para] of contra) {
  let passou = true
  try { await (prova === nivelador ? prova(carrega(rel, [de, para])) : prova([de, para])) } catch (e) { if (!(e instanceof assert.AssertionError)) throw e; passou = false }
  assert.equal(passou, false, 'contraprova sobreviveu: ' + para.slice(0, 80))
}
console.log(`ok: volume da voz (${contra.length}/${contra.length} contraprovas reprovadas)`)
