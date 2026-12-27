// KINEO-GEMINI-15S-PUBLICO-0212 [dono 02/12 23:22: "o Gemini de 15 segundos pode virar 10 créditos para a pessoa ficar com 0 […] eu quero colocar para os
// clientes o Gemini, não o H3"] — guardião OFFLINE (sem rede, sem fal, sem banco, sem chave). Executa os módulos REAIS (transpilados) e lê as rotas:
//   A. o escritor de 15 s na porta escreve 40 a 44 palavras (en), com o teto da faixa como teto duro; o 1º filme grátis e o Kling 4 pago ficam com as faixas deles;
//   B. o filme padrão de 15 s ('cinematic_ai') custa 10 créditos; 10, 35, 60 e 90 s e os outros motores não mudaram; o espelho de região acompanha;
//      o teste grátis (10 créditos) paga o filme e fica com 0, e a rota só recusa com saldo MENOR que o custo;
//   C. a chave FILME_15S_SEM_H3_0212 é 'public': conta comum (pagante ou grátis com filme anterior) entra na porta, como a casa;
//   D. o roteiro do cliente continua verbatim: a porta não reescreve roteiro confirmado e texto colado não ganha a faixa;
//   E. [revisão 03/12] o refazer grátis do 1º filme devolve o preço de hoje do filme padrão de 15 s (derivado), sem subir nenhum outro produto.
// Mutantes no fim: cada um desfaz uma das três mudanças (ou afrouxa uma régua) e precisa derrubar pelo menos uma asserção.
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import ts from 'typescript'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const nativeRequire = createRequire(import.meta.url)
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const read = (p) => lf(readFileSync(join(root, p), 'utf8'))
const proibido = (o) => () => { throw new Error(`proibido no guardião: ${o}`) }
const COST = 'lib/credits/engineCost.ts', PORTA = 'lib/cinematic/filme15sSemH30212.ts', ESCRITOR = 'lib/cinematic/escritor15sPorta0212.ts'
const SCRIPT = 'app/api/generate-script/route.ts', ROUTE = 'app/api/generate-video-cinematic/route.ts', REGIAO = 'lib/freeFilmPolicy.ts'
const REFAZER = 'lib/growth/refazerPrimeiroFilme.ts', REDO = 'app/api/first-film-redo/route.ts' // revisão 03/12, achado 1

function loader(over) {
  const cache = new Map()
  const load = (path) => {
    if (cache.has(path)) return cache.get(path).exports
    const module = { exports: {} }; cache.set(path, module)
    const req = (name) => {
      if (name.startsWith('node:')) return nativeRequire(name)
      const base = name.startsWith('@/') ? name.slice(2) : name.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), name)) : null
      const t = base && [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((p) => existsSync(join(root, p)) && !p.endsWith('/') && /\.(ts|tsx)$/.test(p))
      if (!t) return nativeRequire(name)
      return load(t)
    }
    const js = ts.transpileModule(over[path] ?? read(path), { fileName: path, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX } }).outputText
    new Function('require', 'module', 'exports', 'process', 'fetch', js)(req, module, module.exports, { env: {} }, proibido('rede'))
    return module.exports
  }
  return load
}

async function bateria(over = {}) {
  const falhas = []
  const checa = async (nome, f) => { let ok = false; try { ok = (await f()) === true } catch (e) { if (process.env.DEBUG) console.error(nome, e); ok = false } if (!ok) falhas.push(nome) }
  const src = (p) => over[p] ?? read(p)
  const load = loader(over)

  // ── A. o escritor ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const e = load(ESCRITOR), k4 = load('lib/kling4TrialScript.ts'), dur = load('lib/durationByEngine.ts')
  await checa('A1 inglês: a faixa da porta é 40 a 44 palavras', () => { const f = e.faixaDoEscritorNaPorta0212('en'); return f.min === 40 && f.max === 44 && f.language === 'en' })
  await checa('A2 44 palavras a 2,9 palavras/s (a voz medida em 02/12) cabem em 15,5 s; 48 (o filme que caiu no H3) não', () => {
    const f = e.faixaDoEscritorNaPorta0212('en'); return f.max / 2.9 <= 15.5 && 48 / 2.9 > 15.5 && f.min / 2.9 >= 13.5
  })
  await checa('A3 toda língua: piso < teto, piso ≥ o piso do portão (faixa do grátis), teto ≤ a guarda do filme curto e ≤ 44', () =>
    ['en', 'pt', 'es', 'de', 'fr', 'it', 'tr', 'pl', 'ar', 'el', 'ja', 'xx'].every((l) => {
      const f = e.faixaDoEscritorNaPorta0212(l)
      return Number.isInteger(f.min) && Number.isInteger(f.max) && f.min < f.max && f.min >= k4.faixaDoKling4NoEscritor(l).min && f.max <= dur.maxWordsForShortFilm(15, l) && f.max <= 44
    }))
  await checa('A4 o pedido: só 15 s, só Seedance/cinematic_ai (ou sem motor), nunca texto colado; chave desligada para a conta = nada', () => {
    const p = (o) => e.faixaDaPortaParaOPedido0212({ engine: 'cinematic_ai', seconds: 15, language: 'en', colado: false, modo: 'public', casaExata: false, ...o })
    const sim = p({}), semMotor = p({ engine: undefined }), seed = p({ engine: 'seedance' })
    return sim?.min === 40 && sim?.max === 44 && semMotor?.max === 44 && seed?.max === 44 &&
      p({ seconds: 35 }) === null && p({ seconds: 60 }) === null && p({ colado: true }) === null && p({ engine: 'hollywood' }) === null && p({ engine: 'cinematic_h3' }) === null &&
      p({ modo: 'off', casaExata: true }) === null && p({ modo: 'internal', casaExata: false }) === null && p({ modo: 'internal', casaExata: true })?.max === 44
  })
  const s = src(SCRIPT)
  await checa('A5 o escritor usa a faixa da porta com a chave REAL e a casa exata, depois do Kling 4 pago', () =>
    s.includes("import { faixaDaPortaParaOPedido0212 } from '@/lib/cinematic/escritor15sPorta0212'") && s.includes("import { FILME_15S_SEM_H3_0212 } from '@/lib/cinematic/filme15sSemH30212'") &&
    s.includes('const faixaPorta0212 = faixaK4PagoHollywood ? null : faixaDaPortaParaOPedido0212({ engine: body.engine, seconds: alvoSegundos, language, colado: colado.pasted, modo: FILME_15S_SEM_H3_0212, casaExata: contaDaCasaExata0212(user.email) })'))
  await checa('A6 a faixa da porta vale como a do Kling 4 pago (teto duro) só quando o 1º filme grátis não tem a dele; o grátis fica com a faixa dele', () => {
    const a = s.indexOf('const faixaK4Gratis0212 = faixaK4PagoHollywood ? null : (filmeCurto && (!colado.pasted || coladoVaiNaFaixaDoKling4(colado, tetoFilmeCurto)) ? await faixaDoKling4ParaOPedido({')
    const b = s.indexOf('const faixaK4Pago = faixaK4PagoHollywood ?? (faixaK4Gratis0212 ? null : faixaPorta0212)')
    const c = s.indexOf('const faixaK4 = faixaK4Pago ?? faixaK4Gratis0212')
    const d = s.indexOf('if (faixaK4Pago) tetoDuroFilmeCurto = faixaK4Pago.max')
    const t = s.indexOf('tetoFilmeCurto = faixaK4.max; pisoFilmeCurto = faixaK4.min')
    return a > 0 && b > a && c > b && d > c && t > d && s.split('const faixaK4Pago =').length === 2 && s.split('const faixaK4 =').length === 2
  })
  await checa('A7 avaliado: a escolha das faixas (pago Hollywood > grátis > porta) dá 40–44 só fora do grátis e do pago', () => {
    const i = s.indexOf('const faixaK4Pago = faixaK4PagoHollywood'), j = s.indexOf('\n', s.indexOf('const faixaK4 = faixaK4Pago', i))
    const corpo = ts.transpile(s.slice(i, j))
    const escolhe = (h, g, p) => new Function('faixaK4PagoHollywood', 'faixaK4Gratis0212', 'faixaPorta0212', `${corpo}; return { faixaK4Pago, faixaK4 }`)(h, g, p)
    const H = { min: 27, max: 31 }, G = { min: 31, max: 32 }, P = e.faixaDoEscritorNaPorta0212('en')
    const r1 = escolhe(null, null, P), r2 = escolhe(null, G, P), r3 = escolhe(H, null, null), r4 = escolhe(null, null, null)
    return r1.faixaK4Pago === P && r1.faixaK4 === P && r2.faixaK4Pago === null && r2.faixaK4 === G && r3.faixaK4Pago === H && r3.faixaK4 === H && r4.faixaK4 === null
  })
  await checa('A8 o script_written registra o piso da faixa (min_words = pisoFilmeCurto no filme curto)', () => s.includes('min_words: filmeCurto ? pisoFilmeCurto : alvoPalavras'))

  // ── B. o preço ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const c = load(COST)
  const regra = (q, seg) => Math.max(1, Math.ceil(c.creditCostFor(q, true) * (Math.max(10, Math.min(180, seg)) / 60)))
  await checa('B1 o filme padrão de 15 s custa 10 créditos (pagante e conta grátis)', () => c.creditCostForDuration('cinematic_ai', true, 15) === 10 && c.creditCostForDuration('cinematic_ai', false, 15) === 10 && c.FILME_PADRAO_15S_CREDITOS_0212 === 10)
  await checa('B2 os outros tempos do filme padrão não mudaram (10 s 6 · 30 s 18 · 35 s 21 · 60 s 35 · 90 s 53)', () =>
    [[10, 6], [30, 18], [35, 21], [60, 35], [90, 53], [14, 9], [16, 10]].every(([seg, cr]) => c.creditCostForDuration('cinematic_ai', true, seg) === cr && regra('cinematic_ai', seg) === cr))
  await checa('B3 os outros motores a 15 s seguem a régua por duração (o Kling 4 pago segue a tabela dele)', () =>
    ['cinematic_kling', 'cinematic_veo', 'cinematic_sora', 'cinematic_h3', 'cinematic_h3max', 'cinematic_omni', 'cinematic_s25', 'avatar', 'presenter', 'basic_ai', 'pro'].every((q) => c.creditCostForDuration(q, true, 15) === regra(q, 15)) &&
    c.creditCostForDuration('cinematic_hollywood', true, 15) === (load('lib/kling4PaidPolicy.ts').KLING4_PAID_LIVE ? load('lib/kling4PaidPricing.ts').kling4PaidCredits(15) : regra('cinematic_hollywood', 15)) && c.creditCostForDuration('fast', false, 15) === 0)
  await checa('B4 o espelho de região e a cota semanal leem o mesmo 10', () => load(REGIAO).REGION_FREE_FILM_CREDITS === 10 && load('lib/freeWeeklyFilm.ts').FREE_WEEKLY_FILM_CREDITS === 10)
  await checa('B5 o teste grátis (10 créditos) paga UM filme de 15 s e fica com 0', () => { const g = load('lib/freeTierOffer.ts').TRIAL_GRANT_CREDITS_COPY; return g === 10 && g - c.creditCostForDuration('cinematic_ai', true, 15) === 0 })
  const r = src(ROUTE)
  await checa('B6 a rota recusa só com saldo MENOR que o custo (10 de 10 passa) e cobra pela função', () =>
    r.includes('let cost = creditCostForDuration(costQuality, true, duration) + estrelaSobretaxaDe(duration)') && r.split('if (balance < cost) {').length === 3 && !/balance\s*<=\s*cost\b/.test(r) && !/cost\s*>=\s*balance\b/.test(r))
  await checa('B7 o débito continua só em debitVideoCredits (lib/credits/debit.ts): nada novo cobra fora dele', () => !/debit|creditCost|\.rpc\(/.test(src(ESCRITOR)) && !src(COST).includes('.rpc(') && !src(COST).includes('supabase'))

  // ── C. a chave ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const m = load(PORTA)
  const base = { filme15s: true, candidatoGratis: false, desenhoInfantil: false, ensaioK4: false, estrela: false, aspecto: '9:16', casaExata: false, pago: false, admitidoGratis: false, filmesAntes: 0, debitosAntes: 0, barradoNaTrava: false }
  const porta = (o) => m.portaDoFilme15s0212({ ...base, ligado: m.filme15sSemH3Ligado(m.FILME_15S_SEM_H3_0212, o.casaExata ?? false), ...o })
  await checa('C1 a chave é "public"', () => m.FILME_15S_SEM_H3_0212 === 'public')
  await checa('C2 conta comum: pagante entra ("pago"), grátis com filme anterior entra ("gratis_repetido"), como a casa ("casa")', () =>
    porta({ pago: true }) === 'pago' && porta({ admitidoGratis: true, filmesAntes: 1 }) === 'gratis_repetido' && porta({ admitidoGratis: true, debitosAntes: 2 }) === 'gratis_repetido' && porta({ casaExata: true }) === 'casa')
  await checa('C3 fora da porta como antes: candidato ao 1º grátis, desenho, estrela, 16:9, grátis sem prova ou barrado', () =>
    porta({ pago: true, candidatoGratis: true }) === null && porta({ pago: true, desenhoInfantil: true }) === null && porta({ pago: true, estrela: true }) === null && porta({ pago: true, aspecto: '16:9' }) === null &&
    porta({ admitidoGratis: true, filmesAntes: null, debitosAntes: 3 }) === null && porta({ admitidoGratis: true, filmesAntes: 1, barradoNaTrava: true }) === null && porta({}) === null)
  await checa('C4 a rota liga a porta com a chave e a casa exata (o "public" chega ao cliente pelo mesmo caminho da casa)', () =>
    r.includes('ligado: filme15sSemH3Ligado(FILME_15S_SEM_H3_0212, casaExata0212)') && r.includes('if (porta0212) kling4TrialCandidate = true'))
  await checa('C5 a chave do Gemini do grátis não foi tocada', () => load('lib/cinematic/geminiNaEsteiraChave2511.ts').GEMINI_NA_ESTEIRA_2511 === 'public')

  // ── D. o roteiro do cliente ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
  await checa('D1 na porta, roteiro verbatim retorna inteiro antes do encurtador, inclusive na fala longa', () => {
    const guarda = /^[ \t]*if \(porta0212 && verbatim\) return fala[ \t]*(?:\/\/[^\n]*)?$/m.exec(r)
    const encaixe = r.indexOf('const encaixe = await encaixarFalaNoKling4({')
    return !!guarda && guarda.index < encaixe &&
      r.includes('const planoFalaLonga0712 = porta0212 && kling4Trial && !kling4Trial.job') &&
      r.includes('fala: kling4Fala,', r.indexOf('const planoFalaLonga0712 ='))
  })
  await checa('D2 texto colado não ganha a faixa da porta (fica com as palavras da pessoa)', () =>
    e.faixaDaPortaParaOPedido0212({ engine: 'cinematic_ai', seconds: 15, language: 'en', colado: true, modo: 'public', casaExata: true }) === null && s.includes('colado: colado.pasted, modo: FILME_15S_SEM_H3_0212'))

  // ── E. [revisão 03/12, achado 1] o refazer grátis do 1º filme devolve o preço de hoje do filme padrão de 15 s ────────────────────────────────────────
  const rf = load(REFAZER), rota = src(REDO)
  const preco15 = c.creditCostForDuration('cinematic_ai', true, 15)
  await checa('E1 a devolução do filme grátis deriva do preço (creditCostForDuration, 10), nunca número digitado', () =>
    rf.REFAZER_CREDITOS_FILME_GRATIS === preco15 && preco15 === 10 && !/REFAZER_CREDITOS_FILME_GRATIS\s*=\s*\d/.test(src(REFAZER)) && !/REFAZER_PRECO_ANTIGO_FILME_15S\s*=\s*\d/.test(src(REFAZER)))
  await checa('E2 o preço antigo dos 15 s é a régua por duração (9), derivado; só o 15 s custava isso no filme padrão', () =>
    rf.REFAZER_PRECO_ANTIGO_FILME_15S === regra('cinematic_ai', 15) && rf.REFAZER_PRECO_ANTIGO_FILME_15S === 9 && [10, 30, 35, 60, 90].every((seg) => regra('cinematic_ai', seg) !== rf.REFAZER_PRECO_ANTIGO_FILME_15S))
  await checa('E3 filme grátis (0/nulo) e 15 s cobrado a 9 antes da virada devolvem 10: a pessoa consegue pagar o filme de novo', () =>
    [rf.creditosDoRefazer(0), rf.creditosDoRefazer(null), rf.creditosDoRefazer(undefined), rf.creditosDoRefazer(0, 'cinematic_ai'), rf.creditosDoRefazer(9, 'cinematic_ai'), rf.creditosDoRefazer(10, 'cinematic_ai')].every((x) => x === preco15))
  await checa('E4 nenhum outro produto sobe e o teto de 40 vale: clipe, imagem, sem qualidade, H3, filme de 10 s, Fast, 35 s, Kling 4 pago', () =>
    rf.creditosDoRefazer(9, 'clip') === 9 && rf.creditosDoRefazer(9, null) === 9 && rf.creditosDoRefazer(9) === 9 && rf.creditosDoRefazer(9, 'cinematic_h3') === 9 && rf.creditosDoRefazer(9, 'image') === 9 &&
    rf.creditosDoRefazer(6, 'cinematic_ai') === 6 && rf.creditosDoRefazer(8, 'cinematic_ai') === 8 && rf.creditosDoRefazer(1, 'fast') === 1 && rf.creditosDoRefazer(21, 'cinematic_ai') === 21 &&
    rf.creditosDoRefazer(45, 'cinematic_hollywood') === 40 && rf.creditosDoRefazer(150, 'cinematic_ai') === 40 && rf.creditosDoRefazer(9.7, 'clip') === 9)
  await checa('E5 a rota passa o quality_mode do vídeo no GET e no POST e credita só pelo add_video_credits de sempre (um RPC, o valor de creditosDoRefazer)', () =>
    rota.includes('creditosDoRefazer(r.video.credits_used, r.video.quality_mode, r.regra)') && rota.includes('const credits = creditosDoRefazer(video.credits_used, video.quality_mode, regra)') &&
    rota.split('.rpc(').length === 2 && rota.includes("admin.rpc('add_video_credits', { p_user: user.id, p_amount: credits })") && rota.includes(".select('id, user_id, status, credits_used, created_at, prompt, topic, quality_mode')"))
  return falhas
}

const limpas = await bateria()
for (const f of limpas) console.log('VERMELHO:', f)
const troca = (p, de, para) => { const t = read(p); if (t.split(de).length !== 2) throw new Error(`mutante sem âncora única em ${p}: ${de.slice(0, 80)}`); return { [p]: t.replace(de, () => para) } }
const MUTANTES = [
  ['M1 preço volta a 9 (tira a linha do 15 s)', troca(COST, "  if (quality === 'cinematic_ai' && seconds === FILME_PADRAO_15S_SEGUNDOS_0212) return FILME_PADRAO_15S_CREDITOS_0212", '  if (false) return 0')],
  ['M2 o 15 s vale para todo motor', troca(COST, "  if (quality === 'cinematic_ai' && seconds === FILME_PADRAO_15S_SEGUNDOS_0212)", '  if (seconds === FILME_PADRAO_15S_SEGUNDOS_0212)')],
  ['M3 o preço fixo vaza para outros tempos', troca(COST, "seconds === FILME_PADRAO_15S_SEGUNDOS_0212) return", 'seconds >= FILME_PADRAO_15S_SEGUNDOS_0212) return')],
  ['M4 o espelho de região fica em 9', troca(REGIAO, 'export const REGION_FREE_FILM_CREDITS = 10', 'export const REGION_FREE_FILM_CREDITS = 9')],
  ['M5 a chave volta a "internal"', troca(PORTA, "ModoFilme15sSemH30212 = 'public'", "ModoFilme15sSemH30212 = 'internal'")],
  ['M6 o escritor volta a ignorar a porta', troca(SCRIPT, 'const faixaK4Pago = faixaK4PagoHollywood ?? (faixaK4Gratis0212 ? null : faixaPorta0212)', 'const faixaK4Pago = faixaK4PagoHollywood')],
  ['M7 a faixa da porta sobe para 48', troca(ESCRITOR, 'export const ESCRITOR_15S_PORTA_MAX_EN_0212 = 44', 'export const ESCRITOR_15S_PORTA_MAX_EN_0212 = 48')],
  ['M8 o piso cai para 34 (o filme mudo no fim)', troca(ESCRITOR, 'export const ESCRITOR_15S_PORTA_MIN_EN_0212 = 40', 'export const ESCRITOR_15S_PORTA_MIN_EN_0212 = 34')],
  ['M9 a porta passa na frente do 1º filme grátis', troca(SCRIPT, 'const faixaK4Pago = faixaK4PagoHollywood ?? (faixaK4Gratis0212 ? null : faixaPorta0212)', 'const faixaK4Pago = faixaK4PagoHollywood ?? faixaPorta0212')],
  ['M10 texto colado ganha a faixa', troca(ESCRITOR, '  if (a.colado || a.seconds !== SEEDANCE_SHORT_SECONDS) return null', '  if (a.seconds !== SEEDANCE_SHORT_SECONDS) return null')],
  ['M11 a faixa ignora a chave', troca(ESCRITOR, '  if (!filme15sSemH3Ligado(a.modo, a.casaExata)) return null\n', '')],
  ['M12 a porta reescreve o roteiro do cliente', troca(ROUTE, 'if (porta0212 && verbatim) return fala', 'if (porta0212 && verbatim && false) return fala')],
  ['M13 a rota recusa com saldo igual ao custo', troca(ROUTE, '    if (balance < cost) {\n      hold = await creditsHeldByUnsettledRender(user.id)', '    if (balance <= cost) {\n      hold = await creditsHeldByUnsettledRender(user.id)')],
  // revisão 03/12, achado 1 (o refazer do 1º filme)
  ['E1m a devolução do filme grátis volta a 9 digitado', troca(REFAZER, 'export const REFAZER_CREDITOS_FILME_GRATIS = creditCostForDuration(REFAZER_QUALIDADE_FILME_PADRAO, true, FILME_PADRAO_15S_SEGUNDOS_0212)', 'export const REFAZER_CREDITOS_FILME_GRATIS = 9')],
  ['E2m o 15 s cobrado a 9 devolve só 9 (sem o piso)', troca(REFAZER, '  if (qualityMode === REFAZER_QUALIDADE_FILME_PADRAO && c === REFAZER_PRECO_ANTIGO_FILME_15S && c < REFAZER_CREDITOS_FILME_GRATIS)', '  if (false)')],
  ['E3m o piso vale para todo produto', troca(REFAZER, '  if (qualityMode === REFAZER_QUALIDADE_FILME_PADRAO && c === REFAZER_PRECO_ANTIGO_FILME_15S &&', '  if (c === REFAZER_PRECO_ANTIGO_FILME_15S &&')],
  ['E4m o piso vale para todo filme padrão mais barato', troca(REFAZER, ' && c === REFAZER_PRECO_ANTIGO_FILME_15S && c < REFAZER_CREDITOS_FILME_GRATIS)', ' && c < REFAZER_CREDITOS_FILME_GRATIS)')],
  ['E5m o teto de 40 some', troca(REFAZER, '  return Math.min(c, REFAZER_TETO_CREDITOS)\n}', '  return c\n}')],
  ['E6m o POST não passa o quality_mode', troca(REDO, 'const credits = creditosDoRefazer(video.credits_used, video.quality_mode, regra)', 'const credits = creditosDoRefazer(video.credits_used)')],
  ['M14 o escritor usa a chave de mentira', troca(SCRIPT, 'modo: FILME_15S_SEM_H3_0212, casaExata: contaDaCasaExata0212(user.email)', "modo: 'public', casaExata: contaDaCasaExata0212(user.email)")],
]
let mortos = 0
for (const [nome, over] of MUTANTES) {
  const f = await bateria(over)
  if (f.length > 0) mortos++
  else console.log('MUTANTE VIVO:', nome)
}
const ok = limpas.length === 0 && mortos === MUTANTES.length
console.log(`gemini-15s-publico-0212: ${limpas.length === 0 ? 'verde' : `${limpas.length} vermelhos`} · asserções por rodada 27 · mutantes mortos ${mortos}/${MUTANTES.length}`)
process.exit(ok ? 0 : 1)
