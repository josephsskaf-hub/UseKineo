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
async function volta(resposta, passosAntes = 1) {
  const visto = []
  let solta
  const espera = new Promise((r) => { solta = r })
  const ref = { current: null }
  const c = { filmeEmCursoSeguraParede: regra.filmeEmCursoSeguraParede, paredePerguntaRef: { current: null }, serverActiveRenderRef: ref, credits: 0, mode: 'cinematic_ai', aiEngine: 'seedance', duration: 15,
    Date: { now: () => AGORA }, setAutoanalyzeSaldo: (v) => visto.push('saldo:' + v), setAutoWaitTick: () => visto.push('tick'), consumirAutoanalyze: () => visto.push('consumido'), trackEvent: (n) => visto.push(n),
    refreshServerActiveRender: () => { visto.push('pergunta'); return espera.then(() => { ref.current = resposta }) }, window: { location: { replace: (u) => visto.push('vai:' + u) } }, openOutOfCreditsModal: () => visto.push('PLANOS') }
  runInNewContext(trecho + ';globalThis.passo = passo', c)
  for (let i = 0; i < passosAntes; i += 1) c.passo('ideia')
  assert.ok(!visto.includes('PLANOS') && !visto.includes('consumido'), 'nada abre antes da resposta')
  solta(); await espera; await new Promise((r) => setTimeout(r, 0))
  assert.ok(visto.includes('tick'), 'a resposta faz a tela decidir de novo')
  c.passo('ideia')
  assert.equal(visto.filter((v) => v === 'pergunta').length, 1, 'uma pergunta por texto')
  return visto
}
for (const antes of [1, 3]) {
  const comFilme = await volta(vivo(2), antes)
  assert.ok(comFilme.includes('vai:/library') && comFilme.includes('wall_held_film_rendering'), 'com filme: vai ver o filme')
  assert.ok(!comFilme.includes('PLANOS') && !comFilme.includes('wall_before_script'), 'com filme: planos fechados')
}
for (const resposta of [null, { state: 'completed', completedAtMs: AGORA }, vivo(45)]) {
  const sem = await volta(resposta)
  assert.ok(sem.includes('PLANOS') && sem.includes('wall_before_script') && !sem.some((v) => v.startsWith('vai:')), 'sem filme vivo: os planos abrem como sempre')
}
const modal = tela.slice(tela.indexOf('  function openOutOfCreditsModal('))
assert.ok(!modal.slice(0, modal.indexOf('setUpgradeReason(resolvedReason)')).includes('filmeEmCursoSeguraParede'), 'o clique em comprar não passa por esta regra')
console.log('test-parede-filme-em-curso-2212: ok')
