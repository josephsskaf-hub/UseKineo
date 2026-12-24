// The waiting screen says the page can be closed only after the request is accepted, and says where the film will be.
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
  copia: le('components/fluxoA/useFluxoCopy.ts'), tempo: le('lib/renderWaitCopy.ts'), textos: le('lib/ui/fluxoACopy.json'), aviso: le('app/api/cron/finish-stranded-renders/route.ts'),
}
const TITULO = 'You can close this page'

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
  const monta = (lingua, podeSair, rodape) => {
    const InterfaceLanguage = { useInterfaceLanguage: () => lingua, useUiCopy: () => en => en }
    const copia = roda(a.copia, { '@/components/InterfaceLanguage': InterfaceLanguage, '@/lib/ui/fluxoACopy.json': { __esModule: true, default: textos } })
    const { EsperaNoFluxo } = roda(a.espera, { './useFluxoCopy': copia, './Palco': { Cartas: 'C', LugarDoAviso: 'L', tamanhoDoTexto: () => 'g' }, '@/lib/renderWaitCopy': { renderWaitTimeOnly } })
    const falas = []
    let bloco = false
    const anda = n => { if (typeof n === 'string') falas.push(n); else if (n?.filhos) { if ('data-pode-fechar' in n.props) bloco = true; n.filhos.forEach(anda) } }
    anda(EsperaNoFluxo({ frase: 'Filming scene 2 of 4', titulo: 'T', itens: [], prontas: 0, limpa: () => false, proteger: true, aviso: null, rodape, podeSair, rotulo: 'R' }))
    return { bloco, falas }
  }
  const linguas = Object.keys(textos)
  assert.equal(linguas.length, 8)
  const en = monta('en', true, longa)
  assert.ok(en.bloco && en.falas.includes(TITULO) && en.falas.some(f => /Library/.test(f) && /link we email you/.test(f)))
  assert.ok(!en.falas.some(f => f.includes('Stay on this page')), 'one message, not two opposite ones')
  assert.ok(!en.falas.some(f => /offer|discount|plan|credit/i.test(f)))
  for (const l of linguas) for (const r of [longa, nota(15, longa)]) {
    const x = monta(l, true, r)
    assert.ok(x.bloco && x.falas.length === en.falas.length, l)
    for (const f of en.falas.filter(f => /^(You can close|We keep|Usually)/.test(f))) assert.ok(!x.falas.includes(f), `${l}: ${f}`)
    assert.ok(!x.falas.some(f => f.includes('{n}')), l)
    const numeros = r === longa ? ['5', '10'] : nota(15, longa).split(' Stay')[0].match(/\d+/g)
    assert.ok(x.falas.some(f => f.match(/\d+/g)?.join() === numeros.join()), `${l}: same numbers, same order`)
  }
  const antes = monta('en', false, 'Keep this tab open until we confirm your film request.')
  assert.ok(!antes.bloco && antes.falas.includes('Keep this tab open until we confirm your film request.'))
}

confere(fontes)
const troca = (f, de, para) => a => { assert.ok(a[f].includes(de), de); return { ...a, [f]: a[f].replace(de, () => para) } }
const estraga = [
  ['promises before the request is accepted', troca('tela', "&& !pendingFilm && phase !== 'generating' &&", '&&')],
  ['promises without an account', troca('tela', '&& Boolean(initialUserId)}\n                desfocarPrevia', '}\n                desfocarPrevia')],
  ['the block shows always', troca('espera', '{podeSair && <div', '{<div')],
  ['asks to stay and to leave at once', troca('espera', 'podeSair ? comNumeros(t, renderWaitTimeOnly(rodape)) : t(rodape)', 't(rodape)')],
  ['a language without the words', a => { const d = JSON.parse(a.textos); delete d.pl[TITULO]; return { ...a, textos: JSON.stringify(d) } }],
  ['the stage does not pass it on', troca('palco', ' podeSair={props.canLeave}', '')],
]
for (const [nome, f] of estraga) assert.throws(() => confere(f(fontes)), undefined, `not caught: ${nome}`)
console.log(`Waiting screen: may leave after acceptance, 9 languages · ${estraga.length} mutations detected.`)
