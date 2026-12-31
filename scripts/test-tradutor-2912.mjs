// TRADUTOR-2912 — a página traduzida pelo navegador não vira a tela de erro, e o texto que muda (o preço no botão) muda na tela. Offline: árvore de mentira que
// reclama como a do navegador (NotFoundError), tradutor de mentira que troca texto por <font><font>…</font></font>, e a quebra contada sem nada que a pessoa escreveu.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const load = createOfflineLoader()
const CODIGO = load('lib/tradutor2912.ts').TRADUTOR_2912
let casos = 0
// Chrome e Edge usam <font>; Yandex e Samsung, marcas próprias. As mesmas provas valem para as quatro.
const MARCAS = ['font', 'ya-tr-span', 'yandex-translate', 'samsung-translate']
let marca = 'font'

function pagina(codigo = CODIGO, { semObservador = false } = {}) {
  const mundo = { Object, WeakMap, observadores: [] }
  mundo.window = mundo
  vm.createContext(mundo)
  vm.runInContext(`
    class Falha extends Error { constructor(m) { super(m); this.name = 'NotFoundError' } }
    class Node {
      constructor(nome, tipo, v = null) { this.nodeName = nome; this.nodeType = tipo; this.childNodes = []; this.parentNode = null; this._v = v }
      get firstChild() { return this.childNodes[0] ?? null }
      get previousSibling() { const l = this.parentNode?.childNodes ?? []; return l[l.indexOf(this) - 1] ?? null }
      get nextSibling() { const l = this.parentNode?.childNodes ?? []; return this.parentNode ? l[l.indexOf(this) + 1] ?? null : null }
      get nodeValue() { return this.nodeType === 3 ? this._v : null }
      set nodeValue(v) { if (this.nodeType === 3) this._v = String(v) }
      get textContent() { return this.nodeType === 3 ? this._v : this.childNodes.map(n => n.textContent).join('') }
      set textContent(v) { for (const n of this.childNodes) n.parentNode = null; this.childNodes = []; if (v !== '') { const t = new Node('#text', 3, String(v)); t.parentNode = this; this.childNodes = [t] } }
      contains(n) { for (let x = n; x; x = x.parentNode) if (x === this) return true; return false }
      removeChild(n) { if (!n || typeof n !== 'object') throw new TypeError('parameter 1'); if (n.parentNode !== this) throw new Falha('removeChild'); this.childNodes.splice(this.childNodes.indexOf(n), 1); n.parentNode = null; return n }
      insertBefore(n, ref) { if (arguments.length < 2) throw new TypeError('2 arguments'); if (ref && ref.parentNode !== this) throw new Falha('insertBefore'); if (n.parentNode) n.parentNode.childNodes.splice(n.parentNode.childNodes.indexOf(n), 1); this.childNodes.splice(ref ? this.childNodes.indexOf(ref) : this.childNodes.length, 0, n); n.parentNode = this; return n }
    }
    globalThis.nativo = { tira: Node.prototype.removeChild, poe: Node.prototype.insertBefore }
    globalThis.Node = Node; globalThis.document = new Node('#document', 9); document.createTextNode = v => new Node('#text', 3, String(v))
    ${semObservador ? '' : 'globalThis.MutationObserver = class { constructor(f) { observadores.push(f) } observe() {} }'}
  `, mundo)
  vm.runInContext(codigo, mundo)
  const { Node, document, nativo, observadores } = mundo
  const el = (nome, ...filhos) => { const e = new Node(nome.toUpperCase(), 1); for (const f of filhos) nativo.poe.call(e, typeof f === 'string' ? new Node('#text', 3, f) : f, null); return e }
  const avisa = (...registros) => observadores.forEach(f => f(registros))
  // o tradutor vive em outro mundo: usa as funções do navegador, não as da página; quem fica sabendo é só o observador
  const fonte = (t, sufixo = ' (fr)') => el(marca, el(marca, t + sufixo))
  const traduz = (no, modo = 'troca') => {
    const pai = no.parentNode, f = fonte(no.nodeValue)
    if (modo === 'troca') { const antes = no.previousSibling, depois = no.nextSibling; nativo.poe.call(pai, f, no); nativo.tira.call(pai, no); avisa({ addedNodes: [f], removedNodes: [no], previousSibling: antes, nextSibling: depois }) }
    else { nativo.poe.call(pai, f, no); const um = { addedNodes: [f], removedNodes: [], previousSibling: f.previousSibling, nextSibling: no }; const antes = no.previousSibling, depois = no.nextSibling; nativo.tira.call(pai, no); avisa(um, { addedNodes: [], removedNodes: [no], previousSibling: antes, nextSibling: depois }) }
    return f
  }
  return { mundo, Node, document, nativo, el, avisa, traduz }
}
const falha = (f, nome = 'NotFoundError') => assert.throws(f, (e) => e.name === nome)

export function suite(codigo = CODIGO) {
  const caso = (nome, f) => { try { f() } catch (e) { e.message = nome + ': ' + e.message; throw e } casos++ }
  caso('sem marcador, conserva irmãos e contém apenas divergências de pai', () => {
    const p = pagina(codigo), a = p.el('p', 'um', p.el('b', 'dois')), solto = p.el('i', 'x'), [t, b] = a.childNodes
    assert.equal(a.removeChild(solto), solto)
    const i = p.el('i', 'fim')
    assert.equal(a.insertBefore(i, solto), i); assert.equal(a.textContent, 'umdoisfim'); a.removeChild(i)
    assert.equal(a.removeChild(b.childNodes[0]), b.childNodes[0])
    a.insertBefore(i, b.childNodes[0]); assert.equal(a.textContent, 'umdoisfim'); a.removeChild(i)
    assert.equal(b.removeChild(t), t); assert.equal(a.textContent, 'umdois')
     falha(() => a.removeChild(null), 'TypeError'); falha(() => a.insertBefore(p.el('i')), 'TypeError')
    assert.equal(a.removeChild(b), b); a.insertBefore(b, t); assert.equal(a.textContent, 'doisum'); a.insertBefore(p.el('u', '!'), null); assert.equal(a.textContent, 'doisum!')
    t.nodeValue = 'três'; assert.equal(a.textContent, 'doistrês!'); assert.equal(Object.getOwnPropertyNames(t).includes('nodeValue'), false)
  })
  for (const modo of ['troca', 'poe e tira']) caso('o React tira o texto que o tradutor trocou (' + modo + ')', () => {
    const p = pagina(codigo), a = p.el('span', 'Read the script', p.el('b', '!')), t = a.childNodes[0]
    p.traduz(t, modo); assert.equal(a.textContent, 'Read the script (fr)!'); assert.equal(a.removeChild(t), t); assert.equal(a.textContent, '!', 'o texto velho sai da tela')
    assert.equal(a.removeChild(t), t, 'tirar de novo não quebra'); assert.equal(a.textContent, '!')
  })
  for (const modo of ['troca', 'poe e tira']) caso('o preço muda na tela (' + modo + ')', () => {
    const p = pagina(codigo), a = p.el('button', 'Generate · ', '35 credits'), [um, dois] = a.childNodes
    const f1 = p.traduz(um, modo), f2 = p.traduz(dois, modo); assert.notEqual(f1, f2)
    dois.nodeValue = '70 credits'; assert.equal(dois.nodeValue, '70 credits'); assert.equal(a.textContent, 'Generate ·  (fr)70 credits')
    um.nodeValue = 'Film · '; assert.equal(a.textContent, 'Film · 70 credits', 'cada texto muda o seu')
    a.removeChild(dois); assert.equal(a.textContent, 'Film · ')
  })
  caso('pôr antes de um texto trocado', () => {
    const p = pagina(codigo), a = p.el('div', p.el('i', 'a'), 'fim'), t = a.childNodes[1]
    p.traduz(t); a.insertBefore(p.el('b', 'novo '), t); assert.equal(a.textContent, 'anovo fim (fr)')
    a.removeChild(t); a.insertBefore(p.el('u', '.'), t); assert.equal(a.textContent, 'anovo .', 'a referência já saiu da tela: vai para o fim, sem quebrar')
  })
  caso('o elemento que o tradutor levou para dentro do <font>', () => {
    const p = pagina(codigo), link = p.el('a', 'here'), a = p.el('p', 'Read ', link, 'fim'), t = a.childNodes[0]
    const f = p.traduz(t); p.nativo.poe.call(f, link, null)
    a.insertBefore(p.el('b', '['), link); assert.equal(a.textContent, '[Read  (fr)herefim', 'antes do bloco em que ele está'); assert.equal(a.removeChild(link), link); assert.equal(a.textContent, '[Read  (fr)fim')
  })
  caso('levado para outro pai: não apaga um filho alheio', () => {
    const p = pagina(codigo), b = p.el('b', 'forte'), dentro = p.el('span', 'x', b), a = p.el('p', dentro, 'y'); p.traduz(a.childNodes[1]); p.nativo.poe.call(a, b, null)
    assert.equal(dentro.removeChild(b), b); assert.equal(a.textContent, 'xy (fr)forte')
  })
  caso('texto traduzido de novo continua ligado', () => {
    const p = pagina(codigo), a = p.el('h1', 'One', p.el('i')), t = a.childNodes[0], f = p.traduz(t)
    t.nodeValue = 'Two'; const dentro = f.childNodes[0].childNodes[0]; p.traduz(dentro); assert.equal(a.textContent, 'Two (fr)'); t.nodeValue = 'Three'; assert.equal(a.textContent, 'Three'); a.removeChild(t); assert.equal(a.textContent, '')
  })
  caso('o tradutor troca o <font> inteiro por outro: o preço continua ligado', () => {
    const p = pagina(codigo), a = p.el('button', 'Get ', '$9'), t = a.childNodes[1], f = p.traduz(t), g = p.el(marca, p.el(marca, '9 $ (de)'))
    p.nativo.poe.call(a, g, f); p.nativo.tira.call(a, f); p.avisa({ addedNodes: [g], removedNodes: [f], previousSibling: g.previousSibling, nextSibling: null })
    t.nodeValue = '$19'; assert.equal(a.textContent, 'Get $19'); a.removeChild(t); assert.equal(a.textContent, 'Get ')
  })
  caso('o link que o tradutor pôs dentro do <font> não se perde quando o texto muda', () => {
    const p = pagina(codigo), link = p.el('a', 'Terms'), a = p.el('p', 'Read the ', link), t = a.childNodes[0], f = p.traduz(t)
    p.nativo.poe.call(f, link, null); t.nodeValue = 'See the '; assert.equal(link.parentNode, f); assert.equal(a.textContent, 'See the Terms', 'só o texto dele muda')
  })
  caso('o texto sai e o botão que o tradutor pôs dentro do <font> fica', () => {
    const p = pagina(codigo), botao = p.el('button', 'Buy'), a = p.el('p', 'Only today ', botao), t = a.childNodes[0], f = p.traduz(t)
    p.nativo.poe.call(f, botao, null); a.removeChild(t); assert.equal(a.textContent, 'Buy'); assert.equal(botao.parentNode, f); a.removeChild(botao); assert.equal(a.textContent, '')
  })
  caso('"Mostrar original": o texto volta ao lugar e segue como antes', () => {
    const p = pagina(codigo), a = p.el('p', '35 credits'), t = a.childNodes[0], f = p.traduz(t); p.nativo.poe.call(a, t, f); p.nativo.tira.call(a, f); p.avisa({ addedNodes: [t], removedNodes: [f], previousSibling: null, nextSibling: null })
    t.nodeValue = '70 credits'; assert.equal(a.textContent, '70 credits'); a.removeChild(t); assert.equal(a.textContent, '')
  })
  // Alguns tradutores põem a marca em volta do próprio texto, em vez de criar outro: ele sai do lugar e volta dentro dela.
  caso('a marca em volta do próprio texto: trocar de um texto para outro não soma os dois', () => {
    const p = pagina(codigo), a = p.el('p', 'Alpha', p.el('i')), t = a.childNodes[0], fora = a.childNodes[1], f = p.el(marca)
    p.nativo.poe.call(a, f, t); p.nativo.tira.call(a, t); p.nativo.poe.call(f, t, null); p.avisa({ addedNodes: [f], removedNodes: [t], previousSibling: null, nextSibling: fora })
    t.nodeValue = 'Alpha 2'; assert.equal(a.textContent, 'Alpha 2')
    assert.equal(a.removeChild(t), t); a.insertBefore(p.el('b', 'Beta'), fora); assert.equal(a.textContent, 'Beta', 'o antigo não fica na tela')
    assert.equal(a.childNodes.includes(f), false)
  })
  caso('o que o próprio React tira não se liga ao vizinho traduzido', () => {
    const p = pagina(codigo), a = p.el('p', 'um', 'dois'), [um, dois] = a.childNodes, f = p.traduz(um)
    const antes = dois.previousSibling; a.removeChild(dois); p.avisa({ addedNodes: [], removedNodes: [dois], previousSibling: antes, nextSibling: null })
    dois.nodeValue = 'fora'; assert.equal(a.textContent, 'um (fr)'); a.insertBefore(dois, null); a.removeChild(dois); assert.equal(f.parentNode, a, 'o vizinho fica'); assert.equal(a.textContent, 'um (fr)')
  })
  caso('sem observador ainda protege o React', () => {
    const p = pagina(codigo, { semObservador: true }); const a = p.el('p', 'a'), b = p.el('i','b')
    assert.equal(a.removeChild(b), b); a.insertBefore(p.el('i','c'), b); assert.equal(a.textContent,'ac')
  })
  caso('rodar duas vezes não empilha', () => { const p = pagina(codigo), antes = p.Node.prototype.removeChild; vm.runInContext(codigo, p.mundo); assert.equal(p.Node.prototype.removeChild, antes); assert.equal(p.mundo.observadores.length, 1) })
}
suite()

// a página o põe no <head>, antes do React, e a volta é uma palavra
const layout = readFileSync('app/layout.tsx', 'utf8').replace(/\r/g, '')
assert.match(layout, /<head>[\s\S]*\{TRADUTOR_2912_LIGADO && <script id="kineo-tradutor" dangerouslySetInnerHTML=\{\{ __html: TRADUTOR_2912 \}\} \/>\}[\s\S]*<\/head>/)
assert(!/<\/script/i.test(CODIGO) && !/=>|`|\blet\b|\bconst\b/.test(CODIGO), 'o texto do script cabe em qualquer navegador e não fecha a própria etiqueta')
assert(CODIGO.length < 3000, 'pequeno: vai em toda página')

// a quebra vira um evento só com códigos fechados: a mensagem nunca sai do navegador
const eventos = [], pedaco = 'https://www.usekineo.com/_next/static/chunks/fd9d1056-73da6bf218d6520e.js?dpl=dpl_x:1:76641'
const { codigoDaQuebra2912, contarQuebra2912 } = createOfflineLoader({ globals: {
  location: { pathname: '/pricing' }, document: { documentElement: { className: 'x translated-ltr' }, querySelector: () => null },
}, mocks: { './analytics': { trackClosedEvent: (...a) => { eventos.push(a) } } } })('lib/quebra2912.ts')
const c = (e) => ({ ...codigoDaQuebra2912(e) })
assert.deepEqual(c({ name: 'NotFoundError', message: "Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node.", stack: 'NotFoundError: x\n    at a2 (' + pedaco + ')' }), { tipo: 'NotFoundError', codigo: 'dom_trocado', onde: 'fd9d1056-73da6bf218d6520e.js:1:76641', digest: null })
assert.equal(c({name:'NotFoundError', message:'The object can not be found here.'}).codigo, 'dom_trocado')
assert.equal(c({name:'TypeError', message:'The object can not be found here.'}).codigo, 'outro')
for (const [e, codigo] of [[{ name: 'ChunkLoadError', message: 'Loading chunk 12 failed' }, 'pedaco_nao_veio'], [{ name: 'Error', message: 'Loading CSS chunk 3 failed' }, 'pedaco_nao_veio'], [{ message: 'Minified React error #423; visit' }, 'react_423'], [{ name: 'TypeError', message: "Cannot read properties of undefined (reading 'x')" }, 'campo_vazio'], [{ name: 'TypeError', message: 'a.b is not a function' }, 'nao_e_funcao'], [{ message: 'Hydration failed' }, 'hidratacao'], [null, 'outro']]) assert.equal(c(e).codigo, codigo)
const segredo = 'Ideia: uma coruja azul ana@x.test'
for (const e of [{ name: segredo, message: segredo, stack: segredo + ' at https://x.test/' + segredo + '.js:1:2', digest: segredo }, { name: 'TypeError', message: "Cannot read properties of undefined (reading '" + segredo + "')", stack: segredo + ' (' + pedaco + ')', digest: '123' }]) assert.doesNotMatch(JSON.stringify(c(e)), /coruja|Ideia|ana@/)
const erro = Object.assign(new Error(segredo), { digest: '2093' }); contarQuebra2912('pagina', erro); contarQuebra2912('pagina', erro)
assert.equal(eventos.length, 1, 'a mesma quebra conta uma vez'); assert.equal(eventos[0][0], 'page_crashed'); assert.equal(eventos[0][2], '/pricing'); assert.doesNotMatch(JSON.stringify(eventos), /coruja|Ideia|ana@/)
assert.deepEqual({ ...eventos[0][1] }, { tela: 'pagina', tipo: 'Error', codigo: 'outro', onde: null, digest: '2093', traduzida: true })
for (let n = 0; n < 40; n++) contarQuebra2912('geral', { name: 'Error', message: '', stack: pedaco.replace('76641', String(n)) }); assert.equal(eventos.length, 10, 'no máximo dez por página')
for (const [f, tela] of [['app/error.tsx', 'pagina'], ['app/global-error.tsx', 'geral']]) assert(readFileSync(f, 'utf8').includes(`contarQuebra2912('${tela}', error)`), f)

// contraprovas: cada defeito plantado reprova
const certos = casos, defeitos = [
  ['não anota o que ficou no lugar', 'lugar.set(texto,f);', ''], ['deixa o texto velho na tela', 'if(soTexto(f))tira.call(f.parentNode,f);else ', 'if(!soTexto(f))'], ['leva o botão junto', 'if(soTexto(f))tira', 'if(true)tira'], ['o preço muda fora da tela', 'if(g)escreve(g,v)', ''],
  ['pega o <font> do vizinho', '&&!dono.get(no)', ''], ['sem contenção ao tirar', 'if(!no||no.parentNode', 'if(true||!no||no.parentNode'], ['sem contenção ao inserir', 'if(!ref||ref.parentNode', 'if(true||!ref||ref.parentNode'],
  ['não sobe até o bloco', '(dono.has(ref.parentNode)&&ref.parentNode)', 'null'], ['não anota o texto que ficou dentro da marca', '&&!f.contains(r[j])', ''], ['não acha pelo vizinho', '||livre(m.previousSibling)||livre(m.nextSibling)', ''], ['empilha', '||w.__kineoTradutor', ''], ['levado para fora do pai', 'no.parentNode&&dono.has(no.parentNode)&&no.parentNode.parentNode===this', 'no.parentNode'],
  ['a troca do <font> perde o preço', ':dono.get(r[j])', ':null'], ['apaga o link de dentro', "valor.set.call(l[i],i?'':v)", 'f.textContent=v'], ['mexe no texto do link', "else if(marca(c))textos(c,l)", 'else textos(c,l)'],
]
let pegos = 0
for (const [nome, de, para] of defeitos) { assert.equal(CODIGO.split(de).length, 2, 'âncora: ' + nome); let passou = true; try { suite(CODIGO.replace(de, () => para)) } catch { passou = false } assert(!passou, 'SOBREVIVEU: ' + nome); pegos++ }
for (marca of MARCAS.slice(1)) {
  suite()
  const nome = marca.toUpperCase(), sem = CODIGO.replace(new RegExp('\\|' + nome + '(?=[|)])'), '')
  assert.notEqual(sem, CODIGO, 'âncora: ' + nome); let passou = true; try { suite(sem) } catch { passou = false } assert(!passou, 'SOBREVIVEU: sem ' + nome); pegos++
}
console.log(`TRADUTOR-2912: ${certos} casos certos · ${pegos}/${defeitos.length + MARCAS.length - 1} defeitos pegos`)
