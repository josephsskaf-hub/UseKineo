// The unfinished film screen: Retry decides with the current balance, the text stays one tap away, every language has the words.
// Run: node scripts/test-saida-da-falha-2312.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const ts = createRequire(import.meta.url)('typescript')
const le = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const js = s => ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const fontes = { lib: le('lib/entrega/saidaDaFalha2312.ts'), tela: le('app/(dashboard)/generate/GenerateClient.tsx'), politica: le('lib/cinematic/newFilmPolicy.ts'), rota: le('app/api/generate-video-cinematic/route.ts') }
const LINGUAS = ['mais/es', 'mais/de', 'mais/fr', 'mais/it', 'mais/nl', 'mais/pl', 'mais/ru', 'he'].map(l => [l, le(`lib/ui/interface/${l}.ts`)])
const modulo = s => { const m = { exports: {} }; new Function('module', 'exports', js(s))(m, m.exports); return m.exports }

async function confere({ lib, tela, politica, rota }) {
  const L = modulo(lib), { unavailableFilm } = modulo(politica)
  const fechada = 'This AI generation was safely closed. Please start a new one.'
  assert.ok(rota.includes(fechada), 'the route still answers with this sentence')
  assert.ok(L.pedidoSemMotor(unavailableFilm.error) && !L.pedidoSemMotor(fechada) && !L.pedidoSemMotor(null))
  const novas = [L.fraseDaFalha(fechada), L.fraseDaFalha(unavailableFilm.error), 'Your text is still here.']
  assert.ok(novas.every(f => !/safely closed|Gemini|Kling/.test(f)))
  assert.equal(L.fraseDaFalha('Any other answer.'), 'Any other answer.')
  for (const f of novas) for (const [l, s] of LINGUAS) assert.ok(s.includes(`'${f}': '`), `${l}: ${f}`)
  assert.equal(L.respostaSemCobranca(unavailableFilm), true)
  for (const b of [null, undefined, {}, { charged: true }, 'x']) assert.equal(L.respostaSemCobranca(b), false, 'silence is not a promise')

  const resposta = (b, ok = true) => async () => ({ ok, json: async () => b })
  assert.equal(await L.saldoDeAgora(resposta({ credits: 10 })), 10)
  assert.equal(await L.saldoDeAgora(resposta({ credits: 0 })), 0)
  assert.equal(await L.saldoDeAgora(resposta({}, false)), null)
  assert.equal(await L.saldoDeAgora(resposta({})), null)
  assert.equal(await L.saldoDeAgora(async () => { throw new Error('offline') }), null)

  // Runs the screen's own Retry with a pretend account.
  const corpo = tela.match(/ {2}function tentarDeNovo\(\) \{\n[\s\S]*?\n {2}\}\n/)?.[0]
  assert.ok(corpo, 'the retry exists')
  const aperta = async (naTela, noServidor) => {
    const e = { credits: naTela, pedidos: 0, planos: 0, leituras: 0 }
    const guarda = () => { if (e.credits < 10) e.planos++; else e.pedidos++ }
    const f = new Function('conferindoSaldo', 'outOfCredits', 'handleGenerateGuarded', 'setConferindoSaldo', 'saldoDeAgora', 'window', 'setCredits', 'tentarDeNovoRef', js(corpo) + ';return tentarDeNovo')(
      false, () => e.credits < 10, guarda, () => {}, async () => { e.leituras++; return noServidor }, { fetch() {} }, v => { e.credits = v }, { current: guarda })
    f(); await new Promise(r => setTimeout(r, 20))
    return [e.pedidos, e.planos, e.leituras]
  }
  assert.deepEqual(await aperta(0, 10), [1, 0, 1], 'the credits are back: one request, no plans')
  assert.deepEqual(await aperta(0, 0), [0, 1, 1], 'no credits: the plans open')
  assert.deepEqual(await aperta(0, null), [0, 1, 1], 'unknown balance: the earlier decision stands')
  assert.deepEqual(await aperta(10, 10), [1, 0, 0], 'enough credits: straight to the request')

  const cartao = tela.slice(tela.indexOf('{showGenericFailure && (sinalDaFalha?.freeFilmRefused'), tela.indexOf("{phase === 'done' && finalVideoUrl && ("))
  assert.match(cartao, /tentarDeNovo\(\)\n/)
  assert.match(cartao, /\{textoDaPessoa && \(\n\s*<button\n\s*type="button"\n\s*onClick=\{voltarAoTexto\}/, 'the text exit shows from the first time')
  assert.match(cartao, /selectedCost > 0 && !sinalDaFalha\?\.semCobranca/)
  assert.match(tela, /if \(!showGenericFailure\) return\n\s*try \{ window\.dispatchEvent\(new Event\('creditsChanged'\)\)/, 'the balance is read again when the screen appears')
  const volta = tela.match(/ {2}function voltarAoTexto\(\) \{\n[\s\S]*?\n {2}\}\n/)[0]
  assert.match(volta, /rotaDeMudarIdeia\(searchParams, textoDaPessoa\)/)
  assert.doesNotMatch(volta, /setPrompt|handleReset/, 'going back never clears the text')
  assert.match(tela, /textoDaPessoa && !sinalDaFalha\?\.freeFilmRefused \? null/, 'the button that clears the text is not next to it')
}

await confere(fontes)
const estraga = [
  ['tela', "    if (!outOfCredits()) { handleGenerateGuarded(); return }\n    setConferindoSaldo(true)", "    handleGenerateGuarded(); return\n    setConferindoSaldo(true)"],
  ['tela', '      if (saldo !== null) setCredits(saldo)\n', ''],
  ['tela', '              {textoDaPessoa && (\n                <button', '              {failureWillRepeat && (\n                <button'],
  ['lib', ".charged === false", ".charged !== true"],
  ['lib', "if (!res.ok) return null", "if (!res.ok) return 0"],
]
for (const [k, a, b] of estraga) {
  assert.ok(fontes[k].includes(a), 'counterproof target: ' + a.slice(0, 50))
  await assert.rejects(confere({ ...fontes, [k]: fontes[k].replace(a, () => b) }), undefined, 'must fail without: ' + a.slice(0, 50))
}
console.log('ok: unfinished film screen, 9 languages,', estraga.length, 'counterproofs')
