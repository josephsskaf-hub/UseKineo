#!/usr/bin/env node
// KINEO-FALA-LONGA-GRATIS-2212 — guardião: o filme grátis de 15 s cuja fala mede mais de 15,5 s.
// EXECUTA, sem rede, sem banco e sem custo: a lib (lib/cinematic/falaLongaGratis2212.ts), o trecho real da rota do filme (da medida da voz ao
// evento do desfecho), a trava de 2 falhas em 15 min, o POST inteiro da rota do escritor e a lista de eventos que só o servidor grava. Voz, banco e
// modelo são dublês; os textos são inventados. Cada regra quebrada de propósito (mutante) tem de deixar o guardião vermelho no critério dela.
// Rodar: node scripts/test-fala-longa-gratis-2212.mjs
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { semHistoria3112 } from './test-support/sem-historia-3112.mjs'

const LIB = 'lib/cinematic/falaLongaGratis2212.ts', FILME = 'app/api/generate-video-cinematic/route.ts'
const ESCRITOR = 'app/api/generate-script/route.ts', EVENTOS = 'app/api/events/route.ts'
const REAL = Object.fromEntries([LIB, FILME, ESCRITOR, EVENTOS].map((f) => [f, readFileSync(f, 'utf8').replace(/\r\n/g, '\n')]))
// FALA-QUE-CABE-2712 — este guardião confere a regra de 22/12, que é o que volta com a chave nova em 'off'. O que ela liga tem guardião próprio: scripts/test-fala-que-cabe-2712.mjs.
const CHAVE = 'lib/cinematic/falaQueCabe2712.ts', LIGADA = "FALA_QUE_CABE_2712: 'off' | 'public' = 'public'"
const desligada = (rel, src) => { if (rel !== CHAVE) return src; if (!src.includes(LIGADA)) throw new Error('a chave FALA_QUE_CABE_2712 mudou de lugar'); return src.replace(LIGADA, "FALA_QUE_CABE_2712: 'off' | 'public' = 'off'") }
const PROVA = 'script_proof_2212', DESFECHO = 'free_film_speech_2212', EU = 'conta-a', OUTRA = 'conta-b'

// ── textos inventados ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const LONGA = ['The old lighthouse keeper heard the same strange bell every single winter night for years.', 'One cold evening he finally climbed down the wet rocks to look for it.', 'Behind a broken door hung a small brass bell, still ringing in the winter wind.']
const CURTA = ['The lighthouse keeper heard the same strange bell every winter night.', 'One evening he climbed down the rocks to look for it.', 'Behind a broken door hung a small brass bell, still ringing.']
const CURTA2 = ['The keeper heard the same bell every winter night.', 'One evening he climbed down to look for it.', 'Behind a door hung a brass bell, still ringing.']
const COM_NUMERO = [CURTA[0], 'One evening in 1950 he climbed down the rocks.', CURTA[2]] // número novo: encaixeServe reprova
const ROTEIRO = `HOOK: [Pexels: lighthouse at night] ${LONGA[0]}\n\nMICRO REWARD 1: [Pexels: wet rocks] ${LONGA[1]}\n\nPAYOFF: [Pexels: brass bell] ${LONGA[2]}`
const EDITADO = ROTEIRO.replace('brass bell, still', 'brass bell still') // uma vírgula, depois do caractere 200
const T = (falas) => falas.join(' ')
const EM = (longa, curta = 14.2, curta2 = 13.4) => ({ [T(LONGA)]: longa, [T(CURTA)]: curta, [T(CURTA2)]: curta2, [T(COM_NUMERO)]: 14 })

// ── dublês ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Banco de mentira: filtra de verdade (coluna e metadata->>chave), respeita o limite e sabe falhar. */
function banco(linhas, modo = 'ok') {
  const leituras = []
  const from = (tabela) => {
    if (modo === 'lanca') throw new Error('banco fora do ar')
    const filtros = []
    let maximo = Infinity, minimo = null, conta = false
    const valor = (l, c) => (c.startsWith('metadata->>') ? l.metadata?.[c.slice(11)] : l[c])
    const q = new Proxy({
      select: (c, o) => { conta = o?.count === 'exact'; if (conta && modo === 'dia-lanca') throw new Error('banco fora do ar'); return q },
      eq: (c, v) => { filtros.push([c, v]); return q },
      gte: (c, v) => { minimo = [c, v]; return q },
      limit: (n) => { maximo = n; return q },
      then: (ok, ko) => {
        leituras.push({ tabela, filtros })
        if (modo === 'trava') return new Promise(() => {})
        if (modo === 'rejeita') return Promise.reject(new Error('rede')).then(ok, ko)
        const achados = linhas.filter((l) => filtros.every(([c, v]) => valor(l, c) === v) && (!minimo || valor(l, minimo[0]) >= minimo[1]))
        const data = conta ? null : achados.slice(0, maximo).map((l) => ({ metadata: l.metadata }))
        return Promise.resolve({ data, count: conta ? achados.length : null, error: modo === 'erro' || (conta && modo === 'dia-erro') ? { message: 'fora' } : null }).then(ok, ko)
      },
    }, { get: (alvo, p) => alvo[p] ?? (() => q) })
    return q
  }
  return { from, leituras }
}
const semTravar = (p, ms = 4_000) => { let t; return Promise.race([p, new Promise((_, ko) => { t = setTimeout(() => ko(new Error('travou')), ms) })]).finally(() => clearTimeout(t)) }

const modelo = { respostas: [], pedidos: 0 }
const comum = createOfflineLoader({ source: desligada, mocks: { '@/lib/cinematic/sujeitoObrigatorio': { perguntaSemantica: async () => { modelo.pedidos++; return modelo.respostas.shift() ?? { ok: false, erro: 'prazo' } } } } })
const encaixeK4 = comum('lib/kling4TrialEncaixe.ts'), k4 = comum('lib/kling4TrialScript.ts'), reserva = comum('lib/kling4TrialReserva1911.ts')
const reais = { ...comum('lib/cinematic/fatia16sSemH30612.ts'), ...comum('lib/cinematic/assinanteSemH3_0712.ts'), ...comum('lib/create/falaDoFilmeGratis.ts'), ...comum('lib/textLanguage.ts'), ...comum(CHAVE), ...comum('lib/cinematic/cortarPorFrases2712.ts'), ...reserva, ...k4, ...encaixeK4 }

// ── a rota do filme: o trecho real, da medida da voz ao evento do desfecho ──────────────────────────────────────────────────────
const INICIO = '    const kling4Encaixe: { r: EncaixeK4 | null } = { r: null }\n', FIM = '    // KINEO-K4-GRATIS-20S-1711 — o clipe nasce do tamanho da voz medida'
const NOMES = ['ensaioDaFala2912', 'shortCaptionFromVoiceover', 'kling4TrialCandidate', 'porta0212', 'faladoPedido2511', 'desenhoInfantil', 'verbatim', 'verbatimDoCliente2011', 'casaExata0212', 'cinematicAdmin', 'user', 'body', 'generationId', 'parsedScript', 'scenes', 'kling4Timing',
  'narrationLanguage', 'vozCurta', 'claimQuality', 'duration', 'k4GratisMaxSeconds', 'seedanceShortFilm', 'ctxDespacho', 'console', 'medirFalaK4Crua', 'writeServerEvent', 'waitUntilDaRequisicao', 'isDryRunAccount', 'isInternalEmail',
  'approvedShortPace', 'velocidadeFixadaParaMedir', 'falaCurtaSemEscala', 'tentarRitmoFatia16s0612', 'decidirRitmoAssinante15s0712', 'insistirNoEncaixeAssinante0712', 'encaixarFalaNoKling4', 'ENCAIXE_FALHOU_EVENTO', 'reguaDoFechoLigada',
  'K4_REGUA_DO_FECHO_1911', 'palavrasNoRitmo', 'narrationWordCount', 'FALA_GRATIS_EVENTO_2212', 'acelerarNoGratis2212', 'desfechoDaFala2212', 'falaDoGratis2212', 'roteiroEscritoPorNos2212', 'frasesNossas2712', 'marcaDaFrase2712', 'cortarPorFrases2712', 'falasDasCenas2712', 'CABE_S_2712', 'falaQueCabeLigada2712']

function montarFilme(F) {
  const relogio = { prazos: [], travado: false }
  const lib = createOfflineLoader({
    source: (rel, src) => (rel === LIB ? F[LIB] : desligada(rel, src)),
    globals: { clearTimeout, setTimeout: (fn, ms) => { relogio.prazos.push(ms); return setTimeout(fn, relogio.travado ? 5 : 60_000) } },
  })(LIB)
  const i = F[FILME].indexOf(INICIO), j = F[FILME].indexOf(FIM, i)
  if (i < 0 || j < 0) throw new Error('o trecho da fala não foi achado na rota do filme')
  const assinatura = /\n {6}speed: (\(kling4Trial\?\.job && ritmoFatia16s0612[^\n]*?\}\)), \/\/ KINEO-RESERVA-GRATIS-1911/.exec(F[FILME])?.[1]
  if (!assinatura) throw new Error('a velocidade assinada para a montagem não foi achada na rota do filme')
  const fonte = `async function trecho(ctx: any) { const { ${NOMES.join(', ')} } = ctx;\n${F[FILME].slice(i, F[FILME].indexOf('    void vozEmCurso2912.catch', i)) + F[FILME].slice(F[FILME].indexOf('    const alteradas2912 ='), j)}\nreturn { fala: kling4Fala, ritmo: ritmoFatia16s0612.speed, assinar: (kling4Trial: any, velocidadeAssinadaNoClaim: any) => ${assinatura} } }`
  const trecho = new Function(`${ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText}\nreturn trecho`)()

  const filme = async (c = {}) => {
    const medidas = [], eventos = [], adiados = [], literal = c.literal ?? true, verbatim = c.verbatim ?? literal, db = banco(c.linhas ?? [], c.banco)
    relogio.prazos.length = 0; relogio.travado = c.banco === 'trava'
    modelo.pedidos = 0; modelo.respostas = (c.modelo ?? []).map((valor) => ({ ok: true, valor }))
    const parsedScript = { speed: c.velocidade ?? null, narration: verbatim ? T(LONGA) : null }
    const scenes = LONGA.map((voiceover) => ({ voiceover, clipSeconds: 7 })), kling4Timing = { voiceovers: [...LONGA] }
    const r = await semTravar(trecho({
      ...reais, ...lib, ensaioDaFala2912: false, shortCaptionFromVoiceover: t => t,
      kling4TrialCandidate: c.candidato ?? true, porta0212: c.porta ?? null, casaExata0212: c.porta === 'casa', faladoPedido2511: c.personagens ? { personagens: 2 } : null,
      desenhoInfantil: { ativo: c.cartoon === true }, verbatim, verbatimDoCliente2011: literal, parsedScript, scenes, kling4Timing,
      cinematicAdmin: db, user: { id: EU, email: 'pessoa@example.com' }, body: { prompt: c.prompt ?? ROTEIRO, script_mode: literal ? 'verbatim' : 'ai', ...c.corpo }, generationId: 'geracao-de-teste',
      narrationLanguage: { language: 'en' }, vozCurta: null, claimQuality: 'standard', duration: 15, k4GratisMaxSeconds: 15, seedanceShortFilm: true, ctxDespacho: () => ({}), console: { log() {}, warn() {} },
      isDryRunAccount: () => false, isInternalEmail: () => false, ...(c.passo ? { approvedShortPace: () => c.passo } : {}),
      waitUntilDaRequisicao: () => (c.semContexto ? null : (p) => { adiados.push(p) }),
      writeServerEvent: (e) => { eventos.push(e); return c.evento === 'trava' ? new Promise(() => {}) : c.evento === 'falha' ? Promise.reject(new Error('evento')) : Promise.resolve(true) },
      medirFalaK4Crua: async (a) => { // como a de verdade: roteiro não literal sem velocidade não tem o que medir
        const v = typeof a.scriptSpeed === 'number' ? a.scriptSpeed : null, base = (c.tempos ?? EM(17.4))[a.voiceoverScript] ?? null
        const fala = k4.kling4TrialFalaCabe(base === null || (v === null && !a.verbatim) || (c.mudoNoRitmo && v === 1.08) ? null : base / (v ?? 1))
        medidas.push({ v: v ?? 1, s: fala.seconds, cabe: fala.cabe })
        return fala
      },
    }))
    const s = { ...r, medidas, eventos, adiados, modelo: modelo.pedidos, leituras: db.leituras.length, prazos: [...relogio.prazos], ritmos: medidas.map((m) => m.v).join(), texto: T(kling4Timing.voiceovers),
      inteiro: [T(kling4Timing.voiceovers), T(scenes.map((x) => x.voiceover)), parsedScript.narration ?? T(LONGA)].every((t) => t === T(LONGA)), narracao: parsedScript.narration,
      desfecho: eventos.find((e) => e.name === DESFECHO) ?? null, assinada: r.assinar({ job: r.fala?.cabe ? {} : null }, reserva.velocidadeAssinadaNoClaim) ?? 1 }
    todas.push({ c, s })
    return s
  }
  const todas = []
  return { filme, lib, todas }
}

async function provarFilme(F, ok) {
  const { filme, lib, todas } = montarFilme(F)
  const linha = (texto, user_id = EU, name = PROVA) => ({ user_id, name, metadata: { sha256: lib.impressaoDoRoteiro2212(texto) } })
  const nossa = [linha(ROTEIRO)], m = (r) => r.desfecho?.metadata ?? {}

  // C1 — roteiro do nosso escritor, sem mudança
  const c1 = await filme({ linhas: nossa, modelo: [CURTA] })
  ok(c1.fala.cabe && c1.texto === T(CURTA) && c1.narracao === T(CURTA) && c1.modelo === 1 && c1.leituras === 1 && c1.assinada === 1, 'C1 roteiro do nosso escritor, sem mudança: encurta e cabe')
  ok(m(c1).desfecho === 'encurtada' && m(c1).roteiro_nosso === true && m(c1).palavras === 33 && m(c1).palavras_antes === 44 && m(c1).segundos === 14.2 && m(c1).segundos_antes === 17.4 && m(c1).rodadas === 1, 'C9 encurtada: palavras e segundos de antes e de depois')
  const ia = await filme({ literal: false, velocidade: 1, modelo: [CURTA] })
  ok(ia.texto === T(CURTA) && ia.leituras === 0 && m(ia).roteiro_nosso === null, 'C1 roteiro não literal: encurta como hoje, sem ler o banco')
  const rotulado = await filme({ literal: false, verbatim: true, modelo: [CURTA] })
  ok(rotulado.fala.cabe && rotulado.texto === T(CURTA) && rotulado.narracao === T(CURTA) && rotulado.leituras === 0 && m(rotulado).desfecho === 'encurtada' && m(rotulado).literal === false && m(rotulado).roteiro_nosso === null, 'C1 modo IA com rótulos (HOOK, [Pexels]): encurta como hoje, sem ler o banco')
  const varios = await filme({ linhas: [linha(EDITADO), linha(T(CURTA2)), ...nossa], modelo: [CURTA] })
  ok(varios.texto === T(CURTA) && m(varios).roteiro_nosso === true, 'C1 conta com outros roteiros nossos gravados antes: acha o deste filme')

  // C2 — texto da pessoa: nunca encurtado
  for (const [nome, caso] of [['digitado ou colado', { linhas: [] }], ['editado depois do caractere 200', { linhas: nossa, prompt: EDITADO }], ['com uma palavra a mais no fim', { linhas: nossa, prompt: ROTEIRO + ' Really.' }]]) {
    const r = await filme({ ...caso, modelo: [CURTA] })
    ok(!r.fala.cabe && r.inteiro && r.modelo === 0 && r.ritmos === '1' && m(r).desfecho === 'recusada' && m(r).roteiro_nosso === false && m(r).palavras === 44 && m(r).segundos === 17.4, `C2 texto ${nome}: fica inteiro`)
  }
  ok(EDITADO !== ROTEIRO && ROTEIRO.indexOf('brass bell, still') > 200, 'C2 a edição do teste está depois do caractere 200')
  ok((await filme({ linhas: nossa, prompt: `\n${ROTEIRO.replace(/\n/g, '\r\n')}\n`, modelo: [CURTA] })).texto === T(CURTA), 'C1 a quebra de linha do navegador não é edição')

  // C3 — editor de Cartoon com narração aprovada
  for (const s of [16, 17.4]) {
    const r = await filme({ cartoon: true, linhas: nossa, tempos: EM(s), modelo: [CURTA] })
    ok(!r.fala.cabe && r.inteiro && r.ritmos === '1' && r.leituras === 0 && r.modelo === 0, `C3 narração aprovada no Cartoon, ${s} s: igual a hoje (sem ritmo, sem leitura, sem encurtar)`)
  }

  // C4 — pago, repetido e casa: a decisão de hoje, medida por medida
  for (const [porta, caso, ritmos, texto, assinada] of [
    ['pago', { tempos: EM(16) }, '1,1.08', LONGA, 1.08], ['pago', { tempos: EM(17.4) }, '1', LONGA, 1], ['pago', { literal: false, velocidade: 1, tempos: EM(17.4, 16.08, 14.9) }, '1,1,1', CURTA2, 1],
    ['gratis_repetido', { tempos: EM(16) }, '1', LONGA, 1], ['gratis_repetido', { literal: false, velocidade: 1, tempos: EM(16, 16.08, 14.9) }, '1,1,1', CURTA2, 1],
    ['casa', { tempos: EM(16) }, '1,1.08', LONGA, 1.08], ['casa', { tempos: EM(17.4) }, '1', LONGA, 1],
  ]) {
    const r = await filme({ porta, linhas: nossa, modelo: [CURTA, CURTA2], ...caso })
    ok(r.ritmos === ritmos && r.texto === T(texto) && r.assinada === assinada && r.leituras === 0 && !r.desfecho, `C4 ${porta}, ${caso.literal === false ? 'não literal' : 'literal'}, ${caso.tempos[T(LONGA)]} s: a decisão de hoje`)
  }
  const fora = await filme({ candidato: false, linhas: nossa })
  ok(fora.fala === null && fora.ritmos === '' && fora.leituras === 0 && fora.eventos.length === 0, 'C4 filme que não é candidato: nada mede, nada lê, nada grava')

  // C5 — só a prova do servidor, desta conta e com o nome certo
  for (const [nome, caso] of [['de outra conta', { linhas: [linha(ROTEIRO, OUTRA)] }], ['com o nome do evento que o navegador consegue mandar', { linhas: [linha(ROTEIRO, EU, 'script_written')] }], ['mandada no corpo do pedido', { corpo: { roteiro_nosso: true, sha256: lib.impressaoDoRoteiro2212(ROTEIRO) } }]]) {
    const r = await filme({ ...caso, modelo: [CURTA] })
    ok(r.inteiro && r.modelo === 0 && m(r).roteiro_nosso === false, `C5 prova ${nome}: não vale`)
  }
  ok(lib.impressaoDoRoteiro2212(ROTEIRO) === createHash('sha256').update(ROTEIRO).digest('hex') && lib.impressaoDoRoteiro2212('  ') === null && lib.impressaoDoRoteiro2212(null) === null, 'C5 a impressão é o sha256 do texto inteiro')

  // C6 — leitura que falha ou demora: texto da pessoa, sem lançar
  for (const modo of ['erro', 'rejeita', 'lanca', 'trava']) {
    const r = await filme({ banco: modo, linhas: nossa, modelo: [CURTA] }).catch((e) => ({ lancou: e.message }))
    ok(!r.lancou && r.inteiro && r.modelo === 0 && !r.fala.cabe && r.desfecho.metadata.roteiro_nosso === false && r.prazos.every((ms) => ms <= 2_000), `C6 banco: ${modo} → o texto fica inteiro e o pedido segue`)
  }
  ok(await lib.roteiroEscritoPorNos2212(null, EU, ROTEIRO).catch(() => 'lançou') === false && await lib.roteiroEscritoPorNos2212(banco(nossa), '', ROTEIRO) === false && await lib.roteiroEscritoPorNos2212(banco(nossa), EU, undefined) === false, 'C6 sem banco, sem conta ou sem texto: não é nosso')

  // C7 — o ritmo de 1,08x
  for (const [s, ritmos, cabe] of [[15.5, '1', true], [16.08, '1,1.08', true], [16.66, '1,1.08', true], [16.74, '1,1.08', true], [16.75, '1', false]]) {
    const r = await filme({ tempos: EM(s) })
    ok(r.ritmos === ritmos && r.fala.cabe === cabe && r.inteiro && r.modelo === 0, `C7 primeira medida ${s} s, texto da pessoa: ${ritmos === '1' ? 'só a medida normal' : 'cabe a 1,08x com todas as palavras'}`)
    if (ritmos === '1,1.08') ok(r.assinada === 1.08 && r.leituras === 0 && m(r).desfecho === 'ritmo' && m(r).velocidade === 1.08 && m(r).segundos === r.fala.seconds && m(r).palavras === 44, `C9 no ritmo (${s} s): velocidade e segundos da medida que coube`)
  }
  for (const [velocidade, ritmos] of [[0.9, '0.9,1.08'], [1, '1,1.08'], [1.01, '1.01'], [1.08, '1.08']]) ok((await filme({ velocidade, tempos: EM(16 * velocidade) })).ritmos === ritmos, `C7 velocidade atual ${velocidade}: ${ritmos}`)
  const passo = await filme({ passo: 1.04, linhas: nossa, tempos: EM(17.4, 15.9), modelo: [CURTA] })
  ok(passo.ritmos === '1.04,1.04' && passo.texto === T(CURTA) && passo.assinada === 1.04 && m(passo).velocidade === 1.04, 'C7 quem já fala a 1,04x: encurta e fica em 1,04x')
  const real = await filme({ literal: false, velocidade: 1, tempos: EM(16.66, 16.08, 16.08) })
  ok(real.ritmos === '1,1.08' && real.inteiro && real.modelo === 0 && real.assinada === 1.08, 'C7 o caso real de 16,66 s: cabe a 1,08x sem chamar o encurtador')
  const encurtada = await filme({ linhas: nossa, tempos: EM(17.4, 16.08), modelo: [CURTA] })
  ok(encurtada.ritmos === '1,1,1.08' && encurtada.texto === T(CURTA) && encurtada.assinada === 1.08 && m(encurtada).desfecho === 'encurtada' && m(encurtada).velocidade === 1.08 && m(encurtada).rodadas === 1, 'C7 versão encurtada de 16,08 s: cabe a 1,08x em vez de ir para o lixo')
  const longe = await filme({ linhas: nossa, tempos: EM(17.4, 16.9, 14.9), modelo: [CURTA, CURTA2] })
  ok(longe.ritmos === '1,1,1' && longe.texto === T(CURTA2) && longe.assinada === 1, 'C7 versão encurtada de 16,9 s: mais uma rodada, sem ritmo')
  const mudo = await filme({ mudoNoRitmo: true, linhas: nossa, tempos: EM(17.4, 16.08, 14.9), modelo: [CURTA, CURTA2] })
  ok(mudo.ritmos === '1,1,1.08,1' && mudo.texto === T(CURTA2) && mudo.assinada === 1, 'C7 a voz falhou a 1,08x: vale a medida de antes e o encurtador segue')
  const numero = await filme({ linhas: nossa, modelo: [COM_NUMERO] })
  ok(numero.inteiro && numero.ritmos === '1' && !numero.fala.cabe && m(numero).desfecho === 'recusada', 'C7 versão que encaixeServe reprova não entra, nem mede')
  const dialogo = await filme({ personagens: true, linhas: nossa, tempos: EM(16), modelo: [CURTA] })
  ok(dialogo.ritmos === '1' && dialogo.inteiro && dialogo.leituras === 0, 'C7 fala dos personagens (voz do motor): igual a hoje')
  ok((await filme({ cartoon: true, literal: false, velocidade: 1, tempos: EM(16) })).assinada === 1.08, 'C7 Cartoon com fala escrita por nós: vale como qualquer filme grátis')

  // C9 — o desfecho
  const inteira = await filme({ tempos: EM(14), evento: 'trava' }).catch((e) => ({ lancou: e.message }))
  ok(!inteira.lancou && m(inteira).desfecho === 'inteira' && m(inteira).segundos === 14 && m(inteira).velocidade === 1 && inteira.adiados.length === 1, 'C9 coube inteira, e o pedido não espera a gravação')
  for (const caso of [{ evento: 'falha' }, { evento: 'falha', semContexto: true }]) ok(await filme({ tempos: EM(14), ...caso }).then(async (r) => { await Promise.all(r.adiados); return r.fala.cabe }, () => false), 'C9 a gravação que falha não derruba o filme')
  const semMedida = await filme({ tempos: {} })
  ok(m(semMedida).desfecho === 'sem_medida' && m(semMedida).segundos === null && m(semMedida).motivo === 'narration_unmeasured_kling4', 'C9 voz sem medida não vira "recusada"')
  const gratis = todas.filter(({ c }) => !c.porta && c.candidato !== false), palavras = new Set(T([...LONGA, ...CURTA, ...CURTA2]).toLowerCase().match(/[a-z]{5,}/g))
  ok(gratis.every(({ s }) => s.eventos.filter((e) => e.name === DESFECHO).length === 1 && s.desfecho.userId === EU && s.desfecho.sessionId === 'geracao-de-teste' && s.desfecho.metadata.generation_id === 'geracao-de-teste'), 'C9 um desfecho por filme grátis, com a conta e a geração')
  ok(gratis.every(({ s }) => (JSON.stringify(s.desfecho.metadata).toLowerCase().match(/[a-z]+/g) ?? []).every((w) => !palavras.has(w))), 'C9 o desfecho não leva o texto')

  // C7 — em todas as rodadas de filme grátis: nunca acima de 1,08x, e a velocidade assinada é a da medida que valeu
  ok(gratis.every(({ s }) => s.medidas.every((x) => x.v <= 1.08)), 'C7 nenhuma medida do filme grátis passa de 1,08x')
  ok(gratis.every(({ s }) => { const x = s.medidas[s.medidas.length - 1]; return !s.fala.cabe || (x.cabe && x.v === s.assinada && x.s === s.fala.seconds) }), 'C7 a velocidade assinada é a da medida que coube')
}

// ── a trava de 2 falhas em 15 min: o bloco real ────────────────────────────────────────────────────────────────────────────────
async function provarTrava(F, ok) {
  const lib = createOfflineLoader({ source: (rel, src) => (rel === LIB ? F[LIB] : desligada(rel, src)) })(LIB)
  const i = F[FILME].indexOf('    const cooldownCutoff = '), j = F[FILME].indexOf('    const billingReference = ', i)
  if (i < 0 || j < 0) throw new Error('a trava de 2 falhas não foi achada na rota do filme')
  const fonte = `async function trava(ctx: any) { const { tempos2912, now, cinematicAdmin, user, estornoPorSaldo, falaLongaTrancada2212, NextResponse, console } = ctx; const paidDispatch = () => false;\n${F[FILME].slice(i, j)}\nreturn { status: 200, body: {} } }`
  const trava = new Function(`${ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText}\nreturn trava`)()
  const LONGA_DEMAIS = 'narration_over_short_clip_refunded', MOTOR = 'provider_rejected_refunded', SALDO = 'provider_balance_rejected_refunded'
  const HORA = 3_600_000
  /** `motivos` = os pedidos do último quarto de hora; `noDia` e `antes` = recusas por fala longa de 3 e de 30 horas atrás. */
  const tentar = async (motivos, { extra = {}, conta = EU, modo, noDia = 0, antes = 0, diaDe = conta } = {}) => {
    const pedido = (resolution_reason, atras, dono = conta) => ({ user_id: dono, name: 'cinematic_submission_claim', created_at: new Date(Date.now() - atras).toISOString(), metadata: { status: 'released', authority: 'a'.repeat(64), resolution_reason, ...extra } })
    const db = banco([...motivos.map((m) => pedido(m, 60_000)), ...Array(noDia).fill(pedido(LONGA_DEMAIS, 3 * HORA, diaDe)), ...Array(antes).fill(pedido(LONGA_DEMAIS, 30 * HORA))], modo)
    const r = await trava({ tempos2912: { fim() {} }, ...lib, ...comum('lib/cinematic/resfriamentoSaldo.ts'), now: Date.now(), user: { id: EU }, console: { warn() {} }, NextResponse: { json: (body, init) => ({ body, status: init?.status ?? 200 }) }, cinematicAdmin: db })
    return { ...r, leituras: db.leituras.length }
  }
  const vezes = (n, motivo) => Array(n).fill(motivo), passa = async (...a) => (await tentar(...a)).status === 200
  ok(await passa(vezes(2, LONGA_DEMAIS)) && await passa(vezes(3, LONGA_DEMAIS)) && await passa([MOTOR, LONGA_DEMAIS]) && await passa([MOTOR, ...vezes(3, LONGA_DEMAIS)]), 'C8 a recusa por fala longa não conta na trava de 2 falhas')
  const motor = await tentar(vezes(2, MOTOR)), dois = await tentar([...vezes(2, MOTOR), ...vezes(4, LONGA_DEMAIS)])
  ok([motor, dois].every((r) => r.status === 429 && r.body.error === 'Two AI attempts were just refunded. Please wait a few minutes before starting another one.' && r.body.retry_after_ms === 900_000), 'C8 duas falhas do motor: a mesma trava e a mesma frase de hoje')
  const longa = await tentar(vezes(4, LONGA_DEMAIS))
  ok(longa.status === 429 && longa.body.retry_after_ms === 900_000 && /just refunded.*narration.*15 seconds.*[Ss]horten/.test(longa.body.error) && !/^Two AI attempts/.test(longa.body.error), 'C8 quatro recusas por fala longa: limite próprio, e a frase diz o motivo')
  ok(await passa(vezes(5, LONGA_DEMAIS), { extra: { status: 'pending' } }) && await passa(vezes(5, LONGA_DEMAIS), { extra: { authority: 'x' } }) && await passa(vezes(5, LONGA_DEMAIS), { conta: OUTRA }), 'C8 só conta o que foi estornado de verdade, desta conta')
  ok(await passa(vezes(3, SALDO)) && await passa(vezes(5, MOTOR), { modo: 'erro' }) && await passa([]), 'C8 saldo da casa, banco fora do ar e conta sem falha: igual a hoje')
  const decima = await tentar(vezes(1, LONGA_DEMAIS), { noDia: 9 })
  ok(decima.status === 429 && decima.body.retry_after_ms === 900_000 && decima.body.error === longa.body.error, 'C8 dez recusas por fala longa em 24 h, a última agora: espera 15 min')
  ok(await passa(vezes(1, LONGA_DEMAIS), { noDia: 8 }) && await passa([MOTOR, LONGA_DEMAIS], { noDia: 8 }), 'C8 nove no dia, mesmo com uma falha do motor junto: passa')
  ok(await passa(vezes(1, LONGA_DEMAIS), { antes: 20 }) && await passa(vezes(1, LONGA_DEMAIS), { noDia: 30, diaDe: OUTRA }), 'C8 vinte anteontem, ou trinta de outra conta: passa')
  const voltou = await tentar([], { noDia: 30 }), outroMotivo = await tentar([MOTOR], { noDia: 30 })
  ok([voltou, outroMotivo].every((r) => r.status === 200 && r.leituras === 1), 'C8 quem não foi recusado nos últimos 15 min passa, e nem se lê o dia: ninguém fica trancado 24 h')
  for (const modo of ['dia-erro', 'dia-lanca']) ok(await tentar(vezes(1, LONGA_DEMAIS), { noDia: 30, modo }).then((r) => r.status === 200, () => false), `C8 a leitura do dia falhou (${modo}): não tranca`)
}

// ── a rota do escritor: o POST inteiro ─────────────────────────────────────────────────────────────────────────────────────────
const IDEIA = 'The secret under a quiet mountain'
const FALADO = ['This quiet mountain has kept one very cold secret.', 'Deep beneath it sits a frozen lake.', 'Its ice is ten thousand years old.', 'Every bubble holds air from the last ice age.']
const ESCRITO = `HOOK: [Pexels: mountain view] ${FALADO[0]}\n\nMICRO REWARD 1: [Pexels: alpine lake] ${FALADO[1]}\n\nMICRO REWARD 2: [Pexels: ice core] ${FALADO[2]}\n\nPAYOFF: [Pexels: scientist with ice] ${FALADO[3]}`
const REESCRITO = ESCRITO.replace('one very cold secret', 'one strange old secret')
const COREANO = ['이 조용한 산에는 비밀이 있다.', '산 아래 얼어붙은 호수가 있다.']
const DA_PESSOA = 'HOOK: My grandmother kept a locked box under her bed.\nPAYOFF: Inside was a letter she never sent to my grandfather.'
const DIALOGO = 'HOOK: [Pexels: harbor at night]\nMiner: Did you hear that under the ice?\nGuide: Nothing lives down there.\n\nPAYOFF: [Pexels: frozen lake]\nMiner: Then who just knocked back?'
const COLADO_LONGO = 'My grandmother kept a locked wooden box under her bed for more than forty years. Nobody in the family was ever allowed to touch it. When she died we finally found the key inside an old teapot. The box held only one letter, written to my grandfather during the war, and she had never found the courage to send it to him.'

// Os mesmos textos na fala da pessoa e no roteiro que volta, com o que muda de um aparelho para outro ou o que o escritor só arruma.
const PT = 'A avó não contou a ninguém o que havia no porão. Só depois da morte dela abrimos a porta. Lá dentro estava o violão do irmão.', KO = COREANO.join(' ')
const TR = ['Kız kulesinin ışığı yıllarca yandı.', 'İstanbul ıssız bir kıyıda uyudu.', 'Sabahın ilk ışığında kapı açıldı.']
const JA = '静かな山の下に凍った湖がある。その氷の奥に、一万年前の秘密が眠っている。これはその話だ。'
const CONTRACOES = "I don't know why she didn't tell us. It wasn't her fault and we couldn't help. That's why I'm here and she's gone."
const AVO = 'My grandmother kept a locked box under her bed. Inside was a letter she never sent to my grandfather.'
const BARCO = ['My grandfather built a small wooden boat in our kitchen.', 'Every summer he took the whole street out to sea.']
const NO_MEIO = `HOOK: [Pexels: old boat] Some people leave behind money, and some leave behind boats.\n\nMICRO REWARD 1: [Pexels: kitchen] ${BARCO[0]}\n\nMICRO REWARD 2: [Pexels: sea] ${BARCO[1]}\n\nPAYOFF: [Pexels: harbor] He is gone now, but that boat still goes out.`
const DELA = [
  ['português gravado em NFD no aparelho', PT.normalize('NFD'), `HOOK: [Pexels: porão] ${PT}`], ['coreano gravado em NFD no aparelho', KO.normalize('NFD'), `HOOK: [Pexels: mountain] ${KO}`],
  ['coreano com um espaço mudado', KO.replace('얼어붙은 호수가', '얼어붙은호수가'), `HOOK: [Pexels: mountain] ${COREANO[0]}\n\nPAYOFF: [Pexels: frozen lake] ${COREANO[1]}`],
  ['português sem acento', PT.normalize('NFD').replace(/\p{M}/gu, ''), PT], ['turco todo em maiúsculas', TR.join(' ').toLocaleUpperCase('tr'), TR.join('\n')],
  ['texto de PDF com ligaduras', 'The ﬁrst oﬃcer ﬁnally left the ﬂooded ﬁeld.', 'The first officer finally left the flooded field.'],
  ['inglês sem apóstrofo', CONTRACOES.replace(/'/g, ''), CONTRACOES.replace(/'/g, '’')],
  ['japonês com instrução no meio', JA.replace('。その', '。（カメラはゆっくり近づく）その'), `HOOK: [Pexels: lake] ${JA}`],
  ['a fala inteira dela, com instrução, e um começo e um fim nossos', `${AVO}\nMake the video dark, slow and very cinematic, with rain on the windows.`, `HOOK: Some families hide their secrets in plain sight for a lifetime. ${AVO}\nPAYOFF: What would you have done with it?`],
  ['a fala inteira dela com a instrução na mesma linha, e um começo e um fim nossos', `${BARCO.join(' ')} Use sad piano music and old family photos.`, NO_MEIO],
  ['a fala inteira dela com o pedido antes, na mesma linha', `Make a sad short video with this story: ${BARCO.join(' ')}`, NO_MEIO],
  ['a fala inteira dela com uma frase cortada pelo escritor', `${BARCO.join(' ')} My cousins still talk about the smell of wet varnish and diesel in that tiny kitchen.`, NO_MEIO],
  ['a última frase dela levada para o começo', `${BARCO.join(' ')} ${AVO}`, `HOOK: ${AVO.split('. ')[1]}\nMICRO REWARD 1: ${BARCO.join(' ')}\nPAYOFF: ${AVO.split('. ')[0]}.`],
  ['a fala dela com etiquetas de cena no pedido', AVO.split('. ').map((x, i) => `${i ? 'PAYOFF' : 'HOOK'}: [Pexels: ${i ? 'a handwritten letter on the kitchen table' : 'an old wooden house at night'}] ${x.replace(/\.$/, '')}.`).join('\n'), `HOOK: Some families hide their secrets in plain sight for a lifetime. ${AVO}\nPAYOFF: What would you have done with it?`],
  ['a fala inteira dela com um começo e um fim nossos', AVO, `HOOK: Some families hide their secrets in plain sight for a lifetime. ${AVO}\nPAYOFF: What would you have done with it?`],
]
const NOSSO = [
  ['ideia curta que reaparece no roteiro', 'quiet mountain, cold secret', ESCRITO], ['ideia curta em japonês que reaparece no roteiro', '静かな山の下にある凍った湖の秘密の話', JA],
  ['lista de palavras-chave usadas em frases nossas', `Keywords: ${(FALADO.join(' ').match(/\w+/g) ?? []).reverse().join(', ')}`, ESCRITO],
  ['texto longo da pessoa resumido com outras palavras', COLADO_LONGO, 'HOOK: [Pexels: old box] My grandmother hid a locked box under her bed for forty years.\n\nMICRO REWARD 1: [Pexels: teapot] When she died, its key turned up in a teapot.\n\nPAYOFF: [Pexels: letter] It held one letter to my grandfather that she never dared to send.'],
]

function montarEscritor(F) {
  const est = {}
  const perfil = (tabela) => { const q = new Proxy({ maybeSingle: async () => ({ data: tabela === 'profiles' ? { plan: 'free', has_paid: false } : null, error: null }), then: (ok) => ok({ count: 0, data: [], error: null }) }, { get: (alvo, p) => alvo[p] ?? (() => q) }); return q }
  const POST = createOfflineLoader({
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://exemplo.invalid', SUPABASE_SERVICE_ROLE_KEY: 'de-mentira' }, globals: { setTimeout, clearTimeout },
    source: (rel, src) => (rel === LIB || rel === ESCRITOR ? F[rel] : semHistoria3112[rel] ?? desligada(rel, src)),
    mocks: {
      'next/server': { NextResponse: { json: (body, init) => ({ body, status: init?.status ?? 200 }) }, NextRequest: class {} },
      '@supabase/supabase-js': { createClient: () => ({ from: (t) => est.db.from(t) }) },
      '@/lib/supabase/server': { createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: EU } } }) }, from: perfil }) },
      '@/lib/openai': { OPENAI_SCRIPT_TIMEOUT_MS: 35_000, openai: { chat: { completions: { create: async (req) => ({ choices: [{ message: { content: req.messages.some((x) => x.role === 'system' && x.content.includes('world-class viral YouTube Shorts scriptwriter')) ? est.resposta : '{"hook_promises_answer":false,"ends_with_concrete_answer":true}' } }] }) } } } },
      '@/lib/serverEvents': { writeServerEvent: async (e) => { // a prova demora mais que o script_written: só conta como gravada quando termina
        if (est.provaFalha && e.name === PROVA) throw new Error('evento')
        const { gravadas, abertas } = est
        est.eventos.push(e); abertas.add(e.name); est.juntas ||= abertas.has(PROVA) && abertas.has('script_written')
        await new Promise((r) => setTimeout(r, e.name === PROVA ? 12 : 2))
        abertas.delete(e.name); gravadas.push(e)
        return true
      } },
      '@/lib/openaiAlert': { looksOpenAiQuotaDead: () => false, looksOpenAiHanging: () => false, alertOpenAiExhausted: async () => {}, openAiAlertKind: () => 'x', ENGINE_CAPACITY_MESSAGE: 'capacity' },
      '@/lib/safety/contentModeration': { moderateContent: async () => ({ ok: true }) }, '@/lib/safety/topicModeration': { moderateTopic: async () => ({ ok: true }) },
      '@/lib/reverseTrial': { getEffectiveEntitlement: () => ({ maxDurationSeconds: null }), TRIAL_ENTITLEMENT_COLUMNS: 'plan' },
      '@/lib/posResposta': { waitUntilDaRequisicao: () => null },
      '@/lib/cinematic/escritorDeDialogo2511': { ...comum('lib/cinematic/escritorDeDialogo2511.ts'), escreverDialogo2511: async () => ({ script: DIALOGO, relato: { palavras: 18, falantes: 2 }, recusados: [] }) },
    },
  })(ESCRITOR).POST
  return async (c) => {
    Object.assign(est, { resposta: c.resposta ?? ESCRITO, eventos: [], gravadas: [], abertas: new Set(), juntas: false, db: banco(c.linhas ?? [], c.banco), provaFalha: c.provaFalha === true })
    const r = await semTravar(POST({ json: async () => ({ topic: c.pedido, language: 'en', targetSeconds: 15, engine: 'cinematic_ai', ...(c.forcado ? { forceAuthoring: true } : {}), ...(c.dialogo ? { voice_mode: 'characters' } : {}) }) }), 15_000)
    return { status: r.status, roteiro: r.body?.script, provas: est.gravadas.filter((e) => e.name === PROVA), escritos: est.eventos.filter((e) => e.name === 'script_written'), eventos: est.eventos, juntas: est.juntas }
  }
}

/** De quem são as palavras: só a lib, sem rota. */
async function provarPalavras(F, ok) {
  const lib = createOfflineLoader({ source: (rel, src) => (rel === LIB ? F[LIB] : desligada(rel, src)) })(LIB)
  const dela = (pedido, roteiro) => lib.palavrasDaPessoa2212({ pedido, roteiro, coladoInteiro: false })
  for (const [nome, pedido, roteiro] of DELA) ok(dela(pedido, roteiro), `C2 ${nome}: o texto é da pessoa`)
  for (const [nome, pedido, roteiro] of NOSSO) ok(!dela(pedido, roteiro), `C1 ${nome}: o roteiro é nosso`)
  const vinte = Array.from({ length: 20 }, (_, i) => `palavra${i}`), com = (n) => dela(vinte.slice(0, n).map((p) => `${p} outra coisa aqui.`).join(' '), vinte.join(' '))
  ok(com(17) && com(20), 'C2 85% das palavras do roteiro vieram do pedido: o texto é da pessoa')
  ok(!com(16), 'C1 80% das palavras do roteiro vieram do pedido: o roteiro é nosso')
  ok(dela(PT, '') && lib.provaDoRoteiro2212({ roteiro: '[Pexels: lake]', pedido: 'a lake', coladoInteiro: false, pedidoNosso: false }) === null, 'C2 roteiro sem fala: sem prova')
  const lidas = []
  createOfflineLoader({ source: (rel, src) => (rel === LIB ? F[LIB] : desligada(rel, src)), mocks: { '@/lib/scriptParser': { parseUserScript: (t) => { lidas.push(t.length); return { narration: '' } } } } })(LIB).palavrasDaPessoa2212({ pedido: 'uma frase qualquer '.repeat(60_000), roteiro: ESCRITO, coladoInteiro: false })
  ok(lidas.length === 2 && lidas.every((n) => n <= 20_000), 'C6 de um pedido enorme só o começo é lido')
}

async function provarEscritor(F, ok) {
  const escrever = montarEscritor(F), { filme, lib } = montarFilme(F)
  const provou = (r) => r.status === 200 && r.provas.length === 1 && r.provas[0].userId === EU && r.provas[0].metadata.sha256 === lib.impressaoDoRoteiro2212(r.roteiro)
  const linhas = (r, user_id = EU) => r.provas.map((e) => ({ user_id, name: e.name, metadata: e.metadata }))

  const normal = await escrever({ pedido: IDEIA })
  ok(provou(normal) && normal.escritos.length === 1 && !('sha256' in normal.escritos[0].metadata), 'C5 escritor, caminho normal: grava a prova e o script_written continua um só, sem campo novo')
  ok(normal.provas.every((e) => Object.keys(e.metadata).join() === 'sha256'), 'C5 a prova leva só a impressão, nunca o texto')
  ok(normal.juntas, 'C6 a prova sai junto com o script_written: o escritor não espera uma gravação depois da outra')
  const forcado = await escrever({ pedido: IDEIA, forcado: true })
  ok(provou(forcado) && forcado.escritos.length === 0, 'C5 escritor, forceAuthoring: marca própria, e nenhum script_written a mais')
  const condensado = await escrever({ pedido: COLADO_LONGO })
  ok(provou(condensado) && condensado.escritos[0]?.metadata.kling4_pasted_condensed === true, 'C1 texto longo que o nosso escritor condensou: é roteiro nosso')
  const refeito = await escrever({ pedido: normal.roteiro, resposta: REESCRITO, forcado: true, linhas: linhas(normal) })
  ok(provou(refeito) && refeito.roteiro !== normal.roteiro, 'C1 refazer um roteiro que já era nosso continua nosso')
  const longo = await escrever({ pedido: ROTEIRO, resposta: ROTEIRO.replace('strange bell', 'odd bell'), forcado: true, linhas: [{ user_id: EU, name: PROVA, metadata: { sha256: lib.impressaoDoRoteiro2212(ROTEIRO) } }] })
  ok(provou(longo) && longo.roteiro !== ROTEIRO, 'C1 refazer um roteiro nosso de mais de 41 palavras continua nosso')
  ok((await escrever({ pedido: ROTEIRO, resposta: ROTEIRO.replace('strange bell', 'odd bell'), forcado: true })).provas.length === 0, 'C2 o mesmo roteiro sem a prova da conta: o texto é da pessoa')

  const dialogo = await escrever({ pedido: IDEIA, dialogo: true })
  ok(provou(dialogo) && dialogo.roteiro === DIALOGO && dialogo.escritos.length === 1, 'C5 escritor de diálogo: grava a prova, e o script_written continua um só')
  const narrado = await escrever({ pedido: DIALOGO, forcado: true, linhas: linhas(dialogo) })
  ok(provou(narrado) && narrado.roteiro === ESCRITO, 'C1 diálogo do nosso escritor refeito em narração continua nosso')

  for (const [nome, caso] of [['colado pela pessoa e refeito', { pedido: DA_PESSOA, forcado: true }], ['de diálogo colado pela pessoa e refeito', { pedido: DIALOGO, forcado: true }], ['de diálogo escrito em cima do que a pessoa colou', { pedido: 'Miner: I heard a knock.\nGuide: You only heard the wind.', dialogo: true }], ['nosso, mas de outra conta', { pedido: ESCRITO, resposta: REESCRITO, forcado: true, linhas: linhas(normal, OUTRA) }], ['refeito com o banco fora do ar', { pedido: ESCRITO, resposta: REESCRITO, forcado: true, linhas: linhas(normal), banco: 'erro' }], ['da pessoa, devolvido com as mesmas palavras', { pedido: FALADO.join(' ') }],
    ['da pessoa, com uma instrução no meio', { pedido: `${FALADO[0]} ${FALADO[1]} (Make the camera push in slowly on the frozen lake.) ${FALADO[2]} ${FALADO[3]}` }],
    ['da pessoa, com uma instrução no meio e mais de 45 palavras', { pedido: `${FALADO[0]} ${FALADO[1]} (Make the camera push in slowly on the frozen lake under cold blue moonlight, then hold it still.) ${FALADO[2]} ${FALADO[3]}` }],
    ['da pessoa, com uma linha de instrução no meio', { pedido: `${FALADO[0]}\n${FALADO[1]}\nPlease keep the visuals dark and moody with rain on the glass.\n${FALADO[2]}\n${FALADO[3]}` }],
    ['com a fala da pessoa inteira, a instrução na mesma linha e um começo e um fim nossos', { pedido: `${BARCO.join(' ')} Use sad piano music and old family photos.`, resposta: NO_MEIO, forcado: true }],
    ['da pessoa, com um erro de digitação corrigido', { pedido: FALADO.join(' ').replace('frozen', 'frozn') }],
    ['da pessoa, com uma instrução antes', { pedido: `Use exactly this text: ${FALADO.join(' ')}` }], ['da pessoa, com uma instrução depois', { pedido: `${FALADO.join(' ')} Make it cinematic.` }], ['da pessoa, com um título na primeira linha', { pedido: `The secret under the mountain\n${FALADO.join(' ')}` }]]) {
    const r = await escrever(caso)
    ok(r.status === 200 && typeof r.roteiro === 'string' && r.provas.length === 0, `C2 roteiro ${nome}: sem prova, o texto é da pessoa`)
  }
  for (const forcar of [false, true]) { const r = await escrever({ pedido: IDEIA, forcado: forcar, provaFalha: true }); ok(r.status === 200 && r.roteiro === ESCRITO, `C6 a prova que não grava não derruba o escritor (${forcar ? 'forceAuthoring' : 'normal'})`) }

  // a corrente inteira: o que o escritor gravou é o que a rota do filme lê
  for (const [nome, r] of [['normal', normal], ['forceAuthoring', forcado], ['condensado', condensado], ['diálogo refeito', narrado]]) {
    ok((await filme({ prompt: r.roteiro, linhas: linhas(r), modelo: [CURTA] })).texto === T(CURTA), `C1 do escritor (${nome}) ao filme: aceito com um clique, encurta`)
    ok((await filme({ prompt: r.roteiro.replace(/\.$/, '!'), linhas: linhas(r), modelo: [CURTA] })).inteiro, `C2 do escritor (${nome}) ao filme: um caractere mudado, fica inteiro`)
  }
}

async function provarEventos(F, ok) {
  const i = F[EVENTOS].indexOf('const SERVER_ONLY_EVENTS = new Set(['), lista = new Function(`return ${F[EVENTOS].slice(F[EVENTOS].indexOf('[', i), F[EVENTOS].indexOf('])', i) + 1)}`)()
  ok(lista.includes(PROVA), 'C5 o navegador não consegue mandar a prova')
  ok(lista.includes(DESFECHO), 'C9 o navegador não consegue mandar o desfecho')
}

const soltas = [] // promessa que falhou sem ninguém cuidar: no servidor, isso derruba o pedido
process.on('unhandledRejection', (e) => soltas.push(String(e?.message ?? e)))
async function verificar(F, partes = [provarFilme, provarTrava, provarPalavras, provarEscritor, provarEventos]) {
  const falhas = []
  soltas.length = 0
  let total = 0
  const ok = (certo, nome) => { total++; if (!certo) falhas.push(nome) }
  for (const p of partes) await p(F, ok).catch((e) => falhas.push(`EXCECAO ${e.message}`))
  await new Promise((r) => setTimeout(r, 0))
  ok(!soltas.length, `C6 nenhuma gravação falha sem ninguém cuidar${soltas.length ? ` (${soltas[0]})` : ''}`)
  return { falhas, total }
}

const { falhas, total } = await verificar(REAL)
// C10 — sem chave interna, e os dois interruptores do encurtador continuam desligados
if (/'internal'|'off'|isInternal|DryRun|casaExata/.test(REAL[LIB])) falhas.push('C10 a lib não tem chave nem lista de contas')
if (encaixeK4.K4_ENCAIXE_INSISTE_1911 !== false || encaixeK4.K4_REGUA_DO_FECHO_1911 !== 'off') falhas.push('C10 os interruptores do encurtador continuam desligados')
if (falhas.length) { console.error(`VERMELHO no código real:\n - ${falhas.join('\n - ')}`); process.exit(1) }

// ── mutantes: [o que quebra, arquivo, de, para, critério que tem de acusar] ─────────────────────────────────────────────────────
const LEITURA = 'await roteiroEscritoPorNos2212(cinematicAdmin, user.id, body.prompt)'
const M = [
  ['a regra de 17/12 de volta: literal nunca encurta', FILME, '&& !nosso2212) return fala', ') return fala', /^C1/],
  ['roteiro com rótulos em modo IA passa a contar como texto da pessoa', FILME, 'if (verbatim && verbatimDoCliente2011 && !nosso2212) return fala', 'if (verbatim && !nosso2212) return fala', /^C1/],
  ['acha qualquer roteiro nosso da conta, e não o deste filme', LIB, ".eq('metadata->>sha256', sha256)", '', /^C1/],
  ['encurta qualquer literal', FILME, 'if (verbatim && verbatimDoCliente2011 && !nosso2212) return fala', 'if (false) return fala', /^C2/],
  ['todo literal vira nosso', FILME, LEITURA, 'await Promise.resolve(true)', /^C2/],
  ['impressão só do começo do texto', LIB, '.update(t)', '.update(t.slice(0, 200))', /^C2/],
  ['colado pela pessoa ganha prova', LIB, '  if (f.coladoInteiro) return true\n', '', /^C2/],
  ['mesmas palavras da pessoa ganham prova', LIB, 'naMesmaOrdem(roteiro, palavrasDe(pedido)) >= roteiro.length * PARTE_DA_PESSOA', 'false', /^C2/, [provarPalavras]],
  ['só protege as palavras da pessoa quando vêm juntas', LIB, 'naMesmaOrdem(roteiro, palavrasDe(pedido)) >=', "(palavrasDe(pedido).join(' ').includes(roteiro.join(' ')) ? roteiro.length : 0) >=", /^C2/, [provarPalavras]],
  ['um erro de digitação corrigido faz o texto virar nosso', LIB, 'PARTE_DA_PESSOA = 0.85', 'PARTE_DA_PESSOA = 1', /^C2/, [provarPalavras]],
  ['80% das palavras já contam como da pessoa', LIB, 'PARTE_DA_PESSOA = 0.85', 'PARTE_DA_PESSOA = 0.8', /^C1/, [provarPalavras]],
  ['as palavras contam em qualquer ordem', LIB, 'naMesmaOrdem(roteiro, palavrasDe(pedido)) >=', 'roteiro.filter((p) => palavrasDe(pedido).includes(p)).length >=', /^C1/, [provarPalavras]],
  ['um espaço mudado faz o texto da pessoa virar nosso', LIB, '(SEM_ESPACO.test(p) ? Array.from(p) : [p]))', '[p])', /^C2/, [provarPalavras]],
  ['a forma da letra faz o texto da pessoa virar nosso', LIB, ".normalize('NFKD').replace(/\\p{M}+/gu, '').normalize('NFC')", '', /^C2/, [provarPalavras]],
  ['o "ı" turco faz o texto da pessoa virar nosso', LIB, ".replace(/ı/g, 'i')", '', /^C2/, [provarPalavras]],
  ['o apóstrofo faz o texto da pessoa virar nosso', LIB, "t.replace(/(?<=\\p{L}\\p{M}*)['’‘ʼ`´](?=\\p{L})/gu, '')", 't', /^C2/, [provarPalavras]],
  ['a fala inteira da pessoa com um começo nosso vira nossa', LIB, '\n    || (tamanhoDe(falaDela) >= PEDIDO_COM_FALA && naMesmaOrdem(falaDela, roteiro) >= falaDela.length * PARTE_DA_PESSOA)', '', /^C2/, [provarPalavras]],
  ['a instrução na mesma linha faz a fala dela virar nossa', LIB, '\n    || frasesDelaNoRoteiro(pedido, roteiro)', '', /^C2/, [provarPalavras]],
  ['a frase que ficou de fora entra na conta', LIB, 'if (!n || n < frase.length / 2) continue', 'if (!frase.length) continue', /^C2/, [provarPalavras]],
  ['uma frase curta igual já conta como fala da pessoa', LIB, 'return tamanho >= PEDIDO_COM_FALA && achadas', 'return tamanho > 0 && achadas', /^C1/, [provarPalavras]],
  ['frases contadas com outras palavras contam como dela', LIB, 'achadas >= total * PARTE_DA_PESSOA', 'achadas > 0', /^C1/, [provarPalavras]],
  ['a instrução conta como fala da pessoa', LIB, 'falaDela = palavrasDe(parseUserScript(pedido).narration)', 'falaDela = palavrasDe(pedido)', /^C2/, [provarPalavras]],
  ['ideia curta conta como fala da pessoa', LIB, 'tamanhoDe(falaDela) >= PEDIDO_COM_FALA && ', '', /^C1/, [provarPalavras]],
  ['ideia curta em japonês conta como fala da pessoa', LIB, '(SEM_ESPACO.test(p) ? 0.4 : 1)', '1', /^C1/, [provarPalavras]],
  ['pedido enorme lido inteiro', LIB, 'norma(f.pedido).slice(0, PEDIDO_LIDO)', 'norma(f.pedido)', /^C6/, [provarPalavras]],
  ['refazer o nosso perde a prova', LIB, '(f.pedidoNosso || !palavrasDaPessoa2212(f))', '!palavrasDaPessoa2212(f)', /^C1/],
  ['só procura o roteiro nosso quando o texto é colado', ESCRITOR, 'const pedidoNosso = forceAuthoring && await', 'const pedidoNosso = forceAuthoring && coladoInteiro && await', /^C1/],
  ['condensado pelo nosso escritor perde a prova', ESCRITOR, 'const coladoInteiro2212 = colado.pasted && !coladoNaFaixaDoK4', 'const coladoInteiro2212 = colado.pasted', /^C1/],
  ['diálogo do nosso escritor sem prova', ESCRITOR, 'await gravarComTeto0212(() => provarRoteiro2212(falado2212, colado.pasted))', 'await Promise.resolve()', /^C1/],
  ['diálogo em cima do texto colado ganha prova', ESCRITOR, 'provarRoteiro2212(falado2212, colado.pasted)', 'provarRoteiro2212(falado2212, false)', /^C2/],
  ['Cartoon aprovado entra na regra (rota)', FILME, 'cartoon: desenhoInfantil.ativo, literal', 'cartoon: false, literal', /^C3/],
  ['Cartoon aprovado entra na regra (lib)', LIB, ' && !(f.cartoon && f.literal)', '', /^C3/],
  ['porta paga entra na regra (rota)', FILME, 'porta: porta0212, personagens: Boolean(faladoPedido2511)', 'porta: null, personagens: Boolean(faladoPedido2511)', /^C4/],
  ['porta paga entra na regra (lib)', LIB, "(!f.porta || (f.porta === 'gratis_repetido' && falaQueCabeLigada2712())) && ", '', /^C4/],
  ['o segundo filme grátis entra na regra de 22/12', LIB, " && falaQueCabeLigada2712())) && !f.personagens", ')) && !f.personagens', /^C4/],
  ['fala dos personagens entra na regra', LIB, '!f.personagens && ', '', /^C7/],
  ['confia na marca do navegador', FILME, LEITURA, 'await Promise.resolve(body.roteiro_nosso === true)', /^C5/],
  ['prova de qualquer conta', LIB, "select('metadata').eq('user_id', userId)", "select('metadata')", /^C5/],
  ['prova com qualquer nome de evento', LIB, ".eq('name', ROTEIRO_NOSSO_EVENTO_2212)", '', /^C5/],
  ['forceAuthoring sem prova', ESCRITOR, 'await gravarComTeto0212(() => provarRoteiro2212(script, coladoInteiro2212))', 'await Promise.resolve()', /^C5/],
  ['caminho normal sem prova', ESCRITOR, 'const prova2212 = provarRoteiro2212(script, coladoInteiro2212)', 'const prova2212 = null', /^C5/],
  ['a prova espera o script_written terminar', ESCRITOR, 'const prova2212 = provarRoteiro2212(script, coladoInteiro2212)', 'const prova2212: any = { then: (ok: any, ko: any) => provarRoteiro2212(script, coladoInteiro2212).then(ok, ko) }', /^C6/],
  ['o escritor responde sem esperar a prova', ESCRITOR, '    await prova2212 //', '    //', /^C5/],
  ['prova gravada como script_written', ESCRITOR, "name: ROTEIRO_NOSSO_EVENTO_2212, userId: user.id, path: '/api/generate-script', metadata: prova ", "name: 'script_written', userId: user.id, path: '/api/generate-script', metadata: prova ", /^C5/],
  ['prova leva o texto', ESCRITOR, 'metadata: prova })', 'metadata: { ...prova, roteiro } })', /^C5/],
  ['navegador manda a prova', EVENTOS, "  'script_proof_2212',\n", '', /^C5/],
  ['erro do banco ignorado', LIB, '!error && Array', 'Array', /^C6/],
  ['banco que rejeita vira nosso', LIB, ', () => [])', ', () => [{}])', /^C6/],
  ['banco lento vira nosso', LIB, 'ok([]), tetoMs', 'ok([{}]), tetoMs', /^C6/],
  ['banco que trava segura o pedido', LIB, 'await Promise.race([leitura, teto])', 'await leitura', /^C6/],
  ['prazo da leitura solto', LIB, 'GRATIS_LEITURA_MS_2212 = 2_000', 'GRATIS_LEITURA_MS_2212 = 20_000', /^C6/],
  ['banco que lança derruba o pedido', LIB, '  } catch {\n    return []\n  } finally {', '  } catch (e) {\n    throw e\n  } finally {', /^C6/],
  ['a prova que falha derruba o escritor', ESCRITOR, 'catch { /* sem prova = texto da pessoa: o filme não encurta */ }', 'catch (e) { throw e }', /^C6/],
  ['primeira medida sem ritmo', FILME, 'if (acelerada2212.cabe) return acelerada2212', '', /^C7/],
  ['versão encurtada sem ritmo', FILME, 'medir: async (texto) => noRitmo2212(await medirFalaK4Crua({ ...a, voiceoverScript: texto }), texto)', 'medir: async (texto) => medirFalaK4Crua({ ...a, voiceoverScript: texto })', /^C7/],
  ['mede a 1,08x e assina outra velocidade', FILME, 'if (aberta2212) ritmoFatia16s0612.speed = r?.ritmo ?? null', '', /^C7/],
  ['teto do ritmo mais alto', LIB, 'GRATIS_TETO_DO_RITMO_S_2212 = 16.74', 'GRATIS_TETO_DO_RITMO_S_2212 = 17', /^C7/],
  ['teto do ritmo mais baixo', LIB, 'GRATIS_TETO_DO_RITMO_S_2212 = 16.74', 'GRATIS_TETO_DO_RITMO_S_2212 = 16.5', /^C7/],
  ['1,15x no filme grátis', LIB, 'GRATIS_RITMO_2212 = 1.08', 'GRATIS_RITMO_2212 = 1.15', /^C7/],
  ['acelera quem já fala acima de 1,0', LIB, 'atual <= 1 ?', 'atual <= 2 ?', /^C7/],
  ['aceita a 1,08x sem caber', LIB, 'return fala.cabe ? { fala, ritmo } : null', 'return { fala, ritmo }', /^C7/],
  ['sem o evento do desfecho', FILME, 'if (kling4TrialCandidate && (!porta0212 || falaGratis2212.aberta) && kling4Fala) {', 'if (false) {', /^C9/],
  ['desfecho também no filme pago', FILME, 'if (kling4TrialCandidate && (!porta0212 || falaGratis2212.aberta) && kling4Fala) {', 'if (kling4Fala) {', /^C4/],
  ['o pedido espera a gravação do desfecho', FILME, 'const pFala2212 = writeServerEvent(', 'const pFala2212 = await writeServerEvent(', /^C9/],
  ['desfecho leva o texto', FILME, 'generation_id: generationId, language: narrationLanguage.language, literal', 'generation_id: generationId, fala: parsedScript.narration, language: narrationLanguage.language, literal', /^C9/],
  ['sem medida vira recusada', LIB, "? 'recusada' : 'sem_medida'", "? 'recusada' : 'recusada'", /^C9/],
  ['navegador manda o desfecho', EVENTOS, "  'free_film_speech_2212',\n", '', /^C9/],
  ['a fala longa volta a contar na trava de 2 falhas', FILME, '/^provider_.*_refunded$/.test(metadata.resolution_reason) &&', "(/^provider_.*_refunded$/.test(metadata.resolution_reason) || metadata.resolution_reason === 'narration_over_short_clip_refunded') &&", /^C8/],
  ['a fala longa sem limite nenhum', FILME, 'await falaLongaTrancada2212(cinematicAdmin, user.id, recentClaims, now)', 'false', /^C8/],
  ['sem limite no dia', LIB, 'count >= FALA_LONGA_POR_DIA_2212', 'false', /^C8/, [provarTrava]],
  ['limite do dia mais baixo', LIB, 'FALA_LONGA_POR_DIA_2212 = 10', 'FALA_LONGA_POR_DIA_2212 = 9', /^C8/, [provarTrava]],
  ['o dia sem começo', LIB, ".gte('created_at', new Date(agora - 24 * 60 * 60 * 1000).toISOString())", '', /^C8/, [provarTrava]],
  ['o dia lido de todo mundo', LIB, 'if (noQuartoDeHora === 0 || noQuartoDeHora', 'if (noQuartoDeHora', /^C8/, [provarTrava]],
  ['o dia de todas as contas', LIB, "head: true }).eq('user_id', userId)", 'head: true })', /^C8/, [provarTrava]],
  ['o dia conta qualquer motivo', LIB, "\n      .eq('metadata->>resolution_reason', FALA_LONGA_MOTIVO)", '', /^C8/, [provarTrava]],
  ['a leitura do dia que falha tranca', LIB, "!error && typeof count === 'number' && count", 'Number(count)', /^C8/, [provarTrava]],
  ['a leitura do dia que lança derruba o pedido', LIB, '  } catch {\n    return false\n  }\n}\n', '  } catch (e) {\n    throw e\n  }\n}\n', /^C8/, [provarTrava]],
  ['a falha do motor deixa de trancar', FILME, 'if (recentRefundedFailures >= 2 || falaLonga2212) {', 'if (falaLonga2212) {', /^C8/],
  ['a frase do motor na recusa por fala longa', FILME, 'error: recentRefundedFailures >= 2\n', 'error: recentRefundedFailures >= 0\n', /^C8/],
  ['limite próprio de 2', LIB, 'FALA_LONGA_LIMITE_2212 = 4', 'FALA_LONGA_LIMITE_2212 = 2', /^C8/, [provarTrava]],
  ['conta pedido ainda aberto', LIB, "m.status === 'released' && ", '', /^C8/, [provarTrava]],
  ['conta pedido sem estorno assinado', LIB, "typeof m.authority === 'string' && /^[a-f0-9]{64}$/i.test(m.authority) && ", '', /^C8/, [provarTrava]],
  ['só para conta interna', FILME, 'aberta: falaDoGratis2212(', 'aberta: isInternalEmail(user.email) && falaDoGratis2212(', /^C1/],
]
const PARTES = { [FILME]: [provarFilme, provarTrava], [EVENTOS]: [provarEventos], [ESCRITOR]: [provarEscritor], [LIB]: [provarFilme, provarTrava, provarEscritor] }
const vivos = []
for (const [nome, arquivo, de, para, criterio, partes = PARTES[arquivo]] of M) {
  if (REAL[arquivo].split(de).length !== 2) { vivos.push(`${nome}: o trecho não está uma vez só em ${arquivo}`); continue }
  const { falhas: f } = await verificar({ ...REAL, [arquivo]: REAL[arquivo].replace(de, () => para) }, partes)
  if (!f.some((x) => criterio.test(x))) vivos.push(`${nome}: ninguém acusou ${criterio.source.slice(1)}${f.length ? ` (acusou: ${f.slice(0, 3).join(' | ')})` : ''}`)
}
if (vivos.length) { console.error(`MUTANTES VIVOS:\n - ${vivos.join('\n - ')}`); process.exit(1) }
console.log(`PASS test-fala-longa-gratis-2212 (${total + 2} verificações · ${M.length} mutantes mortos)`)
