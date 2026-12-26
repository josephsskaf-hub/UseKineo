// KINEO-FIM-INTEIRO-IMAGEM-LENTA-2412 — guardião offline: no filme Gemini em blocos, a fala mais longa que a imagem não é mais cortada.
// Usa o buildCreatomateSource e o planejador reais de lib/compose.ts, com durações medidas em montagens reais. Zero rede, zero gasto.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const prova = (nome, cond, extra = '') => { if (cond) ok++; else { falhas.push(nome); console.log('  FALHA ' + nome + (extra ? ' · ' + extra : '')) } }
const COMPOSE = 'lib/compose.ts'
const MOD = 'lib/cinematic/fimInteiroImagemLenta2412.ts'
const carrega = (alvo, muda) => createOfflineLoader({ source: (rel, text) => { const t = text.replace(/\r\n/g, '\n'); return muda && rel === MOD ? muda(t) : t } })(alvo)
const desligado = (t) => { const n = t.replace("FIM_INTEIRO_IMAGEM_LENTA_2412: ModoFimInteiro2412 = 'public'", "FIM_INTEIRO_IMAGEM_LENTA_2412: ModoFimInteiro2412 = 'off'"); if (n === t) throw new Error('chave não encontrada'); return n }

const filme = (clips, voz, extra = {}) => {
  const n = Math.max(12, Math.round(voz * 2.8))
  const palavras = Array.from({ length: n }, (_, k) => `word${k}${(k + 1) % 9 === 0 ? '.' : ''}`)
  return {
    clipUrls: clips.map((_, i) => `https://cdn.example/b${i}.mp4`), clipSeconds: clips,
    clipSpeech: { narrationWords: palavras, wordStarts: clips.map((_, i) => Math.round((i * n) / clips.length)) },
    whisperWords: palavras.map((w, k) => ({ word: w, start: Math.round(((k * voz) / n) * 1000) / 1000, end: Math.round((((k + 0.9) * voz) / n) * 1000) / 1000 })),
    voiceoverUrl: 'https://cdn.example/voz.mp3', voiceoverScript: palavras.join(' '), sceneCaptions: clips.map((_, i) => `Block ${i}`),
    duration: clips.reduce((a, b) => a + b, 0), aspect: '9:16', quality: 'cinematic_ai', realAudioDuration: voz,
    kling4TrialEngine: null, seedanceShortFilm: false, fimDaCasa2612: true, omniMultiBloco: true, ...extra,
  }
}
const blocos = (src) => src.elements.filter((e) => e.type === 'video' && e.track === 2)
const veloc = (e) => (e.speed ? Number.parseFloat(e.speed) / 100 : 1)

const novo = carrega(COMPOSE)
const antes = carrega(COMPOSE, desligado)
// [blocos, voz medida depois do acelerador]
const CASOS = [[[15, 15, 15], 53.424], [[15, 15, 15], 51.84], [[15, 15, 15], 49.224], [[15, 15], 31.92], [[15, 15, 15, 15], 63.936], [[15, 15, 15, 15], 59.568]]
for (const [clips, voz] of CASOS) {
  const nome = `${clips.length} blocos, voz ${voz}`
  const a = antes.buildCreatomateSource(filme(clips, voz))
  const d = novo.buildCreatomateSource(filme(clips, voz))
  const v = blocos(d)
  prova(`${nome}: antes o filme acabava antes da fala`, a.duration < voz, String(a.duration))
  prova(`${nome}: agora acaba depois da última palavra`, d.duration >= voz, String(d.duration))
  prova(`${nome}: sem rabo longo`, d.duration <= voz + 1, String(d.duration))
  prova(`${nome}: cada bloco aparece uma vez`, v.length === clips.length && new Set(v.map((e) => e.source)).size === clips.length)
  prova(`${nome}: velocidade entre 80 % e 100 %`, v.every((e) => veloc(e) >= 0.8 && veloc(e) < 1), v.map((e) => e.speed).join())
  prova(`${nome}: nunca pede quadro além do arquivo`, v.every((e, i) => e.trim_start + e.duration * veloc(e) <= clips[i] + 0.002), v.map((e) => (e.trim_start + e.duration * veloc(e)).toFixed(3)).join())
  const fim = v.reduce((t, e) => Math.max(t, e.time + e.duration), 0)
  prova(`${nome}: a imagem cobre o filme sem buraco`, fim >= d.duration - 0.001 && v.every((e, i) => i === 0 || e.time <= v[i - 1].time + v[i - 1].duration + 0.001), String(fim))
  const audio = d.elements.find((e) => e.type === 'audio' && e.track === 4)
  prova(`${nome}: a voz toca inteira e na velocidade dela`, !!audio && !audio.speed && (audio.duration == null || audio.duration >= voz - 0.05), JSON.stringify(audio))
}
// quem não tem o defeito não muda em nada
const igual = (nome, entrada) => prova(nome, JSON.stringify(antes.buildCreatomateSource(entrada)) === JSON.stringify(novo.buildCreatomateSource(entrada)))
igual('voz que cabe com a folga: byte a byte', filme([15, 15], 28))
igual('voz curta: byte a byte', filme([12, 12, 11], 30))
igual('fora do filme em blocos: byte a byte', filme([15, 15, 15], 53.424, { omniMultiBloco: false }))
igual('blocos sem comprimento assinado: byte a byte', filme([15, 15, 15], 53.424, { clipSeconds: null }))
igual('comprimentos que não batem com os clipes: byte a byte', filme([15, 15, 15], 53.424, { clipSeconds: [15, 15] }))

const M = carrega(MOD)
const extremo = M.imagemLentaParaOFim2412({ fimDaCasa2612: true, omniMultiBloco: true, vozSegundos: 81.264, clipSeconds: [15, 15, 15, 15] })
prova('voz muito além: para em 80 % e avisa que falta', extremo.velocidade === 0.8 && extremo.cobreTudo === false && extremo.totalDuration > 73)
prova('chave desligada', M.imagemLentaParaOFim2412({ modo: 'off', fimDaCasa2612: true, omniMultiBloco: true, vozSegundos: 53, clipSeconds: [15, 15, 15] }) === null)
prova('evento lê a velocidade da montagem', M.velocidadeDaMontagem2412(novo.buildCreatomateSource(filme([15, 15, 15], 53.424))) < 1 && M.velocidadeDaMontagem2412(novo.buildCreatomateSource(filme([15, 15], 28))) === null)
const rota = fs.readFileSync('app/api/compose/route.ts', 'utf8')
prova('a rota registra o evento sem texto do cliente', /EVENTO_FIM_INTEIRO_2412[^\n]*voice_seconds/.test(rota) && !/EVENTO_FIM_INTEIRO_2412[^\n]*(script|narration|prompt)/i.test(rota))

console.log(`${falhas.length ? 'VERMELHO' : 'VERDE'} fim-inteiro-imagem-lenta-2412: ${ok} ok, ${falhas.length} falha(s)`)
process.exit(falhas.length ? 1 : 0)
