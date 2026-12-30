// TRADUTOR-2912 — o tradutor do navegador (Chrome, Edge) troca cada texto da página por <font><font>…</font></font>. O React continua com o texto antigo na mão:
// ao tirá-lo, o navegador responde NotFoundError e a página inteira vira a tela de erro; ao atualizá-lo, a mudança acontece fora da tela (o preço no botão fica velho).
// Medido em 29/12: com a página traduzida, escrever a ideia derrubava a home, a tela de criar e as páginas públicas; clicar em "Annual" derrubava os planos.
//
// O que este script faz, antes de o React ligar: anota qual <font> ficou no lugar de cada texto; tirar, inserir e atualizar passam a valer para ele, também quando o
// tradutor troca de novo. Enquanto nada foi traduzido, cada chamada é a do navegador, com os mesmos erros. Roda como texto no <head>: sem import, sem transpilar.
// TRADUTOR-SAFARI-3012 — o Safari do iPhone troca o texto por outro texto, sem <font>, e o React quebra do mesmo jeito ao mexer nele. Aqui não se adivinha qual
// texto virou qual: guarda-se o que saiu e o que entrou em cada elemento. Só quando o React procura um nó que já não está lá, aquele elemento volta ao que era e a
// operação segue pelo navegador: a linha fica no idioma do site, com o preço, o botão e o aviso certos. Se o React não procura nada, nada muda, traduzida ou não.
// VOLTA: TRADUTOR_2912_LIGADO = false. Guardião: scripts/test-tradutor-2912.mjs.
export const TRADUTOR_2912_LIGADO: boolean = true

export const TRADUTOR_2912 = `(function(w){
var d=w.document,N=w.Node;
if(!d||typeof N!=='function'||!w.WeakMap||!w.MutationObserver||w.__kineoTradutor)return;
w.__kineoTradutor=1;
var P=N.prototype,tira=P.removeChild,poe=P.insertBefore,valor=Object.getOwnPropertyDescriptor(P,'nodeValue'),lugar=new w.WeakMap(),dono=new w.WeakMap(),traduzida=false,saiu=new w.WeakMap(),trocas=new w.WeakMap(),meus=new w.WeakSet();
function naTela(no){var f=lugar.get(no);return f&&f.parentNode?f:null}
P.removeChild=function(no){
if(no&&no.nodeType){
if(no.parentNode!==this&&falta(no,this))return no;
if(no.parentNode===this&&this.isConnected)meus.add(no)}
if(!traduzida||!no||!no.nodeType||no.parentNode===this)return tira.apply(this,arguments);
var f=naTela(no);
if(f){if(soTexto(f))tira.call(f.parentNode,f);else escreve(f,'');lugar['delete'](no)}
else if(no.parentNode)tira.call(no.parentNode,no);
return no};
P.insertBefore=function(novo,ref){
if(ref&&ref.nodeType&&ref.parentNode!==this&&falta(ref,this))return poe.call(this,novo,null);
if(!traduzida||!ref||!ref.nodeType||ref.parentNode===this)return poe.apply(this,arguments);
var x=naTela(ref)||ref;
while(x.parentNode&&x.parentNode!==this)x=x.parentNode;
return poe.call(this,novo,x.parentNode===this?x:null)};
function textos(no,l){for(var c=no.firstChild;c;c=c.nextSibling)if(c.nodeType===3)l.push(c);else if(c.nodeName==='FONT')textos(c,l);return l}
function soTexto(f){for(var c=f.firstChild;c;c=c.nextSibling)if(c.nodeType===1&&(c.nodeName!=='FONT'||!soTexto(c)))return false;return true}
function escreve(f,v){
var l=textos(f,[]),i;
if(!l.length)poe.call(f,d.createTextNode(v),f.firstChild);
for(i=0;i<l.length;i++)valor.set.call(l[i],i?'':v)}
function anota(texto,f){
traduzida=true;lugar.set(texto,f);dono.set(f,texto);
try{Object.defineProperty(texto,'nodeValue',{configurable:true,get:function(){return valor.get.call(this)},set:function(v){valor.set.call(this,v);var g=naTela(this);if(g)escreve(g,v)}})}catch(e){}}
function livre(no){return no&&no.nodeName==='FONT'&&!dono.get(no)?no:null}
function vigia(t){
try{Object.defineProperty(t,'nodeValue',{configurable:true,get:function(){return valor.get.call(this)},set:function(v){falta(this,saiu.get(this));delete this.nodeValue;valor.set.call(this,v)}})}catch(e){}}
function falta(no,p){
if(!p||no.parentNode||lugar.has(no))return false;
le(obs.takeRecords());
if(no.parentNode||lugar.has(no)||saiu.get(no)!==p)return false;
desfaz(p,no);
return no.parentNode!==p}
function desfaz(p,no){
var k=trocas.get(p),l,i,j,m,a,r,ref,achou=false;
while(!achou&&k&&(l=k.pop()))for(i=l.length-1;i>=0;i--){
m=l[i];a=m.addedNodes;r=m.removedNodes;
for(j=0;j<a.length;j++)if(a[j].parentNode===p)tira.call(p,a[j]);
ref=m.nextSibling&&m.nextSibling.parentNode===p?m.nextSibling:m.previousSibling&&m.previousSibling.parentNode===p?m.previousSibling.nextSibling:null;
for(j=0;j<r.length;j++)if(!r[j].parentNode){
if(r[j]===no)achou=true;
saiu['delete'](r[j]);if(r[j].nodeType===3)delete r[j].nodeValue;
poe.call(p,r[j],ref)}}
obs.takeRecords()}
function registra(ms){
var alvos,g,i,j,m,r,t,l;
for(i=0;i<ms.length;i++)for(m=ms[i],r=m.removedNodes,j=0;j<r.length;j++){
t=r[j];
if(meus['delete'](t)||t.parentNode||lugar.has(t)||dono.has(t))continue;
saiu.set(t,m.target);(alvos=alvos||new w.Set()).add(m.target);
if(t.nodeType===3)vigia(t)}
if(!alvos)return;
g=new w.Map();
for(i=0;i<ms.length;i++)if(alvos.has((m=ms[i]).target)){l=g.get(m.target);if(!l)g.set(m.target,l=[]);l.push(m)}
g.forEach(function(l,p){var k=trocas.get(p);if(!k)trocas.set(p,k=[]);k.push(l);if(k.length>40)k.shift()})}
function le(ms){
for(var i=0;i<ms.length;i++){
var m=ms[i],a=m.addedNodes,r=m.removedNodes,f=null,j,t;
if(!r.length)continue;
for(j=0;j<a.length&&!f;j++)f=livre(a[j]);
f=f||livre(m.previousSibling)||livre(m.nextSibling);
for(j=0;f&&j<r.length;j++){
t=r[j].parentNode?null:r[j].nodeType===3?r[j]:dono.get(r[j]);
if(t){anota(t,f);f=null}}
}
registra(ms)}
var obs=new w.MutationObserver(le);
obs.observe(d,{childList:true,subtree:true});
})(window)`
