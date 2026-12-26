// KINEO-PLANO-DO-GEMINI-2612 — a grade: com o texto maior ao lado, o filme montado é IDÊNTICO ao de sempre, letra por letra; só a troca do fim muda a linha da câmera, com as mesmas pessoas chamadas.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const NUM = 'lib/cinematic/planoDoGemini2612.ts', BLOCO = 'lib/cinematic/omniMultiBloco0612.ts', CENA = 'lib/cinematic/cenaKling4.ts'
const lf = (t) => t.replace(/\r\n/g, '\n')
const mundo = (troca = null) => {
  const L = createOfflineLoader({ source: (rel, t) => {
    const s = lf(t)
    if (!troca || rel !== troca[0]) return s
    let u = s
    for (let k = 1; k + 1 < troca.length; k += 2) { assert.equal(u.split(troca[k]).length, 2, 'alvo único: ' + troca[k]); u = u.replace(troca[k], () => troca[k + 1]) }
    return u
  } })
  return { K: L(CENA), B: L(BLOCO), N: L(NUM), S: L('lib/cinematic/sceneStyle.ts'), st: L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('x') }
}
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
const PARES = [['Ida', 'Rose'], ['Rose', 'Ida'], ['Ida Moreau', 'Rose Miller'], ['Lily', 'Captain Grant'], ['Ida', 'Dr. Rose'], ['Mrs. Hale', 'St. John'], ['Dr. Rose', 'Ida']]
const pleno = (acao, ficha) => `Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed. ${acao}. ${ficha} 9:16 vertical framing, subject framed in the upper two thirds, no readable text, letters, numbers, labels or signage anywhere in the frame.`
const limpo = (t) => t.replace(/\s+/g, ' ')
/** Quem o pedido chama, plano a plano: o vínculo de primeiro plano, em qualquer das duas escritas. */
const chamados = (prompt, refs) => String(prompt).split('\n').filter((l) => /\(shot \d+, hard cut\)/.test(l)).map((l) => {
  const fim = l.lastIndexOf('clearly visible'), v = fim < 0 ? '' : l.slice(Math.max(l.lastIndexOf('Both ', fim), l.lastIndexOf('labels or signage', fim), l.lastIndexOf('Identity:', fim), 0), fim)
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
  const texto = (a, i) => ({ prompt: curto(a, i), ...(inteiro ? { inteiro: longo(a, i) } : {}) })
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
const copia = (x) => JSON.parse(JSON.stringify(x))
const semTrocas = (p) => { const c = copia(p); for (const b of c.blocos) delete b.trocas2612; return c }
export function grade(novo, velho) {
  n = 0; planos = 0
  let citou = 0, cresceu = 0, cruzou = 0
  for (const caso of casos()) {
    const a = monta(novo, caso, true), b = monta(velho, caso, false)
    assert.ok(a && b)
    // (1) o texto maior não decide nada: o plano inteiro é o de sempre
    assert.deepEqual(semTrocas(a), semTrocas(b))
    if (/Continuation of the same moment/.test(b.blocos.map((x) => x.input.prompt).join(' '))) cruzou++
    a.blocos.forEach((x) => {
      const antes = x.input.prompt, depois = novo.N.comTextoDaCamera2612(antes, x.trocas2612)
      const la = linhasDe(antes), ld = linhasDe(depois)
      // (2) só mudam as linhas trocadas, e a troca se desfaz
      assert.equal(antes.split('\n').length, depois.split('\n').length); assert.equal(antes.split('\n')[0], depois.split('\n')[0])
      assert.equal(novo.N.comTextoDaCamera2612(depois, x.trocas2612, true), antes)
      assert.deepEqual(ld.map((l, i) => l !== la[i] ? i : -1).filter((i) => i >= 0), [...(x.trocas2612 ?? [])].map((q) => q.plano))
      // (3) as mesmas pessoas, plano a plano
      const quem = chamados(antes, caso.refs)
      assert.deepEqual(chamados(depois, caso.refs), quem, depois)
      for (const marca of [/Final shot, medium-wide/, /Continuation of the same moment/]) ld.forEach((l, i) => assert.equal(marca.test(l), marca.test(la[i]), 'o fecho e a continuação ficam: ' + l))
      planos += quem.length; citou += quem.filter(Boolean).length; cresceu += (x.trocas2612 ?? []).length
      assert.ok(ld.every((l) => l.length <= 1_650) && depois.length <= 20_000)
      // (4) no roteiro marcado, cada plano leva uma ação inteira
      if (caso.manual) for (const l of ld) assert.ok(caso.acoes.some((ac) => limpo(l).toLowerCase().includes(limpo(ac).toLowerCase())) || /Continuation of the same moment/.test(l), 'a ação chega inteira: ' + l)
    })
    n++
  }
  assert.ok(citou > planos / 4 && cresceu > planos / 4 && cruzou > 50, `a grade exercita tudo (${citou}, ${cresceu}, ${cruzou})`)
  return `${n} pedidos, ${planos} planos, ${citou} com alguém chamado, ${cresceu} com a linha maior`
}
// o filme automático em que a casa corrige a imagem pela fala: o plano corrigido é o que vai à câmera
const CORRIGE = [
  [['A menina chega.', 'A menina observa a caixa no jardim.', 'A menina sorri.'], ['The girl arrives', 'The girl in a red dress lifts the box', 'The girl smiles'], 'watches the box', 'lifts the box'],
]
export function gesto(novo, policy) {
  let corrigiu = 0
  for (const look of ['x', '3D animated film']) for (const [falas, imgs, certo, errado] of CORRIGE) for (const ficha of ['The same main character appears in this scene, consistent design: a girl in a red dress.', '']) for (const lead of [undefined, { lead: { name: 'Ana', sheet: 'A girl in a red dress' } }]) {
    const st = novo.S.deriveStyleAnchor(look), story = falas.join(' ')
    const faz = (inteiro) => novo.B.montarBlocosOmni0612({ modo: 'public', casaExata: false, segundosAlvo: 30, aspecto: '9:16', manualShots: false, guias0812: true, estiloVisual: st.lookPhrase + st.suffix, ...(lead ? { cartoon: lead } : {}), narracaoCompleta: story, confirmsSequence: policy(story, null, false, []).confirmsSequence,
      cenas: imgs.map((a, i) => { const p = pleno(a, ficha).replace('photorealistic, ultra-detailed', st.lookPhrase); return { prompt: novo.K.promptDaCenaKling4(p, st, i), ...(inteiro ? { inteiro: novo.K.promptDaCenaKling4(p, st, i, false, { gemini: true }) } : {}), voiceover: falas[i], seconds: 10 } }) })
    const a = faz(true), b = faz(false)
    assert.deepEqual(semTrocas(a), semTrocas(b))
    const camera = a.blocos.map((x) => novo.N.comTextoDaCamera2612(x.input.prompt, x.trocas2612)).join('\n'), hoje = b.blocos.map((x) => x.input.prompt).join('\n')
    if (hoje.includes(certo)) { corrigiu++; assert.ok(camera.includes(certo) && !camera.includes(errado), 'a correção do gesto chega à câmera: ' + camera) }
  }
  assert.ok(corrigiu >= 2, 'a prova exercita a correção: ' + corrigiu)
  return corrigiu
}
// linha que outra regra (o juiz, por exemplo) mudou depois não é trocada
export function editada(novo) {
  const caso = casos().next().value, a = monta(novo, caso, true), x = a.blocos[0]
  assert.ok(x.trocas2612?.length)
  const mexido = x.input.prompt.replace(x.trocas2612[0].de, x.trocas2612[0].de + ' Edited by the reviewer.')
  assert.ok(linhasDe(novo.N.comTextoDaCamera2612(mexido, x.trocas2612))[x.trocas2612[0].plano].endsWith('Edited by the reviewer.'))
}
editada(mundo())
const politica = createOfflineLoader()('lib/cinematic/cartoonShotContinuity.ts').cartoonShotPolicy
if (process.env.MAIN_2612) {
  const { execFileSync } = await import('node:child_process')
  const L = createOfflineLoader({ source: (rel, t) => { try { return lf(execFileSync('git', ['show', process.env.MAIN_2612 + ':' + rel], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) } catch { return lf(t) } } })
  const main = { K: L(CENA), B: L(BLOCO), S: L('lib/cinematic/sceneStyle.ts'), st: L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('x') }
  console.log('contra a main de verdade: ' + grade(mundo(), main))
}
const r = grade(mundo(), mundo()), c = gesto(mundo(), politica)
const MUTANTES = [
  [BLOCO, '  const vinculo = vinculoDaLinha2612(pronta, refs, natural0812)', "  const vinculo = ''", 'vinculoDaLinha2612(para, refs, natural0812) === vinculo ? para', 'true ? para'],
  [BLOCO, '? null : \'\'', "? '' : ''", 'for (const v of [inteira, vinculoCurto1112(inteira)])', 'for (const v of [inteira])'],
  [BLOCO, 'original.inteiro && corrected[i] !== original.prompt ? { ...original, inteiro: null } : original', 'original'], [BLOCO, 'if (!camera || planosCurtos[i].prompt !== camera.nasceu) return []', 'if (!camera) return []'],
  [NUM, 'm[2] === (volta ? t.para : t.de)', 'true'], [NUM, 'NUCLEO_DO_GEMINI_2612 = 1_300', 'NUCLEO_DO_GEMINI_2612 = 410'], [BLOCO, "prompt, inteiro: null, voiceover: ''", "prompt, voiceover: ''"],
]
let caiu = 0
for (const m of MUTANTES) { let passou = true; try { const g = mundo(m); grade(g, mundo()); gesto(g, politica); editada(g) } catch (e) { if (/alvo único/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova passou: ' + m[1].slice(0, 90)); caiu++ }
console.log(`ok: o filme é o de sempre e só a linha da câmera cresce (${r}, ${c} gestos corrigidos, ${caiu}/${MUTANTES.length} contraprovas reprovadas)`)
