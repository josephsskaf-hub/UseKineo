// O Safari traduz a página trocando texto por texto. Aqui o tradutor roda num mundo isolado do navegador (fora dos protótipos da página, como o de verdade),
// o React é o de produção (o de node_modules e o que o Next embute), e a página sem o script é o controle. Só dados de ensaio, sem rede. Node 22+.
// Uma parte só: node scripts/test-tradutor-safari-3012.mjs jeitos|puro|casos|next|arvores|defeitos
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { setTimeout as espera } from 'node:timers/promises'
import vm from 'node:vm'
import { ARVORES, CRU, TRADUTOR_FALSO } from './test-support/tradutor-arvores-3012.mjs'

const parte = process.argv[2] ?? '', quer = (p) => !parte || parte === p
const doTexto = (t) => { const s = t.slice(t.indexOf('TRADUTOR_2912 = `') + 17); return s.slice(0, s.indexOf('`')) }
const ATUAL = doTexto(readFileSync('lib/tradutor2912.ts', 'utf8').replace(/\r\n/g, '\n'))
let NO_AR = null
try { NO_AR = doTexto(execFileSync('git', ['show', '1eb43594f:lib/tradutor2912.ts'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\r\n/g, '\n')) } catch { /* cópia rasa: o controle fica com a página sem script */ }

// Vai para o <head> sem transpilar: tem de ser ES5 de ponta a ponta.
createRequire(import.meta.url)('next/dist/compiled/acorn').parse(ATUAL, { ecmaVersion: 5 })

const APP = `
var h=React.createElement;window.erros=[];window.cliques=0;
window.addEventListener('error',function(e){erros.push(String(e.error&&e.error.name||e.message))});
function App(p){return h('main',{id:'m'},
h('button',{id:'gerar',onClick:function(){cliques++}},'Generate for ',p.preco,' credits'),
p.aviso&&h('div',{id:'aviso',role:'dialog'},'They cannot talk ',h('b',null,'now'),' here'),
h('p',{id:'conta'},'Scene ',p.n,' of ',9,p.extra?' plus one':null),
h('ul',{id:'lista'},p.itens.map(function(i){return h('li',{key:i},'Item ',i)})),
h('p',{id:'misto'},'See ',h('a',{id:'link',href:'#x',onClick:function(e){e.preventDefault();cliques++}},'plans'),' for ',p.preco),
h('p',{id:'antes'},p.extra?h('em',null,'Extra '):null,'tail ',p.n),
h('p',{id:'vira'},p.fim?h('i',null,'Film ',p.n):'Waiting'),
p.fim?h('h2',{id:'fim'},'Ready'):'Still filming')}
var P={preco:'35',n:1,aviso:false,extra:false,itens:[1,2,3],fim:false},R=ReactDOM.createRoot(document.getElementById('r'));
window.muda=function(x){Object.assign(P,x);ReactDOM.flushSync(function(){R.render(h(App,P))})};muda({});
window.sozinha=function(passos,s){var fotos=[],p={preco:'35',n:1,aviso:false,extra:false,itens:[1,2,3],fim:false};function dado(n){s=(s*1103515245+12345)&0x7fffffff;return (s>>>8)%n}
for(;passos--;){var q=dado(6),x={};if(q===0)x.preco=String(100+dado(900));if(q===1)x.n=1+dado(8);if(q===2)x.aviso=!p.aviso;if(q===3)x.extra=!p.extra;if(q===4)x.itens=[1,2,3,4,5].filter(function(){return dado(2)});if(q===5)x.fim=!p.fim;Object.assign(p,x);muda(x);fotos.push(document.getElementById('r').innerHTML)}return fotos}`

// O tradutor, em cada jeito de trocar. Roda no mundo isolado.
const TRADUTOR = `(function(modo){
var m=document.getElementById('m');if(!m)return 'sem pagina';
function folhas(p,l){for(var c=p.firstChild;c;c=c.nextSibling)if(c.nodeType===3)l.push(c);else folhas(c,l);return l}
function de(s){return 'DE '+s.replace(/^DE /,'')}
function novo(s){return document.createTextNode(s)}
var l=folhas(m,[]),i,t,p,n;
if(modo==='safari')for(i=0;i<l.length;i++){t=l[i];p=t.parentNode;n=t.nextSibling;t.remove();p.insertBefore(novo(de(t.data)),n)}
if(modo==='antes')for(i=0;i<l.length;i++){t=l[i];t.parentNode.insertBefore(novo(de(t.data)),t);t.remove()}
if(modo==='divide')for(i=0;i<l.length;i++){t=l[i];if(/^DE /.test(t.data)||t.data.length<3)continue;p=t.parentNode;n=t.nextSibling;t.remove();p.insertBefore(novo('DE '),n);p.insertBefore(novo(t.data.replace(/^DE /,'')),n)}
if(modo==='junta')Array.prototype.forEach.call(m.querySelectorAll('#gerar,#conta,li'),function(p){var s=p.textContent;while(p.firstChild)p.firstChild.remove();p.append(novo(de(s)))});
if(modo==='move'||modo==='clona'){p=m.querySelector('#misto');var a=p.querySelector('a'),b=modo==='clona'?a.cloneNode(true):a;var s=(p.textContent.match(/[0-9]+/)||[''])[0];while(p.firstChild)p.firstChild.remove();p.append(b,novo(' DE '+s))}
if(modo==='font')for(i=0;i<l.length;i++){t=l[i];var f=document.createElement('font'),g=document.createElement('font');f.setAttribute('style','vertical-align: inherit;');g.setAttribute('style','vertical-align: inherit;');g.textContent=de(t.data);f.append(g);t.replaceWith(f)}
return 'ok'})`

// Casos escritos à mão. `arvore` é o que o React desenha a partir de P; cada passo é { t: ... } no mundo do tradutor, { p: ... } na página ou { muda: ... } no React.
// Um passo de página ou de React que devolve algo diferente de `certo` reprova. As ajudas: q(sel), nt(texto), troca(caixa) e, na página, dizeres(caixa).
const AJUDA_T = `window.q=function(s){return document.querySelector(s)};window.nt=function(t){return document.createTextNode(t)};window.troca=function(p){[].slice.call(p.childNodes).forEach(function(t){if(t.nodeType===3&&t.data)t.replaceWith(nt('DE '+t.data.replace(/^DE /,'')))})}`
const AJUDA_P = `var h=React.createElement,F=React.Fragment;window.erros=[];window.cargas=0;window.addEventListener('error',function(e){erros.push(String(e.error&&(e.error.name+': '+e.error.message)||e.message))});
window.q=function(s){return document.querySelector(s)};
window.dizeres=function(p){return [].map.call((typeof p==='string'?q(p):p).childNodes,function(c){return c.nodeType===3?c.data:c.nodeType===1?'<'+(c.id||c.nodeName.toLowerCase())+'>':''}).join('')};
window.quadro=function(id){var f=document.createElement('iframe');f.id=id;f.srcdoc='<script>parent.cargas++<'+'/script>';return f};`
const pagina = (caso) => '<div id="r"></div><div id="porta"></div><script src="' + '%REACT%' + '"></script><script>' + AJUDA_P + 'window.P=' + JSON.stringify(caso.P) + ';' + (caso.antes ?? '') +
  ';function App(){return ' + caso.arvore + '}var R=ReactDOM.createRoot(q("#r"));window.muda=function(x){Object.assign(P,x);try{ReactDOM.flushSync(function(){R.render(h(App))})}catch(e){return e.name+": "+e.message}return erros.join()};' +
  'document.addEventListener("agora",function(){window.noAto=muda(P.noAto)});muda({})</script>'
const T = (t) => ({ t }), M = (muda) => ({ muda }), D = (p, certo) => ({ p, certo }), tudo = (sel, certo) => D(`dizeres(${JSON.stringify(sel)})`, certo)
const vezes = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat()
const CASOS = {
  // Os cinco do parecer.
  'contador retraduzido 60 vezes, depois o preço muda': { P: { preco: '35', n: 0 }, arvore: `h('p',{id:'p'},'Price: ',P.preco,' · Count: ',P.n)`, passos: [
    T('troca(q("#p"))'), ...vezes(60, (i) => T(`q("#p").lastChild.replaceWith(nt("DE ${i}"))`)), M({ preco: '105' }), tudo('#p', 'Price: 105 · Count: 0'),
    ...vezes(60, (i) => [M({ n: i + 1 }), T('troca(q("#p"))')]), M({ preco: '210' }), tudo('#p', 'Price: 210 · Count: 60'), D('q("#p").childNodes.length', 4)] },
  'widget com iframe troca um filho no meio: fica vivo, sem recarregar, e o preço muda': { P: { preco: '$9', n: 1, tem: true, selo: false },
    arvore: `h('div',{id:'c'},'Total: ',P.preco,P.selo?h('i',{id:'selo'},'NEW'):null,P.tem?h('div',{id:'loading'},'Loading'):null,' per month ',P.n)`, passos: [
      T('troca(q("#c"))'), D(`(async function(){var w=document.createElement('div');w.id='pagar';w.append(quadro('fr'),document.createElement('button'));q('#loading').replaceWith(w);window.w=w;for(var i=0;i<100&&!cargas;i++)await new Promise(function(r){setTimeout(r,20)});return cargas})()`, 1),
      M({ preco: '$29' }), tudo('#c', 'Total: $29<pagar> per month 1'), T('troca(q("#c"))'), M({ selo: true }), tudo('#c', 'Total: $29<pagar><selo> per month 1'), M({ tem: false, n: 2 }), tudo('#c', 'Total: $29<pagar><selo> per month 2'),
      D(`new Promise(function(r){setTimeout(function(){r([cargas,q('#pagar')===w,!!q('#pagar iframe'),!!q('#loading')].join())},60)})`, '1,true,true,false')] },
  'o React desmonta um vizinho no mesmo instante da tradução: ele não volta': { P: { velho: true, aviso: false, preco: '$9', noAto: { velho: false, aviso: true, preco: '$29' } },
    arvore: `h('div',{id:'p'},P.velho?h('div',{id:'velho'},'Old $5'):null,P.aviso?h('div',{id:'aviso'},'Card declined'):null,'Total: ',P.preco)`, passos: [
      T('troca(q("#p"));document.dispatchEvent(new Event("agora"))'), D('noAto', ''), tudo('#p', '<aviso>Total: $29'), M({ aviso: false, preco: '$39' }), tudo('#p', 'Total: $39')] },
  '<a> embrulhado em <span dir=rtl> com a frase inteira: sai o link e o preço é o novo, uma vez só': { P: { link: true, preco: '$9' }, arvore: `h('p',{id:'p'},'See ',P.link?h('a',{id:'a',href:'#x'},'plans'):null,' for ',P.preco)`, passos: [
    T(`var p=q('#p'),a=q('#a'),s=document.createElement('span');s.dir='rtl';s.append(nt('AR '),a,nt(' $9'));while(p.firstChild)p.firstChild.remove();p.append(s)`), M({ preco: '$19' }), D('q("#p").textContent', 'See plans for $19'),
    T(`var p=q('#p'),s=document.createElement('span');s.dir='rtl';s.append.apply(s,[].map.call(p.childNodes,function(c){return c.nodeType===3?nt('AR '+c.data):c}));while(p.firstChild)p.firstChild.remove();p.append(s)`), M({ link: false, preco: '$29' }), D('q("#p").textContent', 'See  for $29')] },
  'foco num <input> no meio do texto: o foco, o que foi digitado e a seleção ficam': { P: { n: 1, m: 5 }, arvore: `h('p',{id:'p'},'Pay ',P.n,' ',h('input',{id:'q',defaultValue:'abc'}),' or ',h('a',{id:'a',href:'#x'},'link'),' now ',P.m)`, passos: [
    T(`var p=q('#p');troca(p);p.append(q('#q'))`), D(`q('#q').focus(),q('#q').setSelectionRange(1,2),document.activeElement.id`, 'q'),
    M({ n: 2, m: 6 }), D(`[document.activeElement.id,q('#q').value,q('#q').selectionStart,q('#q').selectionEnd].join()`, 'q,abc,1,2'), tudo('#p', 'Pay 2 <q> or <a> now 6')] },
  // Os outros do pedido.
  'dois links trocados de ordem voltam à ordem do React, os mesmos, vivos': { P: { preco: 35 }, antes: `window.cliques=''`, arvore: `h('p',{id:'p'},'Go to ',h('a',{id:'a',href:'#x',onClick:function(){cliques+='a'}},'A'),' then ',h('a',{id:'b',href:'#y',onClick:function(){cliques+='b'}},'B'),' for ',P.preco)`, passos: [
    D(`window.a=q('#a'),window.b=q('#b'),1`, 1), T(`var p=q('#p'),a=q('#a'),b=q('#b');while(p.firstChild)p.firstChild.remove();p.append(b,nt(' DE dann '),a,nt(' DE 35'))`), M({ preco: 70 }), tudo('#p', 'Go to <a> then <b> for 70'), D(`q('#a')===a&&q('#b')===b&&(a.click(),b.click(),cliques)`, 'ab')] },
  'elemento com iframe fora da ordem não é mexido': { P: { preco: 35 }, arvore: `h('p',{id:'p'},'Go to ',h('b',{id:'b'},'B'),' then ',h('span',{id:'s'},h('iframe',{id:'fr',srcDoc:'<script>parent.cargas++<'+'/script>'})),' for ',P.preco)`, passos: [
    T(`var p=q('#p');troca(p);p.append(q('#b'))`), D(`(async function(){for(var i=0;i<100&&!cargas;i++)await new Promise(function(r){setTimeout(r,20)});return cargas})()`, 1), T(`var p=q('#p');p.insertBefore(q('#b'),null);p.prepend(nt('DE '))`), M({ preco: 70 }),
    D(`new Promise(function(r){setTimeout(function(){r([cargas,q('#p').textContent.replace(/[^0-9]/g,'')].join())},60)})`, '1,70')] },
  'texto condicional some e volta 20 vezes, traduzido a cada vez': { P: { n: 1, x: false }, arvore: `h('p',{id:'p'},'Scene ',P.n,P.x?' plus one':null,' of 9')`, passos: vezes(20, (i) => [T('troca(q("#p"))'), M({ x: i % 2 === 0, n: i }), tudo('#p', 'Scene ' + i + (i % 2 === 0 ? ' plus one' : '') + ' of 9')]) },
  'lista de 300 linhas, um número por linha, atualizada inteira': { P: { n: 7 }, arvore: `h('ul',{id:'u'},Array.apply(null,{length:300}).map(function(_,i){return h('li',{key:i},'Row ',i,' costs ',P.n)}))`, passos: [
    T('[].forEach.call(document.querySelectorAll("li"),troca)'), D(`(function(){var t=performance.now(),e=muda({n:12});window.ms=performance.now()-t;return e})()`, ''), D(`[].every.call(document.querySelectorAll('li'),function(l,i){return l.textContent==='Row '+i+' costs 12'})`, true), D('ms<400', true)] },
  'Suspense e portal: some, volta e muda traduzido': { P: { n: 1, dorme: false }, antes: `var NUNCA=new Promise(function(){});function Dorme(){if(P.dorme)throw NUNCA;return h(F,null,'lazy ',P.n,' tail')}`,
    arvore: `h(F,null,h('p',{id:'p'},'Before ',P.n,' ',h(React.Suspense,{fallback:'wait'},h(Dorme)),' after'),ReactDOM.createPortal(h(F,null,'In portal ',P.n,h('b',{id:'b'},'!')),q('#porta')))`, passos: [
      T('troca(q("#p"));troca(q("#porta"))'), M({ n: 2, dorme: true }), D(`q('#p').textContent+'|'+q('#porta').textContent`, 'Before 2 wait after|In portal 2!'), T('troca(q("#p"));troca(q("#porta"))'), M({ n: 3, dorme: false }), D(`q('#p').textContent+'|'+q('#porta').textContent`, 'Before 3 lazy 3 tail after|In portal 3!'), D('q("#porta").childNodes.length', 3)] },
  'traduz, volta ao original e traduz de novo': { P: { n: 1 }, arvore: `h('p',{id:'p'},'Scene ',P.n,' of 9')`, passos: [
    T(`window.o=[].slice.call(q('#p').childNodes);troca(q('#p'))`), T(`var p=q('#p');while(p.firstChild)p.firstChild.remove();p.append.apply(p,o)`), M({ n: 2 }), tudo('#p', 'Scene 2 of 9'), T('troca(q("#p"))'), M({ n: 3 }), tudo('#p', 'Scene 3 of 9')] },
  // O que o sorteio de árvores ensinou.
  'elementos embrulhados juntos num <span> voltam para a caixa, na ordem, e o embrulho fica vazio': { P: { n: 1 }, arvore: `h('p',{id:'p'},'Go to ',h('a',{id:'a',href:'#x'},'A'),' and ',h('a',{id:'b',href:'#y'},'B'),' for ',P.n)`, passos: [
    T(`var p=q('#p'),a=q('#a'),b=q('#b'),s=document.createElement('span');s.id='s';while(p.firstChild)p.firstChild.remove();s.append(b,nt(' AR '),a,nt(' AR 1'));p.append(s)`), M({ n: 2 }), tudo('#p', 'Go to <a> and <b> for 2<s>'), D('q("#s").childNodes.length', 0)] },
  'textos soltos com chave mudam de ordem: nada em dobro': { P: { l: [1, 2, 3], n: 5 }, arvore: `h('p',{id:'p'},P.l.map(function(i){return h(F,{key:i},h('b',{id:'b'+i},i),' item'+i+' ')}),P.n)`, passos: [
    T('troca(q("#p"))'), M({ l: [3, 1, 2] }), tudo('#p', '<b3> item3 <b1> item1 <b2> item2 5'), T('troca(q("#p"))'), M({ l: [2, 3], n: 6 }), tudo('#p', '<b2> item2 <b3> item3 6')] },
  'o que o próprio React tirou não volta': { P: { x: true, n: 1 }, arvore: `h('p',{id:'p'},P.x?'· ':null,h('i',{id:'i'}),P.n)`, passos: [T(`q('#p').lastChild.replaceWith(nt('DE 1'))`), M({ x: false, n: 2 }), tudo('#p', '<i>2')] },
  'vale a árvore que está na tela, não a cópia velha': { P: { n: 1, x: false }, arvore: `h('p',{id:'p'},'Scene ',P.n,P.x?' and more':null)`, passos: [M({ x: true }), T('troca(q("#p"))'), M({ n: 2 }), tudo('#p', 'Scene 2 and more')] },
  'sem texto estranho não há tradução: o que a página pôs no lugar fica sozinho': { P: { n: 1 }, arvore: `h('div',{id:'p'},'Loading ',P.n)`, passos: [D(`(function(){var w=document.createElement('b');w.id='w';q('#p').replaceChildren(w);return 1})()`, 1), M({ n: 2 }), tudo('#p', '<w>'),
    D(`q('#p').innerHTML=' <b id="w"></b> ',1`, 1), M({ n: 3 }), tudo('#p', ' <w> ')] },
  'o tradutor junta dois textos num <font> só': { P: { a: 'Generate for ', n: 35 }, arvore: `h('button',{id:'p'},P.a,P.n)`, passos: [
    T(`var f=document.createElement('font'),g=document.createElement('font');g.textContent='DE Generate for 35';f.append(g);q('#p').replaceChildren(f)`), M({ n: 70 }), tudo('#p', 'Generate for 70'), T(`q('#p').firstChild.replaceWith(nt('ES Generar por '))`), M({ a: 'Pay ' }), tudo('#p', 'Pay 70')] },
  'comentário do servidor e conteúdo trocado de uma vez': { P: { n: 9, x: true }, arvore: `h('p',{id:'p'},P.x?'$':null,P.n,' / 1')`, passos: [T(`q('#p').insertBefore(document.createComment(' '),q('#p').childNodes[1]);q('#p').innerHTML='DE $9 / 1'`), M({ x: false, n: 8 }), tudo('#p', '8 / 1')] },
  'nó que não é do React, com a página traduzida por <font>: mesmo erro do navegador, e ele fica': { P: { n: 1 }, arvore: `h('p',{id:'p'},'Scene ',P.n)`, passos: [
    D(`(function(){var a=document.createElement('div'),b=document.createElement('div'),c=document.createElement('div');a.id='sa';b.id='sb';c.id='sc';c.append(document.createElement('iframe'));a.append(c);document.body.append(a,b);b.append(c);return 1})()`, 1),
    T(`[].slice.call(q('#p').childNodes).forEach(function(t){var f=document.createElement('font');f.textContent='FR '+t.data;t.replaceWith(f)})`), M({ n: 2 }), D(`(function(){try{q('#sa').removeChild(q('#sc'))}catch(e){return e.name+' '+q('#sb').contains(q('#sc'))}return 'sem erro'})()`, 'NotFoundError true'), D('q("#p").textContent', 'FR Scene 2')] },
  'limite conhecido: embrulho de texto que não é <font> não cai (o número só acerta na próxima troca da caixa)': { P: { n: 1, x: true }, arvore: `h('p',{id:'p'},P.x?'Only ':null,P.n)`, passos: [
    T(`[].slice.call(q('#p').childNodes).forEach(function(t){var s=document.createElement('span');s.textContent='DE '+t.data;t.replaceWith(s)})`), M({ n: 2 }), M({ x: false }), D('!!q("#p")', true)] },
}

const windows = process.platform === 'win32'
const navegador = windows ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : ['/usr/bin/microsoft-edge', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => existsSync(p))
assert(navegador && existsSync(navegador), 'sem navegador para a prova')
// sobra de rodada antiga deste mesmo teste (o navegador demora a soltar o perfil)
for (const d of readdirSync(tmpdir())) if (d.startsWith('trad-safari-3012-')) try { if (Date.now() - statSync(join(tmpdir(), d)).mtimeMs > 6e5) rmSync(join(tmpdir(), d), { recursive: true, force: true }) } catch { /* fica para a próxima */ }
const dir = mkdtempSync(join(tmpdir(), 'trad-safari-3012-'))
writeFileSync(join(dir, 'react.js'), ['react/umd/react', 'react-dom/umd/react-dom'].map((p) => readFileSync('node_modules/' + p + '.production.min.js', 'utf8')).join('\n'))
// O React que as páginas do app usam é o que o Next embute, não o de node_modules/react-dom.
const doNext = (p) => readFileSync('node_modules/next/dist/compiled/' + p, 'utf8')
const NEXT = { 'next/dist/compiled/react': doNext('react/cjs/react.production.min.js'), 'next/dist/compiled/scheduler': doNext('scheduler/cjs/scheduler.production.min.js'), 'react-dom': doNext('react-dom/cjs/react-dom.production.min.js') }
const monta = (mods) => '(function(){var F={' + Object.entries(mods).map(([n, c]) => JSON.stringify(n) + ':function(exports,module,require){' + c + '\n}').join(',') + '},C={};return function R(n){if(!C[n]){C[n]={exports:{}};F[n](C[n].exports,C[n],R)}return C[n].exports}})()'
writeFileSync(join(dir, 'next.js'), 'var R=' + monta(NEXT) + ';window.React=R("next/dist/compiled/react");window.ReactDOM=R("react-dom");delete window.R')
writeFileSync(join(dir, 'arvores.js'), ARVORES)
const edge = spawn(navegador, ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-extensions', '--no-first-run', '--disable-background-networking',
  '--user-data-dir=' + join(dir, 'perfil'), '--remote-debugging-port=0', 'about:blank'], { windowsHide: true, stdio: 'ignore' })
let ws, falhas = 0
const diz = (ok, nome, extra = '') => { if (!ok) falhas++; console.log((ok ? '  ok  ' : 'FALHA ') + nome + (ok || !extra ? '' : ' → ' + String(extra).slice(0, 900))) }
try {
  const porta = join(dir, 'perfil', 'DevToolsActivePort')
  for (let i = 0; i < 150 && !existsSync(porta); i++) await espera(100)
  const abas = await fetch('http://127.0.0.1:' + parseInt(readFileSync(porta, 'utf8')) + '/json/list').then((r) => r.json())
  ws = new WebSocket(abas.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((r) => { ws.onopen = r })
  let id = 0, mundo = 0
  const espera1 = new Map(), avisos = []
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { espera1.get(m.id)?.(m); espera1.delete(m.id) } else for (const a of avisos) a(m) }
  const cdp = (method, params = {}) => new Promise((ok, nao) => { espera1.set(++id, (m) => m.error ? nao(Error(m.error.message)) : ok(m.result)); ws.send(JSON.stringify({ id, method, params })) })
  const js = async (expression, contextId) => {
    const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, ...(contextId ? { contextId } : {}) })
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description?.split('\n')[0] || r.exceptionDetails.text)
    return r.result.value
  }
  await cdp('Page.enable'); await cdp('Runtime.enable')
  let conta = 0
  const abre = async (script, corpo = '<div id="r"></div><script src="react.js"></script><script>' + APP + '</script>', inteira = null) => {
    const f = join(dir, 'p' + (++conta) + '.html')
    writeFileSync(f, inteira ?? '<!doctype html><html><head><meta charset="utf-8">' + (script ? '<script>' + script + '</script>' : '') + '</head><body>' + corpo + '</body></html>')
    const pronto = new Promise((r) => { const a = (m) => { if (m.method === 'Page.loadEventFired') { avisos.splice(avisos.indexOf(a), 1); r() } }; avisos.push(a) })
    const { frameId } = await cdp('Page.navigate', { url: pathToFileURL(f).href }); await pronto
    mundo = (await cdp('Page.createIsolatedWorld', { frameId, worldName: 'tradutor' })).executionContextId
  }
  const traduz = (modo) => js(TRADUTOR + '(' + JSON.stringify(modo) + ')', mundo)
  const muda = (x) => js('(function(){try{muda(' + JSON.stringify(x) + ');return ""}catch(e){return e.name+": "+e.message}})()')
  const foto = () => js('(function(){var q=function(s){var e=document.querySelector(s);return e?e.textContent:null};return {main:!!document.getElementById("m"),erros:erros.slice(),gerar:q("#gerar"),conta:q("#conta"),misto:q("#misto"),aviso:q("#aviso"),lista:q("#lista"),vira:q("#vira"),antes:q("#antes"),fim:q("#fim"),links:document.querySelectorAll("#misto a").length,tudo:q("#m")}})()')

  // 1. Todos os jeitos de traduzir × todas as mudanças da tela, e 600 passos sorteados com tradução no meio.
  const passos = [{ preco: '70' }, { aviso: true }, { n: 2, extra: true }, { itens: [2, 3, 4] }, { fim: true }, { aviso: false, extra: false }, { preco: '105', n: 3 }, { itens: [4] }, { fim: false }]
  const caminho = async (script, modos) => {
    await abre(script)
    let erro = ''
    for (const [i, x] of passos.entries()) {
      if (modos[i % modos.length]) await traduz(modos[i % modos.length])
      erro ||= await muda(x)
      if (erro) break
    }
    return { erro, ...(await foto()) }
  }
  const certo = (f) => f.main && !f.erro && !f.erros.length && /105/.test(f.gerar) && !/35|70/.test(f.gerar) && /3/.test(f.conta) && !/[12]/.test(f.conta) && !/plus/.test(f.conta) &&
    f.aviso === null && (f.lista.match(/Item/g) || []).length === 1 && /4/.test(f.lista) && !/[123]/.test(f.lista) && /105/.test(f.misto) && !/35|70/.test(f.misto) && f.links === 1 && f.fim === null &&
    !/Extra|[12]/.test(f.antes) && /3/.test(f.antes) && (f.vira.match(/Waiting/g) || []).length === 1 && !/Film/.test(f.vira) && !/Ready/.test(f.tudo)
  const sorteio = async (script, passosN, semente) => {
    let s = semente; const dado = (n) => (s = (s * 1103515245 + 12345) & 0x7fffffff) % n
    await abre(script)
    const P = { preco: '35', n: 1, aviso: false, extra: false, itens: [1, 2, 3], fim: false }
    for (let i = 0; i < passosN; i++) {
      if (dado(3) === 0) await traduz(['safari', 'antes', 'divide', 'junta', 'move', 'clona'][dado(6)])
      const x = [() => ({ preco: String(100 + dado(900)) }), () => ({ n: 1 + dado(8) }), () => ({ aviso: !P.aviso }), () => ({ extra: !P.extra }), () => ({ itens: [1, 2, 3, 4, 5].filter(() => dado(2)) }), () => ({ fim: !P.fim })][dado(6)]()
      Object.assign(P, x)
      const erro = await muda(x), f = await foto(), numeros = (t) => (t.match(/\d{3}/g) || []).join()
      if (erro || !f.main || f.erros.length || ('preco' in x && numeros(f.gerar) !== P.preco) || ('aviso' in x && (f.aviso !== null) !== P.aviso) || ('fim' in x && (f.fim !== null) !== P.fim) || (('extra' in x || 'n' in x) && (f.antes.match(/Extra/g) || []).length !== (P.extra ? 1 : 0)) || ('n' in x && (f.antes.match(/\d/g) || []).join() !== String(P.n)) || f.links !== 1 ||
        ('itens' in x && (f.lista.match(/\d/g) || []).sort().join() !== P.itens.join())) return { i, x, erro, f }
    }
    return { ok: true }
  }
  if (quer('jeitos')) {
    for (const modos of [['safari'], ['antes'], ['divide'], ['junta'], ['move'], ['clona'], ['font'], ['safari', null, 'junta', 'move'], ['safari', 'divide', 'clona', null, 'antes'], [null]]) {
      const f = await caminho(ATUAL, modos)
      diz(certo(f), 'traduz ' + modos.map((m) => m ?? 'nada').join('+') + ': sem quebra, número certo, nada em dobro', JSON.stringify(f))
    }
    if (NO_AR) { const f = await caminho(NO_AR, ['safari']); diz(!certo(f), 'controle: a versão que está no ar quebra com o Safari') }
    { await abre(ATUAL); await traduz('junta'); await muda({ preco: '70' }); await js('document.querySelector("#gerar").click();document.querySelector("#link").click()'); diz(await js('cliques') === 2, 'o botão e o link continuam vivos depois de traduzidos') }
    for (const semente of [7, 3012, 990017]) { const r = await sorteio(ATUAL, 200, semente); diz(r.ok, 'sorteio ' + semente + ' com tradução: 200 passos', JSON.stringify(r)) }
  }

  // 2. Página não traduzida: igual à de um navegador sem o script.
  const CORPO = '<div id="a"><div id="card"><iframe></iframe></div></div><div id="b"></div><p id="t">Loading</p><p id="w">um dois</p><dialog id="d">oi</dialog><div id="g">fica</div>'
  const ATAQUE = `(async function(){var o={},q=function(s){return document.querySelector(s)},tick=function(){return new Promise(function(r){setTimeout(r,0)})},tenta=function(f){try{f();return 'sem erro'}catch(e){return e.name}};
var velho=document.createElement('div');velho.innerHTML='<i>carregando</i>';q('#b').appendChild(velho);await tick();var pagar=document.createElement('div');pagar.innerHTML='<iframe></iframe><button>Pay</button>';velho.replaceWith(pagar);await tick();o.troca=q('#b').innerHTML;
o.depois=tenta(function(){q('#b').removeChild(velho)});o.vivo=!!q('#b iframe');
q('#t').innerHTML='<span class="x">$9</span><span class="y">/mo</span>';await tick();o.spans=q('#t').innerHTML;
q('#g').remove();await tick();o.fantasma=!!q('#g');
var card=q('#card');q('#b').appendChild(card);await tick();o.mover=tenta(function(){q('#a').removeChild(card)});o.ficou=q('#b').contains(card);
var r=document.createRange(),txt=q('#w').firstChild;r.selectNodeContents(txt);var mark=document.createElement('mark');r.surroundContents(mark);await tick();o.marca=tenta(function(){q('#w').removeChild(txt)});o.texto=q('#w').innerHTML;
o.alheio=tenta(function(){q('#b').removeChild(document.createElement('i'))});o.ref=tenta(function(){q('#b').insertBefore(document.createElement('i'),document.createElement('u'))});
q('#d').showModal();await tick();o.modal=q('#d').matches(':modal');
q('#b').replaceChildren(document.createElement('hr'),'fim');await tick();o.filhos=q('#b').innerHTML;var solto=q('#b').lastChild;q('#b').textContent='Cue 1';await tick();solto.nodeValue='velho';o.legenda=q('#b').textContent+solto.isConnected;
o.nome=Node.prototype.removeChild.call(q('#b'),q('#b').firstChild).nodeName;return JSON.stringify(o)})()`
  if (quer('puro')) {
    await abre(ATUAL); const a = await js('sozinha(600,42)'); await abre(''); const b = await js('sozinha(600,42)')
    diz(a.length === 600 && JSON.stringify(a) === JSON.stringify(b), 'React sem tradução: HTML igual ao de uma página sem o script, 600 passos')
    await abre(ATUAL, CORPO); const nosso = await js(ATAQUE); await abre('', CORPO); const puro = await js(ATAQUE)
    diz(nosso === puro, 'trocas, movimento, janela, legenda e erros da página iguais aos do navegador puro', nosso + '\n' + puro)
    const cru = async (script) => { await abre(script, '<div id="r"></div><div id="cru"></div><script src="react.js"></script><script>' + APP + ';' + CRU + '</script>'); const l = []; for (let s = 1; s <= 20; s++) l.push(...await js(`cru(${s},300)`)); return l }
    const c = await cru(ATUAL), d = await cru(''), erros = d.filter((l) => /→ \w+\|/.test(l)).length, dif = c.findIndex((l, i) => l !== d[i])
    diz(dif < 0 && c.length === d.length && erros > 1000, c.length + ' operações cruas no DOM, ' + erros + ' delas com erro: tudo igual ao navegador puro', dif < 0 ? c.length + ' × ' + d.length : c[dif] + '\n' + d[dif])
    await abre(ATUAL, '<p id="v">0</p>')
    const ms = await js('(async function(){var v=document.getElementById("v"),t=performance.now();for(var i=0;i<5000;i++){v.textContent="cue "+i;if(i%50===0)await 0}await new Promise(function(r){setTimeout(r,0)});return performance.now()-t})()')
    diz(ms < 900, 'legenda viva: 5.000 trocas de texto em ' + Math.round(ms) + ' ms')
  }

  // 3. Os casos escritos à mão, no React de node_modules e no do Next.
  const caso = async (script, c, react) => {
    await abre(script, pagina(c).replace('%REACT%', react)); await js(AJUDA_T, mundo)
    for (const [i, s] of c.passos.entries()) {
      if (s.t) { await js('(function(){' + s.t + '})()', mundo); continue }
      const r = s.muda ? await js('muda(' + JSON.stringify(s.muda) + ')') : await js(s.p), quero = s.muda ? '' : s.certo
      if (r !== quero) return 'passo ' + (i + 1) + ' ' + JSON.stringify(s.muda ?? s.p).slice(0, 120) + ': veio ' + JSON.stringify(r) + ', o certo é ' + JSON.stringify(quero) + ' · ' + await js('document.getElementById("r").innerHTML.slice(0,400)')
    }
    return ''
  }
  const nomes = Object.keys(CASOS)
  if (quer('casos')) for (const nome of nomes) { const r = await caso(ATUAL, CASOS[nome], 'react.js').catch((e) => String(e)); diz(!r, nome, r) }

  // 4. O React do Next: a chave e as etiquetas da árvore existem lá, e os casos passam nele. Se um dia mudarem, é aqui que fica vermelho.
  if (quer('next')) {
    const ruins = []
    for (const nome of nomes) { const r = await caso(ATUAL, CASOS[nome], 'next.js').catch((e) => String(e)); if (r) ruins.push(nome + ': ' + r) }
    diz(!ruins.length, 'React do Next (' + await js('ReactDOM.version') + '): os ' + nomes.length + ' casos', ruins.join('\n'))
    // a página inteira feita no servidor e hidratada, como o Next faz: <html> e <body> são do React, e um pedaço com Suspense hidrata depois
    const DOC = `var h=React.createElement,tarde={},P={n:1,preco:35,x:false};tarde.p=new Promise(function(r){tarde.solta=function(){tarde.feito=true;r()}});
function Tarde(p){if(p.cliente&&!tarde.feito)throw tarde.p;return h('p',{id:'tarde'},'Late ',P.n,' of ',9)}
function Doc(p){return h('html',{lang:'en'},h('head',null,h('script',{id:'k',dangerouslySetInnerHTML:{__html:p.script}})),h('body',null,h('main',{id:'m'},h('button',{id:'gerar'},'Generate for ',P.preco,' credits'),h('p',{id:'misto'},'See ',h('a',{href:'#'},'plans'),' for ',P.preco,P.x?' extra':null),h('div',{id:'bloco'},h(React.Suspense,{fallback:'wait'},h(Tarde,p)))),h('script',{src:'next.js'}),h('script',{src:'doc.js'}),'loose ',P.n))}`
    const req = vm.runInThisContext(monta({ ...NEXT, servidor: doNext('react-dom/cjs/react-dom-server-legacy.browser.production.min.js') }))
    const servida = (script) => '<!doctype html>' + req('servidor').renderToString(vm.runInThisContext('(function(React){' + DOC + ';return h(Doc,{script:' + JSON.stringify(script) + '})})')(req('next/dist/compiled/react')))
    writeFileSync(join(dir, 'doc.js'), DOC + `;window.erros=[];window.addEventListener('error',function(e){erros.push(String(e.error&&(e.error.name+': '+e.error.message)||e.message))});
window.liga=function(){var s=document.getElementById('k').innerHTML;window.R=ReactDOM.hydrateRoot(document,h(Doc,{cliente:1,script:s}),{onRecoverableError:function(){}});window.muda=function(x){Object.assign(P,x);try{ReactDOM.flushSync(function(){R.render(h(Doc,{cliente:1,script:s}))})}catch(e){return e.name+': '+e.message}return erros.join()}};
window.etiquetas=function(){var f=function(n){var k=Object.keys(n).filter(function(k){return k.indexOf('__reactFiber$')===0})[0];return k&&n[k]},m=f(document.getElementById('m')),t=f([].filter.call(document.getElementById('gerar').childNodes,function(c){return c.data==='35'})[0]),r=m,s=null,b;while(r.return)r=r.return;(function vai(x){for(;x&&!s;x=x.sibling){if(x.tag===18)s=x;vai(x.child)}})(r.stateNode.current.child);b=f(document.body);return [m&&m.tag,t&&t.tag,r.tag,r.stateNode.containerInfo===document,r.stateNode.current===r||r.stateNode.current===r.alternate,b&&b.tag,s?s.tag:0].join()}`)
    const liga = async () => { await js('liga()'); for (let i = 0; i < 100 && !(await js('Object.keys(document.body).length')); i++) await espera(20) }
    await abre('', '', servida(ATUAL)); await liga(); const antes = await js('etiquetas()'); await js('tarde.solta()'); await espera(80); const depois = await js('etiquetas()')
    diz(antes === '5,6,3,true,true,27,18' && depois === '5,6,3,true,true,27,0', 'React do Next: __reactFiber$, elemento 5, texto 6, raiz 3 com stateNode.current, <body> 27, pedaço não hidratado 18', antes + ' | ' + depois)
    diz(await js(`(function(){var c=document.createElement('div'),R=ReactDOM.createRoot(c),p=document.createElement('div');ReactDOM.flushSync(function(){R.render(ReactDOM.createPortal('x',p))});var n=p.firstChild,k=Object.keys(n).filter(function(k){return k.indexOf('__reactFiber$')===0})[0],f=n[k].return;return f.tag+' '+(f.stateNode.containerInfo===p)})()`) === '4 true', 'React do Next: portal 4 com stateNode.containerInfo')
    const numeros = `[q0('#gerar'),q0('#misto'),q0('#tarde'),(function(){var t='';for(var c=document.body.firstChild;c;c=c.nextSibling)if(c.nodeType===3||c.nodeName==='FONT')t+=c.textContent;return t.replace(/\\D/g,'')})()].join('|')`.replace(/q0\(/g, '(function(s){var e=document.querySelectorAll(s);return e.length===1?e[0].textContent.replace(/\\D/g,""):"!"+e.length})(')
    for (const modo of ['igual', 'junta', 'divide', 'font']) for (const ordem of [['liga', 'traduz', 'solta'], ['liga', 'solta', 'traduz'], ['traduz', 'liga', 'solta']]) {
      await abre('', '', servida(ATUAL)); await js(TRADUTOR_FALSO.replace('[data-traduz]', 'body'), mundo)
      const tr = () => js(`document.documentElement.setAttribute('data-modo','${modo}');document.dispatchEvent(new Event('traduz'))`)
      for (const o of ordem) { if (o === 'liga') await liga(); if (o === 'traduz') await tr(); if (o === 'solta') { await js('tarde.solta()'); await espera(60) } }
      let erro = ''
      for (const x of [{ preco: 70 }, { n: 2, x: true }, { preco: 105, n: 3, x: false }]) { erro ||= await js('muda(' + JSON.stringify(x) + ')').catch((e) => String(e)); await tr() }
      const v = erro || await js(numeros).catch((e) => String(e))
      diz(v === '105|105|39|3', 'página do servidor, ' + modo + ', ' + ordem.join(' → '), v)
    }
  }

  // 5. Árvores de React sorteadas, contra uma cópia nunca traduzida.
  const arvores = async (script, jogos, sementes, n, react) => {
    const pronta = async () => { await abre(script, '<script src="' + react + '"></script><script src="arvores.js"></script>'); await js(TRADUTOR_FALSO, mundo) }
    await pronta()
    for (const modos of jogos) for (const semente of sementes) { const r = await js(`arvore(${JSON.stringify({ modos, semente, passos: n })})`); if (r) return { modos, ...r } }
    return null
  }
  const JOGOS = ['', 'igual', 'antes,divide', 'junta', 'ordem', 'volta', 'rtl', 'font', 'font,fontjunta', 'igual,antes,divide,junta,ordem,volta,rtl', 'igual,junta,original'], seg = (de, n) => Array.from({ length: n }, (_, i) => de + i)
  if (quer('arvores')) for (const react of ['react.js', 'next.js']) { const r = await arvores(ATUAL, JOGOS, seg(react === 'react.js' ? 1 : 1001, 12), 120, react); diz(!r, JOGOS.length * 12 + ' árvores sorteadas × 120 passos, traduzidas, em ' + react, JSON.stringify(r)) }

  // 6. Cada peça é necessária.
  if (quer('defeitos')) for (const [nome, de, para] of [
    ['sem exigir o texto estranho', 'if(!e.some(function(x){return x.textContent.trim()}))return l;', 'if(!l.some(falta))return l;'],
    ['aceita espaço em branco como prova', 'x.textContent.trim()', 'x'],
    ['não anota o que o React tirou', 'if(no.nodeType===3)fora.set(no,1)', ''],
    ['mexe em elemento com iframe ou foco', '&&leve(n)', ''],
    ['usa a cópia velha da árvore', 'filhos(atual(f),l)', 'filhos(f,l)'],
    ['deixa o texto estranho na tela', 'e.forEach(function(x){if(x.parentNode)tira.call(x.parentNode,x)});', ''],
    ['não devolve a caixa ao tirar', 'if(no.parentNode!==this)traz(no);', ''],
    ['não devolve a caixa ao gravar', 'if(this.nodeType===3&&!this.parentNode)traz(this);', ''],
    ['não devolve a caixa antes de pôr', '{traz(no,1);no=naTela(no)||no}', '{}'],
    ['não olha dentro do embrulho', 'else if(l.some(x.contains,x))colhe(x)', ''],
    ['não arruma a ordem', '{poe.call(c,n,y);x=n}', '{}'],
    ['deixa o elemento preso no embrulho', '(x!==n||a&&', '(x===n&&a&&'],
    ['sem o próximo irmão esperado', '&&i<l.length;)ref=l[i++];', '&&0;);'],
    ['desce em portal', '[4,26,27].indexOf(f.tag)<0', '1'],
    ['nó de fora do React perde o erro', "chave&&!lugar.has(no)&&(no.parentNode||no).nodeName!=='FONT'", '0'],
  ]) {
    assert.equal(ATUAL.split(de).length, 2, 'mutante sem âncora: ' + nome)
    const m = ATUAL.replace(de, () => para)
    let pego = ''
    for (const n of nomes) if (!pego && await caso(m, CASOS[n], 'react.js').catch((e) => String(e))) pego = n
    if (!pego) { const r = await arvores(m, JOGOS, seg(1, 6), 120, 'react.js'); if (r) pego = 'árvore sorteada, ' + r.erro.slice(0, 60) }
    diz(pego, 'defeito plantado percebido: ' + nome + ' (' + pego + ')')
  }
} finally {
  try { ws?.send(JSON.stringify({ id: 999999, method: 'Browser.close' })) } catch { /* já fechou */ }
  for (let i = 0; i < 40 && edge.exitCode === null; i++) await espera(100)
  if (edge.exitCode === null) edge.kill()
  for (const fim = Date.now() + 3000; existsSync(dir) && Date.now() < fim;) { await espera(150); try { rmSync(dir, { recursive: true, force: true }) } catch { /* o navegador ainda está saindo */ } }
  // se ainda estiver ocupado, a próxima rodada varre
}
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo')
process.exitCode = falhas ? 1 : 0
