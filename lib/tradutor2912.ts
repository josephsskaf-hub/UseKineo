// TRADUTOR-2912 — a página traduzida pelo navegador não cai, e o número na tela é sempre o do React.
// O tradutor troca os textos da página e o React continua com os antigos na mão: ao tirar um deles, vem NotFoundError e a página inteira vira a tela de erro; ao
// atualizar, a mudança acontece fora da tela e o preço fica velho. Chrome e Edge põem <font><font>…</font></font>; o Safari do iPhone (3012) põe textos novos, sem marca.
// O que faz, antes de o React ligar. No <font>: anota qual ficou no lugar de cada texto; tirar, pôr e atualizar passam a valer para ele. No Safari: nada de histórico,
// a árvore do React (cada nó dele guarda a sua em __reactFiber$) diz o que falta. Quando o React vai mexer numa caixa em que falta texto dele e sobra texto de fora,
// saem os textos de fora e voltam os dele, na ordem dele. A linha fica no idioma do site até o navegador traduzir de novo.
// O que NÃO faz: não tira nem recria elemento (widget e iframe ficam onde estão; um elemento do React só muda de lugar se o tradutor o tirou da ordem e se não tem
// dentro o foco, um iframe ou um vídeo); não mexe em nó que não é do React (mesmos erros do navegador) nem em trecho ainda não hidratado; não desfaz o clone que o
// Safari às vezes deixa de um link ou negrito, nem o embrulho de outro tradutor que não seja <font>. Sem tradução, cada chamada é a do navegador.
// Roda como texto no <head>: sem import, sem transpilar. VOLTA: TRADUTOR_2912_LIGADO = false. Guardiões: scripts/test-tradutor-2912.mjs e test-tradutor-safari-3012.mjs.
export const TRADUTOR_2912_LIGADO: boolean = true

export const TRADUTOR_2912 = `(function(w){
var d=w.document,N=w.Node;
if(!d||typeof N!=='function'||!w.WeakMap||!w.MutationObserver||w.__kineoTradutor)return;
w.__kineoTradutor=1;
var P=N.prototype,tira=P.removeChild,poe=P.insertBefore,junta=P.appendChild,valor=Object.getOwnPropertyDescriptor(P,'nodeValue'),lugar=new w.WeakMap(),dono=new w.WeakMap(),fora=new w.WeakMap(),traduzida=false,mexeram=false,chave,escrita;
function naTela(no){var f=lugar.get(no);return f&&f.parentNode?f:null}
function filho(no){var x=naTela(no)||no;while(x.parentNode&&x.parentNode!==this)x=x.parentNode;return x.parentNode===this?x:null}
function fibra(no){if(!no[chave])Object.keys(no).some(function(k){return !k.indexOf('__reactFiber$')&&(chave=k)});return no[chave]}
function pai(f){do f=f.return;while([3,4,5,27].indexOf(f.tag)<0);return f}
function atual(f){var x=f.return;if(x)for(x=atual(x).child;x!==f&&x!==f.alternate;)x=x.sibling;return x||f.stateNode.current}
function filhos(f,l){for(f=f.child;f;f=f.sibling)if(f.tag===18)throw f;else if(f.tag===5||f.tag===6)l.push(f.stateNode);else if([4,26,27].indexOf(f.tag)<0)filhos(f,l);return l}
function falta(no){return no.nodeType===3&&!no.parentNode&&!fora.has(no)}
function leve(no){var s='iframe,video,audio,canvas,object';return no.nodeType===3||!(no.contains(d.activeElement)||no.matches(s)||no.querySelector(s))}
function traz(no,q){
var f=fibra(no),e=[],l=[],a,c,i,n,x,y;
if(f)try{
le(obs.takeRecords());if(q&&!mexeram)return l;
f=pai(f);c=f.stateNode.containerInfo||f.stateNode;filhos(atual(f),l);
if(c.isConnected&&l.some(function(n){return falta(n)&&!naTela(n)}))(function colhe(p){
for(var x=p.firstChild;x;x=x.nextSibling)if(!fibra(x))if(x.nodeType===3||x.nodeName==='FONT'&&soTexto(x))e.push(x);else if(l.some(x.contains,x))colhe(x)})(c);
if(!e.some(function(x){return x.textContent.trim()}))return l;
for(i=0;i<l.length;i++){
n=l[i];x=filho.call(c,n);y=a?a.nextSibling:c.firstChild;
if(falta(n)){
for(x=y;x&&e.indexOf(x)<0&&!l.some(x.contains,x);)x=x.nextSibling;
if(e.indexOf(x)<0)poe.call(c,n,y);else{poe.call(c,n,x);tira.call(c,x)}
lugar['delete'](n);x=n
}else if(x&&(x!==n||a&&!(a.compareDocumentPosition(x)&4))&&leve(n)){poe.call(c,n,y);x=n}
a=x||a}
e.forEach(function(x){if(x.parentNode)tira.call(x.parentNode,x)});
obs.takeRecords()
}catch(z){l=[]}
return l}
function chega(c,no){if(no&&no.nodeType&&c.isConnected&&fibra(no)){traz(no,1);no=naTela(no)||no}return no}
P.removeChild=function(no){
var f=no&&no.nodeType&&fibra(no);
if(f){if(no.parentNode!==this)traz(no);if(no.nodeType===3)fora.set(no,1)}
if(!f)if(!traduzida||!no||!no.nodeType||chave&&!lugar.has(no)&&(no.parentNode||no).nodeName!=='FONT')return tira.apply(this,arguments);
if(no.parentNode===this)return tira.apply(this,arguments);
f=naTela(no);
if(f){if(soTexto(f))tira.call(f.parentNode,f);else escreve(f,'');lugar['delete'](no)}
else if(no.parentNode)tira.call(no.parentNode,no);
return no};
P.appendChild=function(novo){novo=chega(this,novo);return junta.apply(this,arguments)};
P.insertBefore=function(novo,ref){
novo=chega(this,novo);
if(ref&&ref.nodeType&&ref.parentNode!==this&&fibra(ref)){
for(var x,l=traz(ref),i=l.indexOf(ref)+1||l.length;!(x=filho.call(this,ref))&&i<l.length;)ref=l[i++];
return poe.call(this,novo,x)}
if(!traduzida||!ref||!ref.nodeType||ref.parentNode===this)return poe.apply(this,arguments);
return poe.call(this,novo,filho.call(this,ref))};
Object.defineProperty(P,'nodeValue',escrita={configurable:true,enumerable:true,get:valor.get,set:function(v){if(this.nodeType===3&&!this.parentNode)traz(this);valor.set.call(this,v);var g=naTela(this);if(g)escreve(g,v)}});
function textos(no,l){for(var c=no.firstChild;c;c=c.nextSibling)if(c.nodeType===3)l.push(c);else if(c.nodeName==='FONT')textos(c,l);return l}
function soTexto(f){for(var c=f.firstChild;c;c=c.nextSibling)if(c.nodeType===1&&(c.nodeName!=='FONT'||!soTexto(c)))return false;return true}
function escreve(f,v){
var l=textos(f,[]),i;
if(!l.length)poe.call(f,d.createTextNode(v),f.firstChild);
for(i=0;i<l.length;i++)valor.set.call(l[i],i?'':v)}
function anota(texto,f){
traduzida=true;lugar.set(texto,f);dono.set(f,texto);
try{Object.defineProperty(texto,'nodeValue',escrita)}catch(e){}}
function livre(no){return no&&no.nodeName==='FONT'&&!dono.get(no)?no:null}
function le(ms){
for(var i=0;i<ms.length;i++){
var m=ms[i],a=m.addedNodes,r=m.removedNodes,f=null,j,t;
if(!r.length)continue;
for(j=0;j<r.length&&!mexeram;j++)mexeram=falta(r[j])&&!!fibra(r[j]);
for(j=0;j<a.length&&!f;j++)f=livre(a[j]);
f=f||livre(m.previousSibling)||livre(m.nextSibling);
for(j=0;f&&j<r.length;j++){
t=r[j].parentNode?null:r[j].nodeType===3?r[j]:dono.get(r[j]);
if(t){anota(t,f);f=null}}}}
var obs=new w.MutationObserver(le);obs.observe(d,{childList:true,subtree:true});
})(window)`
