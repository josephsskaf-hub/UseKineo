// COMECA-SOZINHO-2512 — o primeiro filme grátis de quem sai da tela do roteiro começa pelo mesmo caminho do clique. Offline: relógio e aba de mentira.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const m = load('lib/growth/comecaSozinho2512.ts')
const { planoCopy, PLANO_COPY } = load('lib/growth/planoDoFilme.ts')
const { linhaDaCobranca } = load('lib/create/fluxoDoFilme.ts')
let casos = 0
const caso = (nome, f) => { try { f() } catch (e) { e.message = `${nome}: ${e.message}`; throw e } casos++ }

// 1. quem pode
const base = { naRevisao: true, motorPadrao: true, segundos: 15, filmesEntregues: 0, pagante: false, temFilmeGratis: true, semCredito: false, mexendo: false, especial: false }
caso('o primeiro filme grátis pode', () => assert.equal(m.podeComecarSozinho(base, 'on'), true))
for (const [nome, muda] of Object.entries({
  'fora da tela do roteiro': { naRevisao: false }, 'outro motor': { motorPadrao: false }, 'filme de 35 s': { segundos: 35 }, 'já tem filme': { filmesEntregues: 1 },
  'contador ainda não lido': { filmesEntregues: null }, 'quem paga': { pagante: true }, 'sem filme grátis': { temFilmeGratis: false }, 'sem saldo': { semCredito: true },
  'editando o texto': { mexendo: true }, 'pedido com foto ou desenho': { especial: true },
})) caso(`não começa: ${nome}`, () => assert.equal(m.podeComecarSozinho({ ...base, ...muda }, 'on'), false))
caso('desligada não começa nada', () => assert.equal(m.podeComecarSozinho(base, 'off'), false))
caso('a chave só conhece dois valores', () => assert(['on', 'off'].includes(m.COMECA_SOZINHO_2512)))

// 2. quando: relógio de mentira. `congela` = celular, em que o relógio da aba para enquanto ela está escondida
function pagina({ escondida = false, congela = false } = {}) {
  let t = 1_000, mudou = null, timer = null, viu = false
  const p = {
    comecos: [], ligado: () => mudou !== null, timer: () => timer,
    relogio: {
      escondida: () => escondida, agora: () => t,
      ouvir: (f) => { mudou = f; return () => { mudou = null } },
      depois: (f, ms) => { timer = { f, em: t + ms }; const meu = timer; return () => { if (timer === meu) timer = null } },
      jaViu: () => viu, viu: () => { viu = true },
    },
    passa(ms) { t += ms; if (timer && !(congela && escondida) && t >= timer.em) { const f = timer.f; timer = null; f() } },
    sai() { escondida = true; mudou?.() }, volta() { escondida = false; mudou?.() },
    acorda() { if (timer && t >= timer.em) { const f = timer.f; timer = null; f() } escondida = false; mudou?.() }, // o relógio congelado bate antes do aviso de volta
  }
  p.liga = () => { p.para = m.vigiarSaida(p.relogio, (fora) => p.comecos.push(fora)) }
  p.liga()
  return p
}
const S = 1000
// o relógio bate na hora e espera mais 1 s: por isso os começos com a pessoa ainda fora saem aos 26 s e aos 9 s
caso('os três tempos', () => assert.deepEqual([m.COMECA_SOZINHO_ESPERA_MS, m.COMECA_SOZINHO_JA_FORA_MS, m.COMECA_SOZINHO_FOLGA_MS], [25 * S, 8 * S, 1 * S]))
const anda = (p, s) => { for (let i = 0; i < s; i++) p.passa(1 * S) }
caso('fica lendo na tela: nada começa', () => { const p = pagina(); anda(p, 600); assert.deepEqual(p.comecos, []) })
caso('sai 24 s e volta: nada começa', () => { const p = pagina(); p.sai(); anda(p, 24); p.volta(); anda(p, 600); assert.deepEqual(p.comecos, []); assert.equal(p.timer(), null) })
caso('no computador começa depois dos 25 s, com a aba ainda escondida', () => { const p = pagina(); p.sai(); anda(p, 25); assert.deepEqual(p.comecos, []); anda(p, 1); assert.deepEqual(p.comecos, [26 * S]); assert.equal(p.ligado(), false) })
caso('no celular começa na volta', () => { const p = pagina({ congela: true }); p.sai(); p.passa(328 * S); assert.deepEqual(p.comecos, []); p.volta(); assert.deepEqual(p.comecos, [328 * S]) })
caso('duas saídas curtas não somam', () => { const p = pagina(); for (let i = 0; i < 4; i++) { p.sai(); anda(p, 20); p.volta(); anda(p, 3) } assert.deepEqual(p.comecos, []) })
caso('o caso real 2b9d8829: 61 s fora, no celular, começa na primeira volta', () => { const p = pagina({ congela: true }); anda(p, 9); p.sai(); p.passa(61 * S); p.volta(); assert.deepEqual(p.comecos, [61 * S]) })
caso('o roteiro que nasce com a aba escondida espera só 8 s', () => { const p = pagina({ escondida: true }); anda(p, 8); assert.deepEqual(p.comecos, []); anda(p, 1); assert.deepEqual(p.comecos, [9 * S]) })
caso('nasceu escondido, a pessoa voltou antes: a próxima saída vale 25 s', () => { const p = pagina({ escondida: true }); anda(p, 5); p.volta(); anda(p, 60); assert.deepEqual(p.comecos, []); p.sai(); anda(p, 25); assert.deepEqual(p.comecos, []); anda(p, 1); assert.deepEqual(p.comecos, [26 * S]) })
caso('nasceu escondido no celular e voltou antes de 25 s: a pessoa lê em paz', () => { for (const s of [8, 9, 11, 12, 24]) { const p = pagina({ escondida: true, congela: true }); p.passa(s * S); p.volta(); anda(p, 300); assert.deepEqual(p.comecos, []) } })
caso('o celular acorda antes de 25 s e o relógio bate antes do aviso de volta: não começa', () => { for (const s of [8, 9, 10, 11, 12, 24]) { const p = pagina({ escondida: true, congela: true }); p.passa(s * S); p.acorda(); anda(p, 300); assert.deepEqual(p.comecos, [], s + ' s'); assert.equal(p.timer(), null) } })
caso('o celular acorda com 40 s: começa', () => { const p = pagina({ escondida: true, congela: true }); p.passa(40 * S); p.acorda(); assert.deepEqual(p.comecos, [40 * S]) })
caso('já viu o roteiro, o vigia foi religado com a aba escondida: vale 25 s, não 8', () => { const p = pagina(); p.sai(); anda(p, 5); p.para(); p.liga(); anda(p, 25); assert.deepEqual(p.comecos, []); anda(p, 1); assert.deepEqual(p.comecos, [26 * S]) })
caso('nasceu escondido, voltou, saiu e o vigia foi religado: vale 25 s', () => { const p = pagina({ escondida: true }); anda(p, 4); p.volta(); anda(p, 3); p.sai(); p.para(); p.liga(); anda(p, 10); assert.deepEqual(p.comecos, []); anda(p, 16); assert.deepEqual(p.comecos, [26 * S]) })
caso('nasceu escondido no celular: começa na volta', () => { const p = pagina({ escondida: true, congela: true }); p.passa(53 * S); assert.deepEqual(p.comecos, []); p.volta(); assert.deepEqual(p.comecos, [53 * S]) })
caso('começa uma vez só', () => { const p = pagina(); p.sai(); anda(p, 26); p.volta(); p.sai(); anda(p, 500); p.volta(); assert.equal(p.comecos.length, 1) })
caso('abriu a edição (o vigia é desligado): nunca começa', () => { for (const s of [20, 25]) { const p = pagina(); p.sai(); anda(p, s); p.para(); anda(p, 500); p.volta(); assert.deepEqual(p.comecos, []); assert.equal(p.timer(), null); assert.equal(p.ligado(), false) } })
caso('avisos repetidos de aba escondida não reiniciam a conta', () => { const p = pagina(); p.sai(); anda(p, 15); p.sai(); anda(p, 11); assert.deepEqual(p.comecos, [26 * S]) })
caso('o relógio de verdade ouve a aba e desliga', () => {
  const ouvintes = []
  const doc = { visibilityState: 'hidden', addEventListener: (n, f) => ouvintes.push([n, f]), removeEventListener: (n, f) => { const i = ouvintes.findIndex(([a, b]) => a === n && b === f); if (i >= 0) ouvintes.splice(i, 1) } }
  const r = m.relogioDaPagina(doc), desliga = r.ouvir(() => {})
  assert.equal(r.jaViu(), false); r.viu(); assert.equal(m.relogioDaPagina(doc).jaViu(), true); assert.equal(m.relogioDaPagina({ ...doc }).jaViu(), false)
  assert.equal(r.escondida(), true); assert.equal(ouvintes[0][0], 'visibilitychange'); desliga(); assert.equal(ouvintes.length, 0)
})

// 3. o que a tela diz: avisa ANTES, e nunca promete "nada até você confirmar" a quem pode ter o filme começado
for (const lingua of Object.keys(PLANO_COPY)) caso(`texto em ${lingua}`, () => {
  const c = planoCopy(lingua)
  assert(c.saiComeca.length > 60); assert(/e-?mail|correo/i.test(c.saiComeca)); assert(c.teste.includes('{n}'))
  assert(!/confirm/i.test(c.saiComeca + c.teste)); assert(!/[$€£]/.test(c.saiComeca + c.teste))
})

// 4. a tela liga a regra pelo caminho do clique
const tela = readFileSync('app/(dashboard)/generate/GenerateClient.tsx', 'utf8').replace(/\r/g, '')
const bloco = tela.match(/  const estadoDoComeco = \{\n[\s\S]*?\n  \}\n  const comecaSozinho = podeComecarSozinho\(estadoDoComeco\)\n/)?.[0], acao = tela.match(/  comecarSozinhoRef\.current = \(foraMs\) => \{\n[\s\S]*?\n  \}\n/)?.[0], efeito = tela.match(/  useEffect\(\(\) => \{\n    if \(!comecaSozinho\) return\n[\s\S]*?\n  \}, \[comecaSozinho, filmPlanSource\]\)\n/)?.[0]
caso('os três pedaços existem', () => assert(bloco && acao && efeito))
const js = (t) => ts.transpileModule(t, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
function naTela(muda = {}, modo = 'on') {
  const escopo = { podeComecarSozinho: (s) => m.podeComecarSozinho(s, modo), showScriptPreview: true, showFilmPlan: true, isStarter: false, isCreator: false, isStudio: false, mode: 'cinematic_ai', aiEngine: 'seedance', duration: 15, filmsDelivered: 0, hasPaid: false, planTier: 'free', trialActive: true,
    origemColada: null, freeFilmFrom: null, outOfCredits: () => false, filmPlanEdit: null, filmPlanSaving: false, shortEditReview: null, narracaoDoPlano: null, error: null, avatarImageUrl: null, estrelaRef: { current: null }, kidsCartoonId: null, signupReview: false, filmeAdiado: null, ...muda }
  return new Function(...Object.keys(escopo), js(bloco) + '\nreturn comecaSozinho')(...Object.values(escopo))
}
caso('a conta de teste sem filme entra', () => assert.equal(naTela(), true))
caso('filme guardado para amanhã não começa sozinho', () => { for (const aberto of [true, false]) assert.equal(naTela({ filmeAdiado: { pedido: {}, aberto } }), false) })
caso('a volta do cadastro segue a mesma regra depois de abrir o roteiro', () => {
  assert.equal(naTela({ signupReview: true }), true)
  for (const muda of [{ showScriptPreview: false }, { hasPaid: true }, { filmPlanEdit: [] }, { filmsDelivered: 1 }]) {
    assert.equal(naTela({ ...muda, signupReview: true }), false)
  }
})
caso('a narração pronta sempre espera a confirmação', () => assert.equal(naTela({ narracaoDoPlano: { pronta: true } }), false))
caso('com um aviso na tela, quem decide é a pessoa', () => assert.equal(naTela({ error: 'We could not start this film.' }), false))
caso('o filme grátis depois do teste entra', () => assert.equal(naTela({ trialActive: false, freeFilmFrom: 35 }), true))
for (const [nome, muda] of Object.entries({
  'plano pago': { planTier: 'pro' }, 'já comprou': { hasPaid: true }, 'segundo filme': { filmsDelivered: 1 }, 'contador não lido': { filmsDelivered: null }, 'outro motor': { aiEngine: 'hollywood' }, 'modo antigo': { mode: 'fast' }, '35 s': { duration: 35 },
  'palavras da pessoa': { origemColada: { palavras3012: true } }, 'editando': { filmPlanEdit: [{ texto: 'a', visual: 'b' }] }, 'salvando': { filmPlanSaving: true }, 'voltou de uma recusa': { shortEditReview: { script: 'x' } }, 'sem saldo': { outOfCredits: () => true }, 'com foto': { avatarImageUrl: 'https://x/y.jpg' },
  'com estrela': { estrelaRef: { current: { paths: ['a'], consent: true } } }, 'desenho': { kidsCartoonId: 'pipa' }, 'sem direito ao grátis': { trialActive: false }, 'outra tela': { showScriptPreview: false }, 'sem o plano na tela, sem o aviso': { showFilmPlan: false }, 'Starter': { isStarter: true }, 'Creator': { isCreator: true }, 'Studio': { isStudio: true },
})) caso(`na tela, não entra: ${nome}`, () => assert.equal(naTela(muda), false))
caso('desligada, a tela é a de hoje', () => assert.equal(naTela({}, 'off'), false))
// 4b. o alto da tela não promete o contrário do aviso: nem na revisão, nem enquanto o roteiro é escrito
const { cabecalhoDaEtapa } = load('lib/create/fluxoDoFilme.ts')
const etapa = { pronto: false, falhou: false, ideia: false, revisao: false, cenas: false, detalhes: false }
for (const [nome, e] of Object.entries({ revisão: { ...etapa, revisao: true }, escrevendo: { ...etapa, escrevendo: true } })) caso(`alto da tela: ${nome}`, () => {
  assert.match(cabecalhoDaEtapa(e).sub, /before anything is made|until you confirm/)
  assert.equal(cabecalhoDaEtapa({ ...e, podeComecarSozinho: true }).sub, '')
})
caso('as duas telas passam a regra ao alto', () => {
  assert.ok(tela.includes("const starting = preparingScenes || phase === 'options'"))
  assert.equal(tela.split("escrevendo: !starting, podeComecarSozinho: vaiPoderComecar })").length, 2)
  assert.equal(tela.split('tituloDoFilme: analysis?.title, podeComecarSozinho: comecaSozinho })').length, 2)
  assert(tela.includes('const vaiPoderComecar = podeComecarSozinho({ ...estadoDoComeco, naRevisao: true })'))
  assert.equal(tela.split('<p className="ff-sub">{e.sub}</p>').length, tela.split('{e.sub && <p className="ff-sub">{e.sub}</p>}').length)
})
caso('começar = medir e confirmar uma vez', () => {
  const chamadas = [], ref = { current: null }, trava = { current: false }
  const escopo = { comecarSozinhoRef: ref, filmPlanSaveLock: trava, trackEvent: (n, d) => { chamadas.push([n, d]) }, COMECA_SOZINHO_EVENTO: m.COMECA_SOZINHO_EVENTO, aiEngine: 'seedance', mode: 'cinematic_ai', duration: 15, document: { visibilityState: 'hidden' }, handleConfirmScript: async () => { chamadas.push(['confirma']) } }
  new Function(...Object.keys(escopo), js(acao))(...Object.values(escopo)); ref.current(91_400)
  assert.deepEqual(chamadas, [['film_plan_autostarted', { engine: 'seedance', mode: 'cinematic_ai', duration: 15, away_s: 91, returned: false }], ['confirma']])
  trava.current = true; ref.current(95_000)
  assert.equal(chamadas.length, 2, 'o clique chegou antes: nem conta nem começa de novo')
})
const confirmar = tela.match(/  async function handleConfirmScript\(\) \{\n[\s\S]*?\n  \}\n/)?.[0]
await (async () => {
  let analises = 0, solta; const espera = new Promise((r) => { solta = r }), trava = { current: false }
  const escopo = { revisaoDoDialogo: { current: { roteiro: 'previous' } }, filmPlanEditInvalid: false, filmPlanSaveLock: trava, confirmouNaRevisaoRef: { current: 0 }, ideiaDoPlanoRef: { current: null }, planoConfirmadoRef: { current: null }, filmPlanEdit: null, handleAnalyze: async () => { analises++; await espera } }
  const nomes = Object.keys(escopo), f = new Function(...nomes, js(confirmar) + '\nreturn handleConfirmScript')(...Object.values(escopo))
  const um = f(), dois = f(), tres = f()
  assert.equal(escopo.revisaoDoDialogo.current, null)
  assert.equal(analises, 1, 'clique e começo automático juntos: um filme só'); solta(); await Promise.all([um, dois, tres]); assert.equal(trava.current, false)
  await f(); assert.equal(analises, 2, 'depois de terminar, a tela volta a aceitar o clique')
  const quebra = new Function(...nomes, js(confirmar) + '\nreturn handleConfirmScript')(...Object.values({ ...escopo, handleAnalyze: async () => { throw new Error('x') } }))
  await assert.rejects(quebra()); assert.equal(trava.current, false, 'erro não prende o botão'); casos += 3
})()
caso('o vigia liga com a regra e devolve o desligar', () => {
  const ligou = [], sair = () => {}
  const roda = (pode) => { let saida; const escopo = { comecaSozinho: pode, useEffect: (f) => { saida = f() }, vigiarSaida: (r, f) => { ligou.push(r); f(5); return sair }, relogioDaPagina: (d) => d, document: 'doc', comecarSozinhoRef: { current: (n) => ligou.push(n) }, filmPlanSource: 's' }; new Function(...Object.keys(escopo), js(efeito))(...Object.values(escopo)); return saida }
  assert.equal(roda(false), undefined); assert.deepEqual(ligou, []); assert.equal(roda(true), sair); assert.deepEqual(ligou, ['doc', 5])
})
caso('a linha da cobrança só muda para quem pode começar sozinho', () => {
  const linha = tela.match(/✓ \{comecaSozinho && !filmeGratisNaRevisao \? ([\s\S]*?)\}<\/p>\}/)?.[0]
  assert(linha?.includes(".teste.replace('{n}', String(selectedCost))") && linha.includes('linhaDaCobranca({ gratis: filmeGratisNaRevisao'))
  assert.equal(planoCopy('en').teste.replace('{n}', '10'), 'Uses 10 of your free trial credits · no card needed')
  assert.match(linhaDaCobranca({ gratis: false, creditos: 10, paga: true, saldo: 10, copy: planoCopy('en') }), /nothing is charged until you confirm/)
  assert(tela.includes('{comecaSozinho ? planoCopy(capacityLocale).saiComeca : planoCopy(capacityLocale).sub}'))
})
console.log(`COMECA-SOZINHO-2512: ${casos} casos certos`)
