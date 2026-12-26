// KINEO-PLANO-DO-GEMINI-2612 — a grade: para qualquer pedido, quem é chamado à cena é o mesmo da main; só o texto da câmera cresce.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const NUM = 'lib/cinematic/planoDoGemini2612.ts', BLOCO = 'lib/cinematic/omniMultiBloco0612.ts', CENA = 'lib/cinematic/cenaKling4.ts'
const lf = (t) => t.replace(/\r\n/g, '\n')
const mundo = (troca = null) => {
  const L = createOfflineLoader({ source: (rel, t) => {
    const s = lf(t)
    if (!troca || rel !== troca[0]) return s
    assert.equal(s.split(troca[1]).length, 2, 'alvo único: ' + troca[1])
    return s.replace(troca[1], () => troca[2])
  } })
  return { K: L(CENA), B: L(BLOCO), st: L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('x') }
}
const OFF = [NUM, "PLANO_DO_GEMINI_2612: ModoPlanoDoGemini2612 = 'public'", "PLANO_DO_GEMINI_2612: ModoPlanoDoGemini2612 = 'off'"]
// frases inventadas; %A e %B viram nomes. Nenhuma é interpretada: só se compara com o plano de sempre
const ACOES = [
  '%A waits alone on the platform, holding a photograph of %B', '%A takes a photograph of %B, who smiles into the camera', '%A and %B sit alone on the bench', '%A takes the letter from %B, who stands beside her',
  '%A picks a small red rose in the garden and smiles', '%A opens the drawer and finds an old brass key under a folded map', '%B walks into the room while %A reads', 'A quiet harbor at dawn, boats rocking on the water',
  'close-up of %A staring at one fingertip stained with wet red paint', "%A stands at %B's grave in the snow with a lantern", 'An old man in a grey coat closes the shop door', 'She lowers the box under a loose floorboard',
  '%A paints a portrait of %B in the studio near the tall window', 'the lighthouse keeper climbs the stairs with a lamp', '%A lets go of the rope and %B catches the end of it before the boat drifts away from the pier', 'IDA and ROSE cross the bridge in the rain', "%A studies %B's grave expression as the two shake hands", '%A writes a long letter at the desk, ink on every page of the open notebook', '%A tapes a handwritten sign to the shop window',
]
const LONGA = ', while the wind lifts the snow around the empty benches and the brass lamp swings above the door of the waiting room near %B'
const FALAS = ['She waits for the last train tonight.', '%A still remembers %B every single winter.', '%B never came back to this town.', 'Nobody saw what happened near the harbor.', '%A sits alone at the kitchen table with a faded photograph of %B, turning the brittle pages of an old notebook as the pale winter light falls across the wooden floor and the last train rattles past the small garden where they once spent every summer afternoon picking strawberries and chasing butterflies.', 'She gently closes the book.', '%A folds the letter from %B and puts it back into the drawer.']
const FICHAS = [
  'The same main character appears in this scene, consistent design: %A, exactly as the author wrote; as the request describes: tall young woman with a loose black bun, brown eyes, a calm face and a long green shawl over a plain grey dress with small buttons, a red rose pinned to her collar and a photograph of %B in her pocket.',
  'The same main character appears in this scene, consistent design: %A, tall young woman.', '',
]
const PARES = [['Ida', 'Rose'], ['Rose', 'Ida'], ['Ida Moreau', 'Rose Miller'], ['Lily', 'Captain Grant']]
const pleno = (acao, ficha) => `Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed. ${acao}. ${ficha} 9:16 vertical framing, subject framed in the upper two thirds, no readable text, letters, numbers, labels or signage anywhere in the frame.`
const limpo = (t) => t.replace(/\s+/g, ' ')
/** Quem o pedido chama, plano a plano: o vínculo de primeiro plano, em qualquer das duas escritas. */
const chamados = (prompt, refs) => String(prompt).split('\n').filter((l) => /\(shot \d+, hard cut\)/.test(l)).map((l) => {
  const v = l.match(/[^.]*(?:<IMAGE_REF_\d>|reference image)[^.]*clearly visible[^.]*/g)?.at(-1) ?? ''
  return refs.map((_, i) => (v.includes(`<IMAGE_REF_${i}>`) || v.includes(`${['first', 'second', 'third'][i]} reference image`) ? i : '')).join('')
})
const linhasDe = (prompt) => String(prompt).split('\n').filter((l) => /\(shot \d+, hard cut\)/.test(l))
let deSempre = 0
const cabeca = (prompt) => /REFERENCES: [^\n]*?\.(?= [A-Z]|\n|$)/.exec(String(prompt))?.[0] ?? ''
let n = 0, planos = 0
function monta(g, caso, inteiro) {
  const { acoes, falas, ficha, refs, manual, natural, partes } = caso
  const curto = (a, i) => g.K.promptDaCenaKling4(pleno(a, ficha), g.st, i)
  const longo = (a, i) => g.K.promptDaCenaKling4(pleno(a, ficha), g.st, i, false, { gemini: true })
  const texto = (a, i) => (inteiro ? { prompt: longo(a, i), resumo: curto(a, i) } : { prompt: curto(a, i) })
  const cenas = [0, 1, 2, 3].slice(0, caso.cenas).map((i) => ({ ...texto(acoes[2 * i], i), voiceover: partes || caso.duas ? `${falas[2 * i]} ${falas[2 * i + 1]}` : falas[2 * i], seconds: 7.5, stillUrl: `https://example.invalid/s${i}.jpg`, ...(partes ? { partes: [0, 1].map((k) => ({ ...texto(acoes[2 * i + k], i), voiceover: falas[2 * i + k] })) } : {}) }))
  return g.B.montarBlocosOmni0612({ modo: 'public', casaExata: !!caso.casa, ...(caso.casa ? { palavrasPorSegundo: caso.casa } : {}), segundosAlvo: caso.cenas < 4 ? 60 : 30, aspecto: '9:16', manualShots: manual, guias0812: natural, estiloVisual: g.st.lookPhrase + g.st.suffix, cenas, narracaoCompleta: cenas.map((c) => c.voiceover).join(' '), referencias: refs })
}
function* casos() {
  let semente = 7
  const sorteia = (xs) => xs[(semente = (semente * 48271) % 2147483647) % xs.length]
  // casa = a régua da fala só da conta da casa: a frase que atravessa o corte do bloco vira continuação
  for (const casa of [0, 1.7, 2.4]) for (const [A, B] of PARES) for (const f of FICHAS) for (const manual of [true, false]) for (const natural of [true, false]) for (const partes of manual ? [true, false] : [false]) for (let v = 0; v < 6; v++) {
    const nome = (t) => t.replaceAll('%A', A).replaceAll('%B', B)
    const refs = [{ url: 'https://example.invalid/a.jpg', tipo: 'humano', descricao: `${A}, tall young woman` }, { url: 'https://example.invalid/b.jpg', tipo: 'humano', descricao: `${B}, older, grey hair` }].slice(0, v % 3 === 2 ? 1 : 2)
    yield { acoes: Array.from({ length: 8 }, () => nome(sorteia(ACOES) + (sorteia([0, 1]) ? LONGA : ''))), falas: Array.from({ length: 8 }, () => nome(sorteia(FALAS))), ficha: nome(f), refs, manual, natural, partes, duas: !manual && v % 2 === 1, casa, cenas: v % 3 === 1 ? 2 : 4 }
  }
}
export function grade(novo, velho) {
  n = 0; planos = 0; deSempre = 0
  let citou = 0, cresceu = 0, cruzou = 0
  for (const caso of casos()) {
    const a = monta(novo, caso, true), b = monta(velho, caso, false)
    assert.ok(a && b)
    assert.equal(a.blocos.length, b.blocos.length)
    if (/Continuation of the same moment/.test(a.blocos.map((x) => x.input.prompt).join(' '))) cruzou++
    a.blocos.forEach((x, i) => {
      const y = b.blocos[i]
      assert.equal(x.model, y.model); assert.equal(x.duration, y.duration); assert.equal(x.narracaoDoBloco, y.narracaoDoBloco)
      assert.deepEqual([...(x.input.image_urls ?? [])], [...(y.input.image_urls ?? [])]); assert.equal(x.input.image_url, y.input.image_url)
      assert.equal(cabeca(x.input.prompt), cabeca(y.input.prompt), 'as referências do bloco')
      const cx = chamados(x.input.prompt, caso.refs), cy = chamados(y.input.prompt, caso.refs)
      assert.deepEqual(cx, cy, 'quem é chamado mudou:\n' + x.input.prompt + '\n---\n' + y.input.prompt)
      const lx = linhasDe(x.input.prompt), ly = linhasDe(y.input.prompt)
      x.planosCurtos.forEach((p, k) => { if (!p.inteiro) { deSempre++; assert.equal(lx[k], ly[k], 'o plano que não cresce é o da main, letra por letra') } })
      planos += cx.length; citou += cx.filter(Boolean).length
      if (x.input.prompt.length > y.input.prompt.length) cresceu++
      assert.ok(x.input.prompt.length <= 20_000)
    })
    // o texto da câmera é o da cena: no roteiro marcado, cada ação chega inteira
    // (parte de fala curta demais pode dividir o plano com a vizinha, como hoje: por isso a conta é por plano)
    if (caso.manual) for (const l of a.blocos.flatMap((x) => linhasDe(x.input.prompt))) assert.ok(caso.acoes.some((ac) => limpo(l).toLowerCase().includes(limpo(ac).toLowerCase())), 'a ação chega inteira: ' + l)
    n++
  }
  assert.ok(citou > planos / 4 && cresceu > 0 && deSempre > 100 && cruzou > 50, `a grade (cruzou ${cruzou}) exercita o vínculo (${citou} de ${planos}, cresceu ${cresceu})`)
  return `${n} pedidos, ${planos} planos, ${citou} com alguém chamado, ${deSempre} letra por letra iguais, ${cruzou} pedidos com fala que cruza o corte`
}
// desenho: os companheiros que entram pelo nome são os do plano curto
const LEO = { lead: { name: 'Leo', sheet: 'Leo, a small orange lion cub with a red scarf', companions: new Map([['Pip', 'a tiny blue bird'], ['Mimi', 'a grey kitten']]) } }
export function desenho(novo, velho) {
  const st = (g) => g.st
  for (const ficha of ['Leo, a small orange lion cub', 'Leo, a small orange lion cub, ' + 'soft round ears, bright eyes, a warm smile, '.repeat(6) + 'and a toy bird named Pip on his scarf']) {
    const faz = (g, inteiro) => g.B.montarBlocosOmni0612({ modo: 'public', casaExata: false, segundosAlvo: 30, aspecto: '9:16', manualShots: false, estiloVisual: 'stylized 3D animated film look', cartoon: LEO, referencias: [], narracaoCompleta: 'Leo walks to the hill. Leo finds a star. Mimi laughs with Leo. They all sleep.',
      cenas: ['Leo walks up the green hill at sunrise', 'Leo finds a small star under a leaf', 'Mimi laughs while Leo jumps over the puddle', 'Leo sleeps under the big tree'].map((a, i) => { const p = pleno(a, 'The same main character appears in this scene, consistent design: ' + ficha + '.'), c = g.K.promptDaCenaKling4(p, st(g), i); return { ...(inteiro ? { prompt: g.K.promptDaCenaKling4(p, st(g), i, false, { gemini: true }), resumo: c } : { prompt: c }), voiceover: ['Leo walks to the hill.', 'Leo finds a star.', 'Mimi laughs with Leo.', 'They all sleep.'][i], seconds: 7.5, stillUrl: null } }) })
    const a = faz(novo, true), b = faz(velho, false)
    assert.ok(a && b)
    a.blocos.forEach((x, i) => { for (const nome of ['a tiny blue bird', 'a grey kitten']) assert.equal(x.input.prompt.includes(nome), b.blocos[i].input.prompt.includes(nome), 'companheiro ' + nome + ' no bloco ' + i) })
  }
}
if (process.env.MAIN_2612) {
  const { execFileSync } = await import('node:child_process')
  const L = createOfflineLoader({ source: (rel, t) => { try { return lf(execFileSync('git', ['show', process.env.MAIN_2612 + ':' + rel], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) } catch { return lf(t) } } })
  const main = { K: L(CENA), B: L(BLOCO), st: L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('x') }, off = mundo(OFF)
  let iguais = 0
  for (const caso of casos()) { assert.deepEqual(JSON.parse(JSON.stringify(monta(off, caso, false))), JSON.parse(JSON.stringify(monta(main, caso, false)))); iguais++ }
  console.log('main: ' + iguais + ' pedidos idênticos com a chave desligada; e ' + grade(mundo(), main)); desenho(mundo(), main)
}
const r = grade(mundo(), mundo(OFF))
desenho(mundo(), mundo(OFF))
const MUTANTES = [
  [BLOCO, 'curto && cena.resumo ? promptDoPlanoFalado0912({ ...cena, prompt: cena.resumo, resumo: null }, plano, refs, natural0812, preparaPlano, confirmedSequence, canDirect).prompt : undefined', 'curto && comoSempre2612(curto, plano.frase, refs, natural0812)'],
  [BLOCO, 'return c ? { ...p, prompt: c } : p })', 'return p })'], [BLOCO, 'return VINCULO_2612.test(hoje) ? pl.prompt : ', 'return true ? pl.prompt : '],
  [BLOCO, 'fichaNoFim: planoDoGeminiLigado2612() && Array.from(p).length > TETO_DE_SEMPRE_2612', 'fichaNoFim: planoDoGeminiLigado2612()'],
  [BLOCO, 'const quem = curto ? limpaEspaco(curto) : base', 'const quem = base'], [BLOCO, 'refs, natural0812, curtoDe(parte.resumo)),', 'refs, natural0812),'], [BLOCO, 'g.cena.voiceover, refs, natural0812, curtoDe(g.cena.resumo))', 'g.cena.voiceover, refs, natural0812)'],
  [BLOCO, 'return curto ? OMNI_SHOT_MAX_CODEPOINTS : TETO_DE_SEMPRE_2612', 'return OMNI_SHOT_MAX_CODEPOINTS'], [BLOCO, '(planosCurtos[i]?.inteiro ? OMNI_SHOT_MAX_CODEPOINTS : TETO_DE_SEMPRE_2612)', 'OMNI_SHOT_MAX_CODEPOINTS'],
  [NUM, 'NUCLEO_DO_GEMINI_2612 = 1_300', 'NUCLEO_DO_GEMINI_2612 = 410'],
]
let caiu = 0
for (const m of MUTANTES) { let passou = true; try { grade(mundo(m), mundo(OFF)); desenho(mundo(m), mundo(OFF)) } catch (e) { if (/alvo único/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova passou: ' + m[1].slice(0, 80)); caiu++ }
console.log(`ok: quem entra em cena é o de sempre (${r}, ${caiu}/${MUTANTES.length} contraprovas reprovadas)`)
