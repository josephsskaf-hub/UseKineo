// TRADUTOR-2912 — o tradutor do navegador (Chrome, Edge) troca cada texto da página por <font><font>…</font></font>. O React continua com o texto antigo na mão:
// ao tirá-lo, o navegador responde NotFoundError e a página inteira vira a tela de erro; ao atualizá-lo, a mudança acontece fora da tela (o preço no botão fica velho).
// Medido em 29/12: com a página traduzida, escrever a ideia derrubava a home, a tela de criar e as páginas públicas; clicar em "Annual" derrubava os planos.
//
// O que este script faz, antes de o React ligar: anota qual <font> ficou no lugar de cada texto; tirar, inserir e atualizar passam a valer para ele, também quando o
// tradutor troca de novo. Enquanto nada foi traduzido, cada chamada é a do navegador, com os mesmos erros. Roda como texto no <head>: sem import, sem transpilar.
// VOLTA: TRADUTOR_2912_LIGADO = false. Guardião: scripts/test-tradutor-2912.mjs.
export const TRADUTOR_2912_LIGADO: boolean = true

export const TRADUTOR_2912 = `(function(w){
var d=w.document,N=w.Node;
if(!d||typeof N!=='function'||!w.WeakMap||!w.MutationObserver||w.__kineoTradutor)return;
var api=w.__kineoTradutor={};
var P=N.prototype,tira=P.removeChild,poe=P.insertBefore,valor=Object.getOwnPropertyDescriptor(P,'nodeValue'),lugar=new w.WeakMap(),dono=new w.WeakMap(),traduzida=false;
api.ativar=function(){traduzida=true};
function naTela(no){var f=lugar.get(no);return f&&f.parentNode?f:null}
P.removeChild=function(no){
if(api.antes&&no instanceof N){
if(no.parentNode===this)api.proprios.add(no);
else if(api.antes(no,this,'tirar'))return no}
if(!traduzida||!no||!no.nodeType||no.parentNode===this)return tira.apply(this,arguments);
var f=naTela(no);
if(f){if(soTexto(f))tira.call(f.parentNode,f);else escreve(f,'');lugar['delete'](no)}
else if(no.parentNode)tira.call(no.parentNode,no);
return no};
P.insertBefore=function(novo,ref){
if(api.antes&&ref instanceof N&&ref.parentNode!==this&&novo instanceof N)api.antes(ref,this,'inserir');
if(!traduzida||!ref||!ref.nodeType||ref.parentNode===this)return poe.apply(this,arguments);
var x=naTela(ref)||ref;
while(x.parentNode&&x.parentNode!==this)x=x.parentNode;
return poe.call(this,novo,x.parentNode===this?x:null)};
function textos(no,l){for(var c=no.firstChild;c;c=c.nextSibling)if(c.nodeType===3)l.push(c);else if(c.nodeName==='FONT')textos(c,l);return l}
function soTexto(f){for(var c=f.firstChild;c;c=c.nextSibling)if(c.nodeType===1&&(c.nodeName!=='FONT'||!soTexto(c)))return false;return true}
function escreve(f,v){
if(api.avisa)api.avisa('atualizar');
if(f.nodeType===3)return valor.set.call(f,v);
var l=textos(f,[]),i;
if(!l.length)poe.call(f,d.createTextNode(v),f.firstChild);
for(i=0;i<l.length;i++)valor.set.call(l[i],i?'':v)}
function anota(texto,f){
traduzida=true;lugar.set(texto,f);dono.set(f,texto);
try{Object.defineProperty(texto,'nodeValue',{configurable:true,get:function(){return valor.get.call(this)},set:function(v){valor.set.call(this,v);var g=naTela(this);if(!g&&api.troca){api.pendentes();g=naTela(this)}if(g)escreve(g,v)}})}catch(e){}}
function livre(no){return no&&no.nodeName==='FONT'&&!dono.get(no)?no:null}
function processa(ms){
for(var i=0;i<ms.length;i++){
var m=ms[i],r=m.removedNodes;
if(!r.length||api.troca&&api.troca(m,ms,anota,dono))continue;
var a=m.addedNodes,f=null,j,t;
for(j=0;j<a.length&&!f;j++)f=livre(a[j]);
f=f||livre(m.previousSibling)||livre(m.nextSibling);
for(j=0;f&&j<r.length;j++){
t=r[j].parentNode?null:r[j].nodeType===3?r[j]:dono.get(r[j]);
if(t){anota(t,f);f=null}}
}}
var obs=new w.MutationObserver(processa);
obs.observe(d,{childList:true,subtree:true});
api.pendentes=function(){processa(obs.takeRecords())};
api.naTela=naTela;
api.escreve=escreve;
})(window)`

// TRADUTOR-IPHONE-3012. Compartilha o observador e o mapa do tradutor acima.
// Antes do primeiro efeito, devolve ao React o HTML que o servidor enviou.
// Depois aplica a tradução só se o conteúdo ainda for o mesmo. Uma cópia de
// elemento não tem os eventos nem as referências do React: conservar o original
// e trazer os textos da cópia mantém inclusive os botões e os campos funcionais.
export const DOM_3012 = `(function(w,a){
if(!a||a.troca||!w.WeakSet)return;
var P=w.Node.prototype,v=Object.getOwnPropertyDescriptor(P,'nodeValue');
var proprios=a.proprios=new WeakSet(),fora=new WeakMap(),fila=[],aviso,contado=false;
a.avisa=function(op){
if(!contado&&aviso){contado=true;try{aviso(op)}catch(e){}}};
w.__kineoHidratou=function(fn){
if(!fila)return;
a.pendentes();
aviso=fn;
var l=fila;fila=null;
for(var i=0;i<l.length;i++)l[i]()};
function aplicar(fn){if(fila)fila.push(fn);else fn()}
function copia(t,x){
if(!x||t.nodeName!==x.nodeName)return;
if(t.nodeType===3){
var antes=t.data,depois=x.data;
if(antes!==depois)aplicar(function(){if(t.isConnected&&t.data===antes)t.data=depois});
}else if(t.nodeType===1&&!ignorar(t)){
for(var c=t.firstChild,b=x.firstChild;c&&b;c=c.nextSibling,b=b.nextSibling)copia(c,b)}}
function ignorar(p){return /^(SCRIPT|STYLE|TITLE|NOSCRIPT|TEMPLATE|TEXTAREA|IFRAME)$/.test(p.nodeName)}
function repor(t,l){
for(var i=0;i<l.length;i++)proprios.add(l[i]);
l[0].replaceWith(t);
for(i=1;i<l.length;i++)l[i].remove()}
function oculto(p,t,ref){
if(fila){
p.insertBefore(t,ref&&ref.parentNode===p?ref:null);
aplicar(function(){if(t.parentNode===p){t.remove();a.avisa('hidratar')}})}
fora.set(t,p)}
function substitutos(m,ms){
if(m.addedNodes.length)return m.addedNodes;
for(var i=0;i<ms.length;i++){
var n=ms[i];
if(n.target===m.target&&!n.removedNodes.length&&n.addedNodes.length&&
(n.nextSibling===m.removedNodes[0]||n.previousSibling===m.removedNodes[0]||
n.previousSibling===m.previousSibling&&n.nextSibling===m.nextSibling))return n.addedNodes}
return []}
a.troca=function(m,ms,anota,dono){
var p=m.target,r=m.removedNodes,t=r[0],l,x,i;
if(proprios['delete'](t))return true;
if(!p.isConnected||ignorar(p)||!document.body||!document.body.contains(p))return true;
if(t.parentNode){if(t.parentNode!==p)fora.set(t,p);return true}
fora.set(t,p);
if(t.nodeType!==3&&t.nodeType!==1||ignorar(t))return true;
l=substitutos(m,ms);
x=l[0];
if(!x){
for(i=r.length-1;i>=0;i--)if(!r[i].parentNode)oculto(p,r[i],m.nextSibling);
return true}
if(x.parentNode!==p){
if(l.length===1&&t.nodeType===3&&x.nodeType===3)anota(dono.get(t)||t,x);
return true}
if(t.nodeType===3||dono.has(t)){
for(i=0;i<l.length;i++)if(l[i].nodeType!==3&&l[i].nodeName!=='FONT'&&l[i].nodeName!=='SPAN')return true;
if(fila&&r.length===1){
var texto='';
for(i=0;i<l.length;i++)texto+=l[i].textContent;
repor(t,l);copia(t,document.createTextNode(texto));
aplicar(function(){a.avisa('hidratar')});return true}
if(x.nodeName==='FONT'&&l.length===1&&!dono.has(t))return false;
if(r.length===1){
for(i=1;i<l.length;i++){x.textContent+=l[i].textContent;proprios.add(l[i]);l[i].remove()}
anota(dono.get(t)||t,x)}
else if(l.length===r.length)for(i=0;i<r.length;i++)if(r[i].nodeType===3)anota(r[i],l[i]);
return true}
if(r.length===1&&l.length===1&&t.nodeName===x.nodeName&&t.id===x.id){
var motivo=fila?'hidratar':'atualizar';
repor(t,l);copia(t,x);aplicar(function(){a.avisa(motivo)})}
return true};
a.antes=function(n,p,op){
a.pendentes();
if(n.parentNode===p)return false;
if(a.naTela(n)||fora.get(n)===p){
a.ativar();
a.avisa(op);
if(!a.naTela(n)&&!n.parentNode)return true}
return false};
if(v&&v.configurable&&v.set)Object.defineProperty(P,'nodeValue',{
configurable:true,enumerable:v.enumerable,get:v.get,set:function(s){
if(this.nodeType===3&&!this.parentNode){
a.pendentes();
if(a.naTela(this)){v.set.call(this,s);a.escreve(a.naTela(this),s);return}
if(fora.has(this))a.avisa('atualizar')}
v.set.call(this,s)}});
})(window,window.__kineoTradutor)`
