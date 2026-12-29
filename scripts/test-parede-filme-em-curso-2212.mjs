// PAREDE-2212 — com um filme em andamento no servidor, a volta ao Studio não abre os planos. Executa o trecho real da tela.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
const ler = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const js = (s) => ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText
const regra = {}
runInNewContext(js(ler('lib/growth/firstFilmReadyGate1012.ts')), { exports: regra })
const AGORA = 1_800_000_000_000
const vivo = (min) => ({ state: 'rendering', startedAtMs: AGORA - min * 60_000 })
for (const [probe, esperado] of [[vivo(2), true], [vivo(29), true], [vivo(30), false], [null, false], [{ state: 'completed', completedAtMs: AGORA }, false], [{ state: 'rendering' }, false], [{ state: 'rendering', startedAtMs: NaN }, false]]) {
  assert.equal(regra.filmeEmCursoSeguraParede(probe, AGORA), esperado, JSON.stringify(probe))
}
const tela = ler('app/(dashboard)/generate/GenerateClient.tsx')
const ini = tela.indexOf('      if (paredePerguntaRef.current?.chave !== key) {')
const fim = tela.indexOf('      openOutOfCreditsModal()\n      return', ini)
assert.ok(ini > 0 && fim > ini, 'trecho da parede encontrado')
assert.ok(tela.lastIndexOf('if (credits !== null && outOfCredits()) {', ini) > tela.lastIndexOf('setAutoanalyzeSaldo(null)', ini), 'só roda sem saldo')
const trecho = js('function passo(key) {\n' + tela.slice(ini, fim) + '      openOutOfCreditsModal()\n      return\n}')
const encerra = tela.match(/ {4}if \(paredePerguntaRef\.current\) \{.*\n/)?.[0] ?? ''
assert.ok(tela.indexOf(encerra) > tela.indexOf('  function openOutOfCreditsModal(') && tela.indexOf(encerra) < tela.indexOf('if (firstFilmRenderHoldsCreditsWall(phase)) return'), 'abrir os planos encerra a pergunta antes de tudo')
const abrir = js('function abrir() {\n' + encerra + "  visto.push('PLANOS' + (ideiaNovaNaEsperaRef.current ? ' com o filme em andamento' : ''))\n}")
function palco({ antes = null, conta: inicial = 'a', contaDepois = inicial, qual = 'mesma', modo = 'public', studio = null, plano = {} } = {}) {
  const visto = [], perguntas = [], gestos = {}, conta = { current: inicial }, naEspera = { current: false }
  // SEGUNDA-IDEIA-2812: tudo o que este guardião provava vale para a MESMA ideia; a ideia nova tem os casos dela no fim
  const c = { visto, SEGUNDA_IDEIA_2812: modo, SEGUNDA_IDEIA_EVENTO: 'next_idea_during_wait', ideiaNovaNaEsperaRef: naEspera, qualIdeia: (dono, texto) => { assert.equal(dono, inicial); assert.equal(typeof texto, 'string'); return qual }, notPaidProven: true, hasPaid: false, isStarter: false, isCreator: false, isStudio: false, ...plano, filmeEmCursoSeguraParede: regra.filmeEmCursoSeguraParede, paredePerguntaRef: { current: null }, serverActiveRenderRef: { current: antes }, currentUserIdRef: conta, searchParams: studio ? new URLSearchParams({ studio }) : null, credits: 0, mode: 'cinematic_ai', aiEngine: 'seedance', duration: 15,
    Date: { now: () => AGORA }, setAindaNoForno: f => visto.push('espera:' + f.motivo), setAutoanalyzeSaldo: (v) => visto.push('saldo:' + v), setAutoWaitTick: () => visto.push('tick'), consumirAutoanalyze: (k) => visto.push('consumido:' + k), trackEvent: (n) => visto.push(n),
    refreshServerActiveRender: () => new Promise((ok, erro) => perguntas.push({ ok, erro })), rotaDeMudarIdeia: (_, ideia) => '/create/film?prompt=' + ideia,
    window: { addEventListener: (n, f) => { gestos[n] = f }, removeEventListener: (n, f) => { if (gestos[n] === f) delete gestos[n] }, history: { replaceState: (_a, _b, u) => visto.push('guarda:' + u) }, location: { assign: (u) => visto.push('vai:' + u) } } }
  runInNewContext(abrir + trecho.replaceAll('openOutOfCreditsModal()', 'abrir()') + ';globalThis.passo = passo;globalThis.abrir = abrir', c)
  return { visto, naEspera, perguntas, gestos, passo: c.passo, abrir: c.abrir, trocaConta: () => { conta.current = contaDepois } }
}
const pausa = () => new Promise((r) => setTimeout(r, 0))
async function volta(resposta, { vezes = 1, ...opcoes } = {}) {
  const p = palco(opcoes)
  for (let i = 0; i < vezes; i += 1) p.passo('ideia')
  assert.ok(!p.visto.includes('PLANOS') && !p.visto.some((v) => v.startsWith('vai:')), 'nada abre antes da resposta')
  p.trocaConta()
  if (resposta === 'falha') p.perguntas[0].erro(new Error('rede')); else p.perguntas[0].ok(resposta)
  await pausa()
  assert.ok(p.visto.includes('tick'), 'a resposta faz a tela decidir de novo')
  p.passo('ideia')
  assert.equal(p.perguntas.length, 1, 'uma pergunta por texto')
  return p
}
for (const vezes of [1, 3]) {
  const p = await volta(vivo(2), { vezes }), v = p.visto
  assert.ok(v.includes('espera:rendering') && v.includes('wall_held_film_rendering'), 'espera pelo filme')
  assert.ok(v.includes('consumido:ideia') && !v.some(x=>x.startsWith('vai:')), 'não perde a ideia nem sai da página')
  assert.ok(!v.includes('PLANOS') && !v.includes('wall_before_script'), 'com filme: planos fechados')
  p.passo('ideia')
  assert.equal(v.filter((x) => x === 'wall_held_film_rendering').length, 1, 'sai uma vez só')
}
const abrePlanos = (v, caso) => assert.ok(v.includes('PLANOS') && v.includes('wall_before_script') && !v.some((x) => x.startsWith('vai:')), caso + ': os planos abrem como sempre')
for (const resposta of [null, 'falha', { state: 'completed', completedAtMs: AGORA }, vivo(45)]) abrePlanos((await volta(resposta)).visto, 'sem filme vivo')
for (const resposta of [null, 'falha']) abrePlanos((await volta(resposta, { antes: vivo(2) })).visto, 'filme na resposta de antes e falha agora')
abrePlanos((await volta(vivo(2), { contaDepois: 'b' })).visto, 'a conta mudou durante a pergunta')
for (const filme of [vivo(2), null]) { // comprou por conta própria durante a espera (aberto ou já fechado): a resposta tardia não faz nada
  const p = palco(); p.passo('ideia'); p.gestos.pointerdown(); p.abrir()
  assert.ok(p.visto.includes('consumido:ideia'), 'a abertura manual gasta o gatilho')
  const antes = p.visto.length
  p.perguntas[0].ok(filme); await pausa()
  assert.equal(p.visto.length, antes, 'resposta tardia: nem Library, nem segundo modal, nem nova decisão')
  assert.deepEqual(Object.keys(p.gestos), [], 'os ouvintes saem com a resposta')
}
for (const gesto of ['pointerdown', 'keydown']) { // digitou ou tocou durante a espera
  const com = palco(); com.passo('ideia'); com.gestos[gesto](); com.perguntas[0].ok(vivo(2)); await pausa(); com.passo('ideia')
  assert.ok(!com.visto.some((v) => v.startsWith('vai:') || v === 'PLANOS') && com.visto.includes('consumido:ideia'), gesto + ' com filme: fica na página, sem planos')
  const sem = palco(); sem.passo('ideia'); sem.gestos[gesto](); sem.perguntas[0].ok(null); await pausa(); sem.passo('ideia')
  abrePlanos(sem.visto, gesto + ' sem filme')
}
abrePlanos((await volta(vivo(2), { conta: null })).visto, 'conta ainda desconhecida')
{ // duas ideias, respostas fora de ordem: a primeira, atrasada, não decide pela segunda
  const p = palco(); p.passo('um'); p.passo('dois'); p.perguntas[1].ok(null); await pausa()
  const ticks = p.visto.filter((v) => v === 'tick').length
  p.perguntas[0].ok(vivo(2)); await pausa()
  assert.equal(p.visto.filter((v) => v === 'tick').length, ticks, 'a resposta atrasada não mexe na tela')
  p.passo('dois'); abrePlanos(p.visto, 'respostas invertidas')
}
// SEGUNDA-IDEIA-2812 — ideia nova com o filme em andamento: os planos, uma vez, com o aviso de que o filme continua. Nunca a Library.
for (const opcoes of [{}, { studio: '1' }]) {
  const p = await volta(vivo(2), { ...opcoes, qual: 'nova' }), v = p.visto
  assert.ok(v.includes('PLANOS com o filme em andamento') && v.includes('next_idea_during_wait') && v.includes('wall_before_script') && v.includes('consumido:ideia'), 'ideia nova: planos')
  assert.ok(!v.some((x) => x.startsWith('vai:') || x.startsWith('guarda:')) && !v.includes('wall_held_film_rendering'), 'ideia nova: nada de Library')
  assert.equal(p.naEspera.current, false, 'a marca só vale para esta abertura')
}
{ const p = await volta(vivo(2), { qual: 'nova', modo: 'off' }); assert.ok(p.visto.includes('espera:rendering') && !p.visto.some((x) => x.startsWith('PLANOS')), 'desligada: a tela de antes') }
{ const p = palco({ qual: 'nova' }); p.passo('ideia'); p.gestos.keydown(); p.perguntas[0].ok(vivo(2)); await pausa(); p.passo('ideia'); assert.ok(!p.visto.some((x) => x.startsWith('vai:') || x.startsWith('PLANOS')) && p.visto.includes('consumido:ideia'), 'escrevendo aqui, sem a cortina: fica na página') }
{ const p = palco({ qual: 'nova', studio: '1' }); p.passo('ideia'); p.gestos.pointerdown(); p.perguntas[0].ok(vivo(2)); await pausa(); p.passo('ideia'); assert.ok(p.visto.includes('PLANOS com o filme em andamento'), 'tocou na cortina: não há onde escrever, os planos abrem') }
abrePlanos((await volta(null, { qual: 'nova' })).visto, 'ideia nova sem filme vivo')
// não dá para saber se a ideia é nova (outro aparelho, janela anônima), ou a conta já pagou, ou não há prova de que nunca pagou: a tela de antes
for (const opcoes of [{ qual: 'desconhecida' }, ...['hasPaid', 'isStarter', 'isCreator', 'isStudio'].map((k) => ({ qual: 'nova', plano: { [k]: true } })), { qual: 'nova', plano: { notPaidProven: false } }]) {
  const v = (await volta(vivo(2), opcoes)).visto; assert.ok(v.includes('espera:rendering') && !v.some((x) => x.startsWith('PLANOS')), 'como antes: ' + JSON.stringify(opcoes))
}
const modal = tela.slice(tela.indexOf('  function openOutOfCreditsModal('))
assert.ok(!modal.slice(0, modal.indexOf('function handleAnalyzeGuarded(')).includes('filmeEmCursoSeguraParede'), 'o clique em comprar não passa por esta regra')
console.log('test-parede-filme-em-curso-2212: ok')
