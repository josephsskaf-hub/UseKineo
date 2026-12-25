// KINEO-HD1080-2412 — 1080p no Gemini Omni em blocos: só a casa, só com true literal; sem isso, o pedido de hoje byte a byte.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const HD = 'lib/cinematic/hd1080Omni2412.ts', MOD = 'lib/cinematic/omniMultiBlocoDespacho0612.ts', ROUTE = 'app/api/generate-video-cinematic/route.ts'
const ler = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const carrega = (rel, muta) => createOfflineLoader({ source: (r, t) => (muta && r === muta.em ? muta.fn(t.replace(/\r\n/g, '\n')) : t) })(rel)
const falas = ['In 1954, Clara Mercer stepped into a quiet workshop at midnight.', 'Watchmaker Thomas Vance held a brass pocket watch, stopped.', 'On the foggy pier, they found a rusted iron key.', 'Inside the lighthouse, the chest revealed a silver compass.']
const cenas = falas.map((voiceover, i) => ({ prompt: `Clara Mercer walks through place ${i + 1} holding an oil lamp.`, voiceover, seconds: 8, stillUrl: `https://v3b.fal.media/files/b/still${i}.jpg` }))
const base = { casaExata: true, ehStandard: true, estrelaAtiva: false, segundosAlvo: 35, aspecto: '9:16', cenas, narracaoCompleta: falas.join(' '), referencias: [{ url: 'https://v3b.fal.media/files/b/r.jpg', descricao: 'Clara Mercer', tipo: 'person' }] }

async function roda(M, extra, recusa) {
  const env = []
  const r = await M.despacharOmniMultiBloco0612({ ...base, ...extra, submit: async (entrada, model) => {
    env.push({ entrada: JSON.parse(JSON.stringify(entrada)), model })
    if (recusa && Array.isArray(entrada.image_urls)) throw Object.assign(new Error('gemini_recusado_422'), { http: 422, status: 422 })
    return { requestId: 'r' + env.length, model, submittedAt: '2026-12-24T00:00:00Z' }
  } })
  return { env, r }
}
async function prova(muta) {
  const f = [], c = (n, v) => { if (!v) f.push(n) }
  const H = carrega(HD, muta), M = carrega(MOD, muta)
  c('casa com true', H.pede1080Casa2412(true, true) === true)
  c('cliente nunca', H.pede1080Casa2412(true, false) === false)
  c('só true literal', ['true', 1, 'yes', {}, null, undefined, false].every((v) => H.pede1080Casa2412(v, true) === false))
  c('chave off', H.pede1080Casa2412(true, true, 'off') === false)
  c('outro motor intacto', H.entradaEm1080_2412({ resolution: '720p' }, 'kling/v4/image-to-video', true).resolution === '720p')
  c('768P intacto', H.entradaEm1080_2412({ resolution: '768P' }, 'google/gemini-omni-flash/v1.2/text-to-video', true).resolution === '768P')
  const orig = { resolution: '720p', a: 1 }; H.entradaEm1080_2412(orig, 'google/gemini-omni-flash/v1.2/text-to-video', true)
  c('original não muda', orig.resolution === '720p')
  const sem = await roda(M, {}), falso = await roda(M, { hd1080: false }), com = await roda(M, { hd1080: true })
  c('despacho saiu', sem.r?.ok === true && com.r?.ok === true && com.env.length >= 2)
  c('sem pedir: 720p', sem.env.every((e) => e.entrada.resolution === '720p') && JSON.stringify(sem) === JSON.stringify(falso))
  c('pedindo: 1080p em todos', com.env.every((e) => e.entrada.resolution === '1080p'))
  c('só a resolução muda', JSON.stringify(com.env).replace(/1080p/g, '720p') === JSON.stringify(sem.env))
  c('recibo diz 1080p', com.r?.inputs?.every((i) => i.resolution === '1080p') === true)
  const seg = com.env.reduce((s, e) => s + e.entrada.duration, 0)
  c('custo do 1080p', Math.abs(com.r.custoEstUsd - sem.r.custoEstUsd - seg * 0.041) < 0.001)
  const rec = await roda(M, { hd1080: true }, true)
  c('reserva também 1080p', rec.r?.ok === true && rec.r.fallbacksSemRef > 0 && rec.env.every((e) => e.entrada.resolution === '1080p') && rec.r.inputs.every((i) => i.resolution === '1080p'))
  const R = muta?.em === ROUTE ? muta.fn(ler(ROUTE)) : ler(ROUTE)
  c('rota decide pela casa', R.includes('pede1080Casa2412((body as { hd_1080?: unknown }).hd_1080, casaExata0212)'))
  c('rota liga só no despacho em blocos', (R.match(/hd1080: true/g) || []).length === 1 && /modo: viaMultiBloco0612\.modoDespacho,\n\s+casaExata: casaExata0212,\n\s+\.\.\.\(hd1080_2412 && \{ hd1080: true \}\)/.test(R))
  return f
}
const troca = (em, a, b) => ({ em, fn: (t) => { if (!t.includes(a)) throw new Error('mutante sem alvo: ' + a); return t.replace(a, () => b) } })
const mut = {
  'cliente liga': troca(HD, 'casaExata === true && ', ''),
  'qualquer valor liga': troca(HD, 'pedido === true', 'Boolean(pedido)'),
  'chave ignorada': troca(HD, "modo === 'internal' && ", ''),
  'outro motor muda': troca(HD, "!model.startsWith('google/gemini-omni-flash/v1.2/') || ", ''),
  'muda o original': troca(HD, "return { ...entrada, resolution: '1080p' }", "return Object.assign(entrada, { resolution: '1080p' })"),
  'custo antigo': troca(HD, 'OMNI_USD_POR_SEGUNDO_1080P_2412 - OMNI_USD_POR_SEGUNDO_720P', '0'),
  'sempre 1080p': troca(MOD, 'const hd = args.hd1080 === true', 'const hd = true'),
  'nunca 1080p': troca(MOD, 'const hd = args.hd1080 === true', 'const hd = false'),
  'reserva em 720p': troca(MOD, 'entradaEm1080_2412(alt.input, alt.model, hd)', 'alt.input'),
  'rota sem a casa': troca(ROUTE, '.hd_1080, casaExata0212)', '.hd_1080, true)'),
}
const v = await prova()
for (const n of v) console.log('FALHA ' + n)
let vivos = 0
for (const [n, m] of Object.entries(mut)) { let f; try { f = await prova(m) } catch (e) { if (/mutante sem alvo/.test(e.message)) throw e; f = ['quebrou'] } if (!f.length) { vivos++; console.log('VIVO ' + n) } }
console.log(`${v.length ? 'FALHOU' : 'ok'} · ${Object.keys(mut).length - vivos}/${Object.keys(mut).length} mutantes mortos`)
process.exit(v.length || vivos ? 1 : 0)
