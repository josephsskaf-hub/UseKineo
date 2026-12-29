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
w.__kineoTradutor=1;
var P=N.prototype,tira=P.removeChild,poe=P.insertBefore,valor=Object.getOwnPropertyDescriptor(P,'nodeValue'),lugar=new w.WeakMap(),dono=new w.WeakMap(),traduzida=false;
function naTela(no){var f=lugar.get(no);return f&&f.parentNode?f:null}
P.removeChild=function(no){
if(!traduzida||!no||!no.nodeType||no.parentNode===this)return tira.apply(this,arguments);
var f=naTela(no);
if(f){if(soTexto(f))tira.call(f.parentNode,f);else escreve(f,'');lugar['delete'](no)}
else if(no.parentNode)tira.call(no.parentNode,no);
return no};
P.insertBefore=function(novo,ref){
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
new w.MutationObserver(function(ms){
for(var i=0;i<ms.length;i++){
var m=ms[i],a=m.addedNodes,r=m.removedNodes,f=null,j,t;
if(!r.length)continue;
for(j=0;j<a.length&&!f;j++)f=livre(a[j]);
f=f||livre(m.previousSibling)||livre(m.nextSibling);
for(j=0;f&&j<r.length;j++){
t=r[j].parentNode?null:r[j].nodeType===3?r[j]:dono.get(r[j]);
if(t){anota(t,f);f=null}}
}}).observe(d,{childList:true,subtree:true});
})(window)`
