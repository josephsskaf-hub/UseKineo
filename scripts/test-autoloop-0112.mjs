// KINEO-AUTOLOOP-0112 — guardião do vídeo que toca sozinho (regra leve do Gemini) e dos personagens do /kids-cartoon.
// Roda: node scripts/test-autoloop-0112.mjs
import { readFileSync, statSync } from 'node:fs'

const C = readFileSync('components/media/AutoLoopVideo.tsx', 'utf8')
const T = readFileSync('components/kidsCartoon/KidsCartoonTemplate.tsx', 'utf8')
const IDS = ['leo', 'mia', 'dino', 'pip', 'bibi', 'ollie', 'preta', 'guilhermina', 'amora']

function confere(c, t, arquivos = true) {
  const e = []
  if (!/AUTOLOOP_MAX_DESKTOP = 4\b/.test(c)) e.push('máximo no computador não é 4')
  if (!/AUTOLOOP_MAX_MOBILE = 2\b/.test(c)) e.push('máximo no celular não é 2')
  if (!/AUTOLOOP_THRESHOLD = 0\.35\b/.test(c)) e.push('limiar não é 35%')
  if (!/\(min-width: 768px\)/.test(c)) e.push('corte de computador não é 768 px')
  if (!/prefers-reduced-motion: reduce/.test(c) || !/saveData === true/.test(c)) e.push('reduced-motion/saveData não desligam o vídeo')
  if (!/\{mexe && \(/.test(c)) e.push('o vídeo é montado mesmo sem movimento')
  if (!/\bmuted\b/.test(c) || !/\bloop\b/.test(c) || !/\bplaysInline\b/.test(c)) e.push('vídeo sem muted/loop/playsInline')
  if (/\bcontrols\b/.test(c.replace(/\/\/.*$/gm, ''))) e.push('vídeo com controles')
  if (!/preload=\{priority \? 'metadata' : 'none'\}/.test(c)) e.push('preload fora da regra')
  const iw = c.indexOf('type="video/webm"'), im = c.indexOf('type="video/mp4"')
  if (iw < 0 || im < 0 || iw > im) e.push('WebM não vem antes do MP4')
  if (!/tocando\(\) < max/.test(c)) e.push('o limite de vídeos tocando não é respeitado')
  if (!/opacity: rodando \? 1 : 0/.test(c)) e.push('sem fade por cima do pôster')
  if (!/import AutoLoopVideo from '@\/components\/media\/AutoLoopVideo'/.test(t)) e.push('o /kids-cartoon não usa o AutoLoopVideo')
  if (!/<AutoLoopVideo className="kkc-face"/.test(t)) e.push('as carinhas dos personagens não tocam')
  for (const id of IDS) if (!new RegExp(`'${id}'`).test(t.slice(t.indexOf('KIDS_LOOPS_0112'), t.indexOf('KIDS_LOOPS_0112') + 300))) e.push(`${id} fora da lista de loops`)
  if (/'cora'/.test(t.slice(t.indexOf('KIDS_LOOPS_0112'), t.indexOf('KIDS_LOOPS_0112') + 300))) e.push('a Cora (não pública) entrou na lista')
  if (arquivos) for (const id of IDS) {
    for (const [ext, max] of [['.webm', 350_000], ['.mp4', 350_000], ['-poster.webp', 26_000]]) {
      try { const s = statSync(`public/kids-cartoon/loops/${id}${ext}`).size; if (s > max) e.push(`${id}${ext} passa de ${max} bytes`) } catch { e.push(`falta ${id}${ext}`) }
    }
  }
  return e
}

let falhas = 0
const r = confere(C, T)
if (r.length) { falhas++; console.error('FALHOU no código real:', r.join('; ')) } else console.log('ok  código real e 27 arquivos')
const mut = [
  ['5 no computador', C.replace('AUTOLOOP_MAX_DESKTOP = 4', 'AUTOLOOP_MAX_DESKTOP = 5'), T],
  ['3 no celular', C.replace('AUTOLOOP_MAX_MOBILE = 2', 'AUTOLOOP_MAX_MOBILE = 3'), T],
  ['sem limite', C.replace('tocando() < max', 'true'), T],
  ['sem reduced-motion', C.replace('prefers-reduced-motion: reduce', 'prefers-color-scheme: dark'), T],
  ['vídeo sempre montado', C.replace('{mexe && (', '{true && ('), T],
  ['mp4 antes', C.replace('{webm ? <source src={webm} type="video/webm" /> : null}\n          <source src={mp4} type="video/mp4" />', '<source src={mp4} type="video/mp4" />\n          {webm ? <source src={webm} type="video/webm" /> : null}'), T],
  ['preload auto', C.replace("preload={priority ? 'metadata' : 'none'}", "preload=\"auto\""), T],
  ['sem fade', C.replace('opacity: rodando ? 1 : 0', 'opacity: 1'), T],
  ['com controles', C.replace('playsInline\n', 'playsInline\n          controls\n'), T],
  ['carinha parada', C, T.replace('<AutoLoopVideo className="kkc-face"', '<Parado className="kkc-face"')],
  ['sem o leo', C, T.replace("new Set(['leo', ", 'new Set([')],
  ['com a cora', C, T.replace("'amora'])", "'amora', 'cora'])")],
]
for (const [nome, c, t] of mut) {
  if (c === C && t === T) { falhas++; console.error('mutante sem alvo:', nome); continue }
  if (confere(c, t, false).length) console.log('ok  mutante pego:', nome)
  else { falhas++; console.error('FALHOU: mutante passou:', nome) }
}
if (falhas) { console.error(`${falhas} falha(s)`); process.exit(1) }
console.log(`PASS test-autoloop-0112 · ${mut.length} mutantes pegos`)
