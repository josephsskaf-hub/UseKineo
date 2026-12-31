// The waiting screen invites the person to stay; only after the request is accepted it says what happens to who leaves, and where the film will be.
// How long it takes is said from the first second, right under the headline, never below the questions.
// Run: node scripts/test-espera-pode-sair-2412.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const ts = createRequire(import.meta.url)('typescript')
const le = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const roda = (s, usa = {}) => {
  const m = { exports: {} }
  const js = ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true }, fileName: 'x.tsx' }).outputText
  new Function('module', 'exports', 'require', 'React', js)(m, m.exports, n => usa[n] ?? {}, { createElement: (type, props, ...filhos) => ({ type, props: { ...props }, filhos: filhos.flat(9) }), Fragment: 'f' })
  return m.exports
}
const fontes = {
  tela: le('app/(dashboard)/generate/GenerateClient.tsx'), espera: le('components/fluxoA/Espera.tsx'), palco: le('components/premiere/Premiere.tsx'),
  copia: le('components/fluxoA/useFluxoCopy.ts'), tempo: le('lib/renderWaitCopy.ts'), relogio: le('lib/create/filmeEmAndamento2812.ts'), textos: le('lib/ui/fluxoACopy.json'), aviso: le('app/api/cron/finish-stranded-renders/route.ts'),
}
const TITULO = 'Stay and watch it start right here'

function confere(a) {
  // When: only an accepted film of a signed-in person. Before that the screen still asks the person to stay.
  const quando = a.tela.match(/canLeave=\{([^\n]+)\}\n/)?.[1]
  assert.ok(quando, 'the screen decides when')
  const pode = v => new Function('mode', 'avatarImageUrl', 'pendingFilm', 'phase', 'initialUserId', `return ${quando}`)(v.mode ?? 'cinematic_ai', v.avatar ?? null, v.pendente ?? null, v.phase ?? 'fal_polling', 'conta' in v ? v.conta : 'u')
  for (const phase of ['fal_polling', 'clips_ready', 'composing']) assert.equal(pode({ phase }), true, phase)
  for (const v of [{ phase: 'generating', pendente: { note: 'x' } }, { phase: 'generating' }, { pendente: { note: 'x' } }, { avatar: 'a' }, { mode: 'avatar' }, { conta: null }]) assert.equal(pode(v), false, JSON.stringify(v))
  assert.match(a.palco, /podeSair=\{props\.canLeave\}/)
  assert.ok(a.aviso.includes('stranded_ready_sent'), 'the server finishes the film and writes to the person')

  // What: the block, in every language, and the short time under it.
  const textos = JSON.parse(a.textos), { renderWaitTimeOnly, renderWaitStageFootnoteForDuration: nota } = roda(a.tempo)
  const longa = "Usually ready in 5–10 minutes. Stay on this page and your film plays right here the moment it's done — if you need to leave, we'll email you the link."
  assert.equal(renderWaitTimeOnly(longa), 'Usually ready in 5–10 minutes.')
  assert.equal(renderWaitTimeOnly('Another note.'), 'Another note.')
  const monta = (lingua, podeSair, rodape, tempo) => {
    const InterfaceLanguage = { useInterfaceLanguage: () => lingua, useUiCopy: () => en => en }
    const copia = roda(a.copia, { '@/components/InterfaceLanguage': InterfaceLanguage, '@/lib/ui/useTextosCriacao': { useTextosCriacao: idioma => ({ fluxo: (textos)[idioma] }) }, '@/lib/ui/criacao/ideias.json': { default: {} } })
    const { EsperaNoFluxo } = roda(a.espera, { './useFluxoCopy': copia, './Palco': { Cartas: 'C', LugarDoAviso: 'L', tamanhoDoTexto: () => 'g' }, '@/lib/renderWaitCopy': { renderWaitTimeOnly } })
    const falas = []
    let bloco = false
    const anda = n => { if (typeof n === 'string') falas.push(n); else if (n?.filhos) { if ('data-pode-fechar' in n.props) bloco = true; n.filhos.forEach(anda) } }
    anda(EsperaNoFluxo({ frase: 'Filming your scenes', titulo: 'T', itens: [], prontas: 0, limpa: () => false, proteger: true, aviso: 'AVISO', perguntas: 'PERGUNTAS', agora: 'AGORA', rodape, tempo, podeSair, rotulo: 'R' }))
    return { bloco, falas }
  }
  const linguas = Object.keys(textos)
  assert.equal(linguas.length, 8)
  const en = monta('en', true, longa)
  assert.ok(en.bloco && en.falas.includes(TITULO) && en.falas.some(f => /Library/.test(f) && /link we email you/.test(f)))
  assert.ok(!en.falas.some(f => f.includes('Stay on this page')), 'said once')
  assert.ok(!en.falas.some(f => /close this page/i.test(f)), 'the screen does not send the person away')
  // The invite to be called back sits with the words about leaving, once.
  assert.equal(en.falas.filter(f => f === 'AVISO').length, 1)
  assert.deepEqual(en.falas.slice(en.falas.indexOf(TITULO), en.falas.indexOf(TITULO) + 3), [TITULO, en.falas.find(f => /^If you need to leave/.test(f)), 'AVISO'])
  assert.ok(!en.falas.some(f => /offer|discount|plan|credit/i.test(f)))
  for (const l of linguas) for (const r of [longa, nota(15, longa)]) {
    const x = monta(l, true, r)
    assert.ok(x.bloco && x.falas.length === en.falas.length, l)
    for (const f of en.falas.filter(f => /^(Stay and|If you need|Usually)/.test(f))) assert.ok(!x.falas.includes(f), `${l}: ${f}`)
    assert.ok(!x.falas.some(f => f.includes('{n}')), l)
    const numeros = r === longa ? ['5', '10'] : nota(15, longa).split(' Stay')[0].match(/\d+/g)
    assert.ok(x.falas.some(f => f.match(/\d+/g)?.join() === numeros.join()), `${l}: same numbers, same order`)
  }
  const segura = 'Keep this tab open until we confirm your film request.'
  const antes = monta('en', false, segura, 'Usually ready in 3–5 minutes.')
  assert.ok(!antes.bloco && antes.falas.includes(segura))
  // Where: headline, how long, then everything else.
  const prazo = 'Usually ready in 3–5 minutes.'
  assert.deepEqual(antes.falas.slice(0, 3), ['Filming your scenes', prazo, segura])
  assert.deepEqual(monta('en', true, nota(15, longa)).falas.slice(0, 3), ['Filming your scenes', prazo, TITULO])
  for (const f of [antes, en]) assert.equal(f.falas.filter(x => /minutes/.test(x)).length, 1, 'said once')
  assert.deepEqual(monta('en', false, segura).falas.slice(0, 2), ['Filming your scenes', segura], 'no invented time')
  for (const l of linguas) { const x = monta(l, false, segura, prazo).falas; assert.ok(x[1] !== prazo && x[1].match(/\d+/g).join() === '3,5', l) }

  // The time while the request is still being sent, and the slower engine with the wider range.
  const conta = a.tela.match(/<PremiereStage\b[\s\S]*?\s+wait=\{([\s\S]*?)\}\n\s*canLeave=/)?.[1], lenta = a.tela.match(/const filmagemLenta = ([^\n]+)\n/)?.[1]
  assert.ok(conta && lenta && a.palco.includes('tempo={props.wait}'), 'the screen passes the time on')
  const { linhaDoFilme2812 } = roda(a.relogio, { '@/lib/renderWaitCopy': roda(a.tempo) })
  const { tempo } = roda(`export const tempo = (pendingFilm, filmagemLenta, duration, renderWaitTimeOnly, renderWaitStageFootnoteForDuration,
    timingOrder, linhaDoFilme2812, geracaoInicioRef, waitNow, aiEngine, recuperandoLongo) => (${conta})`)
  const tempoDe = v => tempo(v.p ?? { note: 'x' }, Boolean(v.lenta), v.d ?? 15, renderWaitTimeOnly, nota,
    v.elapsed !== undefined, linhaDoFilme2812, { current: 60000 }, 60000 + (v.elapsed ?? 0), 'seedance', v.recuperandoLongo ?? false)
  const longo = { d: 35, elapsed: 120000, p: false }
  assert.match(tempoDe(longo), /3–8 min left/)
  const semPrazo = tempoDe({ ...longo, recuperandoLongo: true })
  assert.equal(semPrazo, null, 'no estimate during recovery')
  const rodape = a.tela.match(/<PremiereStage[\s\S]*?footnote=\{([^}]+)\}/)?.[1]
  assert.ok(rodape && a.palco.includes('rodape={props.footnote}'))
  const mensagem = new Function('recuperandoLongo', 'return ' + rodape)(true)
  const recuperacao = monta('en', pode({}), mensagem, semPrazo).falas
  assert.match(recuperacao[1], /We’re still filming your scenes\./)
  assert.doesNotMatch(recuperacao.join(' '), /min left|minutes/)
  assert.match(tempoDe({ elapsed: 120000, p: false }), /1–3 min left/)
  assert.match(tempoDe({ elapsed: 120000, lenta: true }), /3–8 min left/)
  assert.equal(tempoDe({}), prazo)
  assert.equal(tempoDe({ d: 60 }), 'Usually ready in 5–10 minutes.')
  assert.equal(tempoDe({ lenta: true }), 'Usually ready in 5–10 minutes.')
  assert.equal(tempoDe({ p: false }), null)
  const eLenta = (motor, pendente, um = '', varios = [], volta = false, lento = false) => new Function('aiEngine', 'pendingFilm', 'falModelRef', 'falModelsRef', 'returningFilm', 'slowSubmission', `return ${lenta}`)(motor, pendente, { current: um }, { current: varios }, volta, lento)
  assert.equal(eLenta('seedance', null, '', [], true, true), true)
  assert.equal(eLenta('seedance', null, '', [], false, true), false)
  assert.equal(eLenta('seedance', { note: 'x' }, 'fal-ai/kling/v4'), false, 'a previous film does not decide this one')
  assert.equal(eLenta('seedance', null, 'google/gemini-omni'), false)
  assert.equal(eLenta('seedance', null, 'fal-ai/kling/v4'), true)
  assert.equal(eLenta('seedance', null, '', ['google/gemini-omni', 'fal-ai/Kling/v4']), true)
  assert.equal(eLenta('hollywood', { note: 'x' }), true)
}

confere(fontes)
const troca = (f, de, para) => a => { assert.ok(a[f].includes(de), de); return { ...a, [f]: a[f].replace(de, () => para) } }
const estraga = [
  ['promises before the request is accepted', troca('tela', "&& !pendingFilm && phase !== 'generating' &&", '&&')],
  ['promises without an account', troca('tela', '&& Boolean(initialUserId)}\n                desfocarPrevia', '}\n                desfocarPrevia')],
  ['the block shows always', troca('espera', '{podeSair && <div', '{<div')],
  ['the invite far from the words', troca('espera', '        <div className="fa-acoes">{aviso}</div>\n      </div>}', '      </div>}')],
  ['the invite twice', troca('espera', '{!podeSair && <div className="fa-acoes">', '{<div className="fa-acoes">')],
  ['asks to stay and to leave at once', troca('espera', 'nota = podeSair ? null : rodape', 'nota = rodape')],
  ['the time goes back under the questions', a => { const b = a.espera.match(/ {6}\{\(prazo \|\| nota\)[\s\S]*?<\/div>\}\n/)[0]; return { ...a, espera: a.espera.replace(b, '').replace('      <LugarDoAviso />', () => b + '      <LugarDoAviso />') } }],
  ['no time while the request is being sent', troca('tela', ': pendingFilm ? renderWaitTimeOnly(', ': !pendingFilm ? renderWaitTimeOnly(')],
  ['the wait resets on return', troca('tela', 'agora: waitNow', 'agora: geracaoInicioRef.current!')],
  ['the estimate remains during recovery', troca('tela', 'wait={recuperandoLongo ? null : ', 'wait={')],
  ['the returned engine is ignored', troca('tela', 'returningFilm && slowSubmission', 'false')],
  ['the slower engine promises the short time', troca('tela', "const filmagemLenta = aiEngine === 'hollywood' || ", 'const filmagemLenta = ')],
  ['the slower engine is not seen after acceptance', troca('tela', '/kling/i.test(m)', 'false')],
  ['the stage loses the time', troca('palco', ' tempo={props.wait}', '')],
  ['a language without the words', a => { const d = JSON.parse(a.textos); delete d.pl[TITULO]; return { ...a, textos: JSON.stringify(d) } }],
  ['the stage does not pass it on', troca('palco', ' podeSair={props.canLeave}', '')],
]
for (const [nome, f] of estraga) assert.throws(() => confere(f(fontes)), undefined, `not caught: ${nome}`)
console.log(`Waiting screen: may leave after acceptance, 9 languages · ${estraga.length} mutations detected.`)
