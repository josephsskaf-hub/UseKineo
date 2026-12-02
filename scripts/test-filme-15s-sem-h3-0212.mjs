// KINEO-FILME-15S-SEM-H3-0212 [dono 02/12, "Caminho A"] — guardião OFFLINE (sem rede, sem fal, sem banco de verdade, sem chave) do filme PADRÃO de 15 s
// (seedanceShortFilm, cinematic_ai, 9 créditos) na esteira do grátis: Gemini Omni Flash 1.2 → Kling 4.0 (recusa/falha do Gemini, com teto por dia) → a
// reserva H3 Turbo de hoje. Executa as libs REAIS (lib/cinematic/filme15sSemH30212.ts, filme15sSemH30212Server.ts com um banco falso, o acompanhamento
// real lib/cinematic/geminiNaEsteiraAsync2511.ts com dependências falsas) e trechos REAIS da rota (a reserva e a condição do razão, avaliadas):
//   A. a chave: 'off' = nenhuma porta (o filme de antes); 'internal' = só a conta da casa exata; 'public' = todos;
//   B. a porta: pagante, grátis com filme/débito anterior PROVADO e a casa; NUNCA o candidato ao grátis, o desenho infantil, o ensaio do K4, a estrela, outro aspecto;
//   C. a ordem Gemini → Kling 4 → H3 no nascimento (rota) e na queda (acompanhamento), com o teto do Kling 4 por dia;
//   D. o razão do grátis (kling4_trial_films / reserve_kling4_trial / record_kling4_trial_film) NÃO é tocado pela porta; o grátis de sempre continua nele;
//   E. o débito de 9 créditos e as portas fora do escopo intactos (nenhuma linha de débito, preço, trava, teto, Kling 4 pago, desenho, refazer, clipe);
//   F. o ensaio (dry_run) diz o motor previsto sem POST e sem gravar contador; G. o evento único por filme e o custo assumido;
//   R. o recibo de desfazer (scripts/test-support/desfaz-filme-15s-sem-h3-0212.mjs): desfeito, cada arquivo volta EXATAMENTE ao commit-base.
// Mutantes no fim: cada um precisa derrubar pelo menos uma asserção.
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import ts from 'typescript'
import { FILME_15S_SEM_H3_0212 as RECIBO, ARQUIVOS_FILME_15S_SEM_H3_0212, semFilme15sSemH30212, deltaFilme15sSemH30212Exato } from './test-support/desfaz-filme-15s-sem-h3-0212.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const nativeRequire = createRequire(import.meta.url)
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const read = (p) => lf(readFileSync(join(root, p), 'utf8'))
const sha = (t) => createHash('sha256').update(t).digest('hex')
const proibido = (o) => () => { throw new Error(`proibido no guardião: ${o}`) }
const MOD = 'lib/cinematic/filme15sSemH30212.ts', SRV = 'lib/cinematic/filme15sSemH30212Server.ts', ASYNC = 'lib/cinematic/geminiNaEsteiraAsync2511.ts'
const ROUTE = 'app/api/generate-video-cinematic/route.ts', COMPOSE = 'app/api/compose/route.ts', GATE = 'lib/free15GateServer.ts'
const NOVOS = [MOD, SRV]
const git = (args) => { try { return lf(execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] })) } catch { return null } }

function loader(over, mocks = {}) {
  const cache = new Map()
  const load = (path) => {
    if (cache.has(path)) return cache.get(path).exports
    const module = { exports: {} }; cache.set(path, module)
    const req = (name) => {
      if (Object.hasOwn(mocks, name)) return mocks[name]
      if (name.startsWith('node:')) return nativeRequire(name)
      const base = name.startsWith('@/') ? name.slice(2) : name.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), name)) : null
      const t = base && [base, `${base}.ts`, `${base}.tsx`].find((p) => existsSync(join(root, p)))
      if (!t) return nativeRequire(name)
      return load(t)
    }
    const js = ts.transpileModule(over[path] ?? read(path), { fileName: path, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
    new Function('require', 'module', 'exports', 'process', 'fetch', js)(req, module, module.exports, { env: {} }, proibido('rede'))
    return module.exports
  }
  return load
}

// ── a bateria: devolve a lista de asserções que falharam (o guardião exige zero; cada mutante exige pelo menos uma) ──────────────────────────────
async function bateria(over = {}) {
  const falhas = []
  const checa = async (nome, f) => { let ok = false; try { ok = (await f()) === true } catch { ok = false } if (!ok) falhas.push(nome) }
  const src = (p) => over[p] ?? read(p)
  const load = loader(over)
  const m = load(MOD)
  const casaNome = load('lib/cinematic/geminiNaEsteiraChave2511.ts').GEMINI_OMNI_NOME_PUBLICO_2511

  // A. a chave
  await checa('A1 a chave nasce "internal", versão e nome público do Gemini', () => m.FILME_15S_SEM_H3_0212 === 'internal' && m.FILME_15S_SEM_H3_0212_VERSAO === 'filme15_sem_h3_0212_v1' && m.FILME_15S_MOTOR_NOME_0212 === casaNome && typeof casaNome === 'string' && casaNome.length > 0)
  await checa('A2 "off" não liga para ninguém (casa ou não)', () => !m.filme15sSemH3Ligado('off', true) && !m.filme15sSemH3Ligado('off', false))
  await checa('A3 "internal" liga SÓ para a casa exata', () => m.filme15sSemH3Ligado('internal', true) && !m.filme15sSemH3Ligado('internal', false))
  await checa('A4 "public" liga para todos', () => m.filme15sSemH3Ligado('public', true) && m.filme15sSemH3Ligado('public', false))
  const route = src(ROUTE)
  await checa('A5 a rota liga a porta pela chave + a casa EXATA (contaDaCasaExata) e só com KLING4_TRIAL_LIVE', () =>
    route.includes('const casaExata0212 = contaDaCasaExata2511(user.email)') && route.includes('KLING4_TRIAL_LIVE ? portaDoFilme15s0212({ ligado: filme15sSemH3Ligado(FILME_15S_SEM_H3_0212, casaExata0212), filme15s: seedanceShortFilm, candidatoGratis: kling4TrialCandidate,'))

  // B. a porta (pura), em todas as combinações
  const base = { ligado: true, filme15s: true, candidatoGratis: false, desenhoInfantil: false, ensaioK4: false, estrela: false, aspecto: '9:16', casaExata: false, pago: true, admitidoGratis: false, filmesAntes: null, debitosAntes: null, barradoNaTrava: false }
  const P = (o) => m.portaDoFilme15s0212({ ...base, ...o })
  await checa('B1 chave desligada = null em TODAS as 2^9 combinações (o filme de antes)', () => {
    for (let i = 0; i < 512; i++) {
      const b = (k) => !!(i & (1 << k))
      if (P({ ligado: false, filme15s: b(0), candidatoGratis: b(1), desenhoInfantil: b(2), ensaioK4: b(3), estrela: b(4), casaExata: b(5), pago: b(6), admitidoGratis: b(7), barradoNaTrava: b(8), filmesAntes: 1, debitosAntes: 1 }) !== null) return false
    }
    return true
  })
  await checa('B2 pagante = "pago"; casa = "casa" (mesmo sem pagar)', () => P({}) === 'pago' && P({ pago: false, casaExata: true }) === 'casa')
  await checa('B3 candidato ao grátis, desenho infantil, ensaio do K4, estrela, outro aspecto, outro filme = fora (null)', () =>
    [{ candidatoGratis: true }, { desenhoInfantil: true }, { ensaioK4: true }, { estrela: true }, { aspecto: '16:9' }, { aspecto: '1:1' }, { filme15s: false }]
      .every((o) => P(o) === null && P({ ...o, casaExata: true }) === null))
  await checa('B4 grátis admitido com filme OU débito anterior provado = "gratis_repetido"', () =>
    P({ pago: false, admitidoGratis: true, filmesAntes: 1, debitosAntes: 0 }) === 'gratis_repetido' && P({ pago: false, admitidoGratis: true, filmesAntes: 0, debitosAntes: 2 }) === 'gratis_repetido')
  await checa('B5 grátis sem prova (contagem nula), sem histórico, não admitido ou barrado na trava/teto = fora', () =>
    P({ pago: false, admitidoGratis: true, filmesAntes: null, debitosAntes: 1 }) === null && P({ pago: false, admitidoGratis: true, filmesAntes: 1, debitosAntes: null }) === null &&
    P({ pago: false, admitidoGratis: true, filmesAntes: 0, debitosAntes: 0 }) === null && P({ pago: false, admitidoGratis: false, filmesAntes: 3, debitosAntes: 3 }) === null &&
    P({ pago: false, admitidoGratis: true, filmesAntes: 3, debitosAntes: 3, barradoNaTrava: true }) === null)
  await checa('B6 a rota: o elegível ao grátis que a trava/teto tirou fica barrado; quem passou volta a ser o grátis de sempre', () => {
    const iBar = route.indexOf('prior0212.barrado = kling4TrialCandidate // KINEO-FILME-15S-SEM-H3-0212')
    const iTrava = route.indexOf('if (kling4TrialCandidate) kling4TrialCandidate = await kling4GratisPassaNaTrava(')
    const iVolta = route.indexOf('if (prior0212.barrado && kling4TrialCandidate) prior0212.barrado = false')
    const iPorta = route.indexOf('const porta0212: PortaDoFilme15s0212 | null =')
    return iBar > 0 && iBar < iTrava && iTrava < iVolta && iVolta < iPorta && route.includes('barradoNaTrava: prior0212.barrado }) : null')
  })
  await checa('B7 a porta liga o preparo do grátis só DEPOIS de decidida (o candidato real nunca entra nela)', () => {
    const iPorta = route.indexOf('const porta0212: PortaDoFilme15s0212 | null ='), iLiga = route.indexOf('if (porta0212) kling4TrialCandidate = true')
    return iPorta > 0 && iLiga > iPorta && route.indexOf('kling4TrialCandidate = true', iPorta) === iLiga + 'if (porta0212) '.length
  })

  // C. a ordem
  await checa('C1 ordem padrão Gemini → Kling 4 → H3; chave "reserva" = só H3; chave "kling4" tira o Gemini; Gemini desligado = Kling 4 → H3', () =>
    JSON.stringify(m.ordemDaPorta0212(null, true, true)) === '["gemini_omni_flash","kling4","h3_max_turbo"]' &&
    JSON.stringify(m.ordemDaPorta0212('gemini', false, true)) === '["gemini_omni_flash","kling4","h3_max_turbo"]' &&
    JSON.stringify(m.ordemDaPorta0212('reserva', true, true)) === '["h3_max_turbo"]' &&
    JSON.stringify(m.ordemDaPorta0212('kling4', true, true)) === '["kling4","h3_max_turbo"]' &&
    JSON.stringify(m.ordemDaPorta0212(null, false, true)) === '["kling4","h3_max_turbo"]' &&
    JSON.stringify(m.ordemDaPorta0212(null, true, false)) === '["gemini_omni_flash","h3_max_turbo"]')
  await checa('C2 teto do Kling 4 por dia = 10; 9 cabe, 10 não; contagem que falhou (null/NaN/negativa) NÃO cabe', () =>
    m.FILME_15S_KLING4_TETO_DIA_0212 === 10 && m.kling4DaPortaCabe0212(0) && m.kling4DaPortaCabe0212(9) && !m.kling4DaPortaCabe0212(10) &&
    !m.kling4DaPortaCabe0212(null) && !m.kling4DaPortaCabe0212(NaN) && !m.kling4DaPortaCabe0212(-1) && m.inicioDoDiaUtc0212(Date.UTC(2026, 11, 2, 23, 59)) === '2026-12-02T00:00:00.000Z')
  await checa('C3 nascimento (rota): no submit, o Gemini primeiro, DEPOIS o teto do Kling 4 da porta (estourou = recusa → reserva H3), DEPOIS o POST do Kling 4', () => {
    const linha = route.split('\n').find((l) => l.includes('submit: async () => { await aplicarSujeitoNoKling4();')) ?? ''
    const g = linha.indexOf('await tentarGemini2511()'), t = linha.indexOf('if (porta0212 && !(await reservarKling4DaPorta0212(cinematicAdmin, { userId: user.id, generationId, origem: \'nascimento\' })).ok) { teto0212.estourou = true; throw new Kling4TrialRefusedError(0) }')
    const k = linha.indexOf('return submitKling4TrialVideo(')
    return g > 0 && t > g && k > t
  })
  // o acompanhamento real, com dependências falsas
  const claimMod = (log) => ({
    iniciarQuedaDoGemini2511: async (a) => ({ ok: true, claim: { ...a.claim, response: { ...a.claim.response, kling4_trial: { ...a.claim.response.kling4_trial, gemini_queda: { estado: 'iniciada', token: a.token } } } } }),
    semKling4NaQuedaDoGemini2511: async (a) => { log.push('sem_kling4:' + a.porque); return { ok: true, claim: { falRequestIds: ['g1'], authorizedCompletedUrls: [], response: {} } } },
    trocarGeminiPorKling4_2511: async (a) => { log.push('trocou:' + a.kling4RequestId); return { ok: true, claim: { falRequestIds: [a.kling4RequestId], authorizedCompletedUrls: [], response: { kling4_trial: {} } } } },
  })
  const rodaQueda = async (marcador, porta) => {
    const log = []
    const A = loader(over, {
      '@/lib/cinematic/claim': claimMod(log),
      '@/lib/cinematic/geminiNaEsteira2511': { GEMINI_QUEDA_EVENTO: 'gemini_esteira_queda', GEMINI_QUEDA_ORFA_MS: 60000, EnvioDoKling4Incerto: class extends Error {}, cancelarGeminiNaFal: proibido('cancelar real'),
        decisaoDoGemini: () => ({ acao: 'queda', motivo: 'recusa', erro: 'x' }), pollGeminiTrialVideo: proibido('poll real'), submitKling4DaQueda: proibido('POST real') },
      '@/lib/kling4TrialFallback': { ensureKling4TrialFallback: proibido('reserva real') },
      '@/lib/cinematic/trialOmni0212': { ehModeloGeminiDoGratis: () => true },
      '@/lib/kling4TrialBudget': { gravarSeloDoFilmeGratis2511: async () => true },
      '@/lib/serverEvents': { writeServerEvent: async () => true },
      '@/lib/cinematic/filme15sSemH30212Server': { reservarKling4DaPorta0212: proibido('contador real') },
    })(ASYNC)
    const claim = { falRequestIds: ['g1'], authorizedCompletedUrls: [], falModels: ['google/gemini-omni-flash/v1.2/reference-to-video'],
      response: { kling4_trial: { version: 'kling4_trial_2810', engine_used: 'kling4', motor_do_clipe: 'gemini_omni_flash', original_request_id: 'g1', submitted_at: '2026-12-02T10:00:00.000Z', kling4_reserva: { model: 'kling/v4/reference-to-video', input: { prompt: 'p' } }, ...marcador } } }
    const r = await A.avancarGemini2511({ db: { from: proibido('banco') }, secret: 's', userId: '00000000-0000-4000-8000-000000000001', generationId: 'gen-1', claim, now: Date.parse('2026-12-02T10:30:00.000Z') }, {
      pollGemini: async () => ({ status: 'failed', erro: 'x' }), cancelGemini: async () => true, evento: (md) => log.push('evento:' + (md.sem_kling4 ?? (md.kling4_aceito ? 'kling4' : '-'))),
      submitKling: async (model) => { log.push('POST:' + model); return 'k1' },
      fallback: async (a) => { log.push('reserva_h3'); return { ok: true, pending: false, noAccepted: false, claim: a.claim } },
      kling4DaPorta: async () => { log.push('teto?'); return porta },
    })
    return { log, kind: r.kind }
  }
  await checa('C4 queda (acompanhamento) da porta com teto estourado: NENHUM POST do Kling 4, direto à reserva H3 (motivo teto_kling4_0212)', async () => {
    const r = await rodaQueda({ porta_0212: 'pago' }, false)
    return JSON.stringify(r.log) === JSON.stringify(['teto?', 'evento:teto_kling4_0212', 'sem_kling4:teto_kling4_0212', 'reserva_h3']) && r.kind === 'ordinary'
  })
  await checa('C5 queda da porta com teto livre: UM POST do Kling 4 (a ordem Gemini → Kling 4)', async () => {
    const r = await rodaQueda({ porta_0212: 'pago' }, true)
    return JSON.stringify(r.log) === JSON.stringify(['teto?', 'POST:kling/v4/reference-to-video', 'evento:kling4', 'trocou:k1']) && r.kind === 'pending'
  })
  await checa('C6 queda do grátis de sempre (sem porta_0212): o teto da porta NÃO é consultado, o Kling 4 sai como antes', async () => {
    const r = await rodaQueda({}, false)
    return JSON.stringify(r.log) === JSON.stringify(['POST:kling/v4/reference-to-video', 'evento:kling4', 'trocou:k1'])
  })

  // D. o razão do grátis
  const linhaReserva = route.split('\n').find((l) => l.trimStart().startsWith('reserve: () => porta0212 ? reservaDaPorta0212()')) ?? ''
  const exprReserva = linhaReserva.trim().replace(/^reserve:\s*/, '').replace(/,\s*\/\/ KINEO-K4-TETO-FILME-LONGO-1711.*$/, '')
  const avaliaReserva = (porta0212) => {
    const log = []
    const f = new Function('porta0212', 'reservaDaPorta0212', 'reserveKling4Trial', 'cinematicAdmin', 'generationId', 'user', 'paisDoRequest', 'req', 'kling4Timing', `return (${exprReserva})`)(
      porta0212, () => { log.push('porta'); return 'sem_razao' }, () => { log.push('razao'); return 'razao' }, {}, 'gen', { id: 'u' }, () => 'BR', { headers: {} }, { clipSeconds: [6, 7, 8] })
    return { v: f(), log: log.join(',') }
  }
  await checa('D1 a reserva (trecho real da rota, avaliado): porta = a reserva SEM razão; sem porta (o grátis e o "off") = reserveKling4Trial como antes', () =>
    exprReserva.length > 0 && avaliaReserva('pago').log === 'porta' && avaliaReserva(null).log === 'razao')
  await checa('D2 a reserva da porta não toca o banco do razão (nem rpc, nem kling4_trial_films); só lê a chave sem deploy', () => {
    const l = route.split('\n').find((x) => x.includes('const reservaDaPorta0212 = async ()')) ?? ''
    return l.length > 0 && !/rpc\(|kling4_trial_films|reserveKling4Trial|recordKling4TrialFilm/.test(l) && l.includes("=== 'reserva' ? { allowed: false, reason: 'chave_reserva' }")
  })
  const linhaRazao = route.split('\n').find((l) => l.includes("if (trialEngine && (claim.status === 'done' || claim.status === 'settled')")) ?? ''
  const exprRazao = linhaRazao.trim().replace(/^if \(/, '').replace(/\) \{ \/\/.*$/, '').replace(/\) \{$/, '')
  const jsRazao = ts.transpileModule(`export const f = (trialEngine: any, claim: any, response: any) => (${exprRazao})`, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const razao = (marker, status = 'done') => { const mod = { exports: {} }; new Function('module', 'exports', jsRazao)(mod, mod.exports); return mod.exports.f('kling4', { status }, { kling4_trial: marker }) }
  await checa('D3 o fecho (trecho real, avaliado): filme da porta NUNCA chama recordKling4TrialFilm; o grátis de sempre chama como antes', () =>
    exprRazao.length > 0 && razao({ porta_0212: 'pago' }) === false && razao({ porta_0212: 'casa' }, 'settled') === false && razao({}) === true && razao({ country: 'US' }, 'settled') === true && razao({}, 'processing') === false)
  const compose = src(COMPOSE)
  await checa('D4 o compose: filme da porta grava SÓ o evento próprio; recordKling4TrialFilm e o selo do grátis ficam no else, byte a byte', () => {
    const i = compose.indexOf("if (typeof porta0212 === 'string') await gravarSeloDoFilme15s0212(composeAdmin,")
    const e = compose.indexOf('else { // KINEO-FILME-15S-SEM-H3-0212 — o grátis de sempre, byte a byte', i)
    const r = compose.indexOf('await recordKling4TrialFilm(composeAdmin, { jobId: generationId, userId: authenticatedUserId,', e)
    const fim = compose.indexOf('} // KINEO-FILME-15S-SEM-H3-0212', r)
    return i > 0 && e > i && r > e && fim > r && compose.slice(i, e).split('\n').length === 2 && !compose.slice(i, e).includes('recordKling4TrialFilm')
  })
  await checa('D5 nascimento sem Gemini nem Kling 4 aceito: o marcador some (kling4Trial = null) — o filme é o H3 de hoje e o razão não ganha linha de custo 0', () => {
    const i = route.indexOf('if (porta0212 && kling4Trial && !kling4Trial.job) {'), j = route.indexOf('const submittedScenes = kling4Trial?.job', i)
    return i > 0 && j > i && /\n\s+kling4Trial = null\n\s+\}\n/.test(route.slice(i, j))
  })
  await checa('D6 o 1º filme grátis (refazer cena grátis) não vale para a porta; o grátis de sempre segue', () => {
    const g = src(GATE)
    const a = g.indexOf('if (kling4TrialEngineFromClaim(a.claim.response) === null) return false'), b = g.indexOf("if (typeof marcador?.porta_0212 === 'string') return false"), c = g.indexOf('if (!filmeGratisPermitido(')
    return a > 0 && b > a && c > b
  })
  // o contador e o selo: só a tabela events, nunca rpc
  const S = loader(over)(SRV)
  const banco = ({ count = 0, erro = false, insertErro = false } = {}) => {
    const log = []
    return { log, rpc: proibido('rpc'), from(t) { log.push('from:' + t); const q = { select: () => q, eq: () => q, gte: async () => (erro ? { error: { message: 'x' }, count: null } : { error: null, count }),
      insert: async (row) => { log.push('insert:' + row.name); return insertErro ? { error: { message: 'x' } } : { error: null } },
      upsert: async (row, o) => { log.push('upsert:' + row.name + ':' + o.onConflict + ':' + row.id); return { error: null } } }; return q } }
  }
  await checa('D7 o contador do Kling 4: cabe = grava film15_kling4_0212 ANTES (só em events); estourou ou leitura falhou = nada gravado e não sai', async () => {
    const b9 = banco({ count: 9 }), b10 = banco({ count: 10 }), bErr = banco({ erro: true }), bIns = banco({ count: 0, insertErro: true })
    const r9 = await S.reservarKling4DaPorta0212(b9, { userId: 'u', generationId: 'g', origem: 'nascimento' })
    const r10 = await S.reservarKling4DaPorta0212(b10, { userId: 'u', generationId: 'g', origem: 'nascimento' })
    const rE = await S.reservarKling4DaPorta0212(bErr, { userId: 'u', generationId: 'g', origem: 'queda_do_gemini' })
    const rI = await S.reservarKling4DaPorta0212(bIns, { userId: 'u', generationId: 'g', origem: 'nascimento' })
    return r9.ok && b9.log.join() === 'from:events,from:events,insert:film15_kling4_0212' && !r10.ok && b10.log.join() === 'from:events' && !rE.ok && bErr.log.join() === 'from:events' && !rI.ok
  })

  // E. débito e portas fora do escopo
  const baseRoute = RECIBO.base ? git(['show', `${RECIBO.base}:${ROUTE}`]) : null
  const linhasDe = (t, re) => t.split('\n').filter((l) => re.test(l)).join('\n')
  const DEBITO = /debitVideoCredits|ensureCinematicDebit|creditCost|const cost\b|let cost\b|cost = |engineCost|kling4PaidPricing|checkoutPricing/
  await checa('E1 o débito de 9 créditos: toda linha de débito/custo/preço da rota é byte a byte a da base', () => typeof baseRoute === 'string' && linhasDe(route, DEBITO) === linhasDe(baseRoute, DEBITO))
  const FORA = /kling4GratisPassaNaTrava|reserveKling4Trial\(|kidsPedidoAdmitido =|k4GratisEnsaio =|estrelaAtiva =|kling4PaidPricing|KLING4_PAID|freeWeeklyAdmitted =|regionFreeFilmAdmitted =|kling4TrialEligible\(/
  await checa('E2 portas fora do escopo (trava antifraude, teto 24 h, razão do grátis, Kling 4 pago, desenho, ensaio, estrela, semanal, região): linhas byte a byte', () => {
    if (typeof baseRoute !== 'string') return false
    const hoje = route.split('\n').filter((l) => FORA.test(l) && !l.includes('KINEO-FILME-15S-SEM-H3-0212')).join('\n')
    const antes = baseRoute.split('\n').filter((l) => FORA.test(l)).join('\n')
    return hoje.length > 0 && hoje === antes.split('\n').map((l) => l.includes('reserve: () => reserveKling4Trial(') ? null : l).filter((x) => x !== null).join('\n')
  })
  await checa('E3 nenhum outro arquivo de produto mudou (clipe, refazer cena, preço, telas): só os 4 tocados + os 2 novos', () => {
    const nomes = git(['diff', '--name-only', RECIBO.base, '--', 'app', 'lib', 'components', 'supabase', 'public', 'middleware.ts'])
    const novos = git(['ls-files', '--others', '--exclude-standard', '--', 'app', 'lib', 'components', 'supabase'])
    if (nomes === null || novos === null) return false
    const todos = [...nomes.split('\n'), ...novos.split('\n')].map((x) => x.trim()).filter(Boolean).sort()
    return JSON.stringify(todos) === JSON.stringify([...ARQUIVOS_FILME_15S_SEM_H3_0212, ...NOVOS].sort())
  })

  // F. o ensaio
  await checa('F1 o ensaio (dry_run) diz porta, ordem e motor previsto, lendo só a chave e o contador (sem POST, sem gravar contador), ANTES do despacho', () => {
    const i = route.indexOf('const ensaio0212 = porta0212 ? await (async () => {'), j = route.indexOf('})() : null', i)
    const corpo = route.slice(i, j)
    const r = route.indexOf('dry_run: true,\n        ...(ensaio0212 ? { filme15_0212: ensaio0212 } : {}),', j)
    return i > 0 && j > i && r > j && corpo.includes('kling4DaPortaHoje0212(cinematicAdmin)') && corpo.includes("motor_previsto: planoCabe ? ordem[0] : 'h3_max_turbo'") &&
      !/reservarKling4DaPorta0212|submit|fetch\(|insert\(|upsert\(|gravarSelo/.test(corpo) && r < route.indexOf('kling4Trial = await orchestrateKling4Trial({')
  })

  // G. o selo
  const marca = { porta_0212: 'pago', version: 'kling4_trial_2810' }
  const sel = (mk) => m.seloDoFilme15s0212({ ...marca, ...mk }, ['modelo-x'], { generationId: 'g', porta: 'pago' })
  await checa('G1 o selo: Gemini entregou = 1,2285; Kling 4 direto = 2,355; Kling 4 após o Gemini = 3,5835; H3 após Gemini+Kling 4 = 1,2285+2,355+21 s×0,04', () => {
    const g = sel({ engine_used: 'kling4', motor_do_clipe: 'gemini_omni_flash' }), k = sel({ engine_used: 'kling4' }), kg = sel({ engine_used: 'kling4', reserva_de: 'gemini_omni_flash' })
    const h = sel({ engine_used: 'seedance15_fallback', original_request_id: 'k1', reserva_de: 'gemini_omni_flash', fallback_reason: 'provider_failed', fallback_scenes: [{ duration: 6 }, { duration: 7 }, { duration: 8 }] })
    return g.engine_used === 'gemini_omni_flash' && g.cost_usd === 1.2285 && k.engine_used === 'kling4' && k.cost_usd === 2.355 && kg.cost_usd === 3.5835 &&
      h.engine_used === 'h3_max_turbo' && h.cost_usd === 4.4235 && h.motivo === 'provider_failed' && [g, k, kg, h].every((x) => x.cost_basis === 'assumed_per_second' && x.seconds === 15)
  })
  await checa('G2 sem a marca da porta, nenhum selo (o grátis tem o dele)', () => m.seloDoFilme15s0212({ engine_used: 'kling4' }, [], { generationId: 'g', porta: 'pago' }) === null)
  await checa('G3 o selo é UM por filme (id determinístico, upsert por id, só em events)', async () => {
    const b = banco(), U = '00000000-0000-4000-8000-000000000001'
    const ok = await S.gravarSeloDoFilme15s0212(b, { userId: U, generationId: 'g', metadata: { a: 1 } })
    return ok && S.idDoSeloDoFilme15s0212(U, 'g') === S.idDoSeloDoFilme15s0212(U, 'g') && S.idDoSeloDoFilme15s0212(U, 'g') !== S.idDoSeloDoFilme15s0212(U, 'h') &&
      b.log.join() === `from:events,upsert:film15_engine_used_0212:id:${S.idDoSeloDoFilme15s0212(U, 'g')}`
  })
  await checa('G4 o marcador do claim leva porta_0212 só quando há porta (o "off" e o grátis: marcador de antes)', () =>
    route.includes("...(porta0212 ? { porta_0212: porta0212, porta_0212_versao: FILME_15S_SEM_H3_0212_VERSAO } : {}),"))
  return falhas
}

// ── R. o recibo de desfazer ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const falhasR = []
const checaR = (nome, ok) => { if (ok !== true) falhasR.push(nome) }
checaR('R1 o recibo nomeia o commit-base e cobre os 4 arquivos tocados + os 2 novos', /^[0-9a-f]{40}$/.test(RECIBO.base) &&
  JSON.stringify([...ARQUIVOS_FILME_15S_SEM_H3_0212].sort()) === JSON.stringify([ASYNC, COMPOSE, ROUTE, GATE].sort()) && JSON.stringify(Object.keys(RECIBO.addedSources).sort()) === JSON.stringify([...NOVOS].sort()))
for (const f of ARQUIVOS_FILME_15S_SEM_H3_0212) {
  const antes = git(['show', `${RECIBO.base}:${f}`]), hoje = read(f)
  checaR(`R2 ${f}: hashes batem (antes = base, depois = hoje)`, typeof antes === 'string' && sha(antes) === RECIBO.scope[f].beforeSha256 && sha(hoje) === RECIBO.scope[f].afterSha256)
  checaR(`R3 ${f}: desfazer devolve EXATAMENTE a base ("off" = antes)`, typeof antes === 'string' && deltaFilme15sSemH30212Exato(hoje, antes, f) && lf(semFilme15sSemH30212(hoje, f)) === antes)
  checaR(`R4 ${f}: desfeito, não sobra marca; a base volta igual`, !semFilme15sSemH30212(hoje, f).includes('KINEO-FILME-15S-SEM-H3-0212') && typeof antes === 'string' && semFilme15sSemH30212(antes, f) === antes)
}
for (const f of NOVOS) checaR(`R5 ${f}: arquivo novo com hash exato e ausente na base`, deltaFilme15sSemH30212Exato(read(f), git(['show', `${RECIBO.base}:${f}`]), f))
let estranho = false
try { semFilme15sSemH30212(read(ROUTE) + '\n// KINEO-FILME-15S-SEM-H3-0212 edição a mais\n', ROUTE) } catch { estranho = true }
checaR('R6 edição a mais (fora do recibo) faz o desfazer reprovar', estranho)

// ── a rodada limpa + os mutantes ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const limpas = await bateria()
const troca = (p, de, para) => { const t = read(p); if (!t.includes(de)) throw new Error(`mutante sem âncora em ${p}: ${de.slice(0, 80)}`); return { [p]: t.replace(de, () => para) } }
const MUTANTES = [
  ['M1 "internal" liga para todos', troca(MOD, "(modo === 'internal' && casaExata)", "(modo === 'internal')")],
  ['M2 "off" vaza: a rota liga a porta sem a chave', troca(ROUTE, 'ligado: filme15sSemH3Ligado(FILME_15S_SEM_H3_0212, casaExata0212)', 'ligado: true')],
  ['M3 a porta usa o razão do grátis', troca(ROUTE, 'reserve: () => porta0212 ? reservaDaPorta0212()', 'reserve: () => false ? reservaDaPorta0212()')],
  ['M4 o fecho grava a porta no razão', troca(ROUTE, " && typeof (response.kling4_trial as { porta_0212?: unknown } | undefined)?.porta_0212 !== 'string') {", ') {')],
  ['M5 o nascimento ignora o teto do Kling 4', troca(ROUTE, 'if (porta0212 && !(await reservarKling4DaPorta0212(', 'if (false && !(await reservarKling4DaPorta0212(')],
  ['M6 a queda ignora o teto do Kling 4', troca(ASYNC, "if (typeof marker.porta_0212 === 'string' && !(await", 'if (false && !(await')],
  ['M7 o compose grava o razão para a porta', troca(COMPOSE, 'else { // KINEO-FILME-15S-SEM-H3-0212 — o grátis de sempre, byte a byte', '{ // KINEO-FILME-15S-SEM-H3-0212 — o grátis de sempre, byte a byte')],
  ['M8 o desenho infantil entra na porta', troca(MOD, 'f.candidatoGratis || f.desenhoInfantil ||', 'f.candidatoGratis ||')],
  ['M9 o candidato ao grátis entra na porta', troca(MOD, '!f.filme15s || f.candidatoGratis ||', '!f.filme15s ||')],
  ['M10 teto com um a mais', troca(MOD, 'usadosHoje < teto', 'usadosHoje <= teto')],
  ['M11 contagem que falhou cabe', troca(MOD, "typeof usadosHoje === 'number' && Number.isFinite(usadosHoje) && usadosHoje >= 0 && usadosHoje < teto", '!(Number(usadosHoje) >= teto)')],
  ['M12 a porta vira 1º filme grátis', troca(GATE, "if (typeof marcador?.porta_0212 === 'string') return false", '')],
  ['M13 nascimento sem motor mantém o marcador', troca(ROUTE, '\n      kling4Trial = null\n    }\n    const submittedScenes', '\n    }\n    const submittedScenes')],
  ['M14 o débito muda', troca(ROUTE, 'const upfrontDebit = await ensureCinematicDebit(cost)', 'const upfrontDebit = await ensureCinematicDebit(cost + 1)')],
  ['M15 o barrado na trava entra na porta', troca(ROUTE, 'prior0212.barrado = kling4TrialCandidate // KINEO', 'prior0212.barrado = false // KINEO')],
  ['M16 a chave "reserva" não manda à reserva', troca(MOD, "if (chave === 'reserva') return ['h3_max_turbo']", '')],
  ['M17 o ensaio grava o contador', troca(ROUTE, 'const usados = await kling4DaPortaHoje0212(cinematicAdmin)', 'const usados = (await reservarKling4DaPorta0212(cinematicAdmin, { userId: user.id, generationId, origem: \'nascimento\' })).usados')],
  ['M18 o selo erra o custo do Gemini', troca(MOD, 'const gemini = Math.round(15 * FILME_15S_USD_POR_S_0212.gemini * 10000) / 10000', 'const gemini = Math.round(14 * FILME_15S_USD_POR_S_0212.gemini * 10000) / 10000')],
  ['M19 a chave nasce "public"', troca(MOD, "export const FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = 'internal'", "export const FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = 'public'")],
  ['M20 a trava antifraude muda', troca(ROUTE, 'if (kling4TrialCandidate) kling4TrialCandidate = await kling4GratisPassaNaTrava(', 'if (kling4TrialCandidate && false) kling4TrialCandidate = await kling4GratisPassaNaTrava(')],
]
const vivos = []
for (const [nome, over] of MUTANTES) { const f = await bateria(over); if (f.length === 0) vivos.push(nome) }

const total = limpas.length + falhasR.length
for (const f of [...limpas, ...falhasR]) console.error('VERMELHO:', f)
for (const v of vivos) console.error('MUTANTE VIVO:', v)
console.log(`filme-15s-sem-h3-0212: ${total === 0 ? 'verde' : total + ' vermelhos'} · mutantes mortos ${MUTANTES.length - vivos.length}/${MUTANTES.length}`)
process.exit(total === 0 && vivos.length === 0 ? 0 : 1)
