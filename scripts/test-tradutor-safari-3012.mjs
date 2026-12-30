// O Safari traduz a página trocando texto por texto. Aqui o tradutor roda num mundo isolado do navegador (fora dos protótipos da página, como o de verdade),
// o React é o de produção, e a página sem o script é o controle. Só dados de ensaio, sem rede. Node 22+.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { setTimeout as espera } from 'node:timers/promises'

const doTexto = (t) => { const s = t.slice(t.indexOf('TRADUTOR_2912 = `') + 17); return s.slice(0, s.indexOf('`')) }
const ATUAL = doTexto(readFileSync('lib/tradutor2912.ts', 'utf8').replace(/\r\n/g, '\n'))
let NO_AR = null
try { NO_AR = doTexto(execFileSync('git', ['show', '1eb43594f:lib/tradutor2912.ts'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\r\n/g, '\n')) } catch { /* cópia rasa: o controle fica com a página sem script */ }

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
window.muda=function(x){Object.assign(P,x);ReactDOM.flushSync(function(){R.render(h(App,P))})};muda({});`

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

const windows = process.platform === 'win32'
const navegador = windows ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : ['/usr/bin/microsoft-edge', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => existsSync(p))
assert(navegador && existsSync(navegador), 'sem navegador para a prova')
const dir = mkdtempSync(join(tmpdir(), 'trad-safari-3012-'))
writeFileSync(join(dir, 'react.js'), ['react/umd/react', 'react-dom/umd/react-dom'].map((p) => readFileSync('node_modules/' + p + '.production.min.js', 'utf8')).join('\n'))
const edge = spawn(navegador, ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-extensions', '--no-first-run', '--disable-background-networking',
  '--user-data-dir=' + join(dir, 'perfil'), '--remote-debugging-port=0', 'about:blank'], { windowsHide: true, stdio: 'ignore' })
let ws, falhas = 0
const diz = (ok, nome, extra = '') => { if (!ok) falhas++; console.log((ok ? '  ok  ' : 'FALHA ') + nome + (ok || !extra ? '' : ' → ' + String(extra).slice(0, 300))) }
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
  const abre = async (script, corpo = '<div id="r"></div><script src="react.js"></script><script>' + APP + '</script>') => {
    const f = join(dir, 'p' + (++conta) + '.html')
    writeFileSync(f, '<!doctype html><html><head><meta charset="utf-8">' + (script ? '<script>' + script + '</script>' : '') + '</head><body>' + corpo + '</body></html>')
    const pronto = new Promise((r) => { const a = (m) => { if (m.method === 'Page.loadEventFired') { avisos.splice(avisos.indexOf(a), 1); r() } }; avisos.push(a) })
    const { frameId } = await cdp('Page.navigate', { url: pathToFileURL(f).href }); await pronto
    mundo = (await cdp('Page.createIsolatedWorld', { frameId, worldName: 'tradutor' })).executionContextId
  }
  const traduz = (modo) => js(TRADUTOR + '(' + JSON.stringify(modo) + ')', mundo)
  const muda = (x) => js('(function(){try{muda(' + JSON.stringify(x) + ');return ""}catch(e){return e.name+": "+e.message}})()')
  const foto = () => js('(function(){var q=function(s){var e=document.querySelector(s);return e?e.textContent:null};return {main:!!document.getElementById("m"),erros:erros.slice(),gerar:q("#gerar"),conta:q("#conta"),misto:q("#misto"),aviso:q("#aviso"),lista:q("#lista"),vira:q("#vira"),antes:q("#antes"),fim:q("#fim"),links:document.querySelectorAll("#misto a").length,tudo:q("#m")}})()')

  // 1. Todos os jeitos de traduzir × todas as mudanças da tela.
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
  for (const modos of [['safari'], ['antes'], ['divide'], ['junta'], ['move'], ['clona'], ['font'], ['safari', null, 'junta', 'move'], ['safari', 'divide', 'clona', null, 'antes'], [null]]) {
    const f = await caminho(ATUAL, modos)
    diz(certo(f), 'traduz ' + modos.map((m) => m ?? 'nada').join('+') + ': sem quebra, número certo, nada em dobro', JSON.stringify(f))
  }
  if (NO_AR) { const f = await caminho(NO_AR, ['safari']); diz(!certo(f), 'controle: a versão que está no ar quebra com o Safari') }
  { await abre(ATUAL); await traduz('junta'); await muda({ preco: '70' }); await js('document.querySelector("#gerar").click();document.querySelector("#link").click()'); diz(await js('cliques') === 2, 'o botão e o link continuam vivos depois de traduzidos') }

  // 2. Sorteio: 600 passos com tradução e mudança em qualquer ordem.
  const sorteio = async (script, passosN, comTradutor, semente) => {
    let s = semente; const dado = (n) => (s = (s * 1103515245 + 12345) & 0x7fffffff) % n
    await abre(script)
    const P = { preco: '35', n: 1, aviso: false, extra: false, itens: [1, 2, 3], fim: false }, fotos = []
    for (let i = 0; i < passosN; i++) {
      if (comTradutor && dado(3) === 0) await traduz(['safari', 'antes', 'divide', 'junta', 'move', 'clona'][dado(6)])
      const x = [() => ({ preco: String(100 + dado(900)) }), () => ({ n: 1 + dado(8) }), () => ({ aviso: !P.aviso }), () => ({ extra: !P.extra }), () => ({ itens: [1, 2, 3, 4, 5].filter(() => dado(2)) }), () => ({ fim: !P.fim })][dado(6)]()
      Object.assign(P, x)
      const erro = await muda(x), f = await foto()
      if (!comTradutor) { fotos.push(await js('document.getElementById("r").innerHTML')); if (erro) return { i, erro }; continue }
      const numeros = (t) => (t.match(/\d{3}/g) || []).join()
      if (erro || !f.main || f.erros.length || ('preco' in x && numeros(f.gerar) !== P.preco) || ('aviso' in x && (f.aviso !== null) !== P.aviso) || ('fim' in x && (f.fim !== null) !== P.fim) || (('extra' in x || 'n' in x) && (f.antes.match(/Extra/g) || []).length !== (P.extra ? 1 : 0)) || ('n' in x && (f.antes.match(/\d/g) || []).join() !== String(P.n)) || f.links !== 1 ||
        ('itens' in x && (f.lista.match(/\d/g) || []).sort().join() !== P.itens.join())) return { i, x, erro, f }
    }
    return { ok: true, fotos }
  }
  for (const semente of [7, 3012, 990017]) { const r = await sorteio(ATUAL, 200, true, semente); diz(r.ok, 'sorteio ' + semente + ' com tradução: 200 passos', JSON.stringify(r)) }
  { const a = await sorteio(ATUAL, 160, false, 42), b = await sorteio('', 160, false, 42); diz(a.ok && b.ok && JSON.stringify(a.fotos) === JSON.stringify(b.fotos), 'página não traduzida: HTML igual ao de uma página sem o script, 160 passos') }

  // 3. Página não traduzida: o que os nossos scripts, o Stripe e um widget fazem sai igual ao navegador puro.
  const CORPO = '<div id="a"><div id="card"><iframe></iframe></div></div><div id="b"></div><p id="t">Loading</p><p id="w">um dois</p><dialog id="d">oi</dialog><div id="g">fica</div>'
  const ATAQUE = `(async function(){var o={},q=function(s){return document.querySelector(s)},tick=function(){return new Promise(function(r){setTimeout(r,0)})},tenta=function(f){try{f();return 'sem erro'}catch(e){return e.name}};
var velho=document.createElement('div');velho.innerHTML='<i>carregando</i>';q('#b').appendChild(velho);await tick();var pagar=document.createElement('div');pagar.innerHTML='<iframe></iframe><button>Pay</button>';velho.replaceWith(pagar);await tick();o.troca=q('#b').innerHTML;
q('#t').innerHTML='<span class="x">$9</span><span class="y">/mo</span>';await tick();o.spans=q('#t').innerHTML;
q('#g').remove();await tick();o.fantasma=!!q('#g');
var card=q('#card');q('#b').appendChild(card);await tick();o.mover=tenta(function(){q('#a').removeChild(card)});o.ficou=q('#b').contains(card);
var r=document.createRange(),txt=q('#w').firstChild;r.selectNodeContents(txt);var mark=document.createElement('mark');r.surroundContents(mark);await tick();o.marca=tenta(function(){q('#w').removeChild(txt)});o.texto=q('#w').innerHTML;
o.alheio=tenta(function(){q('#b').removeChild(document.createElement('i'))});o.ref=tenta(function(){q('#b').insertBefore(document.createElement('i'),document.createElement('u'))});
q('#d').showModal();await tick();o.modal=q('#d').matches(':modal');
q('#b').replaceChildren(document.createElement('hr'),'fim');await tick();o.filhos=q('#b').innerHTML;
o.nome=Node.prototype.removeChild.call(q('#b'),q('#b').firstChild).nodeName;return JSON.stringify(o)})()`
  await abre(ATUAL, CORPO); const nosso = await js(ATAQUE)
  await abre('', CORPO); const puro = await js(ATAQUE)
  diz(nosso === puro, 'trocas, movimento, janela e erros da página iguais aos do navegador puro', nosso + '\n' + puro)
  await abre(ATUAL, '<p id="v">0</p>')
  const ms = await js('(async function(){var v=document.getElementById("v"),t=performance.now();for(var i=0;i<5000;i++){v.textContent="cue "+i;if(i%50===0)await 0}await new Promise(function(r){setTimeout(r,0)});return performance.now()-t})()')
  diz(ms < 900, 'legenda viva: 5.000 trocas de texto em ' + Math.round(ms) + ' ms')

  // 4. Cada peça é necessária.
  for (const [nome, de, para] of [
    ['vigia', "if(t.nodeType===3)vigia(t)}", '}'],
    ['falta no removeChild', 'if(no.parentNode!==this&&falta(no,this))return no;', ''],
    ['falta no insertBefore', 'if(ref&&ref.nodeType&&ref.parentNode!==this&&falta(ref,this))return poe.call(this,novo,null);\n', ''],
    ['o que o React tirou não volta', "if(meus['delete'](t)||t.parentNode", 'if(t.parentNode'],
    ['tirar o texto estranho', 'if(a[j].parentNode===p)tira.call(p,a[j]);', ';'],
    ['lote junto', 'l.push(m)}\ng.forEach', 'if(m.removedNodes.length)l.push(m)}\ng.forEach'],
  ]) {
    assert.equal(ATUAL.split(de).length, 2, 'mutante sem âncora: ' + nome)
    const m = ATUAL.replace(de, () => para)
    let pego = false
    for (const modos of [['safari'], ['junta'], ['safari', 'divide', 'clona', null, 'antes']]) if (!pego) pego = !certo(await caminho(m, modos))
    for (const semente of [7, 3012, 55]) if (!pego) pego = !(await sorteio(m, 150, true, semente)).ok
    diz(pego, 'defeito plantado percebido: ' + nome)
  }
} finally {
  try { ws?.send(JSON.stringify({ id: 999999, method: 'Browser.close' })) } catch { /* já fechou */ }
  for (let i = 0; i < 40 && edge.exitCode === null; i++) await espera(100)
  if (edge.exitCode === null) edge.kill()
  try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } catch { console.warn('perfil temporário ocupado', dir) }
}
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo')
process.exitCode = falhas ? 1 : 0
