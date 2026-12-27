// KINEO-HD1080-2412 — imagem em 1080p pelo dobro dos créditos: quem pode, em qual filme, quanto custa, o que vai à fal e o que a montagem aceita.
// Sem o pedido, tudo sai como antes, byte a byte.
import fs from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const HD = 'lib/cinematic/hd1080Omni2412.ts', MOD = 'lib/cinematic/omniMultiBlocoDespacho0612.ts', ROUTE = 'app/api/generate-video-cinematic/route.ts'
const REGRA = 'lib/create/hd1080Filme2412.ts', COMP = 'app/api/compose/route.ts', TELA = 'components/studio/StudioSimples.tsx', FILA = 'lib/filaQuedaFal.ts', CAIXA = 'components/fluxoA/FilmeNoFluxo.tsx', { creditCostForDuration: preco } = createOfflineLoader({})('lib/credits/engineCost.ts')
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
const puro = createOfflineLoader({}), { planoDeResgate } = puro('lib/engineAffordability.ts'), { limiteDoRoteiro } = puro('lib/create/roteiroLongo.ts')
const roteiroDe30 = 'The old lighthouse keeper climbed the stairs every night and counted the ships that never came home. '.repeat(5).trim()
const corte = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error('trecho ausente: ' + a); return t.slice(i, j) }
const avalia = (codigo, nomes) => new Function('k', `const { ${Object.keys(nomes).join(', ')} } = k\n${ts.transpile(codigo, { target: ts.ScriptTarget.ES2022 })}`)(nomes)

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
  c('não cabe no resto', [{ segundos: 15 }, { segundos: 16 }, { segundos: 17 }, { segundos: 40 }, { segundos: 55 }, { segundos: 61 }, { formato: '1:1' }, { formato: '4:5' }, { narrador: false }, { estrela: true }, { standard: false }].every((o) => !P.hd1080Cabe2412(filme(o))))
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
  c('rota: recusa, soma, assina, debita e despacha nesta ordem', ord('if (!hd1080Decisao.ok) return NextResponse.json(', 'cost += hd1080SobretaxaDe(duration)', "(hd1080Decisao.ligado ? '|hd1080' : '')", '...reciboDoHd1080_2412(cost, duracaoCobrada, duration, ', 'const hd1080_2412 = hd1080SobretaxaDe(duration) > 0', '...(hd1080_2412 && { hd1080: true })'))
  c('rota: filme encurtado devolve a diferença do dobro', R.includes('estrelaSobretaxaDe(duration) + hd1080SobretaxaDe(duration) //'))
  c('rota: Kling 4 de reserva só no filme de 15 s', R.includes('const seedanceShortFilm = duration === SEEDANCE_SHORT_SECONDS') && R.includes('filme15s: seedanceShortFilm, candidatoGratis') )
  c('rota: recibo lê o despacho', R.includes('despachoMultiBloco0612.resolucao ? { resolucao: despachoMultiBloco0612.resolucao }'))
  // Filme encurtado depois do débito: o recibo, o que volta em créditos e a montagem, com as linhas reais das duas rotas.
  const assina = R.match(/if \(hd1080Decisao\.ligado\) (response = [^\n]*?) \/\/ KINEO-HD1080-2412/)[1], entregue = R.match(/const precoEntregue = ([^\n]*?) \/\/ KINEO-ESTRELA/)[1]
  const degrau = corte(comp, '        const claimDurationRaw =', '\n      }\n      if (\n')
  const filmeEncurtado = (de, para) => {
    const sobre = (s) => P.sobretaxaHd1080_2412(preco('cinematic_ai', true, s), s, true), cost = total(de)
    const k = { hd1080SobretaxaDe: sobre, estrelaSobretaxaDe: () => 0, duracaoCobrada: de, duration: para, cost, costQuality: 'cinematic_ai', creditCostForDuration: preco, reciboDoHd1080_2412: P.reciboDoHd1080_2412 }
    const response = avalia(`let response = { duration }; ${assina}; return response`, k), pago = avalia(`return ${entregue}`, k)
    const monta = (pedida, isServiceFinish = false) => {
      const c = { isServiceFinish, creditCostForDuration: preco, trustedQuality: 'cinematic_ai', cinematicBirthClaim: { creditCost: cost, response }, estrelaSobretaxaAssinada: 0, sobretaxaAssinadaDoHd1080_2412: P.sobretaxaAssinadaDoHd1080_2412, cinematicQualities: new Set(['cinematic_ai']), quality: 'cinematic_ai', paidKling4PriceVerified: false, inputsMatch: true, pedida, console: { warn() {} } }
      return avalia(`let duration = pedida; const sobretaxaAssinada = ${soma[1]}; ${degrau}; return { recusou: (${comp.slice(a + '      if (\n'.length, b)}\n), duration }`, c)
    }
    return { response, pago, monta, cost }
  }
  for (const [de, para] of [[60, 35], [45, 35], [50, 35], [30, 15]]) {
    const x = filmeEncurtado(de, para), em1080 = para >= 17, nome = `encurtado ${de} → ${para}: `
    c(nome + 'paga só o filme que saiu', x.pago === preco('cinematic_ai', true, para) * (em1080 ? 2 : 1) && x.pago < x.cost)
    c(nome + 'monta pelo navegador na duração que saiu', [de, para].every((s) => { const m = x.monta(s); return m.recusou === false && m.duration === para }))
    c(nome + 'monta pelo cron', (() => { const m = x.monta(para, true); return m.recusou === false && m.duration === para })())
    c(nome + 'recibo só assina 1080p se saiu em 1080p', ('hd_1080_sobretaxa_cr' in x.response) === em1080)
    c(nome + 'recibo de outro filme não serve', P.sobretaxaAssinadaDoHd1080_2412(x.response, x.cost + 1) === 0 && P.sobretaxaAssinadaDoHd1080_2412({ ...x.response, duration: para + 1 }, x.cost) === 0)
    c(nome + 'não encolhe além do que saiu', para === 15 || x.monta(30).recusou === true)
  }
  c('sem encurtar, o recibo de antes', JSON.stringify(filmeEncurtado(35, 35).response) === JSON.stringify({ duration: 35, hd_1080_sobretaxa_cr: 21 }))
  // O aviso de roteiro longo: o preço prometido é o que o servidor cobra na duração oferecida.
  const tela = txt(TELA), regraDaTela = corte(tela, '  const precoStandard = ', '\n  const nomeMotor'), extra = tela.match(/opcoes: opcoesDuracao, extra: ([^\n]*?) \}\)\n/)[1]
  const promete = (duracao, o = {}) => {
    const nomes = { creditCostForDuration: preco, hd1080Cabe2412: P.hd1080Cabe2412, sobretaxaHd1080_2412: P.sobretaxaHd1080_2412, estrelaSobretaxa: () => 6, motor: 'seedance', duracao, formato: '9:16', effectiveVoice: 'narrator', hd1080Aberto: true, hd1080Escolhido: true, paths: [], ...o }
    const soma2 = avalia(`${regraDaTela}\nreturn ${extra}`, nomes)
    return limiteDoRoteiro({ script: roteiroDe30, engine: 'seedance', language: 'en', duration: duracao, opcoes: [15, 30, 35, 45, 60], saldo: null, custo: (s) => preco('cinematic_ai', true, s) + soma2(s) })
  }
  const oferta = promete(15)
  c('roteiro longo em 15 s: promete o que cobra', oferta?.tipo === 'sobe' && oferta.segundos >= 30 && oferta.creditos === total(oferta.segundos))
  c('roteiro longo sem 1080p: preço comum', [{ hd1080Escolhido: false }, { hd1080Aberto: false }, { formato: '1:1' }].every((o) => { const l = promete(15, o); return l.creditos === total(l.segundos, false) }))
  // Saldo curto: nenhuma versão oferecida custa mais do que o texto diz.
  const custoDe = avalia(`${corte(R, '      const custoDe = (m: string', '\n      // KINEO-SEEDANCE-15S')}\nreturn custoDe`, { creditCostForDuration: preco, MOTOR_PARA_QUALIDADE: { seedance: 'cinematic_ai', kling: 'cinematic_kling' }, estrelaAtiva: false, estrelaSobretaxa: () => 0, hd1080SobretaxaDe: (s) => P.sobretaxaHd1080_2412(preco('cinematic_ai', true, s), s, true) })
  c('saldo curto: preço com a imagem escolhida', [15, 30, 35, 45, 60].every((s) => custoDe('seedance', s) === total(s)) && custoDe('kling', 35) === preco('cinematic_kling', true, 35))
  c('saldo curto: 30 créditos não pagam 45 s em 1080p', (() => { const p = planoDeResgate({ motorAtual: 'seedance', duracaoAtual: 60, saldo: 30, duracoes: [15, 30, 35, 45, 60], custoDe, motoresDisponiveis: ['seedance'] }); return p.tipo === 'mesma_camera' && total(p.alvo.duracao) <= 30 && p.alvo.custo === total(p.alvo.duracao) })())
  // Filme guardado na queda da fal: volta com a mesma imagem e o mesmo preço.
  const Q = carrega(FILA, muta), corpo = { prompt: 'A lighthouse at night', duration: 35, engine: 'seedance' }
  const volta = Q.corpoDaRetomada(Q.pedidoEstacionavel({ ...corpo, hd_1080: true }), 'parked-1')
  c('guardado volta em 1080p', P.decidirHd1080_2412(volta.hd_1080, true, filme({ segundos: volta.duration })).ligado === true)
  c('guardado sem o pedido fica como antes', [undefined, false, 'true', 1].every((v) => JSON.stringify(Q.pedidoEstacionavel({ ...corpo, hd_1080: v })) === JSON.stringify(corpo)))
  // A opção desligada diz o motivo certo, em todas as línguas.
  const motivo = txt(CAIXA).match(/: (t\([^\n]*?For narrated films of 30 to 60 s, vertical or wide\.'\))\}<\/small>/)[1], diz = (cabe) => avalia(`return ${motivo}`, { t: (x) => x, hd: { cabe } })
  const linguas = Object.values(JSON.parse(ler('lib/ui/fluxoACopy.json')))
  c('motivo da opção desligada', /photo of a person/.test(diz(true)) && /30 to 60 s/.test(diz(false)) && [diz(true), diz(false)].every((x) => linguas.every((l) => l[x])))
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
  'cabe em duração que a montagem recusa': troca(REGRA, 'HD1080_DURACOES.includes(f.segundos)', 'f.segundos >= HD1080_MIN_SEGUNDOS && f.segundos <= HD1080_MAX_SEGUNDOS'),
  'cabe com personagens': troca(REGRA, 'f.standard && f.narrador && ', 'f.standard && '),
  'cabe com a foto': troca(REGRA, '!f.estrela && ', ''),
  'de graça': troca(REGRA, '? precoDoFilme : 0', '? 0 : 0'),
  'assinatura frouxa': troca(REGRA, 'v > 0 && v * 2 === creditCost', 'v > 0'),
  'montagem sem o dobro': troca(COMP, ' + sobretaxaAssinadaDoHd1080_2412(cinematicBirthClaim.response, cinematicBirthClaim.creditCost)', ''),
  'rota não soma': troca(ROUTE, 'cost += hd1080SobretaxaDe(duration)', 'void hd1080SobretaxaDe(duration)'),
  'rota não assina': troca(ROUTE, '...reciboDoHd1080_2412(cost, duracaoCobrada, duration, (s) => creditCostForDuration(costQuality, true, s))', ''),
  'recibo da duração cobrada': troca(ROUTE, '...reciboDoHd1080_2412(cost, duracaoCobrada, duration, (s) => creditCostForDuration(costQuality, true, s))', 'hd_1080_sobretaxa_cr: hd1080SobretaxaDe(duracaoCobrada)'),
  'encurtado sem recibo próprio': troca(REGRA, '...(segundosEntregues < segundosCobrados ? {', '...(false ? {'),
  'assina 1080p em 720p': troca(REGRA, 'sobretaxaHd1080_2412(1, segundosEntregues, true) > 0', 'true'),
  'recibo vale para outro débito': troca(REGRA, 'curto.cobrado_cr === creditCost && ', ''),
  'recibo vale para outra duração': troca(REGRA, 'curto.segundos === response?.duration && ', ''),
  'aviso com o preço da duração atual': troca(TELA, 's, hd1080LigadoEm(s))', 's, hd1080Ligado)'),
  'saldo curto sem o 1080p': troca(ROUTE, " + (m === 'seedance' ? hd1080SobretaxaDe(d) : 0)", ''),
  'guardado perde o 1080p': troca(FILA, 'if (b.hd_1080 === true) out.hd_1080 = true', ''),
  'guardado aceita qualquer valor': troca(FILA, 'if (b.hd_1080 === true)', 'if (b.hd_1080)'),
  'motivo trocado': troca(CAIXA, "hd.cabe ? 'Not available with a photo of a person.' : ", ''),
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
