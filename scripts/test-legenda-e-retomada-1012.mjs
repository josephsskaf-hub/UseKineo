// KINEO-LEGENDA-NARRADOR-1012 + KINEO-RETOMADA-SEM-H3-1012 — guardião dos dois consertos de filmes abaixo de 8
// (docs/semana-3/FILMES-ABAIXO-DE-8-0912.md, famílias B e D).
//
// B · filme 408f6c20 (Omni 15 s, nota 7,0): "NARRATOR:" escrito na tela. O semRotuloDePapel (lib/scriptParser.ts) só tirava papel TODO
//     em maiúsculas; "Narrator:" em caixa mista no começo do texto juntado ("[Pexels: …] Narrator: …") ou depois de fim de frase passava
//     para a voz/legenda (o compose põe a legenda em maiúsculas). Prova: caixa mista sai (Narrator, Narrador, Voiceover, Voice-over, VO,
//     V.O.), a palavra no meio da frase fica ("the narrator: …"), e TODO o comportamento de antes (maiúsculas, "Note:", "TIP 1:", turco)
//     é byte a byte o da base a92049838.
// D · filme e0cd211e (grátis, nota 7,5): a retomada do robô da fila caiu no H3 (kling4_trial_capped, motivo retomada_do_robo, destino
//     h3_max_turbo). Prova: o destino da retomada é o Gemini; a rota mantém a retomada na esteira do grátis (sem o razão do grátis, com o
//     teto do Kling 4 da porta) e NUNCA chama submitAllScenes (H3) para ela; os outros desvios (teto da conta/aparelho, leitura) e o
//     clique normal seguem iguais.
//
// Executa os módulos reais (transpilados, sem rede, sem custo) e trechos reais da rota. Mutantes em memória: cada um desfaz um pedaço
// do conserto e o guardião tem de reprovar.
// Rodar: node scripts/test-legenda-e-retomada-1012.mjs
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(RAIZ)
const require = createRequire(import.meta.url)
const ts = require(join(RAIZ, 'node_modules', 'typescript'))
const lf = (s) => String(s).replace(/\r\n/g, '\n')
const rd = (p) => lf(readFileSync(join(RAIZ, p), 'utf8'))
const BASE = 'a92049838' // origin/main de onde a obra nasceu
// KINEO-HD1080-2412 — as cinco linhas de preço que a imagem em 1080p mudou, no par exato (cada trecho tem de existir uma única vez). Qualquer outra mudança segue vermelha.
const HD1080_NO_PRECO = [
  ["    const hd1080SobretaxaDe = (segundos: number): number => sobretaxaHd1080_2412(creditCostForDuration(costQuality, true, segundos), segundos, hd1080Decisao.ligado)\n", ''],
  ["(estrelaAtiva ? estrelaSobretaxa(m, d) : 0) + (m === 'seedance' ? hd1080SobretaxaDe(d) : 0) // KINEO-ESTRELA-DO-FILME-2026-09-29: o resgate por saldo precifica com a estrela · KINEO-HD1080-2412: e com a imagem em 1080p", "(estrelaAtiva ? estrelaSobretaxa(m, d) : 0) // KINEO-ESTRELA-DO-FILME-2026-09-29: o resgate por saldo precifica com a estrela"],
  ["      if (hd1080Decisao.ligado) response = { ...response, ...reciboDoHd1080_2412(cost, duracaoCobrada, duration, (s) => creditCostForDuration(costQuality, true, s)) } // KINEO-HD1080-2412 — a montagem confere o preço com estes números assinados; filme encurtado fecha a conta na duração que saiu\n", ''],
  ['estrelaSobretaxaDe(duration) + hd1080SobretaxaDe(duration) // KINEO-ESTRELA', 'estrelaSobretaxaDe(duration) // KINEO-ESTRELA'],
  ['creditCostForDuration(costQuality, true, cabe0912.sugestao) + hd1080SobretaxaDe(cabe0912.sugestao) : null', 'creditCostForDuration(costQuality, true, cabe0912.sugestao) : null'],
]
// KINEO-CREDITO-POR-SEGUNDO-2612 — as linhas da regra do crédito, uma a uma; a prova delas está em test-credito-por-segundo-2612.mjs
HD1080_NO_PRECO.push(
  ["creditCostForDuration as custoPorDuracao, type Quality } from '@/lib/credits/engineCost' // KINEO-CREDITO-POR-SEGUNDO-2612 — o nome creditCostForDuration, nesta rota, é o preço pela regra do pedido (mais abaixo)", "creditCostForDuration, type Quality } from '@/lib/credits/engineCost'"],
  ['    const creditCostForDuration = (quality: Quality, pago: boolean, segundos: number): number => custoPorDuracao(quality, pago, segundos, regraDoCredito)\n', ''],
  ['    if (pedido2412 && !pedido2412.response && pedido2412.creditCost !== cost) {\n', ''],
  ['      const pelaOutra = creditCostForDuration(costQuality, true, duration) + estrelaSobretaxaDe(duration) + hd1080SobretaxaDe(duration)\n', ''],
  ['      if (pelaOutra === pedido2412.creditCost) cost = pelaOutra\n', ''],
)
const semHd1080 = (t) => HD1080_NO_PRECO.reduce((x, [novo, antes]) => (x.split(novo).length === 2 ? x.replace(novo, () => antes) : x), t)
const daBase = (p) => lf(execFileSync('git', ['show', `${BASE}:${p}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }))

const PARSER = 'lib/scriptParser.ts'
const TETO = 'lib/kling4GratisTeto.ts'
const TETO_SERVER = 'lib/kling4GratisTetoServer.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'

const FONTES = { [PARSER]: rd(PARSER), [TETO]: rd(TETO), [TETO_SERVER]: rd(TETO_SERVER), [ROTA]: rd(ROTA) }
const PARSER_BASE = daBase(PARSER)

// ── carregadores ──
function carregaParser(fonte) {
  return createOfflineLoader({ source: (rel, text) => (rel.replace(/\\/g, '/').endsWith(PARSER) ? fonte : text) })(PARSER)
}
function carregaTeto(fontes, eventos) {
  return createOfflineLoader({
    mocks: {
      '@/lib/serverEvents': { writeServerEvent: async (e) => { eventos.push(e); return true } },
      '@/lib/internalAccounts': { contaDaCasaExata: (e) => String(e ?? '').toLowerCase() === 'casa@kineo.test' },
    },
    source: (rel, text) => { const r = rel.replace(/\\/g, '/'); for (const k of [TETO, TETO_SERVER]) if (r.endsWith(k)) return fontes[k]; return text },
  })
}
// banco falso do teto: nenhuma reserva, nenhuma digital
const dbVazio = () => ({ from() { const b = { select: () => b, eq: () => b, neq: () => b, gte: () => b, in: () => b, limit: () => b, then: (res, rej) => Promise.resolve({ data: [], count: 0, error: null }).then(res, rej) }; return b } })
const dbComReserva = () => ({ from(t) { const b = { select: () => b, eq: () => b, neq: () => b, gte: () => b, in: () => b, limit: () => b, then: (res, rej) => Promise.resolve(t === 'kling4_trial_films' ? { data: [], count: 1, error: null } : { data: [], count: 0, error: null }).then(res, rej) }; return b } })

// ── trechos reais da rota ──
const js = (code) => ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
function linhaDoTeto(rota) {
  const l = rota.split('\n').find((x) => x.includes('kling4GratisDentroDoTeto(cinematicAdmin')) ?? ''
  return l.replace(/\s*\/\/ KINEO-RETOMADA-SEM-H3-1012.*$/, '').replace(/\s*\/\/ KINEO-TETO-K4-GRATIS-1111.*$/, '').trim()
}
async function rodaTeto(rota, X, { candidato, servico, generationId, dbFake, email = 'p@x.test', pago = false }) {
  const corpo = linhaDoTeto(rota)
  const f = new Function('X', 'cinematicAdmin', 'user', 'generationId', 'isServiceJob', 'isPaidUser', 'kling4TrialCandidate0',
    `return (async () => { let kling4TrialCandidate = kling4TrialCandidate0; let retomadaSemH3_1012 = false;
      const { kling4GratisDentroDoTeto, kling4TetoEhRobo, retomadaDoGratisSemH3_1012 } = X;
      ${js(corpo)}
      return { kling4TrialCandidate, retomadaSemH3_1012: typeof retomadaSemH3_1012 === 'boolean' ? retomadaSemH3_1012 : false } })()`)
  return f(X, dbFake, { id: '00000000-0000-4000-8000-0000000000a1', email }, generationId, servico, pago, candidato)
}
function blocoDoEnvio(rota) {
  const i = rota.indexOf('    const submittedScenes = kling4Trial?.job')
  const j = rota.indexOf('\n    if (desfechoMultiBloco0612.desfechoEvento !== null)', i)
  return i > 0 && j > i ? rota.slice(i, j) : ''
}
const { retiredVideoModel } = createOfflineLoader()('@/lib/cinematic/newFilmPolicy')
const SEEDANCE_DO_ENVIO = 'fal-ai/bytedance/seedance/v1.5/pro/text-to-video'
const KLING_DO_ENVIO = 'fal-ai/kling-video/v2.5-turbo/pro/text-to-video'
async function rodaEnvio(rota, { retomada, bloquear0712 = false, job = null, definida = true, modelo = KLING_DO_ENVIO, standard = retomada || bloquear0712 }) {
  let h3 = 0
  const submitAllScenes = async () => { h3++; return { ids: ['h3-1'], models: ['minimax/h3-max-turbo/image-to-video'] } }
  const pre = definida ? `const retomadaSemH3_1012 = ${retomada ? 'true' : 'false'};` : ''
  const fn = new Function('kling4Trial', 'despachoMultiBloco0612', 'desfechoMultiBloco0612', 'bloqueioH3Assinante0712', 'submitAllScenes', 'usedModel', 'ehStandardMultiBloco0612', 'SEEDANCE_MODEL', 'retiredVideoModel',
    `return (async () => { ${pre} ${js(blocoDoEnvio(rota))}\nreturn submittedScenes; })()`)
  const r = await fn(job, null, { acao: 'seguir_hoje' }, { bloquearH3: bloquear0712 }, submitAllScenes, modelo, standard, SEEDANCE_DO_ENVIO, retiredVideoModel)
  return { h3, ids: r.ids }
}
function reservaEfetiva(rota, { porta, retomada }) {
  const linhas = rota.split('\n')
  const iR = linhas.findIndex((l) => l.trimStart().startsWith('reserve: () => porta0212 ? reservaDaPorta0212()'))
  const iS = linhas.findIndex((l, k) => k > iR && l.trimStart().startsWith('...(retomadaSemH3_1012 ? { reserve: reservaDaPorta0212 } : {}),'))
  const exprR = (linhas[iR] ?? '').trim().replace(/^reserve:\s*/, '').replace(/,\s*\/\/ KINEO-K4-TETO-FILME-LONGO-1711.*$/, '')
  const exprS = iS > iR && iS - iR <= 6 ? (linhas[iS] ?? '').trim().replace(/,\s*\/\/ KINEO-RETOMADA-SEM-H3-1012.*$/, '') : ''
  const objeto = `({ reserve: ${exprR}${exprS ? ', ' + exprS : ''} })`
  const f = new Function('porta0212', 'retomadaSemH3_1012', 'reservaDaPorta0212', 'reserveKling4Trial', 'cinematicAdmin', 'generationId', 'user', 'paisDoRequest', 'req', 'kling4Timing', `return ${objeto}`)
  return f(porta, retomada, () => 'sem_razao', () => 'razao', {}, 'gen', { id: 'u' }, () => 'BR', { headers: {} }, { clipSeconds: [6, 7, 8] }).reserve()
}

// ── corpora ──
const MISTO = [
  ['Narrator: Jax and Maya run to the gate.', 'Jax and Maya run to the gate.'],
  ['[Pexels: city night] Narrator: Jax and Maya run.\n[Pexels: rooftop] Maya looks down.', 'Jax and Maya run. Maya looks down.'],
  ['The city sleeps. Narrator: Jax wakes up.', 'The city sleeps. Jax wakes up.'],
  ['Narrador: Era uma vez um gato.', 'Era uma vez um gato.'],
  ['Narradora: Era uma vez um gato.', 'Era uma vez um gato.'],
  ['Voiceover: The storm is coming.', 'The storm is coming.'],
  ['Voice-over: The storm is coming.', 'The storm is coming.'],
  ['Voice over: The storm is coming.', 'The storm is coming.'],
  ['Vo: The storm is coming.', 'The storm is coming.'],
  ['VO: The storm is coming.', 'The storm is coming.'],
  ['V.O.: The storm is coming.', 'The storm is coming.'],
  ['Narrator (calm): The storm is coming.', 'The storm is coming.'],
  ['It rained. narrator: Then the sun came.', 'It rained. Then the sun came.'],
  ['Who knew? Narrator: Nobody did.', 'Who knew? Nobody did.'],
]
const MEIO = [
  'He looked at the narrator: a tall man in grey.',
  'She became the narrator: calm, slow and kind.',
  'Every film needs a voiceover: ours has two.',
  'The story of a narrator who forgot his lines.',
  'Ask the VO artist: he knows.',
  'Narrators: are they reliable?',
  'Note: this happened at 10:30 in the morning.',
  'Vote: yes or no.',
  'Voodoo: a short history.',
]
// tudo o que a base já fazia (maiúsculas e o que não é rótulo): byte a byte
const ANTES = [
  'NARRATOR: Once upon a time.',
  'NARRADOR: Era uma vez. NARRATOR: Once upon a time. ÇOCUK: Evet. NIÑO: Sí señor. ÖĞRETMEN: Sessiz olun. JOÃO: Vamos lá.',
  'ANLATICI: Bir zamanlar küçük bir köyde bir aile yaşardı.\nBABA: Bugün pikniğe gidiyoruz çocuklar.\nELİF: Harika, ben de geliyorum!',
  'BABA: Bugün pikniğe gidiyoruz çocuklar. ELİF: Harika bir fikir. EFE: Topumu alayım. ANLATICI: Ve yola çıktılar.',
  'YOUNG SOLDIER (whispering): He is still breathing.',
  'HOOK: Have you ever wondered why cats purr? BODY: Scientists found the sound helps heal bones. PAYOFF: So your cat is a tiny doctor.',
  '**HOOK** [Pexels: x] What happens?\n\n**PAYOFF** [Pexels: y] They land.',
  'TIP 1: Drink water every day.',
  'Visit HTTPS://USEKINEO.COM today.',
  'A: the first option wins.',
  'The answer: yes. Remember: always smile.',
  'NASA: the rocket launched at dawn.',
  'V.O. NARRATOR: The end.',
  '[Pexels: city] NARRATOR: Jax runs. [Pexels: park] NARRATOR: Maya follows.',
  'Jax: Hi there! Maya: Hello!',
  'The war ended. MIDDLE EAST leaders met.',
  ...MEIO,
]

async function casos(F) {
  const out = []
  const c = (nome, ok) => out.push([nome, Boolean(ok)])
  // ═══ B ═══
  const P = carregaParser(F[PARSER])
  const PB = carregaParser(PARSER_BASE)
  const voz = (t) => P.stripScriptMarkers(t)
  for (const [entrada, esperado] of MISTO) c(`B1 caixa mista sai da voz/legenda: ${JSON.stringify(entrada.slice(0, 38))}`, voz(entrada) === esperado)
  c('B2 semRotuloDePapel tira "Narrator:" em caixa mista na cabeça e depois de fim de frase', P.semRotuloDePapel('Narrator: Jax runs.') === 'Jax runs.' && P.semRotuloDePapel('Jax runs. Narrator: Maya follows.') === 'Jax runs. Maya follows.')
  for (const [entrada, esperado] of MISTO.filter(([e]) => !e.startsWith('['))) c(`B2b semRotuloDePapel sozinho (cabeça ou fim de frase): ${JSON.stringify(entrada.slice(0, 30))}`, P.semRotuloDePapel(entrada) === esperado)
  c('B2c com decoração na cabeça ("**Narrator: …", "> Narrator: …")', P.semRotuloDePapel('**Narrator: Jax runs.') === 'Jax runs.' && P.semRotuloDePapel('> Voiceover: Jax runs.') === '> Jax runs.')
  c('B3 parseUserScript: a narração e cada trecho sem "Narrator:" (o caso 408f6c20: marcador + rótulo)', (() => { const p = P.parseUserScript('[Pexels: five friends at a lab] Narrator: Five friends built a robot.\n[Pexels: Jax and Maya argue] Narrator: Jax and Maya disagreed.\n[Pexels: red target screen] Narrator: Then the alarm rang.'); return p.narration === 'Five friends built a robot. Jax and Maya disagreed. Then the alarm rang.' && p.segments.every((s) => !/narrator/i.test(s.voiceover)) })())
  c('B4 salvageScriptNarration (modo tolerante) também tira', P.salvageScriptNarration('Narrator: Jax runs. Narrator: Maya follows.') === 'Jax runs. Maya follows.')
  for (const t of MEIO) c(`B5 palavra no meio da frase / não-rótulo fica: ${JSON.stringify(t.slice(0, 38))}`, voz(t) === t && P.semRotuloDePapel(t) === t)
  const difs = ANTES.filter((t) => voz(t) !== PB.stripScriptMarkers(t) || P.semRotuloDePapel(t) !== PB.semRotuloDePapel(t) || P.salvageScriptNarration(t) !== PB.salvageScriptNarration(t) || JSON.stringify(P.parseUserScript(t)) !== JSON.stringify(PB.parseUserScript(t)))
  c(`B6 maiúsculas e o resto de antes: byte a byte a base ${BASE} (${ANTES.length} textos; diferentes: ${difs.length})`, difs.length === 0)
  c('B7 idempotente', MISTO.every(([e]) => voz(voz(e)) === voz(e)))
  // ═══ D ═══
  const ev = []
  const L = carregaTeto(F, ev)
  const T = L(TETO), S = L(TETO_SERVER)
  c('D1 destino da retomada do robô = gemini_omni_flash (nunca h3_max_turbo)', T.kling4TetoDestino('retomada_do_robo') === 'gemini_omni_flash' && T.kling4TetoDestino('retomada_do_robo') !== 'h3_max_turbo')
  c('D2 os outros desvios ficam como estavam (h3_max_turbo, o rótulo de antes)', ['teto_conta_24h', 'teto_aparelho_24h', 'sem_leitura'].every((m) => T.kling4TetoDestino(m) === 'h3_max_turbo') && T.KLING4_GRATIS_TETO_DESTINO === 'h3_max_turbo')
  c('D3 a regra (a) continua: o robô é desviado do razão do grátis (motivo retomada_do_robo)', T.kling4GratisTetoMotivo({ robo: true, casa: false, pago: false, enviosConta: 0, enviosAparelho: 0 }) === 'retomada_do_robo')
  c('D4 chave ligada; off = destino de antes', T.RETOMADA_SEM_H3_1012 === 'on' && T.kling4TetoDestino('retomada_do_robo', 'off') === 'h3_max_turbo' && T.retomadaDoGratisSemH3_1012(true, 'off') === false && T.retomadaDoGratisSemH3_1012(false) === false && T.retomadaDoGratisSemH3_1012(true) === true)
  const nRobo = await S.kling4GratisDentroDoTeto(dbVazio(), { userId: '00000000-0000-4000-8000-0000000000a1', email: 'p@x.test', generationId: 'parked-000000000000000000000001', modoServico: true, pago: false })
  c('D5 servidor: o evento da retomada diz destino gemini_omni_flash', nRobo === false && ev.at(-1)?.metadata?.motivo === 'retomada_do_robo' && ev.at(-1)?.metadata?.destino === 'gemini_omni_flash')
  const nTeto = await S.kling4GratisDentroDoTeto(dbComReserva(), { userId: '00000000-0000-4000-8000-0000000000a1', email: 'p@x.test', generationId: '00000000-0000-4000-9000-000000000001', modoServico: false, pago: false })
  c('D6 servidor: 2º envio em 24 h segue h3_max_turbo (rota de antes)', nTeto === false && ev.at(-1)?.metadata?.motivo === 'teto_conta_24h' && ev.at(-1)?.metadata?.destino === 'h3_max_turbo')
  // a linha real do teto na rota
  const rota = F[ROTA]
  const X = { kling4GratisDentroDoTeto: S.kling4GratisDentroDoTeto, kling4TetoEhRobo: T.kling4TetoEhRobo, retomadaDoGratisSemH3_1012: T.retomadaDoGratisSemH3_1012 }
  let r = await rodaTeto(rota, X, { candidato: true, servico: true, generationId: 'parked-000000000000000000000002', dbFake: dbVazio() }).catch(() => null)
  c('D7 rota: retomada do robô de grátis elegível continua candidata à esteira (Gemini/Kling 4) com a marca sem H3', r?.kling4TrialCandidate === true && r?.retomadaSemH3_1012 === true)
  r = await rodaTeto(rota, X, { candidato: true, servico: false, generationId: '00000000-0000-4000-9000-000000000003', dbFake: dbComReserva() }).catch(() => null)
  c('D8 rota: clique com teto da conta estourado segue desviado como antes (sem a marca)', r?.kling4TrialCandidate === false && r?.retomadaSemH3_1012 === false)
  r = await rodaTeto(rota, X, { candidato: true, servico: false, generationId: '00000000-0000-4000-9000-000000000004', dbFake: dbVazio() }).catch(() => null)
  c('D9 rota: 1º clique passa como antes (sem a marca)', r?.kling4TrialCandidate === true && r?.retomadaSemH3_1012 === false)
  r = await rodaTeto(rota, X, { candidato: false, servico: true, generationId: 'parked-000000000000000000000005', dbFake: dbVazio() }).catch(() => null)
  c('D10 rota: retomada que não é grátis elegível (ou caiu na trava antifraude) fica fora, como antes', r?.kling4TrialCandidate === false && r?.retomadaSemH3_1012 === false)
  // a reserva: sem razão para a retomada; o resto como antes
  c('D11 reserva: retomada = sem o razão; grátis normal = reserveKling4Trial; porta = sem razão (como antes)', reservaEfetiva(rota, { porta: null, retomada: true }) === 'sem_razao' && reservaEfetiva(rota, { porta: null, retomada: false }) === 'razao' && reservaEfetiva(rota, { porta: 'pago', retomada: false }) === 'sem_razao')
  // o Kling 4 da retomada: teto da porta, depois do Gemini, antes do POST
  const linhaSubmit = rota.split('\n').find((l) => l.includes('submit: async () => { await aplicarSujeitoNoKling4();')) ?? ''
  const g = linhaSubmit.indexOf('await tentarGemini2511()')
  const k = linhaSubmit.indexOf("if (retomadaSemH3_1012 && !porta0212 && !(await reservarKling4DaPorta0212(cinematicAdmin, { userId: user.id, generationId, origem: 'nascimento' })).ok) throw new Kling4TrialRefusedError(0);")
  const p = linhaSubmit.indexOf('return submitKling4TrialVideo(')
  c('D12 Kling 4 da retomada: Gemini primeiro, depois o teto do Kling 4 da porta (estourou = recusa), depois o POST', g > 0 && k > g && p > k)
  // o envio: a retomada nunca chama o H3
  let e = await rodaEnvio(rota, { retomada: true }).catch(() => null)
  c('D13 envio: retomada sem Gemini/Kling 4 aceito NÃO chama submitAllScenes (H3); despacho vazio = estorno e fica estacionada', e?.h3 === 0 && e?.ids.length === 0)
  e = await rodaEnvio(rota, { retomada: false }).catch(() => null)
  c('D14 envio: sem a marca, no Kling clássico, o caminho de antes (submitAllScenes)', e?.h3 === 1)
  e = await rodaEnvio(rota, { retomada: false, definida: false }).catch(() => null)
  c('D15 envio: Kling clássico na fatia sem a variável (outros guardiões) = caminho de antes', e?.h3 === 1)
  e = await rodaEnvio(rota, { retomada: true, job: { job: { requestId: 'g1', model: 'google/gemini-omni-flash/v1.2' } } }).catch(() => null)
  c('D16 envio: retomada com o Gemini aceito usa o job dele (nenhum H3)', e?.h3 === 0 && e?.ids[0] === 'g1')
  e = await rodaEnvio(rota, { retomada: false, bloquear0712: true }).catch(() => null)
  c('D17 envio: Standard do assinante sem aceite também fica bloqueado', e?.h3 === 0 && e?.ids.length === 0)
  for (const modelo of [SEEDANCE_DO_ENVIO, 'minimax/h3-max-turbo/image-to-video']) {
    e = await rodaEnvio(rota, { retomada: false, modelo, standard: false })
    c('D17b envio: sem a marca e fora do Standard também recusa ' + modelo, e.h3 === 0 && e.ids.length === 0)
  }
  e = await rodaEnvio(rota, { retomada: false, standard: true })
  c('D17c a proteção do Standard independe da marca de retomada', e.h3 === 0 && e.ids.length === 0)
  c('D18 a resposta vazia fica estacionada no robô: 5xx = retry_later/provider_down (lib/filaQuedaFal.ts)', (() => { const fq = rd('lib/filaQuedaFal.ts'); return fq.includes("if (status === 503 && (j.queued === true || j.parked === true)) return 'provider_down'") && fq.includes("if (j.pending === true || status === 429 || status === 0 || status >= 500) return 'retry_later'") })())
  c('D19 débito e preço intocados: nenhuma linha de custo/débito da rota mudou', (() => { const re = /debitVideoCredits|ensureCinematicDebit|creditCost|const cost\b|let cost\b|cost = |checkoutPricing/; const a = semHd1080(rota).split('\n').filter((l) => re.test(l) && !l.includes('TEMPORADA-2612') /* o episódio de temporada é cobrado da reserva dele, em linhas próprias */).join('\n'); const b = daBase(ROTA).split('\n').filter((l) => re.test(l)).join('\n'); return a.length > 0 && a === b })())
  return out
}

let falhas = 0
const real = await casos(FONTES)
for (const [n, ok] of real) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${n}`); if (!ok) falhas++ }

const troca = (arq, de, para) => (F) => { if (!F[arq].includes(de)) throw new Error('mutante não aplicou: ' + de.slice(0, 80)); return { ...F, [arq]: F[arq].split(de).join(para) } }
const MUTANTES = [
  ['MB1 semRotuloDePapel sem o passe do narrador', troca(PARSER, 'return semRotuloDeNarrador1012(t) // KINEO-LEGENDA-NARRADOR-1012', 'return t')],
  ['MB2 sem o narrador depois de fim de frase', troca(PARSER, '      .replace(NARRADOR_NO_MEIO_1012, (_tudo: string, fim: string) => fim)\n', '\n')],
  ['MB3 narrador em qualquer lugar (sem fim de frase antes)', troca(PARSER, 'new RegExp(String.raw`${FIM_DE_FRASE_0312}${NARRADOR_1012}', 'new RegExp(String.raw`(^|\\s)${NARRADOR_1012}')],
  ['MB4 só maiúsculas (sem a flag i na cabeça)', troca(PARSER, "${DOIS_PONTOS_DE_PAPEL_0812}`, 'iu')", "${DOIS_PONTOS_DE_PAPEL_0812}`, 'u')")],
  ['MB5 qualquer palavra vira rótulo ("Note:" some)', troca(PARSER, 'const NARRADOR_1012 = String.raw`(?:narrat(?:or|rice)|narrador(?:a)?|voice[\\s-]?over|v\\.o\\.|vo${NARRADOR_AMPLO_1112_RE})(?![\\p{L}\\p{N}])`' /* KINEO-NARRADOR-AMPLO-1112: reancorado, só o texto */, 'const NARRADOR_1012 = String.raw`\\p{L}+`')],
  ['MB7 sem VO/V.O. na lista', troca(PARSER, '|voice[\\s-]?over|v\\.o\\.|vo${NARRADOR_AMPLO_1112_RE})', '|voice[\\s-]?over${NARRADOR_AMPLO_1112_RE})' /* KINEO-NARRADOR-AMPLO-1112: reancorado, só o texto */)],
  ['MD1 chave da retomada desligada', troca(TETO, "export const RETOMADA_SEM_H3_1012: 'on' | 'off' = 'on'", "export const RETOMADA_SEM_H3_1012: 'on' | 'off' = 'off'")],
  ['MD2 destino do Gemini para todos os desvios', troca(TETO, "return motivo === 'retomada_do_robo' && retomadaDoGratisSemH3_1012(true, modo) ? KLING4_GRATIS_TETO_DESTINO_RETOMADA_1012 : KLING4_GRATIS_TETO_DESTINO", 'return KLING4_GRATIS_TETO_DESTINO_RETOMADA_1012')],
  ['MD3 servidor grava o destino antigo', troca(TETO_SERVER, 'destino: kling4TetoDestino(motivo),', 'destino: \'h3_max_turbo\',')],
  ['MD4 rota não devolve a candidatura à retomada', troca(ROTA, '; if (retomadaSemH3_1012) kling4TrialCandidate = true', '')],
  ['MD5 rota marca qualquer desvio como retomada', troca(ROTA, 'retomadaSemH3_1012 = kling4TrialCandidate && retomadaDoGratisSemH3_1012(kling4TetoEhRobo({ modoServico: isServiceJob, generationId }));', 'retomadaSemH3_1012 = kling4TrialCandidate;')],
  ['MD6 retomada reserva no razão do grátis', troca(ROTA, '        ...(retomadaSemH3_1012 ? { reserve: reservaDaPorta0212 } : {}),', '        ...({}),')],
  ['MD7 Kling 4 da retomada sem o teto da porta', troca(ROTA, "if (retomadaSemH3_1012 && !porta0212 && !(await reservarKling4DaPorta0212(cinematicAdmin, { userId: user.id, generationId, origem: 'nascimento' })).ok) throw new Kling4TrialRefusedError(0);", '')],
  ['MD8 envio da retomada volta ao H3', troca(ROTA, ': ehStandardMultiBloco0612 || usedModel === SEEDANCE_MODEL || retiredVideoModel(usedModel)\n', ': false\n')],
  ['MD9 a regra (a) cai (robô deixa de ser desviado do razão)', troca(TETO, "if (p.robo === true) return 'retomada_do_robo'", '')],
]
for (const [nome, mutar] of MUTANTES) {
  let morto
  try { morto = (await casos(mutar(FONTES))).some(([, ok]) => !ok) } catch (e) { morto = false; console.log(`  FAIL ${nome}: ${e.message}`) }
  console.log(`  ${morto ? 'ok  ' : 'FAIL'} ${nome} — ${morto ? 'morto' : 'VIVO'}`)
  if (!morto) falhas++
}
console.log(falhas ? `\n${falhas} FALHA(S)` : `\nTUDO OK (${real.length} casos, ${MUTANTES.length} mutantes mortos)`)
process.exit(falhas ? 1 : 0)
