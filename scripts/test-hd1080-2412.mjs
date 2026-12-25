// KINEO-HD1080-2412 — imagem em 1080p pelo dobro dos créditos: quem pode, em qual filme, quanto custa, o que vai à fal e o que a montagem aceita.
// Sem o pedido, tudo sai como antes, byte a byte.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const HD = 'lib/cinematic/hd1080Omni2412.ts', MOD = 'lib/cinematic/omniMultiBlocoDespacho0612.ts', ROUTE = 'app/api/generate-video-cinematic/route.ts'
const REGRA = 'lib/create/hd1080Filme2412.ts', COMP = 'app/api/compose/route.ts', { creditCostForDuration: preco } = createOfflineLoader({})('lib/credits/engineCost.ts')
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
  const P = carrega(REGRA, muta), txt = (p) => (muta?.em === p ? muta.fn(ler(p)) : ler(p))
  const filme = (o = {}) => ({ standard: true, segundos: 35, formato: '9:16', narrador: true, estrela: false, ...o })
  // Quem pode.
  const pag = { pagante: true, casa: false }, casa = { pagante: false, casa: true }, livre = { pagante: false, casa: false }
  c('interno: só a casa', P.hd1080Aberto2412(casa, 'internal') && !P.hd1080Aberto2412(pag, 'internal') && !P.hd1080Aberto2412(livre, 'internal'))
  c('público: assinante e casa, nunca a conta grátis', P.hd1080Aberto2412(pag, 'public') && P.hd1080Aberto2412(casa, 'public') && !P.hd1080Aberto2412(livre, 'public'))
  c('desligada: ninguém', !P.hd1080Aberto2412(casa, 'off') && !P.hd1080Aberto2412(pag, 'off'))
  // Em qual filme.
  c('cabe de 30 a 60 s, vertical ou deitado', [30, 35, 45, 60].every((s) => ['9:16', '16:9'].every((f) => P.hd1080Cabe2412(filme({ segundos: s, formato: f })))))
  c('não cabe no resto', [{ segundos: 15 }, { segundos: 16 }, { segundos: 61 }, { formato: '1:1' }, { formato: '4:5' }, { narrador: false }, { estrela: true }, { standard: false }].every((o) => !P.hd1080Cabe2412(filme(o))))
  c('só true literal pede', ['true', 1, 'yes', {}, null, undefined, false].every((v) => { const d = P.decidirHd1080_2412(v, true, filme()); return d.ok && d.ligado === false }))
  c('pedido válido liga', P.decidirHd1080_2412(true, true, filme()).ligado === true)
  c('conta sem a opção: recusa', P.decidirHd1080_2412(true, false, filme()).ok === false)
  c('filme em que não cabe: recusa', P.decidirHd1080_2412(true, true, filme({ segundos: 15 })).ok === false)
  // Quanto custa.
  const total = (s, on = true) => preco('cinematic_ai', true, s) + P.sobretaxaHd1080_2412(preco('cinematic_ai', true, s), s, on)
  c('o dobro', total(30) === 36 && total(35) === 42 && total(45) === 54 && total(60) === 70)
  c('sem pedir, o preço de sempre', [15, 30, 35, 45, 60].every((s) => total(s, false) === preco('cinematic_ai', true, s)) && total(15) === 10)
  // O número assinado e a conferência da montagem, extraída da rota e executada.
  const ass = (v, custo) => P.sobretaxaAssinadaDoHd1080_2412({ hd_1080_sobretaxa_cr: v }, custo)
  c('assinatura exata', ass(21, 42) === 21 && ass(20, 42) === 0 && ass(21, 21) === 0 && ass('21', 42) === 0 && ass(-21, -42) === 0 && P.sobretaxaAssinadaDoHd1080_2412(null, 42) === 0)
  const comp = txt(COMP)
  const ini = "      if (\n        !cinematicQualities.has(trustedQuality)", a = comp.indexOf(ini), b = comp.indexOf("\n      ) {\n        return NextResponse.json(\n          { error: 'These AI clips do not match", a)
  const soma = comp.match(/const sobretaxaAssinada = ([^\n]*?) \/\/ KINEO-HD1080-2412/)
  c('montagem encontrada', a > 0 && b > a && !!soma)
  const recusa = (custo, seg, response) => new Function('k', `const { cinematicQualities, trustedQuality, quality, isServiceFinish, paidKling4PriceVerified, cinematicBirthClaim, creditCostForDuration, duration, estrelaSobretaxaAssinada, inputsMatch, sobretaxaAssinadaDoHd1080_2412 } = k
    const sobretaxaAssinada = ${soma[1]}
    return (${comp.slice(a + '      if (\n'.length, b)}\n)`)({ cinematicQualities: new Set(['cinematic_ai']), trustedQuality: 'cinematic_ai', quality: 'cinematic_ai', isServiceFinish: false, paidKling4PriceVerified: false, cinematicBirthClaim: { creditCost: custo, response }, creditCostForDuration: preco, duration: seg, estrelaSobretaxaAssinada: 0, inputsMatch: true, sobretaxaAssinadaDoHd1080_2412: P.sobretaxaAssinadaDoHd1080_2412 })
  c('montagem aceita o dobro assinado', [30, 35, 45, 60].every((s) => recusa(total(s), s, { hd_1080_sobretaxa_cr: total(s) / 2 }) === false))
  c('montagem recusa o dobro sem assinatura', recusa(42, 35, {}) === true)
  c('montagem recusa esticar o filme', recusa(42, 60, { hd_1080_sobretaxa_cr: 21 }) === true)
  c('filme comum passa como antes', recusa(21, 35, {}) === false && recusa(20, 35, {}) === true)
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
  c('recibo diz a resolução que foi', com.r.resolucao === '1080p' && !('resolucao' in sem.r))
  const R = txt(ROUTE), ord = (...xs) => xs.every((x, k) => R.split(x).length === 2 && (k === 0 || R.indexOf(x) > R.indexOf(xs[k - 1])))
  c('rota: quem paga vem do servidor', R.includes("hd1080Aberto2412({ pagante: isPayingPlan(planVal), casa: contaDaCasaExata2511(user.email) })"))
  c('rota: recusa, soma, assina, debita e despacha nesta ordem', ord('if (!hd1080Decisao.ok) return NextResponse.json(', 'cost += hd1080SobretaxaDe(duration)', "(hd1080Decisao.ligado ? '|hd1080' : '')", 'hd_1080_sobretaxa_cr: hd1080SobretaxaDe(duracaoCobrada)', 'const hd1080_2412 = hd1080SobretaxaDe(duration) > 0', '...(hd1080_2412 && { hd1080: true })'))
  c('rota: filme encurtado devolve a diferença do dobro', R.includes('estrelaSobretaxaDe(duration) + hd1080SobretaxaDe(duration) //'))
  c('rota: Kling 4 de reserva só no filme de 15 s', R.includes('const seedanceShortFilm = duration === SEEDANCE_SHORT_SECONDS') && R.includes('filme15s: seedanceShortFilm, candidatoGratis') )
  c('rota: recibo lê o despacho', R.includes('despachoMultiBloco0612.resolucao ? { resolucao: despachoMultiBloco0612.resolucao }'))
  return f
}
const troca = (em, a, b) => ({ em, fn: (t) => { if (!t.includes(a)) throw new Error('mutante sem alvo: ' + a); return t.replace(a, () => b) } })
const mut = {
  'conta grátis liga': troca(REGRA, "(modo === 'public' && conta.pagante)", "modo === 'public'"),
  'assinante liga no interno': troca(REGRA, "(modo === 'public' && conta.pagante)", 'conta.pagante'),
  'chave ignorada': troca(REGRA, "modo !== 'off' && ", ''),
  'qualquer valor liga': troca(REGRA, 'if (pedido !== true)', 'if (!pedido)'),
  'sem conferir a conta': troca(REGRA, 'if (!aberto) return', 'if (false) return'),
  'cabe em 15 s': troca(REGRA, 'HD1080_MIN_SEGUNDOS = 17', 'HD1080_MIN_SEGUNDOS = 15'),
  'cabe com personagens': troca(REGRA, 'f.standard && f.narrador && ', 'f.standard && '),
  'cabe com a foto': troca(REGRA, '!f.estrela && ', ''),
  'de graça': troca(REGRA, '? precoDoFilme : 0', '? 0 : 0'),
  'assinatura frouxa': troca(REGRA, 'v > 0 && v * 2 === creditCost', 'v > 0'),
  'montagem sem o dobro': troca(COMP, ' + sobretaxaAssinadaDoHd1080_2412(cinematicBirthClaim.response, cinematicBirthClaim.creditCost)', ''),
  'rota não soma': troca(ROUTE, 'cost += hd1080SobretaxaDe(duration)', 'void hd1080SobretaxaDe(duration)'),
  'rota não assina': troca(ROUTE, 'hd_1080_sobretaxa_cr: hd1080SobretaxaDe(duracaoCobrada)', ''),
  'rota não recusa': troca(ROUTE, 'if (!hd1080Decisao.ok) return', 'if (false) return'),
  'encurtado não devolve': troca(ROUTE, ' + hd1080SobretaxaDe(duration) //', ' //'),
  'recibo mente': troca(MOD, "...(hd && { resolucao: '1080p' as const })", "resolucao: '1080p' as const"),
  'outro motor muda': troca(HD, "!model.startsWith('google/gemini-omni-flash/v1.2/') || ", ''),
  'muda o original': troca(HD, "return { ...entrada, resolution: '1080p' }", "return Object.assign(entrada, { resolution: '1080p' })"),
  'custo antigo': troca(HD, 'OMNI_USD_POR_SEGUNDO_1080P_2412 - OMNI_USD_POR_SEGUNDO_720P', '0'),
  'sempre 1080p': troca(MOD, 'const hd = args.hd1080 === true', 'const hd = true'),
  'nunca 1080p': troca(MOD, 'const hd = args.hd1080 === true', 'const hd = false'),
  'reserva em 720p': troca(MOD, 'entradaEm1080_2412(alt.input, alt.model, hd)', 'alt.input'),
}
const v = await prova()
for (const n of v) console.log('FALHA ' + n)
let vivos = 0
for (const [n, m] of Object.entries(mut)) { let f; try { f = await prova(m) } catch (e) { if (/mutante sem alvo/.test(e.message)) throw e; f = ['quebrou'] } if (!f.length) { vivos++; console.log('VIVO ' + n) } }
console.log(`${v.length ? 'FALHOU' : 'ok'} · ${Object.keys(mut).length - vivos}/${Object.keys(mut).length} mutantes mortos`)
process.exit(v.length || vivos ? 1 : 0)
