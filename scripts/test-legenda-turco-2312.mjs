#!/usr/bin/env node
// Legenda em turco: "i" maiúsculo é "İ" e "ı" maiúsculo é "I", no texto e em cada palavra pintada; as outras línguas não mudam.
// A regra veio da entrega 01a4f2053 (GPT). Textos inventados. Offline. Rodar: node scripts/test-legenda-turco-2312.mjs
import { dirname, join } from 'node:path'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const load = createOfflineLoader({ env: { OPENAI_API_KEY: 'offline' } })
const C = load('lib/compose.ts'), F = load('lib/filmes/faceless15.ts'), G = load('lib/free15CanonicalCaptions.ts')
let falhas = 0, n = 0
const ok = (nome, c, extra = '') => { n++; if (!c) falhas++; console.log(`${c ? 'ok  ' : 'FALHA'} ${nome}${c || !extra ? '' : ` → ${extra}`}`) }
const T = 'ikinci ışık bizi gördü', W = T.split(' ').map((word, i) => ({ word, start: i * 0.4, end: i * 0.4 + 0.38 }))
const texto = (els) => JSON.stringify(els)
for (const k of [undefined, W]) {
  const el = (lg) => texto(C.buildCaptionElements({ text: T, time: 0, duration: 2, karaokeWords: k, captionLanguage: lg }))
  const nome = k ? 'karaokê' : 'texto'
  ok(`${nome} tr: İKİNCİ e IŞIK`, /İKİNCİ/.test(el('tr')) && /IŞIK/.test(el('tr')) && !/IKINCI/.test(el('tr')), el('tr').slice(0, 200))
  ok(`${nome} tr-TR: igual a tr`, el('tr') === el('tr-TR'))
  ok(`${nome} en, es, pt e sem língua: como antes`, new Set(['en', 'es', 'pt', undefined].map(el)).size === 1 && /IKINCI/.test(el('en')))
}
const fonte = { width: 1080, height: 1920, duration: 15, elements: [{ type: 'video', track: 1, time: 0, duration: 15, source: 'https://x/v.mp4' }, ...C.buildCaptionElements({ text: T, time: 0, duration: 2 })] }
const f1 = F.aplicarF1Faceless15(fonte.elements, F.lerQuadroFaceless15(fonte, W), W, undefined, 'tr')
ok('filme de 15 s: a legenda remontada segue a língua do filme', /BİZİ/.test(texto(f1.els)) && !/BIZI/.test(texto(f1.els)), texto(f1.els).slice(0, 300))
ok('legenda pelo roteiro: idem', /İKİNCİ/.test(texto(G.buildFree15CanonicalCaptions({ script: 'İkinci ışık bizi gördü. Kapı kapandı.', audioSeconds: 12, source: fonte, captionLanguage: 'tr' }))))
const R = readFileSync('app/api/compose/route.ts', 'utf8'), U = readFileSync('app/api/compose/unlock/route.ts', 'utf8')
ok('prévia e versão limpa passam a língua', (R.match(/captionLanguage: language/g) ?? []).length === 6 && (U.match(/captionLanguage: language/g) ?? []).length === 2)
console.log(`${n - falhas}/${n}`); process.exit(falhas ? 1 : 0)
