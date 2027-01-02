// Current guard and live policy first. The dated receipt below exercises the retired 02/12 rules only.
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
//   H. etapa 2 [revisor independente 02/12]: (1) "Use my script as is" nunca é reescrito na porta; (2) a reserva H3 TARDIA da porta tem o reenvio de cena do
//      H3 direto (aba, recuperação, retomada e cron); (3) o teto do Kling 4 insere ANTES e conta DEPOIS (corrida simulada); (4) a queda usa o resultado do
//      teto na ligação de PRODUÇÃO, o teto de 24 h do grátis fica byte a byte e o selo do nascimento é puro e avaliado; (5) o envio ambíguo entra no selo.
//   I. etapa 3 [revisão independente 02/12 sobre a220f2b0c]: (1) slot nulo da reserva tardia da porta nunca é reenviado; (2) o cron não monta 1 de 3 da
//      porta (too_few = estorno do H3 direto); (3) o teto só passa quem vê a PRÓPRIA linha (leitura defasada desiste); (4) a virada do dia UTC usa o
//      created_at do banco.
//   J. etapa 4 [revisão independente 02/12 sobre c5bca69ac]: (1) a aba com 3 de 3 falhas da porta tardia vai ao finalizador (colide no mutex da
//      retomada); (2) ['h3-0', null, null] na porta = too_few e estorno: o piso conta os 3 slots na coleta do cron, no finalizador e na aba.
// Mutantes no fim: cada um precisa derrubar pelo menos uma asserção.
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import ts from 'typescript'
import { FILME_15S_SEM_H3_0212 as RECIBO, ARQUIVOS_FILME_15S_SEM_H3_0212, semFilme15sSemH30212, deltaFilme15sSemH30212Exato, semApresentacaoSelo15s0212 } from './test-support/desfaz-filme-15s-sem-h3-0212.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const nativeRequire = createRequire(import.meta.url)
const lf = (t) => String(t).replace(/\r\n/g, '\n')
// The 02/12 tests below intentionally require a third video provider, retired on 14/12.
// Run today's actual pre-debit, provider, aspect and duration guards FIRST. Any failure is fatal.
await import('./test-new-film-policy-1412.mjs')
const liveRoute = lf(readFileSync(join(root,'app/api/generate-video-cinematic/route.ts'), 'utf8'))
const guard = liveRoute.indexOf('if (porta0212 && !kling4Trial?.job) kling4Trial = null')
const submit = liveRoute.indexOf('const submittedScenes = kling4Trial?.job')
if (guard < 0 || submit <= guard || !liveRoute.slice(submit,submit+600).includes('ehStandardMultiBloco0612 || usedModel === SEEDANCE_MODEL || retiredVideoModel(usedModel)'))
  throw Error('Missing current no-job protection or legacy provider block')
// Exercise the actual two live decisions too. A Standard refusal must never
// send the scenes to a retired provider, even if a stale model is present.
const endGuard = liveRoute.indexOf('const papelMultiBloco0612 =',guard)
const endDispatch = liveRoute.indexOf('if (desfechoMultiBloco0612.desfechoEvento',submit)
if (endGuard <= guard || endGuard >= submit || endDispatch <= submit) throw Error('Live dispatch bounds missing')
const dispatchBody = liveRoute.slice(guard,endGuard) + '\n' + liveRoute.slice(submit,endDispatch)
const checkDispatch = async source => {
  const execute = new Function('input', 'return (async () => { const tempos2912 = { aceito() {} }; let { porta0212, kling4Trial, usedModel, SEEDANCE_MODEL, retiredVideoModel, despachoMultiBloco0612, ehStandardMultiBloco0612, submitAllScenes } = input;\n' + source + '\nreturn {kling4Trial,submittedScenes} })()')
  const calls = []
  const run = extra => execute({porta0212:true, kling4Trial:{job:null}, usedModel:'standard', SEEDANCE_MODEL:'standard',
    retiredVideoModel: m => m==='retired', despachoMultiBloco0612:null, ehStandardMultiBloco0612:false,
    submitAllScenes:async m=>{calls.push(m);return {ids:['direct'],models:[m]}},...extra})
  for(const opts of [{},{usedModel:'retired'},{usedModel:'other',ehStandardMultiBloco0612:true}]) {
    const r = await run(opts)
    if (r.kling4Trial!==null || calls.length || r.submittedScenes.ids.length || r.submittedScenes.models.length) return false
  }
  const ok = await run({kling4Trial:{job:{requestId:'approved',model:'approved-model'}}})
  const multi = await run({despachoMultiBloco0612:{ok:true,ids:['a','b'],models:['approved-model','approved-model']},ehStandardMultiBloco0612:true})
  if(calls.length || ok.submittedScenes.ids.join()!=='approved' || multi.submittedScenes.ids.join()!=='a,b') return false
  const direct=await run({porta0212:false,usedModel:'other'})
  return direct.submittedScenes.ids.join()==='direct' && calls.join()==='other'
}
if (!await checkDispatch(dispatchBody)) throw Error('Current submission behavior regressed')
for(const removed of [liveRoute.slice(guard,endGuard),'usedModel === SEEDANCE_MODEL','retiredVideoModel(usedModel)','ehStandardMultiBloco0612']) {
  if (await checkDispatch(dispatchBody.replace(removed,'false'))) throw Error('Live negative control survived: '+removed.slice(0,45))
}
console.log('Current 15 s policy passed. Starting 03/12 historical receipt and historical mutations only.')
const read = p => receiptFile(p)
const sha = (t) => createHash('sha256').update(t).digest('hex')
const proibido = (o) => () => { throw new Error(`proibido no guardião: ${o}`) }
const MOD = 'lib/cinematic/filme15sSemH30212.ts', SRV = 'lib/cinematic/filme15sSemH30212Server.ts', ASYNC = 'lib/cinematic/geminiNaEsteiraAsync2511.ts'
const ROUTE = 'app/api/generate-video-cinematic/route.ts', COMPOSE = 'app/api/compose/route.ts', GATE = 'lib/free15GateServer.ts'
const STATUS = 'app/api/cinematic-clip-status/route.ts', RECOVERY = 'lib/cinematic/sceneRecovery.ts', RETRY = 'app/api/retry-hollywood-scene/route.ts', CRON = 'app/api/cron/finish-stranded-renders/route.ts' // etapa 2
const NOVOS = [MOD, SRV]
// KINEO-GEMINI-15S-PUBLICO-0212 [revisão 03/12, achado 3] — as 4 linhas que o conserto trocou (2 na rota, 2 no cabeçalho do módulo): desfeitas EXATAMENTE (uma
// ocorrência cada) antes do recibo; edição a mais, parcial ou diferente continua reprovando nos hashes do recibo (R2/R3/R5).
const CONSERTO_0312 = [
  [ROUTE, "      desenhoInfantil: kidsPedidoAdmitido || desenhoInfantil.ativo /* KINEO-GEMINI-15S-PUBLICO-0212 [revisão 03/12, achado 3] — o template /kids-cartoon também fica fora da porta (só o preço mudou, não o motor) */, ensaioK4:", '      desenhoInfantil: kidsPedidoAdmitido, ensaioK4:'],
  [ROUTE, "e com o MESMO débito do filme padrão de 15 s (o `cost` acima não muda: 10 créditos desde 02/12). Chave 'off' = nada aqui.", "e com o MESMO débito de 9 créditos (o `cost` acima não muda). Chave 'off' = nada aqui."],
  [MOD, 'O débito é o do filme padrão de 15 s (creditCostForDuration: 10 créditos desde 02/12), no mesmo ensureCinematicDebit/debitVideoCredits.', 'O débito NÃO muda: os mesmos 9 créditos do mesmo ensureCinematicDebit/debitVideoCredits.'],
  [MOD, 'desenho infantil (pedido avulso/cron e template /kids-cartoon), refazer cena', 'desenho infantil, refazer cena'],
  // KINEO-PROMPT-LONGO-0312 [CEO 03/12, autorizado só para isto] — o trecho da rota da recusa por tamanho (scripts/test-prompt-longo-0312.mjs), desfeito EXATAMENTE;
  // edição fora dele continua reprovando nos hashes do recibo (R2/R3).
  [ROUTE, "    // KINEO-PROMPT-LONGO-0312 [CEO 03/12, afiliado 8a686106 em 02/12: 4 recusas mudas \"Prompt is too long.\" em 60 s] — o teto (12.000, o mesmo de\n    // CINEMATIC_DISPATCH_MAX_CHARS em lib/diretor/suggest) vale para o texto que o CLIENTE mandou (intake.text), não para o que NÓS colamos depois (o episódio\n    // anterior da série, até ~1.400 caracteres). A recusa diz o limite e o tamanho (reason/max_chars, como /api/generate-video-fast) e grava só números.\n    if (intake.text.length > 12000) {\n      void writeServerEvent({ name: 'cinematic_prompt_too_long', userId: user.id, path: '/api/generate-video-cinematic', metadata: { version: 'prompt_longo_0312', prompt_length: intake.text.length, dispatched_length: prompt.length, max_chars: 12000, script_mode: typeof body.script_mode === 'string' ? body.script_mode : null, engine: typeof body.engine === 'string' ? body.engine : null } }) // KINEO-PROMPT-LONGO-0312 — nunca o texto\n      return NextResponse.json({ error: `Your text is ${intake.text.length.toLocaleString('en-US')} characters, ${(intake.text.length - 12000).toLocaleString('en-US')} over the 12,000 limit for AI films. Trim it and try again. Nothing was charged.`, reason: 'prompt_too_long', max_chars: 12000, prompt_length: intake.text.length, charged: false }, { status: 400 }) // KINEO-PROMPT-LONGO-0312", "    if (prompt.length > 12000) {\n      return NextResponse.json({ error: 'Prompt is too long.' }, { status: 400 })"], // KINEO-PROMPT-LONGO-0312
  // KINEO-PLANO-DA-FALA-COM-FICHA-0312 [N1 03/12, nota 8] — o import e as 3 linhas da guarda com_ficha (:8741-8743), desfeitos EXATAMENTE como o conserto acima
  [ROUTE, 'KLING4_PLANO_DA_FALA_VERSAO, comFichaPeloCaminhoNovo, PLANO_DA_FALA_COM_FICHA_0312, PLANO_DA_FALA_COM_FICHA_0312_VERSAO, type PrazoDoA1A2', 'KLING4_PLANO_DA_FALA_VERSAO, type PrazoDoA1A2'],
  [ROUTE, "      const comFicha0312 = comFichaPeloCaminhoNovo(PLANO_DA_FALA_COM_FICHA_0312, typeof fichaSoOndeCita3011 !== 'undefined' && fichaSoOndeCita3011 === true) // KINEO-PLANO-DA-FALA-COM-FICHA-0312 — com a ficha só onde cita neste filme, a ficha não manda ao caminho de hoje\n", ''],
  [ROUTE, "      if (comFicha0312 && rastro1911 && kling4Prompts.some(cenaTemFicha)) rastro1911.versao = `${rastro1911.versao}+${PLANO_DA_FALA_COM_FICHA_0312_VERSAO}` // KINEO-PLANO-DA-FALA-COM-FICHA-0312 — o claim diz que o filme com ficha seguiu o caminho novo por esta chave\n", ''],
  [ROUTE, 'isDryRunAccount(user.email)) && !comFicha0312\n', 'isDryRunAccount(user.email))\n'],
  // KINEO-DESENHO-FICHA-ROTA-0312 [CEO 03/12, autorizado só para isto] — os trechos da rota da admissão da folha no desenho (scripts/test-desenho-ficha-rota-0312.mjs), desfeitos
  // EXATAMENTE (uma ocorrência cada, com a linha anterior como âncora quando é inserção); edição fora destes trechos continua reprovando nos hashes do recibo (R2/R3).
[ROUTE, "import { motorDoFilmeGratis2511 } from '@/lib/cinematic/chaveDoMotor2511' // KINEO-TOMADA-DO-MOTOR-2511 — o motor do filme grátis sem deploy\nimport { DESENHO_FICHA_ROTA_0312, DESENHO_FICHA_ROTA_0312_VERSAO, decidirDesenhoFicha0312 } from '@/lib/cinematic/desenhoFichaRota0312' // KINEO-DESENHO-FICHA-ROTA-0312", "import { motorDoFilmeGratis2511 } from '@/lib/cinematic/chaveDoMotor2511' // KINEO-TOMADA-DO-MOTOR-2511 — o motor do filme grátis sem deploy"], // desenho
  [ROUTE, "import { REFERENCIA_UNICA_2411, admitirReferenciaUnica2411, admitirReferenciaComDesenho0312 /* KINEO-DESENHO-FICHA-ROTA-0312 */, relatoReferenciaUnica, relatoClienteSemReferencia2411, entradaDoJuiz2411, type ReferenciaUnica2411, type MotivoClienteSemReferencia2411 } from '@/lib/cinematic/referenciaUnica2411' // KINEO-REFERENCIA-UNICA-2411 · KINEO-REFERENCIA-UNICA-HUMANO-2411", "import { REFERENCIA_UNICA_2411, admitirReferenciaUnica2411, relatoReferenciaUnica, relatoClienteSemReferencia2411, entradaDoJuiz2411, type ReferenciaUnica2411, type MotivoClienteSemReferencia2411 } from '@/lib/cinematic/referenciaUnica2411' // KINEO-REFERENCIA-UNICA-2411 · KINEO-REFERENCIA-UNICA-HUMANO-2411"], // desenho
  [ROUTE, "    const elencoDaFolha1311 = elencoSemFichaCortada(elencoDoAjuste, fichaCortada1311) // KINEO-FICHA-POR-PLANO-2011 [rv21] — quem teve a ficha cortada não ganha folha (nada cortado = o elenco de sempre)\n    // KINEO-DESENHO-FICHA-ROTA-0312 [CEO 03/12] — 1 protagonista e filme estilizado (ou protagonista não humano): o juiz da folha, a folha devolvida à admissão e a régua do\n    // desenho na admissão. 'off' = nada (a main byte a byte); 'internal' = só a casa exata (casaExata0212, o mesmo critério da porta dos 15 s); cliente = o de hoje.\n    const desenhoFicha0312 = decidirDesenhoFicha0312({ modo: DESENHO_FICHA_ROTA_0312, casaExata: casaExata0212, estilizado: isStylizedLook(styleAnchor) || desenhoInfantil.ativo, elenco: elencoDaFolha1311 }) // KINEO-DESENHO-FICHA-ROTA-0312", "    const elencoDaFolha1311 = elencoSemFichaCortada(elencoDoAjuste, fichaCortada1311) // KINEO-FICHA-POR-PLANO-2011 [rv21] — quem teve a ficha cortada não ganha folha (nada cortado = o elenco de sempre)"], // desenho
  [ROUTE, "      if (juizDaFolhaLigado(JUIZ_DA_FOLHA_2411, user.email) && kling4TrialCandidate && !qualidadeHerdada && !ensaioPersonagemFixo /* [revisora, v3] o ensaio do personagem fixo fica como hoje */ && folhaDe.size > 0\n        || (typeof desenhoFicha0312 !== 'undefined' && desenhoFicha0312.juiz && kling4TrialCandidate && !qualidadeHerdada && !ensaioPersonagemFixo && folhaDe.size > 0) /* KINEO-DESENHO-FICHA-ROTA-0312 — o desenho de 1 protagonista com a chave: a mesma leitura e a mesma folha nova (as fatias que os guardiões executam não têm a decisão no escopo) */) {", "      if (juizDaFolhaLigado(JUIZ_DA_FOLHA_2411, user.email) && kling4TrialCandidate && !qualidadeHerdada && !ensaioPersonagemFixo /* [revisora, v3] o ensaio do personagem fixo fica como hoje */ && folhaDe.size > 0) {"], // desenho
  [ROUTE, "        let filme2411: { estilizado: boolean; textoDoFilme?: string } | null = null // KINEO-DESENHO-FICHA-ROTA-0312 — o MESMO objeto que a chamada da main recebe, para a régua do desenho\n        let ru2411 = admitirReferenciaUnica2411(REFERENCIA_UNICA_2411, user.email, retratoSemFolhaReprovada2411(retratoDaReferencia2411(qualitySnapshot, folhasDaReferencia2411, folhaDaReferenciaLigada(FOLHA_DA_REFERENCIA_2411, user.email)), folhasReprovadas2411) /* KINEO-JUIZ-DA-FOLHA-2411 — nada reprovado = o mesmo retrato */ /* KINEO-FOLHA-DA-REFERENCIA-2411 — desligado = o mesmo retrato */, (filme2411 = { estilizado: isStylizedLook(styleAnchor) || desenhoInfantil.ativo, textoDoFilme: [typeof prompt === 'string' ? prompt : '', typeof pedidoDoCliente === 'string' ? pedidoDoCliente : ''].join('\\n') /* KINEO-DUAS-PESSOAS-CLIENTE-2511 (volta) — o roteiro e o pedido, lidos para menor e pessoa real na régua das duas pessoas */ }))\n        const desenho0312 = typeof desenhoFicha0312 !== 'undefined' ? desenhoFicha0312 : null // KINEO-DESENHO-FICHA-ROTA-0312 — as fatias que os guardiões executam não têm a decisão no escopo (= a main); o inicializador de ru2411 fica o da main, sozinho (captura.mjs da época o executa isolado)\n        if (desenho0312?.admissao && filme2411) ru2411 = // KINEO-DESENHO-FICHA-ROTA-0312 — o desenho de 1 protagonista com a chave: a régua do desenho e a folha do desenho de volta à admissão (a reprovada pelo juiz, não)\n          admitirReferenciaComDesenho0312(REFERENCIA_UNICA_2411, user.email, retratoSemFolhaReprovada2411(retratoDaReferencia2411(qualitySnapshot, folhasDaReferencia2411, desenho0312.folha || folhaDaReferenciaLigada(FOLHA_DA_REFERENCIA_2411, user.email)), folhasReprovadas2411), filme2411)", "        const ru2411 = admitirReferenciaUnica2411(REFERENCIA_UNICA_2411, user.email, retratoSemFolhaReprovada2411(retratoDaReferencia2411(qualitySnapshot, folhasDaReferencia2411, folhaDaReferenciaLigada(FOLHA_DA_REFERENCIA_2411, user.email)), folhasReprovadas2411) /* KINEO-JUIZ-DA-FOLHA-2411 — nada reprovado = o mesmo retrato */ /* KINEO-FOLHA-DA-REFERENCIA-2411 — desligado = o mesmo retrato */, { estilizado: isStylizedLook(styleAnchor) || desenhoInfantil.ativo, textoDoFilme: [typeof prompt === 'string' ? prompt : '', typeof pedidoDoCliente === 'string' ? pedidoDoCliente : ''].join('\\n') /* KINEO-DUAS-PESSOAS-CLIENTE-2511 (volta) — o roteiro e o pedido, lidos para menor e pessoa real na régua das duas pessoas */ })"], // desenho
  [ROUTE, "        else if (ru2411) kling4Timing.referenciaUnicaRecusa = ru2411.motivo\n        if (desenho0312?.admissao) console.log(`[cinematic] ${DESENHO_FICHA_ROTA_0312_VERSAO} gen=${generationId} ${ru2411 && 'referencia' in ru2411 ? `referencia=${ru2411.referencia.tipo}` : `motivo=${ru2411 && 'motivo' in ru2411 ? ru2411.motivo : 'nenhum'}`}`) // KINEO-DESENHO-FICHA-ROTA-0312 — só código, nunca texto do cliente", "        else if (ru2411) kling4Timing.referenciaUnicaRecusa = ru2411.motivo"], // desenho
]
const semConserto0312 = (t, f) => CONSERTO_0312.reduce((x, [arq, depois, antes]) => arq !== f || x.split(depois).length !== 2 ? x : x.replace(depois, () => antes), t)
const gitCache = new Map()
const git = args => {
  const key = JSON.stringify(args)
  if (!gitCache.has(key)) {
    try { gitCache.set(key,lf(execFileSync('git', args, { cwd: root, encoding:'utf8', maxBuffer:64<<20, stdio:['ignore','pipe','ignore'] }))) }
    catch { return null }
  }
  return gitCache.get(key)
}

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
  // KINEO-GEMINI-15S-PUBLICO-0212 [dono 02/12 23:22] — a chave virou 'public' de propósito (scripts/test-gemini-15s-publico-0212.mjs guarda a virada)
  await checa('A1 a chave é "public" (dono 02/12 23:22; nasceu "internal"), versão e nome público do Gemini', () => m.FILME_15S_SEM_H3_0212 === 'public' && m.FILME_15S_SEM_H3_0212_VERSAO === 'filme15_sem_h3_0212_v1' && m.FILME_15S_MOTOR_NOME_0212 === casaNome && typeof casaNome === 'string' && casaNome.length > 0)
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
  const rodaQueda = async (marcador, porta, producao = false) => { // etapa 2 [X4]: producao = sem deps.kling4DaPorta, o contador (falso) devolve { ok: porta }
    const log = []
    const A = loader(over, {
      '@/lib/cinematic/claim': claimMod(log),
      '@/lib/cinematic/geminiNaEsteira2511': { GEMINI_QUEDA_EVENTO: 'gemini_esteira_queda', GEMINI_QUEDA_ORFA_MS: 60000, EnvioDoKling4Incerto: class extends Error {}, cancelarGeminiNaFal: proibido('cancelar real'),
        decisaoDoGemini: () => ({ acao: 'queda', motivo: 'recusa', erro: 'x' }), pollGeminiTrialVideo: proibido('poll real'), submitKling4DaQueda: proibido('POST real') },
      '@/lib/kling4TrialFallback': { ensureKling4TrialFallback: proibido('reserva real') },
      '@/lib/cinematic/trialOmni0212': { ehModeloGeminiDoGratis: () => true },
      '@/lib/kling4TrialBudget': { gravarSeloDoFilmeGratis2511: async () => true },
      '@/lib/serverEvents': { writeServerEvent: async () => true },
      '@/lib/cinematic/filme15sSemH30212Server': { reservarKling4DaPorta0212: producao ? async (_db, a) => { log.push('contador:' + a.origem); return { ok: porta, usados: porta ? 3 : 10 } } : proibido('contador real') },
    })(ASYNC)
    const claim = { falRequestIds: ['g1'], authorizedCompletedUrls: [], falModels: ['google/gemini-omni-flash/v1.2/reference-to-video'],
      response: { kling4_trial: { version: 'kling4_trial_2810', engine_used: 'kling4', motor_do_clipe: 'gemini_omni_flash', original_request_id: 'g1', submitted_at: '2026-12-02T10:00:00.000Z', kling4_reserva: { model: 'kling/v4/reference-to-video', input: { prompt: 'p' } }, ...marcador } } }
    const r = await A.avancarGemini2511({ db: { from: proibido('banco') }, secret: 's', userId: '00000000-0000-4000-8000-000000000001', generationId: 'gen-1', claim, now: Date.parse('2026-12-02T10:30:00.000Z') }, {
      pollGemini: async () => ({ status: 'failed', erro: 'x' }), cancelGemini: async () => true, evento: (md) => log.push('evento:' + (md.sem_kling4 ?? (md.kling4_aceito ? 'kling4' : '-'))),
      submitKling: async (model) => { log.push('POST:' + model); return 'k1' },
      fallback: async (a) => { log.push('reserva_h3'); return { ok: true, pending: false, noAccepted: false, claim: a.claim } },
      ...(producao ? {} : { kling4DaPorta: async () => { log.push('teto?'); return porta } }),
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
  const banco = ({ outros = 0, comProprio = true, erro = false, insertErro = false, criado = '2026-12-02T10:00:00.000Z' } = {}) => { // etapa 3: a leitura traz os ids do dia
    const log = [], b = { log, idIns: null, idUpd: null, gte: null, lt: null, limite: null }
    b.rpc = proibido('rpc')
    b.from = (t) => { log.push('from:' + t); const q = { select: () => q, eq: () => q, gte: (k, v) => { b.gte = v; return q }, lt: (k, v) => { b.lt = v; return q }, order: () => q,
      limit: async (n) => { b.limite = n; return erro ? { error: { message: 'x' }, data: null } : { error: null, data: [...Array.from({ length: outros }, (_, k) => ({ id: 'o' + k })), ...(comProprio ? [{ id: b.idIns }] : [])].slice(0, n) } },
      insert: (row) => { log.push('insert:' + row.name); b.idIns = row.id; return { select: () => ({ single: async () => insertErro ? { error: { message: 'x' }, data: null } : { error: null, data: { created_at: criado } } }) } },
      update: (row) => { log.push('update:' + row.name); return { eq: async (k, v) => { if (k === 'id') b.idUpd = v; return { error: null } } } },
      upsert: async (row, o) => { log.push('upsert:' + row.name + ':' + o.onConflict + ':' + row.id); return { error: null } } }; return q }
    return b
  }
  let b1, b2, b3, b4, b5, b6
  await checa('D7 o contador do Kling 4 (etapas 2 e 3): INSERE film15_kling4_0212 ANTES e lê os ids do dia DEPOIS (limite teto+1); passa só com a própria linha e no máximo o teto; senão renomeia para o devolvido', async () => {
    const R = (b, o = 'nascimento') => S.reservarKling4DaPorta0212(b, { userId: 'u', generationId: 'g', origem: o })
    const r1 = await R(b1 = banco({ outros: 9 })), r2 = await R(b2 = banco({ outros: 10 })), r3 = await R(b3 = banco({ erro: true }), 'queda_do_gemini')
    const r4 = await R(b4 = banco({ insertErro: true })), r5 = await R(b5 = banco({ outros: 0, comProprio: false })), r6 = await R(b6 = banco({ criado: null }))
    const des = 'from:events,insert:film15_kling4_0212,from:events,from:events,update:film15_kling4_0212_devolvido'
    return r1.ok && r1.usados === 9 && b1.log.join() === 'from:events,insert:film15_kling4_0212,from:events' && b1.limite === 11 &&
      !r2.ok && b2.log.join() === des && b2.idUpd === b2.idIns && !!b2.idIns && !r3.ok && b3.log.join() === des &&
      !r4.ok && b4.log.join() === 'from:events,insert:film15_kling4_0212' && !r5.ok && b5.log.join() === des &&
      !r6.ok && b6.log.join() === 'from:events,insert:film15_kling4_0212,from:events,update:film15_kling4_0212_devolvido' && b6.gte === null &&
      m.FILME_15S_KLING4_DEVOLVIDO_0212 === 'film15_kling4_0212_devolvido'
  })

  // E. débito e portas fora do escopo
  const baseRoute = RECIBO.base ? git(['show', `${RECIBO.base}:${ROUTE}`]) : null
  const linhasDe = (t, re) => t.split('\n').filter((l) => re.test(l)).join('\n')
  const DEBITO = /debitVideoCredits|ensureCinematicDebit|creditCost|const cost\b|let cost\b|cost = |engineCost|kling4PaidPricing|checkoutPricing/
  await checa('E1 o débito de 9 créditos: toda linha de débito/custo/preço da rota é byte a byte a da base', () => typeof baseRoute === 'string' && linhasDe(route, DEBITO) === linhasDe(baseRoute, DEBITO))
  const FORA = /kling4GratisPassaNaTrava|kling4GratisDentroDoTeto|reserveKling4Trial\(|kidsPedidoAdmitido =|k4GratisEnsaio =|estrelaAtiva =|kling4PaidPricing|KLING4_PAID|freeWeeklyAdmitted =|regionFreeFilmAdmitted =|kling4TrialEligible\(/
  await checa('E2 portas fora do escopo (trava antifraude, teto 24 h com o pago assinado [X6], razão do grátis, Kling 4 pago, desenho, ensaio, estrela, semanal, região): linhas byte a byte', () => {
    if (typeof baseRoute !== 'string') return false
    const hoje = route.split('\n').filter((l) => FORA.test(l) && !l.includes('KINEO-FILME-15S-SEM-H3-0212')).join('\n')
    const antes = baseRoute.split('\n').filter((l) => FORA.test(l)).join('\n')
    return hoje.length > 0 && hoje === antes.split('\n').map((l) => l.includes('reserve: () => reserveKling4Trial(') ? null : l).filter((x) => x !== null).join('\n')
  })
  await checa('E3 a entrega de 03/12 e as edições do seu escopo só tocam os 9 arquivos e os 2 novos', () => {
    const AREAS = ['app', 'lib', 'components', 'supabase', 'public', 'middleware.ts']
    const etapa1 = git(['show', '--name-only', '--format=', 'a7090a24a', '--', ...AREAS]) // etapa 1 (já na main; a mensagem não traz a marca)
    const etapas = git(['log', '--name-only', '--format=', '--grep=^KINEO-FILME-15S-SEM-H3-0212', RECIBO.base + '..HEAD', '--', ...AREAS])
    const disco = git(['diff', '--name-only', 'HEAD', '--', ...AREAS]), novos = git(['ls-files', '--others', '--exclude-standard', '--', 'app', 'lib', 'components', 'supabase'])
    if ([etapa1, etapas, disco, novos].some((x) => x === null)) return false
    // O recibo é histórico. Um diff independente, por exemplo da ficha do
    // personagem, não pertence à entrega. Ao editar qualquer arquivo dela,
    // confira todo o lote local, inclusive os arquivos ainda não rastreados.
    const locais = [disco, novos].join('\n').split('\n').map(x => x.trim()).filter(Boolean)
    const esperados = [...ARQUIVOS_FILME_15S_SEM_H3_0212, ...NOVOS].sort()
    const historico = [...new Set((etapa1 + '\n' + etapas).split('\n').map(x => x.trim()).filter(Boolean))].sort()
    // A rota também monta as imagens. Uma mudança só de cinema não é
    // parte do recibo de cobrança. Examine as linhas retiradas e as novas.
    const delta = git(['diff', '-U2', 'HEAD', '--', ROUTE])
    if (delta === null) return false
    const politica = linha => DEBITO.test(linha) || FORA.test(linha) ||
      /0212|semH3|[Cc]redit|[Rr]efund|[Dd]ebit|\b[Rr]eserv|submitAllScenes|usedModel|retiredVideoModel|[Pp]ricing/.test(linha)
    // A escolha do motor e o recibo de entrega também passam pela rota e pela consulta.
    // Para separar essa edição, conferir todos os trechos dos dois arquivos compartilhados.
    const entrega = 'app/api/compose/status/[renderId]/route.ts'
    const motor = new Set([ROUTE, ASYNC, entrega, ...['motorPadrao0201','filaMotor0201','registroMotor0201','recusaDoMotor2812'].map(n => 'lib/cinematic/'+n+'.ts')])
    const trechoMotor = diff => {
      const blocos = diff?.split(/^@@ .*@@.*$/m).slice(1)
      return !!blocos?.length && blocos.every(t => {
        const linhas = t.split('\n').filter(l => /^[+-]/.test(l))
        if (linhas.length === 2 && /^\+\s+await evento\(/.test(linhas[1]) &&
            linhas[1].slice(1).replace('await evento(', 'evento(') === linhas[0].slice(1)) return true
        return linhas.some(l => /^\+.*(?:escolha0201|envio0201|registroMotor0201)/.test(l)) && !linhas.some(politica)
      })
    }
    const mesmoEscopo = (lote, diff) => {
      if (!lote.some(f => esperados.includes(f)) || lote.every(f => esperados.includes(f))) return true
      if (lote.every(f => motor.has(f)) && trechoMotor(diff) &&
          [ASYNC, entrega].every(f => !lote.includes(f) || trechoMotor(git(['diff','-U0','HEAD','--',':(literal)'+f])))) return true
      const trechos = diff.split(/^@@ .*@@.*$/m).slice(1)
      const linhas = trechos.flatMap(t => t.split('\n').filter(l => /^[+-]/.test(l)))
      const soImagem = trechos.every(t => /[Ff]oto|[Ss]till|[Ii]magem|[Cc]ena|[Pp]rompt|[Bb]ichos/.test(t))
      return lote.includes(ROUTE) && lote.every(f => f === ROUTE || (f.startsWith('lib/cinematic/') && !esperados.includes(f))) &&
        soImagem && linhas.length > 0 && !linhas.some(politica)
    }
    const escolha = '@@ -1 +1 @@\n+escolha0201()'
    return JSON.stringify(historico) === JSON.stringify(esperados) && mesmoEscopo(locais, delta) &&
      trechoMotor(escolha) && !trechoMotor(escolha+'\n-debitVideoCredits()') &&
      !trechoMotor(escolha+'\n@@ -8 +8 @@\n+outraMudanca()') && !mesmoEscopo([ROUTE, MOD, entrega], escolha) &&
      !mesmoEscopo([ROUTE, 'lib/checkoutPricing.ts'], '@@ -1 +1 @@\n+foto()') && !mesmoEscopo([MOD, 'components/Extra.tsx'], '@@ -1 +1 @@\n+foto()') &&
      mesmoEscopo([ROUTE, 'lib/cinematic/extra.ts'], '@@ -1 +1 @@\n+foto()') &&
      !mesmoEscopo([ROUTE, 'lib/cinematic/extra.ts'], '@@ -1 +1 @@\n-credito = await debitVideoCredits()\n+foto()')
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

  // ═══ H. etapa 2 [KINEO-FILME-15S-SEM-H3-0212 etapa 2, revisor independente 02/12] ═══════════════════════════════════════════════════════════
  // H1 (item 1) o trecho REAL de medirFalaDoKling4Trial, avaliado: porta + verbatim com fala longa = NENHUMA reescrita (o texto inteiro vai à reserva H3)
  const iMed = route.indexOf('    const medirFalaDoKling4Trial = async ('), jMed = route.indexOf('\n    let kling4Posts = 0', iMed)
  const jsMed = iMed > 0 && jMed > iMed ? ts.transpileModule(route.slice(iMed, jMed), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText : ''
  const DEPS_MED = ['velocidadeFixada1911', 'medirFalaK4Crua', 'falaCurtaSemEscala', 'encaixarFalaNoKling4', 'kling4Timing', 'writeServerEvent', 'ENCAIXE_FALHOU_EVENTO', 'user', 'generationId', 'reguaDoFechoLigada', 'K4_REGUA_DO_FECHO_1911', 'isDryRunAccount', 'kling4Encaixe', 'scenes', 'verbatim', 'parsedScript', 'porta0212', 'console']
  const medir = async (porta0212, verbatim) => {
    const log = [], scenes = [{ voiceover: 'a b c' }, { voiceover: 'd e f' }, { voiceover: 'g h i' }], parsedScript = { narration: 'a b c d e f g h i' }, kling4Timing = { voiceovers: ['a b c', 'd e f', 'g h i'] }
    const v = { velocidadeFixada1911: false, medirFalaK4Crua: async () => ({ seconds: 19, cabe: false, reason: 'narration_over_kling4_15s', maxSeconds: 15.5 }), falaCurtaSemEscala: (f) => f,
      encaixarFalaNoKling4: async () => { log.push('encaixe'); return { falas: ['a', 'd', 'g'], fala: { seconds: 14, cabe: true, reason: null }, rastro: { de: { palavras: 9, segundos: 19 }, para: { palavras: 3, segundos: 14 } } } },
      kling4Timing, writeServerEvent: async () => true, ENCAIXE_FALHOU_EVENTO: 'x', user: { id: 'u', email: 'e' }, generationId: 'g', reguaDoFechoLigada: () => false, K4_REGUA_DO_FECHO_1911: 'off', isDryRunAccount: () => false,
      kling4Encaixe: { r: null }, scenes, verbatim, parsedScript, porta0212, console: { log: () => {}, warn: () => {} } }
    const f = new Function(...DEPS_MED, jsMed + '\nreturn medirFalaDoKling4Trial')(...DEPS_MED.map((k) => v[k]))
    const fala = await f({ voiceoverScript: parsedScript.narration, language: 'en' })
    return { log: log.join(), cabe: fala.cabe, narracao: parsedScript.narration, falas: scenes.map((x) => x.voiceover).join('|') }
  }
  await checa('H1 verbatim na porta: fala longa NÃO passa pelo encaixe (narração e falas inteiras, cabe=false → a reserva H3); o grátis e o não-verbatim encaixam como antes', async () => {
    const porta = await medir('pago', true), gratis = await medir(null, true), naoVerb = await medir('pago', false)
    return jsMed.length > 0 && porta.log === '' && porta.cabe === false && porta.narracao === 'a b c d e f g h i' && porta.falas === 'a b c|d e f|g h i' &&
      gratis.log === 'encaixe' && gratis.narracao === 'a d g' && naoVerb.log === 'encaixe' && naoVerb.falas === 'a|d|g'
  })
  await checa('H1b a fala que não cabe vai à reserva sem o marcador (o ramo de antes: kling4Fala.cabe falso → fallback → kling4Trial = null → submitAllScenes)', () =>
    route.includes("    } else if (kling4TrialCandidate) {\n      kling4Trial = { engineUsed: 'seedance15_fallback', costUsd: 0, reason: kling4Fala && !kling4Fala.cabe ? kling4Fala.reason : 'fallback_plan_unavailable' }"))

  // H2 (item 2) a reserva H3 tardia da porta = um H3 direto para o reenvio de cena
  const tardia = { porta_0212: 'pago', version: 'kling4_trial_2810', engine_used: 'seedance15_fallback', fallback_finalized: true, original_request_id: 'k1' }
  const gratisTardia = { version: 'kling4_trial_2810', engine_used: 'seedance15_fallback', fallback_finalized: true, original_request_id: 'k1' }
  await checa('H2a reservaTardiaDaPorta0212: só a porta, só a reserva H3 finalizada; o grátis, o Kling 4/Gemini em curso e o lixo = false', () =>
    m.reservaTardiaDaPorta0212({ kling4_trial: tardia }) && !m.reservaTardiaDaPorta0212({ kling4_trial: gratisTardia }) && !m.reservaTardiaDaPorta0212({ kling4_trial: { ...tardia, engine_used: 'kling4' } }) &&
    !m.reservaTardiaDaPorta0212({ kling4_trial: { ...tardia, fallback_finalized: false } }) && !m.reservaTardiaDaPorta0212(null) && !m.reservaTardiaDaPorta0212([]) && !m.reservaTardiaDaPorta0212({}))
  const linhaCond = (txt, ini) => { const l = txt.split('\n').find((x) => x.trimStart().startsWith(ini)) ?? ''; return l.trim().replace(/^if \(/, '').replace(/\) \{( \/\/.*)?$/, '').replace(/\) return refused\(\)$/, '') }
  const avalia = (expr, nomes, vals) => { const js = ts.transpileModule('export const f = (' + nomes.join(', ') + ') => (' + expr + ')', { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText; const mod = { exports: {} }; new Function('module', 'exports', js)(mod, mod.exports); return mod.exports.f(...vals) }
  const condStatus = linhaCond(src(STATUS), 'if (recoveryFailures.length > 0 && !paidMarker')
  const status = (marker) => avalia(condStatus, ['recoveryFailures', 'paidMarker', 'durableClaim', 'reservaTardiaDaPorta0212'], [[{ index: 0 }], null, { response: marker ? { kling4_trial: marker } : {} }, m.reservaTardiaDaPorta0212])
  await checa('H2b a aba (trecho real, avaliado): H3 direto e a reserva tardia da porta reenviam; o grátis congelado não', () => condStatus.length > 0 && status(null) === true && status(tardia) === true && status(gratisTardia) === false)
  const condRetry = linhaCond(src(RETRY), 'if (kling4TrialReplacement(loaded.claim.response')
  const kTR = load('lib/kling4TrialClaim.ts').kling4TrialReplacement
  const resp = (marker) => ({ generationId: 'gen', duration: 15, quality: 'cinematic_ai', aspect: '9:16', kling4_trial: marker, fal_request_ids: ['a', 'b', 'c'], fal_models: ['minimax/h3-max-turbo/text-to-video', 'minimax/h3-max-turbo/text-to-video', 'minimax/h3-max-turbo/text-to-video'], scenes: ['x', 'y', 'z'] })
  const retry = (marker) => avalia(condRetry, ['kling4TrialReplacement', 'loaded', 'args', 'reservaTardiaDaPorta0212'], [kTR, { claim: { response: resp(marker) } }, { generationId: 'gen' }, m.reservaTardiaDaPorta0212])
  await checa('H2c a retomada da cena (trecho real, avaliado): recusa SÓ a reserva congelada do grátis; a da porta passa', () => condRetry.length > 0 && retry(gratisTardia) === true && retry(tardia) === false)
  const rodaRecovery = async (marker) => {
    // The recovery code samples now before loading the claim. Keep both on one clock.
    const now = Date.parse('2026-12-03T10:30:00.000Z')
    const log = []
    const R = loader(over, {
      '@/app/api/retry-hollywood-scene/route': { POST: proibido('retomada real') }, 'next/server': { NextRequest: class {} },
      './claim': { authorizeCinematicCompletedUrls: proibido('authorize'), authorizeCinematicTerminalFailures: proibido('terminal'), loadVerifiedCinematicClaim: async () => ({ ok: true, claim: { status: 'settled', startedAt: new Date(now - 60000).toISOString(), falRequestIds: ['a', 'b', 'c'], response: { kling4_trial: marker } } }) },
      './sceneRetry': { readVerifiedSceneRetryHold: async () => { log.push('passou_do_portao'); return { startedAt: new Date(now - 1000).toISOString() } } },
      './sceneRetryPolicy': { CENA_RETRY_EVENT: 'x', classificarFalhaDeCena: () => 'retentavel', executarRetentativas: proibido('exec') }, '@/lib/stuckScene': { HOLLYWOOD_SCENE_RETRIED_EVENT: 'y' }, '@/lib/sceneRetryBudget': { SCENE_RETRY_BUDGET_EVENT: 'z', sceneRetryBudgetId: () => 'id' },
    })(RECOVERY)
    const r = await R.recoverSceneFailures({ now, db: { from: proibido('banco') }, secret: 's', userId: 'u', generationId: 'gen', failures: [{ index: 1, requestId: 'b', model: 'm', http: 503 }], completed: [], via: 'cron' })
    return { log: log.join(), segurar: r.segurar }
  }
  await checa('H2d a recuperação (lib real, executada): a reserva tardia da porta passa do portão do grátis; o grátis congelado para nele', async () => {
    const a = await rodaRecovery(tardia), b = await rodaRecovery(gratisTardia)
    return a.log === 'passou_do_portao' && a.segurar === true && b.log === '' && b.segurar === false
  })
  const cron = src(CRON)
  const exprTardia = (cron.split('\n').find((l) => l.trimStart().startsWith('const portaTardia0212 = ')) ?? '').trim().replace(/^const portaTardia0212 = /, '').replace(/ \/\/.*$/, '')
  const condCron = linhaCond(cron, 'if (rastroDaColeta.falhas.length > 0 && (!frozenTrialFallback')
  const cronRetenta = (frozen, marker, pago) => { const portaTardia0212 = avalia(exprTardia, ['frozenTrialFallback', 'reservaTardiaDaPorta0212', 'trialAdvance', 'md'], [frozen, m.reservaTardiaDaPorta0212, { claim: { response: { kling4_trial: marker } } }, {}])
    return avalia(condCron, ['rastroDaColeta', 'frozenTrialFallback', 'portaTardia0212', 'paidAdvance'], [{ falhas: [{}] }, frozen, portaTardia0212, pago ? {} : null]) }
  await checa('H2e o cron (trechos reais, avaliados): a reserva tardia da porta reenvia como o H3 direto; o grátis congelado e o Kling 4 pago não; a coleta guarda o erro real só para a porta', () =>
    exprTardia.length > 0 && condCron.length > 0 && cronRetenta(false, null, false) === true && cronRetenta(true, tardia, false) === true && cronRetenta(true, gratisTardia, false) === false && cronRetenta(false, null, true) === false &&
    cron.includes('await collectFinishedClips(requestIds, models, claimAgeMin, rastroDaColeta, (frozenTrialFallback && !portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 2 */) || frozenPaidFallback, sourceClaim.claim.authorizedCompletedUrls, portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 4 */) // KINEO-RETENTAR-CENA-1410'))

  // H3 (item 3) a corrida: 40 pedidos simultâneos, com 7 já gravados, em ordens aleatórias; nunca passam mais que o teto
  const corrida = async (semente) => {
    let x = semente; const rnd = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648 }
    const linhas = Array.from({ length: 7 }, (_, k) => ({ id: 'old' + k, name: 'film15_kling4_0212' }))
    const pausa = () => new Promise((r) => setTimeout(r, Math.floor(rnd() * 4)))
    const db = { from: () => { const q = { _f: {}, select: () => q, eq: (k, v) => { q._f[k] = v; return q }, gte: () => q, lt: () => q, order: () => q, limit: async (n) => { await pausa(); return { error: null, data: linhas.filter((l) => l.name === q._f.name).map((l) => ({ id: l.id })).sort((a, b) => (a.id < b.id ? -1 : 1)).slice(0, n) } },
      insert: (row) => ({ select: () => ({ single: async () => { await pausa(); linhas.push({ ...row }); await pausa(); return { error: null, data: { created_at: '2026-12-02T10:00:00.000Z' } } } }) }),
      update: (row) => ({ eq: async (k, v) => { await pausa(); const l = linhas.find((y) => y.id === v); if (l) l.name = row.name; return { error: null } } }) }; return q } }
    const rs = await Promise.all(Array.from({ length: 40 }, (_, k) => S.reservarKling4DaPorta0212(db, { userId: 'u', generationId: 'g' + k, origem: 'nascimento' })))
    return rs.filter((r) => r.ok).length
  }
  await checa('H3 a corrida (lib real, 6 ordens aleatórias): com 7 gravados e teto 10, passam NO MÁXIMO 3 dos 40 simultâneos', async () => {
    for (const sem of [1, 7, 42, 99, 1234, 777]) { const n = await corrida(sem); if (n > 3) return false }
    return true
  })
  await checa('H3b kling4DaPortaProvou0212 (etapa 3): passa só com a própria linha e no máximo o teto; sem a própria (leitura defasada), teto+1 ou nulo = não', () =>
    m.kling4DaPortaProvou0212(['a'], 'a') && m.kling4DaPortaProvou0212([...'abcdefghi', 'p'], 'p') && !m.kling4DaPortaProvou0212([...'abcdefghij'], 'p') &&
    !m.kling4DaPortaProvou0212([...'abcdefghij', 'p'], 'p') && !m.kling4DaPortaProvou0212(null, 'p') && !m.kling4DaPortaProvou0212([], 'p') && !m.kling4DaPortaProvou0212(['', 'x'], ''))

  // H4 (item 4, X4) a queda pela ligação de PRODUÇÃO
  await checa('H4 a queda SEM a dependência injetada (a ligação de produção): teto recusado = nenhum POST do Kling 4; teto livre = um POST', async () => {
    const nao = await rodaQueda({ porta_0212: 'pago' }, false, true), sim = await rodaQueda({ porta_0212: 'pago' }, true, true)
    return JSON.stringify(nao.log) === JSON.stringify(['contador:queda_do_gemini', 'evento:teto_kling4_0212', 'sem_kling4:teto_kling4_0212', 'reserva_h3']) &&
      JSON.stringify(sim.log) === JSON.stringify(['contador:queda_do_gemini', 'POST:kling/v4/reference-to-video', 'evento:kling4', 'trocou:k1'])
  })

  // H5 (itens 4-X7 e 5) o selo do nascimento: puro e avaliado no trecho real da rota
  const cob = (o) => m.cobrancaDoNascimento0212({ reason: 'provider_submit_failed', fase: 'gemini', postsAntes: 0, postsDepois: 1, ...o })
  await checa('H5a cobrancaDoNascimento0212: só o envio que POSTOU e ficou ambíguo é "possivel" (recusa, erro antes do POST, sem POST = "nao")', () =>
    JSON.stringify(cob({})) === '{"gemini":"possivel","kling4":"nao"}' && JSON.stringify(cob({ fase: 'kling4', postsAntes: 1, postsDepois: 2 })) === '{"gemini":"nao","kling4":"possivel"}' &&
    JSON.stringify(cob({ reason: 'provider_refused' })) === '{"gemini":"nao","kling4":"nao"}' && JSON.stringify(cob({ reason: 'provider_not_submitted' })) === '{"gemini":"nao","kling4":"nao"}' &&
    JSON.stringify(cob({ postsDepois: 0 })) === '{"gemini":"nao","kling4":"nao"}' && JSON.stringify(cob({ fase: null })) === '{"gemini":"nao","kling4":"nao"}')
  const sn = (o) => m.seloDoNascimentoH3_0212({ generationId: 'g', porta: 'pago', segundosH3: 21, estourouTeto: false, motivo: 'provider_submit_failed', postsAntes: 1, cobranca: { gemini: 'nao', kling4: 'nao' }, ...o })
  await checa('H5b seloDoNascimentoH3_0212: engine_used h3_max_turbo; 21 s de H3 = 0,84; + Gemini possível = 2,0685; + Kling 4 possível = 3,195; teto = motivo teto_kling4_0212', () => {
    const a = sn({}), g = sn({ cobranca: { gemini: 'possivel', kling4: 'nao' } }), k = sn({ cobranca: { gemini: 'nao', kling4: 'possivel' } }), t = sn({ estourouTeto: true })
    return [a, g, k, t].every((x) => x.engine_used === 'h3_max_turbo' && x.modelo === null && x.seconds === 15 && x.cost_basis === 'assumed_per_second' && x.versao === 'filme15_sem_h3_0212_v1') &&
      a.cost_usd === 0.84 && a.gemini_cobrado === 'nao' && g.cost_usd === 2.0685 && g.gemini_cobrado === 'possivel' && k.cost_usd === 3.195 && k.kling4_cobrado === 'possivel' && t.motivo === 'teto_kling4_0212' && a.motivo === 'provider_submit_failed'
  })
  const iNas = route.indexOf('    if (porta0212 && kling4Trial && !kling4Trial.job) {'), jNas = route.indexOf('      kling4Trial = null\n    }\n', iNas)
  const jsNas = iNas > 0 && jNas > iNas ? ts.transpileModule(route.slice(iNas, jNas + '      kling4Trial = null\n    }\n'.length), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText : ''
  const nascimento = (fase, reason, postsAntes, posts) => {
    const gravados = []
    const DEPS = ['porta0212', 'kling4Trial', 'scenes', 'gravarSeloDoFilme15s0212', 'cinematicAdmin', 'user', 'generationId', 'teto0212', 'kling4Posts', 'envio0212', 'seloDoNascimentoH3_0212', 'cobrancaDoNascimento0212']
    const vals = ['pago', { engineUsed: 'seedance15_fallback', costUsd: 0, reason }, [{ clipSeconds: 6 }, { clipSeconds: 7 }, { clipSeconds: 8 }], (_db, a) => { gravados.push(a); return Promise.resolve(true) }, {}, { id: 'u' }, 'gen', { estourou: false }, posts, { fase, postsAntes }, m.seloDoNascimentoH3_0212, m.cobrancaDoNascimento0212]
    const fim = new Function(...DEPS, jsNas + '\nreturn kling4Trial')(...vals)
    return { fim, md: gravados[0]?.metadata }
  }
  await checa('H5c o nascimento (trecho real da rota, avaliado): grava o selo puro com engine_used h3_max_turbo, o Gemini ambíguo como "possivel" no custo, e some o marcador', () => {
    const amb = nascimento('gemini', 'provider_submit_failed', 0, 1), rec = nascimento('kling4', 'provider_refused', 1, 2)
    return jsNas.length > 0 && amb.fim === null && amb.md?.engine_used === 'h3_max_turbo' && amb.md.gemini_cobrado === 'possivel' && amb.md.cost_usd === 2.0685 && amb.md.generation_id === 'gen' &&
      rec.md?.gemini_cobrado === 'nao' && rec.md.kling4_cobrado === 'nao' && rec.md.cost_usd === 0.84
  })
  await checa('H5d o envio marca a fase ANTES de cada POST: Gemini antes do tentarGemini2511; Kling 4 depois do teto e antes do submitKling4TrialVideo', () => {
    const linha = route.split('\n').find((l) => l.includes('submit: async () => { await aplicarSujeitoNoKling4();')) ?? ''
    const g = linha.indexOf("Object.assign(envio0212, { fase: 'gemini', postsAntes: kling4Posts })"), tg = linha.indexOf('await tentarGemini2511()')
    const t = linha.indexOf('teto0212.estourou = true'), k = linha.indexOf("Object.assign(envio0212, { fase: 'kling4', postsAntes: kling4Posts })"), sk = linha.indexOf('return submitKling4TrialVideo(')
    return g > 0 && tg > g && t > tg && k > t && sk > k
  })
  // ═══ I. etapa 3 [KINEO-FILME-15S-SEM-H3-0212 etapa 3, revisão independente 02/12 sobre a220f2b0c] ════════════════════════════════════════
  // I1 (bloqueio 1) o slot nulo da reserva tardia da porta nunca é reenviado (a invariante de claim.ts), na rota que faz o POST; os outros 3 portões não o mandam
  await checa('I1a slotNuloDaPortaBarrado0212: porta + slot nulo = barrado; porta + id real, grátis + nulo, H3 direto + nulo = não', () =>
    m.slotNuloDaPortaBarrado0212({ kling4_trial: tardia }, null) && m.slotNuloDaPortaBarrado0212({ kling4_trial: { ...tardia, fallback_ambiguous: true } }, null) && m.slotNuloDaPortaBarrado0212({ kling4_trial: tardia }, undefined) &&
    !m.slotNuloDaPortaBarrado0212({ kling4_trial: tardia }, 'b') && !m.slotNuloDaPortaBarrado0212({ kling4_trial: gratisTardia }, null) && !m.slotNuloDaPortaBarrado0212({}, null))
  const retryTxt = src(RETRY)
  const linhaNulo = (retryTxt.split('\n').find((l) => l.trimStart().startsWith('if (slotNuloDaPortaBarrado0212(')) ?? '').replace(/ \/\/ KINEO-FILME-15S-SEM-H3-0212 etapa 3 .*$/, '')
  const condNulo = linhaCond(linhaNulo, 'if (slotNuloDaPortaBarrado0212(') // a linha real, sem o comentário do fim
  const nulo = (marker, old) => avalia(condNulo, ['slotNuloDaPortaBarrado0212', 'loaded', 'slot'], [m.slotNuloDaPortaBarrado0212, { claim: { response: resp(marker) } }, { index: 1, oldRequestId: old, model: 'minimax/h3-max-turbo/text-to-video' }])
  await checa('I1b a retomada (trecho real, avaliado): slot nulo AMBÍGUO da porta = recusa ANTES de qualquer gasto; slot com id da porta segue; a linha da etapa 2 continua', () => {
    const iNulo = retryTxt.indexOf('  if (slotNuloDaPortaBarrado0212(loaded.claim.response, slot.oldRequestId)) return refused()'), iEt2 = retryTxt.indexOf('/* KINEO-FILME-15S-SEM-H3-0212 etapa 2 */) return refused()')
    const iGasto = retryTxt.indexOf('const classic = CLASSIC.has(slot.model)', iNulo)
    return condNulo.length > 0 && nulo({ ...tardia, fallback_ambiguous: true }, null) === true && nulo(tardia, 'b') === false && nulo(gratisTardia, null) === false && iEt2 > 0 && iNulo > iEt2 && iGasto > iNulo
  })
  await checa('I1c os outros 3 portões não mandam slot nulo à retomada (âncoras exatas: a aba, a regra da recuperação e a coleta do cron)', () =>
    src(STATUS).includes("        if (!id) return Promise.resolve({ id: null, status: 'failed' as const, url: null })\n") &&
    src('lib/cinematic/sceneRetryPolicy.ts').includes('vistas.has(falha.index) || !falha.requestId || !falha.model) continue') &&
    src(CRON).includes('    const id = requestIds[i]\n    const model = models[i]\n    if (!id || !model) continue\n'))

  // I2 (bloqueio 2) o cron: too_few da porta = estorno do H3 direto (finalizeSceneFailure); o "1 cena enche os 15 s" fica só para o grátis
  const condUmaCena = linhaCond(cron, 'if (frozenTrialFallback && !portaTardia0212')
  const condEstorno = linhaCond(cron, 'if ((!frozenTrialFallback || portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 3')
  const umaCena = (frozen, porta) => avalia(condUmaCena, ['frozenTrialFallback', 'portaTardia0212', 'collected', 'rastroDaColeta'], [frozen, porta, { state: 'too_few' }, { prontas: [{}] }])
  const estorno = (frozen, porta, pago) => avalia(condEstorno, ['frozenTrialFallback', 'portaTardia0212', 'paidAdvance'], [frozen, porta, pago ? {} : null])
  await checa('I2 o cron (trechos reais, avaliados): porta com 1 de 3 prontas NÃO vira "ready" e vai ao estorno do H3 direto; o grátis segue montando 1 cena; o piso da morte por idade é o do H3 direto', () =>
    condUmaCena.length > 0 && condEstorno.length > 0 && umaCena(true, true) === false && umaCena(true, false) === true &&
    estorno(true, true, false) === true && estorno(true, false, false) === false && estorno(false, false, false) === true && estorno(false, false, true) === false &&
    cron.includes('        piso: frozenTrialFallback && !portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 3 */ ? 0 : undefined })'))

  // I3 (item 3) a leitura defasada do revisor: 10 linhas sem a própria = desiste (antes passava e furava para 11; 5 em paralelo, 15)
  await checa('I3 leitura defasada (10 linhas visíveis, a própria não): desiste e renomeia; 5 em paralelo assim = 0 passam', async () => {
    const bs = Array.from({ length: 5 }, () => banco({ outros: 10, comProprio: false }))
    const rs = await Promise.all(bs.map((b) => S.reservarKling4DaPorta0212(b, { userId: 'u', generationId: 'g', origem: 'nascimento' })))
    return rs.every((r) => !r.ok) && bs.every((b) => b.log.at(-1) === 'update:film15_kling4_0212_devolvido' && b.idUpd === b.idIns)
  })

  // I4 (item 4, o G5 do revisor) a virada do dia UTC: a janela é a do created_at do BANCO, não a do relógio do servidor
  await checa('I4 virada do dia: created_at do banco 23:59:59,9 do dia 2 e agoraMs 00:00:00,1 do dia 3 = lê [dia 2, dia 3)', async () => {
    const b = banco({ outros: 3, criado: '2026-12-02T23:59:59.900Z' })
    const r = await S.reservarKling4DaPorta0212(b, { userId: 'u', generationId: 'g', origem: 'nascimento', agoraMs: Date.parse('2026-12-03T00:00:00.100Z') })
    return r.ok && b.gte === '2026-12-02T00:00:00.000Z' && b.lt === '2026-12-03T00:00:00.000Z' && m.fimDoDiaUtc0212(Date.parse('2026-12-31T12:00:00Z')) === '2027-01-01T00:00:00.000Z'
  })
  // ═══ J. etapa 4 [KINEO-FILME-15S-SEM-H3-0212 etapa 4, revisão independente 02/12 sobre c5bca69ac, PEDIDO H 2.2 e 2.3] ═══════════════════════════════
  const FIN = 'lib/cinematic/sceneFailureFinalizer.ts', statusTxt = src(STATUS)
  const semComent = (t) => t.split('\n').map((l) => l.replace(/ \/\/ .*$/, '')).join('\n')
  const entre = (txt, ini, fim) => { const a = txt.indexOf(ini), b = a < 0 ? -1 : txt.indexOf(fim, a + ini.length); return a < 0 || b < 0 ? '' : semComent(txt.slice(a + ini.length, b)) }
  const dbFin = (colide, log) => ({ from: (t) => { const q = {
    insert: async () => { log.push('insert'); return colide ? { error: { code: '23505' } } : { error: null } },
    select: () => q, eq: () => q, is: () => q, delete: () => { log.push('delete'); return q }, update: () => { log.push('update'); return q },
    maybeSingle: async () => t === 'credit_debits' ? { data: null, error: null } : { error: null, data: { metadata: { status: 'pending', authority: 'mutex-da-retomada', credit_hold: false, scene_retry: { phase: 'submitting' } } } },
    then: (r) => r({ error: null }) }; return q } })
  const claimFin = (response, ids, urls) => ({ status: 'settled', falRequestIds: ids, falModels: ids.map(() => 'minimax/h3-max-turbo/text-to-video'), authorizedCompletedUrls: urls, response, resolutionReference: 'ref-9', quality: 'cinematic_ai', creditCost: 9 })
  const fin = async (claim, colide, args) => { // o finalizador REAL (lib/cinematic/sceneFailureFinalizer.ts) com o claim, o reembolso e a liberação falsos
    const log = []
    const F = loader(over, { '@/lib/credits/refund': { refundRenderCredits: async (ref) => { log.push('refund:' + ref); return 9 } },
      './claim': { loadVerifiedCinematicClaim: async () => ({ ok: true, claim }), cinematicJobsAreTerminal: () => true, releaseCinematicClaim: async (x) => { log.push('release:' + x.reason); return { ok: true } },
        authorizeCinematicCompletedUrls: proibido('authorize'), authorizeCinematicTerminalFailures: proibido('authorize') } })(FIN)
    const r = await F.finalizeSceneFailure({ db: dbFin(colide, log), secret: 's', userId: 'u', generationId: 'gen', ...args })
    return { r, log: log.join(',') }
  }
  const objDaAba = (texto) => (claim, colide) => { const log = [], o = avalia(texto, ['admin', 'secret', 'user', 'generationId', 'durableClaim'], [null, 's', { id: 'u' }, 'gen', claim]); return { ids: o.ids, models: o.models, allFailed: o.allFailed, ok: o.db === null && o.userId === 'u' && o.generationId === 'gen' } }

  // J1 (PEDIDO H 2.3) a aba com as 3 cenas falhadas na reserva tardia da porta: o caminho do H3 direto (finalizeSceneFailure, que colide no mutex)
  const linhaA = statusTxt.split('\n').find((l) => l.trimStart().startsWith('if (!paidMarker && (!durableClaim.response?.kling4_trial ||')) ?? ''
  const condA = linhaCond(linhaA, 'if (!paidMarker && (!durableClaim.response?.kling4_trial ||')
  const tudoFalhou = (resp, pago) => avalia(condA, ['paidMarker', 'durableClaim', 'reservaTardiaDaPorta0212'], [pago ? {} : null, { response: resp }, m.reservaTardiaDaPorta0212])
  const argsA = entre(statusTxt, linhaA + '\n        const finalized = await finalizeSceneFailure(', ')\n        return finalized.closed\n')
  await checa('J1 aba (trechos reais + finalizador real): 3 de 3 falhas da porta com o mutex da retomada preso = pending, sem estorno e sem liberar; sem mutex = estorna; grátis e pago fora; H3 direto igual', async () => {
    const o = objDaAba(argsA)(claimFin({ kling4_trial: tardia }, ['a', 'b', 'c'], [null, null, null]))
    const preso = await fin(claimFin({ kling4_trial: tardia }, ['a', 'b', 'c'], [null, null, null]), true, o)
    const livre = await fin(claimFin({ kling4_trial: tardia }, ['a', 'b', 'c'], [null, null, null]), false, o)
    return condA.length > 0 && argsA.length > 0 && o.ok && o.allFailed === true && tudoFalhou({ kling4_trial: tardia }, false) === true && tudoFalhou({ kling4_trial: gratisTardia }, false) === false &&
      tudoFalhou({}, false) === true && tudoFalhou({ kling4_trial: tardia }, true) === false &&
      preso.r.closed === false && preso.r.refunded === 0 && preso.log === 'insert' &&
      livre.r.closed === true && livre.log === 'insert,refund:ref-9,release:provider_all_failed_refunded,delete'
  })

  // J2 (PEDIDO H 2.2) o cron: ['h3-0', null, null] na porta = too_few (o piso conta os 3 slots); o grátis e o H3 direto seguem 'ready' com 1
  const ini2 = cron.indexOf('async function collectFinishedClips('), fim2 = cron.indexOf('\n}\n', ini2)
  const jsCol = ini2 < 0 || fim2 < 0 ? '' : ts.transpileModule('export ' + cron.slice(ini2, fim2 + 2), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const falFalso = { config: () => {}, queue: { status: async (_m, { requestId }) => ({ status: 'COMPLETED', request_id: requestId }), result: async (_m, { requestId }) => ({ data: { video: { url: 'https://v/' + requestId } } }) } }
  const colFn = () => { const mod = { exports: {} }; new Function('module', 'exports', 'fal', 'process', 'STALE_SCENE_MINUTES', 'console', jsCol)(mod, mod.exports, falFalso, { env: { FAL_KEY: 'k' } }, 120, { warn: () => {}, log: () => {} }); return mod.exports.collectFinishedClips }
  const linhaChamada = cron.split('\n').find((l) => l.trimStart().startsWith(': await collectFinishedClips(requestIds, models, claimAgeMin, rastroDaColeta,')) ?? ''
  const exprChamada = linhaChamada.trim().replace(/^: await /, '').replace(/ \/\/ KINEO-RETENTAR-CENA-1410$/, '')
  const chamada = async (frozen, porta) => avalia(exprChamada, ['collectFinishedClips', 'requestIds', 'models', 'claimAgeMin', 'rastroDaColeta', 'frozenTrialFallback', 'portaTardia0212', 'frozenPaidFallback', 'sourceClaim'],
    [colFn(), ['h3-0', null, null], ['m', 'm', 'm'], 0, { falhas: [], prontas: [], mortasPorIdade: [] }, frozen, porta, false, { claim: { authorizedCompletedUrls: ['https://v/h3-0', null, null] } }])
  await checa('J2 cron (coleta real + a chamada real): porta com ["h3-0", null, null] = too_few; grátis (porta nula) e H3 direto = "ready" com 1 clipe, como hoje', async () => {
    const p = await chamada(true, true), g = await chamada(true, false), h = await chamada(false, false)
    return jsCol.length > 0 && exprChamada.length > 0 && p.state === 'too_few' && p.done === 1 && g.state === 'ready' && g.clips.length === 1 && h.state === 'ready' && h.clips.length === 1
  })

  // J3 (PEDIDO H 2.2, o par) o finalizador real: porta com 1 de 3 e 2 nulos = estorno dos 9 e claim liberado; grátis e H3 direto = pending (como hoje)
  await checa('J3 finalizador real: porta ["h3-0", null, null] com 1 pronta = estorna (refund ref-9) e libera; grátis e H3 direto com o mesmo claim = pending, sem estorno', async () => {
    const ids = ['h3-0', null, null], urls = ['https://v/h3-0', null, null], args = { ids, models: ids.map(() => 'minimax/h3-max-turbo/text-to-video'), allFailed: false }
    const p = await fin(claimFin({ kling4_trial: tardia }, ids, urls), false, args), g = await fin(claimFin({ kling4_trial: gratisTardia }, ids, urls), false, args), h = await fin(claimFin({}, ids, urls), false, args)
    return p.r.closed === true && p.r.refunded === 9 && p.log === 'insert,refund:ref-9,release:provider_failed_refunded,delete' &&
      g.r.closed === false && g.log === 'insert,delete' && h.r.closed === false && h.log === 'insert,delete'
  })

  // J4 a aba com o mesmo caso: hoje monta 1 de 3 (5 s por 9 créditos); na porta com slot nulo vai ao finalizador (estorno, com o mutex)
  const linhaB = statusTxt.split('\n').find((l) => l.trimStart().startsWith('if (allDone && !paidMarker && failedCount < clips.length && portaComSlotNuloAbaixoDoPiso0212(')) ?? ''
  const condB = linhaCond(linhaB, 'if (allDone && !paidMarker && failedCount < clips.length && portaComSlotNuloAbaixoDoPiso0212(')
  const abaixo = (resp, ids, prontas, falhas = ids.length - prontas) => avalia(condB, ['allDone', 'paidMarker', 'failedCount', 'clips', 'portaComSlotNuloAbaixoDoPiso0212', 'durableClaim', 'completed'],
    [true, null, falhas, ids.map(() => ({})), m.portaComSlotNuloAbaixoDoPiso0212, { response: resp, falRequestIds: ids }, Array.from({ length: prontas }, () => ({}))])
  const argsB = entre(statusTxt, linhaB + '\n      const finalized = await finalizeSceneFailure(', ') // KINEO-FILME-15S-SEM-H3-0212 etapa 4\n      return finalized.closed')
  await checa('J4 aba (trechos reais + finalizador real): porta ["h3-0", null, null] = estorno pelo finalizador; sem slot nulo (paridade 2.4), 2 de 3, grátis e H3 direto = o caminho de hoje', async () => {
    const ids = ['h3-0', null, null], urls = ['https://v/h3-0', null, null], claim = claimFin({ kling4_trial: tardia }, ids, urls)
    const o = objDaAba(argsB)(claim), r = await fin(claim, false, o), preso = await fin(claim, true, o)
    return condB.length > 0 && argsB.length > 0 && o.ok && abaixo({ kling4_trial: tardia }, ids, 1) === true && abaixo({ kling4_trial: tardia }, ['a', 'b', 'c'], 1) === false &&
      abaixo({ kling4_trial: tardia }, ['a', 'b', null], 2) === false && abaixo({ kling4_trial: gratisTardia }, ids, 1) === false && abaixo({}, ids, 1) === false &&
      r.r.closed === true && r.r.refunded === 9 && preso.r.closed === false && preso.log === 'insert'
  })

  // KINEO-GEMINI-15S-PUBLICO-0212 [revisão 03/12, achado 3] — o desenho infantil de 15 s fica FORA da porta nos dois caminhos: pedido avulso/cron (kids_order) e template /kids-cartoon
  await checa('K1 a porta recebe o desenho infantil dos dois caminhos (kidsPedidoAdmitido || desenhoInfantil.ativo) e o módulo o tira da porta', () => {
    const i = route.indexOf('portaDoFilme15s0212({ ligado:'), j = route.indexOf('}) : null', i)
    const chamada = route.slice(i, j)
    return i > 0 && j > i && chamada.includes('desenhoInfantil: kidsPedidoAdmitido || desenhoInfantil.ativo /*') && route.indexOf('const desenhoInfantil = desenhoInfantilDoPedido(') > 0 && route.indexOf('const desenhoInfantil = desenhoInfantilDoPedido(') < i &&
      m.portaDoFilme15s0212({ ligado: true, filme15s: true, candidatoGratis: false, desenhoInfantil: true, ensaioK4: false, estrela: false, aspecto: '9:16', casaExata: true, pago: true, admitidoGratis: true, filmesAntes: 1, debitosAntes: 1, barradoNaTrava: false }) === null
  })
  await checa('K2 nenhum comentário da porta diz mais "9 créditos" (o filme padrão de 15 s custa 10)', () => !/9 créditos/.test(src(MOD)) && !/MESMO débito de 9 créditos/.test(route))
  await checa('G4 o marcador do claim leva porta_0212 só quando há porta (o "off" e o grátis: marcador de antes)', () =>
    route.includes("...(porta0212 ? { porta_0212: porta0212, porta_0212_versao: FILME_15S_SEM_H3_0212_VERSAO } : {}),"))
  return falhas
}

// ── R. o recibo de desfazer ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const falhasR = []
const checaR = (nome, ok) => { if (ok !== true) falhasR.push(nome) }
checaR('R1 o recibo nomeia o commit-base e cobre os 9 arquivos tocados (4 da etapa 1 + 4 da etapa 2 + o finalizador da etapa 4) + os 2 novos', /^[0-9a-f]{40}$/.test(RECIBO.base) &&
  JSON.stringify([...ARQUIVOS_FILME_15S_SEM_H3_0212].sort()) === JSON.stringify([ASYNC, COMPOSE, ROUTE, GATE, STATUS, RECOVERY, RETRY, CRON, 'lib/cinematic/sceneFailureFinalizer.ts'].sort()) && JSON.stringify(Object.keys(RECIBO.addedSources).sort()) === JSON.stringify([...NOVOS].sort()))
// Use the same historical tree for the old delivery checks, rollback proof and mutations.
// 210b2788c was the last re-anchoring of the exact receipt on 03/12, before subsequent format changes.
const receiptTree = '210b2788cac745dce0f67517c12de021d982828a'
const archived = new Map()
function receiptFile(f) {
  if (!archived.has(f)) {
    const src = git(['show', receiptTree + ':' + f])
    if (src == null) throw Error('Missing receipt file in Git: ' + f)
    archived.set(f, src)
  }
  return archived.get(f)
}
for (const f of ARQUIVOS_FILME_15S_SEM_H3_0212) {
  const antes = git(['show', `${RECIBO.base}:${f}`]), hoje = lf(semApresentacaoSelo15s0212(semConserto0312(receiptFile(f), f), f))
  checaR(`R2 ${f}: hashes batem (antes = base, depois = entrega de 03/12)`, typeof antes === 'string' && sha(antes) === RECIBO.scope[f].beforeSha256 && sha(hoje) === RECIBO.scope[f].afterSha256)
  checaR(`R3 ${f}: desfazer devolve EXATAMENTE a base ("off" = antes)`, typeof antes === 'string' && deltaFilme15sSemH30212Exato(hoje, antes, f) && lf(semFilme15sSemH30212(hoje, f)) === antes)
  checaR(`R4 ${f}: desfeito, não sobra marca; a base volta igual`, !semFilme15sSemH30212(hoje, f).includes('KINEO-FILME-15S-SEM-H3-0212') && typeof antes === 'string' && semFilme15sSemH30212(antes, f) === antes)
}
// KINEO-GEMINI-15S-PUBLICO-0212 — a única linha que a virada para 'public' trocou no módulo novo; desfeita EXATAMENTE (uma ocorrência), o hash do recibo volta.
const LINHA_PUBLICO_0212 = "export const FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = 'public' // KINEO-GEMINI-15S-PUBLICO-0212 [dono 02/12 23:22: \"eu quero colocar para os clientes o Gemini, não o H3\"] — era 'internal'"
const semPublico0212 = (t, f) => f !== MOD ? t : (t.split(LINHA_PUBLICO_0212).length === 2 ? t.replace(LINHA_PUBLICO_0212, () => "export const FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = 'internal'") : t)
for (const f of NOVOS) checaR(`R5 ${f}: arquivo novo com hash exato e ausente na base (o módulo: sem a virada para 'public')`, deltaFilme15sSemH30212Exato(semPublico0212(semConserto0312(receiptFile(f), f), f), git(['show', `${RECIBO.base}:${f}`]), f))
let estranho = false
try { semFilme15sSemH30212(semConserto0312(receiptFile(ROUTE), ROUTE) + '\n// KINEO-FILME-15S-SEM-H3-0212 edição a mais\n', ROUTE) } catch { estranho = true }
checaR('R6 edição a mais (fora do recibo) faz o desfazer reprovar', estranho)
{
  const rotaDoRecibo = semConserto0312(receiptFile(ROUTE), ROUTE)
  const rotaComSelo = "import { standardFilmRetirementOffer } from '@/lib/cinematic/standardFilmOffer0212'\n" +
    rotaDoRecibo.replace('engineRetired(body.engine)', 'standardFilmRetirementOffer(engineRetired(body.engine), duration, aspectRequested)')
  const mexeuNoSelo = rotaComSelo.replace(
    'engineRetired(body.engine), duration, aspectRequested)',
    "engineRetired(body.engine), 15, '9:16')",
  )
  checaR('R7a a apresentação legada pode ser retirada sem mudar a rota aprovada', semApresentacaoSelo15s0212(rotaComSelo, ROUTE) === rotaDoRecibo)
  checaR('R7 uma alteração na duração ou no formato da alternativa 410 não pode ser descartada pelo recibo',
    mexeuNoSelo !== rotaComSelo && semApresentacaoSelo15s0212(mexeuNoSelo, ROUTE) === mexeuNoSelo &&
    !deltaFilme15sSemH30212Exato(mexeuNoSelo, git(['show', `${RECIBO.base}:${ROUTE}`]), ROUTE))
}
checaR('R8 a camada do conserto de 03/12 acha cada linha EXATAMENTE uma vez (nada a mais, nada a menos)', CONSERTO_0312.every(([arq, depois]) => receiptFile(arq).split(depois).length === 2)) // KINEO-GEMINI-15S-PUBLICO-0212

// ── a rodada limpa + os mutantes ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const limpas = await bateria()
const troca = (p, de, para) => { const t = read(p); if (!t.includes(de)) throw new Error(`mutante sem âncora em ${p}: ${de.slice(0, 80)}`); return { [p]: t.replace(de, () => para) } }
const MUTANTES = [
  ['M1 "internal" liga para todos', troca(MOD, "(modo === 'internal' && casaExata)", "(modo === 'internal')")],
  ['K1m o template /kids-cartoon volta a entrar na porta (revisão 03/12, achado 3)', troca(ROUTE, 'desenhoInfantil: kidsPedidoAdmitido || desenhoInfantil.ativo /*', 'desenhoInfantil: kidsPedidoAdmitido /*')],
  ['K2m o comentário volta a dizer 9 créditos', troca(MOD, 'O débito é o do filme padrão de 15 s (creditCostForDuration: 10 créditos desde 02/12)', 'O débito NÃO muda: os mesmos 9 créditos')],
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
  ['M19 a chave volta a "internal" (KINEO-GEMINI-15S-PUBLICO-0212)', troca(MOD, "export const FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = 'public'", "export const FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = 'internal'")],
  ['M20 a trava antifraude muda', troca(ROUTE, 'if (kling4TrialCandidate) kling4TrialCandidate = await kling4GratisPassaNaTrava(', 'if (kling4TrialCandidate && false) kling4TrialCandidate = await kling4GratisPassaNaTrava(')],
  // etapa 2 (KINEO-FILME-15S-SEM-H3-0212 etapa 2): X4, X6 e X7 são os mutantes do revisor que sobreviviam
  ['X1 verbatim reescrito na porta (o encaixe volta)', troca(ROUTE, '      if (porta0212 && verbatim) return fala // KINEO-FILME-15S-SEM-H3-0212 etapa 2', '      if (false && verbatim) return fala // KINEO-FILME-15S-SEM-H3-0212 etapa 2')],
  ['X2a a aba não reenvia a reserva tardia', troca(STATUS, '|| reservaTardiaDaPorta0212(durableClaim.response) /*', '|| false /*')],
  ['X2b a recuperação barra a reserva tardia', troca(RECOVERY, '(claim.response?.kling4_trial && !reservaTardiaDaPorta0212(claim.response)', '(claim.response?.kling4_trial')],
  ['X2c a retomada recusa a reserva tardia', troca(RETRY, ' && !reservaTardiaDaPorta0212(loaded.claim.response) /*', ' /*')],
  ['X2d o cron não reenvia a reserva tardia', troca(CRON, '(!frozenTrialFallback || portaTardia0212 /*', '(!frozenTrialFallback /*')],
  ['X2e a reserva tardia vale para o grátis', troca(MOD, "typeof m.porta_0212 === 'string' && m.engine_used === 'seedance15_fallback'", "m.engine_used === 'seedance15_fallback'")],
  ['X2f o cron coleta a porta como congelada (perde o erro real)', troca(CRON, '(frozenTrialFallback && !portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 2 */) || frozenPaidFallback', 'frozenTrialFallback || frozenPaidFallback')],
  ['X3a o teto volta a contar ANTES de inserir', troca(SRV, "  const id = randomUUID()\n", "  const id = randomUUID(), antes0212 = await kling4DaPortaHoje0212(db, i.agoraMs)\n  if (!((antes0212 ?? 99) < (i.teto ?? FILME_15S_KLING4_TETO_DIA_0212))) return { ok: false, usados: antes0212 }\n")],
  ['X3b quem desiste não devolve a vaga', troca(SRV, "  try { await db.from('events').update({ name: FILME_15S_KLING4_DEVOLVIDO_0212,", "  try { if (Date.now() < 0) await db.from('events').update({ name: FILME_15S_KLING4_DEVOLVIDO_0212,")],
  ['X3c a leitura sem a própria linha passa (a defasada do revisor)', troca(MOD, 'proprioId.length > 0 && idsDoDia.includes(proprioId)', 'proprioId.length > 0')],
  ['X3d a leitura com o próprio passa um a mais', troca(MOD, 'Array.isArray(idsDoDia) && idsDoDia.length <= teto &&', 'Array.isArray(idsDoDia) && idsDoDia.length <= teto + 1 &&')],
  ['X4 a queda ignora o resultado do teto na ligação de produção', troca(ASYNC, '.then((r) => r.ok)))(args.generationId)', '.then(() => true)))(args.generationId)')],
  ['X6 o teto de 24 h do grátis com pago: true', troca(ROUTE, 'modoServico: isServiceJob, pago: isPaidUser })', 'modoServico: isServiceJob, pago: true })')],
  ['X7a o selo do nascimento grava engine_used errado (lib)', troca(MOD, "porta: i.porta, engine_used: 'h3_max_turbo', modelo: null, motivo: i.estourouTeto", "porta: i.porta, engine_used: 'kling4', modelo: null, motivo: i.estourouTeto")],
  ['X7b o selo do nascimento grava engine_used errado (rota)', troca(ROUTE, 'metadata: seloDoNascimentoH3_0212({ generationId, porta: porta0212,', "metadata: ((o) => ({ ...seloDoNascimentoH3_0212(o), engine_used: 'kling4' }))({ generationId, porta: porta0212,")],
  ['X5a o selo ignora a fase do Gemini ambíguo (rota)', troca(ROUTE, 'cobranca: cobrancaDoNascimento0212({ reason: kling4Trial.reason, fase: envio0212.fase,', 'cobranca: cobrancaDoNascimento0212({ reason: kling4Trial.reason, fase: null,')],
  ['X5b o custo não soma o Gemini possível', troca(MOD, "const gemini = i.cobranca.gemini === 'possivel' ? 15 * FILME_15S_USD_POR_S_0212.gemini : 0", 'const gemini = 0')],
  ['X5c a fase do Gemini não é marcada antes do envio', troca(ROUTE, "Object.assign(envio0212, { fase: 'gemini', postsAntes: kling4Posts }) /* KINEO-FILME-15S-SEM-H3-0212 etapa 2 */; ", '')],
  // etapa 3 (KINEO-FILME-15S-SEM-H3-0212 etapa 3): os bloqueios da revisão independente sobre a220f2b0c
  ['Y1a a retomada reenvia o slot nulo da porta', troca(RETRY, '  if (slotNuloDaPortaBarrado0212(loaded.claim.response, slot.oldRequestId)) return refused()', '  if (false && slotNuloDaPortaBarrado0212(loaded.claim.response, slot.oldRequestId)) return refused()')],
  ['Y1b o slot nulo só barra fora do ambíguo', troca(MOD, "return reservaTardiaDaPorta0212(response) && (oldRequestId === null ||", "return reservaTardiaDaPorta0212(response) && ((response as { kling4_trial?: { fallback_ambiguous?: unknown } }).kling4_trial?.fallback_ambiguous !== true) && (oldRequestId === null ||")],
  ['Y2a o cron monta 1 de 3 da porta', troca(CRON, 'if (frozenTrialFallback && !portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 3: a porta paga não monta 1 de 3 */ &&', 'if (frozenTrialFallback /* KINEO-FILME-15S-SEM-H3-0212 etapa 3: a porta paga não monta 1 de 3 */ &&')],
  ['Y2b o too_few da porta não vai ao estorno do H3 direto', troca(CRON, '(!frozenTrialFallback || portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 3: estorno do H3 direto */)', '(!frozenTrialFallback /* KINEO-FILME-15S-SEM-H3-0212 etapa 3: estorno do H3 direto */)')],
  ['Y2c o piso da morte por idade da porta é o do grátis', troca(CRON, 'piso: frozenTrialFallback && !portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 3 */ ? 0', 'piso: frozenTrialFallback /* KINEO-FILME-15S-SEM-H3-0212 etapa 3 */ ? 0')],
  ['Y3 a leitura defasada passa (só conta as linhas)', troca(SRV, '  if (ids && kling4DaPortaProvou0212(ids, id, teto)) return { ok: true, usados }', '  if (ids && ids.length <= teto) return { ok: true, usados }')],
  ['Y4a a virada do dia usa o relógio do servidor (o G5 do revisor)', troca(SRV, 'await idsDoDiaDaPorta0212(db, criadoMs, teto + 1)', 'await idsDoDiaDaPorta0212(db, i.agoraMs ?? criadoMs, teto + 1)')],
  ['Y4b a janela não fecha no fim do dia', troca(MOD, 'Date.parse(inicioDoDiaUtc0212(agoraMs)) + 86_400_000', 'Date.parse(inicioDoDiaUtc0212(agoraMs)) + 2 * 86_400_000')],
  ['Y4c sem created_at do banco lê o dia do servidor', troca(SRV, 'const ids = Number.isFinite(criadoMs) ? await idsDoDiaDaPorta0212(db, criadoMs, teto + 1) : null', 'const ids = await idsDoDiaDaPorta0212(db, Number.isFinite(criadoMs) ? criadoMs : (i.agoraMs ?? Date.now()), teto + 1)')],
  // etapa 4 (KINEO-FILME-15S-SEM-H3-0212 etapa 4): PEDIDO H 2.2 e 2.3
  ['Z1 a aba estorna a porta sem o mutex (a linha 397 de antes)', troca(STATUS, " || reservaTardiaDaPorta0212(durableClaim.response) /* KINEO-FILME-15S-SEM-H3-0212 etapa 4: a porta tardia colide no mutex como o H3 direto */))", '))')],
  ['Z2a a coleta do cron conta só os enviados na porta', troca(CRON, '(pisoDaPorta0212 ? requestIds.length : submitted)', '(submitted)')],
  ['Z2b a chamada do cron não passa a porta à coleta', troca(CRON, ', portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 4 */) // KINEO-RETENTAR-CENA-1410', ') // KINEO-RETENTAR-CENA-1410')],
  ['Z2c o finalizador conta só os enviados (sem o par do cron)', troca('lib/cinematic/sceneFailureFinalizer.ts', 'slotsDoPisoDaPorta0212(claim.response, a.ids, a.ids.filter', 'slotsDoPisoDaPorta0212(null, a.ids, a.ids.filter')],
  ['Z2d o piso da porta volta a contar só os enviados (módulo)', troca(MOD, 'return reservaTardiaDaPorta0212(response) ? ids.length : enviados', 'return enviados')],
  ['Z3a a aba barra a porta sem slot nulo (mexe na paridade 2.4)', troca(MOD, 'reservaTardiaDaPorta0212(response) && ids.some((id) => !id) && prontas', 'reservaTardiaDaPorta0212(response) && prontas')],
  ['Z3b a aba chama o finalizador como "tudo falhou" (nunca estorna 1 de 3)', troca(STATUS, 'ids: durableClaim.falRequestIds, models: durableClaim.falModels, allFailed: false }) // KINEO-FILME-15S-SEM-H3-0212 etapa 4', 'ids: durableClaim.falRequestIds, models: durableClaim.falModels, allFailed: true }) // KINEO-FILME-15S-SEM-H3-0212 etapa 4')],
]
const vivos = []
for (const [nome, over] of MUTANTES) { const f = await bateria(over); if (f.length === 0) vivos.push(nome) }

const total = limpas.length + falhasR.length
for (const f of [...limpas, ...falhasR]) console.error('VERMELHO:', f)
for (const v of vivos) console.error('MUTANTE VIVO:', v)
console.log(`histórico 03/12 · filme-15s-sem-h3-0212: ${total === 0 ? 'verde' : total + ' vermelhos'} · mutantes mortos ${MUTANTES.length - vivos.length}/${MUTANTES.length}`)
process.exit(total === 0 && vivos.length === 0 ? 0 : 1)
