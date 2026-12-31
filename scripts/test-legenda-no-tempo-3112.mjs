// node scripts/test-legenda-no-tempo-3112.mjs · offline, sem render.
// Reconstrução dos trechos visíveis em A/C/D (24 fps). Os MP4 não contêm o JSON
// do Whisper. Um conjunto compatível de tempos de palavra, fixo nos dois lados.
// Por trecho: texto, inícios, fim admitido, quadro observado e fim de energia.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const filmes = {
  A: [
    ["I didn't eat the last carrot pie Olive", [0, .6, .9, 1.16, 1.36, 1.9, 2.12, 2.74], 2.94, 66, 2.86],
    ['Are you sure', [4.5, 4.6, 5], 5.26],
    ['Pip I saw you near it', [5.64, 5.86, 6.48, 6.74, 7.02, 7.24], 7.56, 174, 7.50],
    ['Then why are there crumbs on your wing', [8.1, 8.62, 9, 9.28, 9.84, 10.02, 10.2, 10.56], 10.9],
    ['Olive', [11.5], 11.52, 280, 11.48],
    ['Oh maybe I did oops', [12.26, 12.9, 13.54, 13.86, 14.14], 14.8, 343, 14.8],
  ],
  C: [
    ["We really need to discuss how we're splitting the rent", [.86, 1.44, 1.94, 2.12, 2.7, 2.72, 2.9, 3.08, 3.32, 3.86], 3.88, 93, 3.86],
    ['I pay more because you just sleep all day long', [4.8, 5.28, 5.44, 5.74, 6.04, 6.06, 6.48, 6.74, 6.96, 7.24], 7.96, 174, 7.50],
    ['But I keep the place safe from any uninvited guests', [8.5, 9.06, 9.32, 9.42, 9.82, 10, 10.12, 10.36, 10.7, 11.2], 11.72, 269, 11.76],
    ["Right like you're so ferocious", [12.54, 13.12, 13.48, 13.66, 14.14], 14.48, 343, 14.54],
  ],
  D: [
    ['We should discuss the security deposit for the apartment', [.9, 1.54, 1.78, 2.1, 2.36, 2.7, 3.08, 3.32, 3.94], 3.94, 95, 3.86],
    ['Why', [4.76], 5.1, 118, 5.06],
    ['I do all the guarding while you just panic', [5.6, 5.9, 6.06, 6.26, 6.7, 6.72, 7, 7.18, 7.5], 7.84, 180, 7.70],
    ['You slept through the last delivery', [8.46, 8.7, 9.04, 9.28, 9.44, 9.78], 10.14, 235, 10.30],
    ["That's not guarding", [10.72, 11.08, 11.36], 11.72, 273, 11.78],
    ['I was dreaming of guarding', [12.6, 13.24, 13.5, 13.76, 14.36], 14.38, 345, 14.32],
  ],
}
const palavras = ([texto, t, fim]) => texto.split(' ').map((word, i) => ({ word, start: t[i], end: t[i + 1] ?? fim }))
const montar = (m, linhas, extra = {}) => {
  const words = linhas.flatMap(palavras)
  const original = JSON.stringify(words)
  m.setActiveCaptionFont(extra.captionLanguage ?? 'en')
  const s = m.buildCreatomateSource({ clipUrls: ['https://example.test/film.mp4'], duration: 15, quality: 'cinematic_ai', aspect: '9:16',
    kling4TrialEngine: 'kling4', realAudioDuration: 15, falaDoMotor: true, voiceoverUrl: 'https://example.test/v.mp3',
    captionLanguage: 'en', voiceoverScript: linhas.map(l => l[0]).join(' '), sceneCaptions: [''], whisperWords: words, ...extra })
  assert.equal(JSON.stringify(words), original)
  return JSON.parse(JSON.stringify(s))
}
const carregar = (muda = s => s) => createOfflineLoader({ source: (p, s) => p === 'lib/compose.ts' ? muda(s) : s })('lib/compose.ts')
const base = execFileSync('git', ['show', 'e64a784e2:lib/compose.ts'], { encoding: 'utf8' })
const antes = carregar(() => base)
const semLegenda = createOfflineLoader()('lib/semLegenda.ts').tirarLegendaEGancho
const legendas = s => s.elements.filter(e => e.track === 5 && e.type === 'text')
const quadro = t => Math.ceil(t * 24 - 1e-7)
const inicio = (s, [texto, t]) => {
  const u = texto.split(' ').at(-1).toUpperCase()
  const el = legendas(s).find(e => e.time >= t[0] - .46 && (e.text === u || e.text.includes(']' + u + '[/color]')))
  assert.ok(el, u + ' ausente ' + JSON.stringify(legendas(s).map(e => [e.time, e.text])))
  return el.time
}
function prova(m, log = false) {
  for (const [nome, linhas] of Object.entries(filmes)) {
    const a = montar(antes, linhas), b = montar(m, linhas)
    const video = b.elements.find(e => e.type === 'video')
    assert.equal(video.time, 0)
    assert.equal(video.trim_start, 0)
    assert.equal(video.enter_transition, undefined)
    assert.equal(video.animations, undefined)
    const veu = b.elements.find(e => e.fill_color === 'rgba(0,0,0,0.14)')
    assert.ok(veu.time === 0 && veu.duration === 15 && !veu.animations && !veu.enter_transition)
    assert.deepEqual(semLegenda(b).source, semLegenda(a).source)
    const textos = s => legendas(s).map(({time, duration, ...e}) => e)
    assert.deepEqual(textos(b), textos(a))
    for (const l of linhas) {
      if (!l[3]) continue
      const x = inicio(a, l), y = inicio(b, l)
      if (log) console.log(nome, l[0].split(' ').at(-1), l[3], x, y, quadro(y), l[4])
      assert.equal(quadro(x), l[3], l[0])
      assert.ok(quadro(y) / 24 < l[4], l[0])
      if (l[2] - l[1].at(-1) > .1 && l[1].length > 1 && textos(a).some(e => e.text.includes(']' + l[0].split(' ').at(-1).toUpperCase() + '[/color]'))) assert.equal(x, y)
    }
  }
  const frase = ['the rent', [3.32, 3.86], 3.88]
  const corte = ['the apartment', [14.4, 15], 15]
  for (const linhas of [[frase], [corte], [frase, corte]]) {
    const s = montar(m, linhas)
    for (const l of linhas) assert.ok(inicio(s, l) <= l[2] - .2)
    const els = legendas(s)
    els.forEach((e, i) => assert.ok(e.duration > 0 && e.time + e.duration <= (els[i + 1]?.time ?? 15) + .001))
  }
  for (const l of [['Go', [0], .4], ['Go', [14.86], 15], ['Go', [15], 15]]) {
    const s = montar(m, [l])
    assert.ok(inicio(s, l) < 15 && legendas(s)[0].duration + inicio(s, l) <= 15.001)
  }
  const longo = { duration: 30, clipUrls: ['https://example.test/a.mp4', 'https://example.test/b.mp4'],
    falaLonga: { clipes: [15, 15], cruzamento: .3, inicio2: 14.7, total: 29.7 } }
  for (const extra of [longo, {falaDoMotor:false}, {captionLanguage:'pt'}, {captionLanguage:'es'}, {captionLanguage:'ar'}, {kling4TrialEngine:'seedance15_fallback'}, {whisperWords:[]}])
    assert.deepEqual(montar(m, filmes.C, extra), montar(antes, filmes.C, extra))
}
prova(carregar(), true)
const trocar = (de, para) => carregar(s => {
  assert.equal(s.split(de).length, 2, de)
  return s.replace(de, para)
})
const desligado = trocar("LEGENDA_NO_TEMPO_3112: 'public' | 'off' = 'public'", "LEGENDA_NO_TEMPO_3112: 'public' | 'off' = 'off'")
for (const l of Object.values(filmes)) assert.deepEqual(montar(desligado, l), montar(antes, l))
const mutantes = [
  ['if (ajustarFim3112)', 'if (false)'],
  ['falaDoMotorAtiva && !falaLongaAtiva && captionLanguage', '!falaLongaAtiva && captionLanguage'],
  ['!falaLongaAtiva && captionLanguage', 'captionLanguage'],
  ["captionLanguage === 'en' && LEGENDA_NO_TEMPO_3112", 'LEGENDA_NO_TEMPO_3112'],
  ['if (p && comprimida)', 'if (p)'],
  ['u.end - 0.35 : u.start', 'u.start : u.start'],
  ['ultima3112.start === totalDuration', 'false'],
  ['Math.min(c.duration, round3(fim - c.time))', 'c.duration'],
]
for (const [de, para] of mutantes) {
  const m = trocar(de, para)
  assert.throws(() => prova(m), { code: 'ERR_ASSERTION' }, de)
}
console.log('PASS legenda-no-tempo-3112', mutantes.length, 'mutantes')
