// Peças de scripts/test-tradutor-safari-3012.mjs que rodam DENTRO do navegador, como texto. Só dados de ensaio, sem rede.

// O tradutor, no mundo isolado (fora dos protótipos da página, como o de verdade). Lê o jeito em <html data-modo> e age no evento 'traduz', no turno de quem chamou.
// `ordem` e `volta` imitam o WebKit (TextManipulationController::replace): tudo sai da caixa, comentário some, texto volta novo e elemento volta o mesmo.
export const TRADUTOR_FALSO = `(function(){
var s=1,antes=new Map();
function dado(n){s=(s*1103515245+12345)&0x7fffffff;return (s>>>8)%n}
function novo(t){return document.createTextNode(t)}
function de(t){return 'DE '+t.replace(/^DE /,'')}
function textos(p){return [].filter.call(p.childNodes,function(c){return c.nodeType===3&&c.data})}
function fonte(t){var f=document.createElement('font'),g=document.createElement('font');g.textContent=t;f.append(g);return f}
function refaz(p,mistura,onde){var l=[].slice.call(p.childNodes),fica=[],i,j,x;if(!textos(p).length)return;
l.forEach(function(c){c.remove();if(c.nodeType===3?c.data:c.nodeType===1)fica.push(c.nodeType===3?novo(de(c.data)):c)});
if(mistura)for(i=fica.length-1;i>0;i--){j=dado(i+1);x=fica[i];fica[i]=fica[j];fica[j]=x}
fica.forEach(function(c){(onde||p).appendChild(c)})}
var JEITOS={
igual:function(p){textos(p).forEach(function(t){var x=novo(de(t.data));antes.set(x,antes.get(t)||t);t.replaceWith(x)})},
antes:function(p){textos(p).forEach(function(t){p.insertBefore(novo(de(t.data)),t);t.remove()})},
divide:function(p){textos(p).forEach(function(t){t.replaceWith(novo('DE '),novo(t.data.replace(/^DE /,'')))})},
junta:function(p){var l=textos(p);if(!l.length)return;p.insertBefore(novo(de(l.map(function(t){return t.data.replace(/^DE /,'')}).join(''))),l[dado(l.length)]);l.forEach(function(t){t.remove()})},
ordem:function(p){refaz(p,true)},volta:function(p){refaz(p)},
rtl:function(p){if(![].some.call(p.children,function(c){return c.hasAttribute('data-i')||c.dir==='rtl'&&c.querySelector('[data-i]')}))return;var w=document.createElement('span');w.dir='rtl';refaz(p,false,w);if(w.firstChild)p.appendChild(w)},
font:function(p){textos(p).forEach(function(t){t.replaceWith(fonte(de(t.data)))})},
fontjunta:function(p){var l=textos(p);if(l.length<2)return;l[0].replaceWith(fonte(de(l.map(function(t){return t.data}).join(''))));l.slice(1).forEach(function(t){t.remove()})},
original:function(p){textos(p).forEach(function(t){var o=antes.get(t);if(o&&!o.parentNode&&t.data===de(o.data))t.replaceWith(o)})}};
document.addEventListener('traduz',function(){
var H=document.documentElement,m=H.getAttribute('data-modo').split(','),chance=+(H.getAttribute('data-chance')||100),r=[];s=+H.getAttribute('data-semente')||1;
[].forEach.call(document.querySelectorAll('[data-traduz]'),function(z){r.push(z);[].forEach.call(z.querySelectorAll('*'),function(e){if(!/^(FONT|IFRAME|SCRIPT)$/.test(e.nodeName)&&!e.closest('font,[data-fora]'))r.push(e)})});
r.forEach(function(p){if(dado(100)<chance&&p.isConnected)JEITOS[m[dado(m.length)]](p)})})
})()`

// Árvore de React sorteada (textos, elementos, fragmentos com chave, componentes, Suspense, portal), desenhada duas vezes: A na tela, traduzida; B solta, nunca traduzida.
// A cada passo: nada quebrou, cada caixa tem os números e os elementos que o React acha que tem, a ordem é a dele onde ele mexeu, e nenhum widget saiu do lugar.
export const ARVORES = `(function(){
var h=React.createElement,F=React.Fragment,NUNCA=new Promise(function(){}),s=1,ids=0,C,caixas={},erros=[],zA,zB,pA,pB;
window.addEventListener('error',function(e){erros.push(String(e.error&&(e.error.name+': '+e.error.message)||e.message))});
function dado(n){s=(s*1103515245+12345)&0x7fffffff;return (s>>>8)%n}
function Comp(p){return p.filhos}
function Dorme(p){if(p.on)throw NUNCA;return p.filhos}
function txt(n){return 'w'+(n.id*100+n.v)+' '}
function porta(z,i){var k=z+i;if(!caixas[k]){caixas[k]=document.createElement('div');caixas[k].setAttribute('data-traduz','');caixas[k].setAttribute('data-p',i);(z==='A'?pA:pB).appendChild(caixas[k])}return caixas[k]}
function des(n,z){var c=n.c&&n.c.map(function(x){return des(x,z)}),k={key:n.id};
if(n.t==='x')return txt(n);if(n.t==='X')return h(F,k,txt(n));if(n.t==='f')return h(F,k,c);if(n.t==='c')return h(Comp,{key:n.id,filhos:c});
if(n.t==='o')return h(n.tag,{key:n.id,'data-i':n.id,'data-o':1},txt(n));if(n.t==='e')return h(n.tag,{key:n.id,'data-i':n.id},c);
if(n.t==='s')return h(React.Suspense,{key:n.id,fallback:'w'+(900000+n.id)+' '},h(Dorme,{on:n.on,filhos:c}));return ReactDOM.createPortal(c,porta(z,n.id),String(n.id))}
function nasce(f){var t=f>3?'xXo'[dado(3)]:dado(30)?'xxxxXXXXooeeeefcs'[dado(17)]:'p',n={t:t,id:++ids,v:dado(90)},i;
if(t==='o'||t==='e')n.tag=['b','i','span','a','em'][dado(5)];if(t==='s')n.on=!dado(3);if('efcsp'.indexOf(t)>=0)for(n.c=[],i=dado(4);i--;)n.c.push(nasce(f+1));return n}
function todos(n,l){l.push(n);(n.c||[]).forEach(function(x){todos(x,l)});return l}
function mexe(raiz){var l=todos(raiz,[]),cs=l.filter(function(n){return n.c}),ts=l.filter(function(n){return 'xXo'.indexOf(n.t)>=0}),ss=l.filter(function(n){return n.t==='s'}),p=cs[dado(cs.length)],x,q=dado(9);
if(q<3&&ts.length){x=ts[dado(ts.length)];x.v=(x.v+1+dado(5))%100;return 'texto '+x.id}
if(q<5&&l.length<40){x=nasce(2);p.c.splice(dado(p.c.length+1),0,x);return 'nasce '+x.t+x.id+' em '+p.id}
if(q===5&&p.c.length){x=p.c.splice(dado(p.c.length),1)[0];return 'morre '+x.t+x.id}
if(q<8&&p.c.length>1){x=p.c.splice(dado(p.c.length),1)[0];p.c.splice(dado(p.c.length+1),0,x);return 'muda '+x.t+x.id}
if(ss.length){x=ss[dado(ss.length)];x.on=!x.on;return 'espera '+x.id}return 'nada'}
function meu(n){return Object.keys(n).some(function(k){return k.indexOf('__reactFiber$')===0})}
function olha(z){var r={seq:[],num:[],el:[],fora:false};(function vai(p){for(var c=p.firstChild;c;c=c.nextSibling)if(c.nodeType===3&&c.data){r.num=r.num.concat(c.data.match(/\\d+/g)||[]);if(!meu(c))r.fora=true;r.seq.push(c.data)}
else if(c.nodeType===1&&!c.hasAttribute('data-fora')){if(c.hasAttribute('data-i')){r.seq.push('#'+c.getAttribute('data-i'));r.el.push(c.getAttribute('data-i'))}else{r.fora=r.fora||!!c.firstChild;vai(c)}}})(z);r.num.sort();r.el.sort();return r}
function confere(){var q=[[zA,zB,'raiz']],ruim='';[].forEach.call(pB.children,function(b){q.push([porta('A',b.getAttribute('data-p')),b,'portal'])});
[zB,pB].forEach(function(z){[].forEach.call(z.querySelectorAll('[data-i]'),function(b){var i=b.getAttribute('data-i'),a=document.querySelectorAll('[data-i="'+i+'"]');q.push([a.length===1&&a[0],b,'#'+i])})});
q.some(function(q){if(!q[0])return ruim=q[2]+' não está na tela uma vez só';var a=olha(q[0]),b=olha(q[1]);
if(a.num.join()!==b.num.join())return ruim='números em '+q[2]+': tela '+a.num+' × react '+b.num;if(a.el.join()!==b.el.join())return ruim='elementos em '+q[2];
if(!a.fora&&a.seq.join('|')!==b.seq.join('|'))return ruim='ordem em '+q[2]+': tela '+a.seq.join('|')+' × react '+b.seq.join('|')});return ruim}
window.arvore=async function(c){C=c;s=c.semente;ids=0;caixas={};erros.length=0;
document.body.innerHTML='<div id="A" data-traduz></div><div id="PA"></div>';zA=document.getElementById('A');pA=document.getElementById('PA');zB=document.createElement('div');pB=document.createElement('div');
var rA=ReactDOM.createRoot(zA),rB=ReactDOM.createRoot(zB),m={t:'f',id:++ids,c:[]},H=document.documentElement,vig=new MutationObserver(function(){}),fora=0,k,i,fez,erro,antes,cx,u;
for(i=0;i<5;i++)m.c.push(nasce(0));vig.observe(document,{childList:true,subtree:true});
function grava(){ReactDOM.flushSync(function(){rB.render(des(m,'B'))});ReactDOM.flushSync(function(){rA.render(des(m,'A'))})}
grava();
for(k=0;k<c.passos;k++){fez=[];
if(c.modos&&dado(100)<60){H.setAttribute('data-modo',c.modos);H.setAttribute('data-chance',70);H.setAttribute('data-semente',1+dado(1e6));document.dispatchEvent(new Event('traduz'));fez.push('TRADUZ');if(dado(2))await 0}
if(fora<8&&!dado(12)){cx=[zA].concat([].slice.call(zA.querySelectorAll('[data-i]:not([data-o])')));cx=cx[dado(cx.length)];u=document.createElement('u');u.setAttribute('data-fora',++fora);u.textContent='widget';cx.insertBefore(u,cx.childNodes[dado(cx.childNodes.length+1)]||null);fez.push('widget')}
antes=zA.innerHTML;vig.takeRecords();erro='';for(i=1+dado(3);i--;)fez.push(mexe(m));
try{grava()}catch(e){erro=e.name+': '+e.message}
if(vig.takeRecords().some(function(r){return [].some.call(r.removedNodes,function(n){return n.nodeType===1&&n.hasAttribute('data-fora')})}))erro=erro||'o widget saiu do lugar';
erro=erro||erros[0]||confere();if(erro)return {semente:c.semente,passo:k,erro:erro,fez:fez.join(', '),antes:antes.slice(0,600),tela:zA.innerHTML.slice(0,600),react:zB.innerHTML.slice(0,600)};
if(!dado(3))await 0}
rA.unmount();rB.unmount();return null}
})()`

// Operações cruas no DOM, certas e erradas, em nós que NÃO são do React. O registro (retorno, nome e mensagem de cada erro, HTML) tem de sair igual com e sem o script.
export const CRU = `window.cru=async function(s,passos){
function dado(n){s=(s*1103515245+12345)&0x7fffffff;return (s>>>8)%n}
var z=document.getElementById('cru'),nos=[z],log=[],n=0,P=Node.prototype;z.innerHTML='<div>um<b>dois</b>tres<i><u>quatro</u></i></div><p>cinco<!--c-->seis</p><ul><li>a</li><li>b</li></ul>';
(function vai(p){for(var c=p.firstChild;c;c=c.nextSibling){nos.push(c);vai(c)}})(z);
function um(){return nos[dado(nos.length)]}
function cria(){var q=dado(4),x=q===0?document.createTextNode('t'+(++n)):q===1?document.createElement(['b','span','i','iframe'][dado(4)]):q===2?document.createComment('k'+(++n)):document.createDocumentFragment();if(q===3)x.append('f'+(++n),document.createElement('em'));nos.push(x);return x}
function nome(x){return x===null?'null':typeof x==='object'?nos.indexOf(x)+':'+x.nodeName:String(x)}
var ops=[function(a,b){return a.appendChild(b)},function(a,b,c){return a.insertBefore(b,c)},function(a,b){return a.removeChild(b)},function(a,b,c){return c.removeChild(b)},function(a,b){return a.insertBefore(b,null)},function(a,b){return a.insertBefore(b)},function(a,b){return a.insertBefore(b,undefined)},
function(a){return a.appendChild(null)},function(a){return a.appendChild()},function(a){return a.removeChild()},function(a){return a.removeChild(null)},function(a){return a.removeChild('x')},function(a,b){return a.insertBefore(null,b)},function(a,b){return a.insertBefore(b,'x')},function(a,b){return a.insertBefore(b,{})},
function(a,b){return P.appendChild.call({},b)},function(a,b){return P.removeChild.call(window,b)},function(a,b){return P.insertBefore.call(null,b,null)},function(a){var o={};Object.setPrototypeOf(o,P);o.nodeValue='z'},
function(a){a.nodeValue='v'+(++n)},function(a,b){b.nodeValue=null},function(a,b){return b.nodeValue},function(a){if(a!==z)a.textContent='x'+(++n)},function(a,b){if(b.remove&&b!==z)b.remove()},function(a,b,c){if(b.replaceWith&&b!==z)b.replaceWith(c)},function(a,b,c){return a.replaceChild(b,c)},
function(a,b){var r=document.createRange(),m=document.createElement('mark');r.selectNode(b);nos.push(m);r.surroundContents(m)},function(a){a.normalize()},function(a,b){var k=b.cloneNode(true);nos.push(k);return a.appendChild(k)},function(a,b){if(b.setAttribute){b.setAttribute('data-q','1');b.getAttributeNode('data-q').nodeValue='w'+(++n)}},
function(a){if(a.innerHTML!==undefined&&a!==z)a.innerHTML='<b>h'+(++n)+'</b>fim'},function(a,b){if(a.before&&a!==z)a.before(b)}];
for(var k=0,i,a,b,c,r;k<passos;k++){i=dado(ops.length);a=um();b=dado(3)?um():cria();c=dado(6)?um():cria();if(b===z||c===z)continue;
try{r='='+nome(ops[i](a,b,c))}catch(e){r=e.name+'|'+e.message}
log.push(i+' '+nome(a)+' '+nome(b)+' '+nome(c)+' → '+r+(k%20?'':' '+z.innerHTML));if(!dado(4))await 0}
log.push(z.innerHTML);return log}`
