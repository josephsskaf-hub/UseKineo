// TRADUTOR-2912 — o tradutor do navegador (Chrome, Edge) troca cada texto da página por <font><font>…</font></font>. O React continua com o texto antigo na mão:
// ao tirá-lo, o navegador responde NotFoundError e a página inteira vira a tela de erro; ao atualizá-lo, a mudança acontece fora da tela (o preço no botão fica velho).
// Medido em 29/12: com a página traduzida, escrever a ideia derrubava a home, a tela de criar e as páginas públicas; clicar em "Annual" derrubava os planos.
//
// O que este script faz, antes de o React ligar: anota qual <font> ficou no lugar de cada texto; tirar, inserir e atualizar passam a valer para ele, também quando o
// tradutor troca de novo. 3012: o nó também pode sair sem <font> e antes do observador. Só a divergência de pai aciona o aviso.
// Yandex e Samsung embrulham o texto em marcas deles, e não em <font>: valem do mesmo jeito (marca()), senão o texto antigo ficava na tela junto do novo.
// VOLTA: TRADUTOR_2912_LIGADO = false. Guardião: scripts/test-tradutor-2912.mjs.
export const TRADUTOR_2912_LIGADO: boolean = true

export const TRADUTOR_2912 = `(function(w){
var d=w.document,N=w.Node;
if(!d||typeof N!=='function'||w.__kineoTradutor)return;
var aviso=w.__kineoTradutor={},P=N.prototype,tira=P.removeChild,poe=P.insertBefore,valor=Object.getOwnPropertyDescriptor(P,'nodeValue'),lugar=new w.WeakMap(),dono=new w.WeakMap();
function conta(tipo){
if(aviso.tipo)return;
aviso.tipo=tipo;
try{aviso.rota=w.location.pathname;if(aviso.enviar)aviso.enviar()}catch(e){}}
function marca(no){return !!no&&/^(FONT|YA-TR-SPAN|YANDEX-TRANSLATE|SAMSUNG-TRANSLATE)$/i.test(no.nodeName)}
function naTela(no){var f=lugar.get(no);return f&&f.parentNode?f:null}
P.removeChild=function(no){
if(!no||no.parentNode===this||!(no instanceof N)||!(this instanceof N))return tira.call(this,no);
conta('removeChild');
var f=naTela(no);
if(f&&f.parentNode===this){if(soTexto(f))tira.call(f.parentNode,f);else escreve(f,'');lugar['delete'](no)}
else if(no.parentNode&&dono.has(no.parentNode)&&no.parentNode.parentNode===this)tira.call(no.parentNode,no);
return no};
P.insertBefore=function(novo,ref){
if(arguments.length<2)return poe.call(this,novo);
if(!ref||ref.parentNode===this||!(ref instanceof N)||!(this instanceof N))return poe.call(this,novo,ref);
conta('insertBefore');
var x=naTela(ref)||(dono.has(ref.parentNode)&&ref.parentNode);
return poe.call(this,novo,x&&x.parentNode===this?x:null)};
function textos(no,l){for(var c=no.firstChild;c;c=c.nextSibling)if(c.nodeType===3)l.push(c);else if(marca(c))textos(c,l);return l}
function soTexto(f){for(var c=f.firstChild;c;c=c.nextSibling)if(c.nodeType===1&&(!marca(c)||!soTexto(c)))return false;return true}
function escreve(f,v){
var l=textos(f,[]),i;
if(!l.length)poe.call(f,d.createTextNode(v),f.firstChild);
for(i=0;i<l.length;i++)valor.set.call(l[i],i?'':v)}
function anota(texto,f){
aviso.font=true;lugar.set(texto,f);dono.set(f,texto);
try{Object.defineProperty(texto,'nodeValue',{configurable:true,get:function(){return valor.get.call(this)},set:function(v){valor.set.call(this,v);var g=naTela(this);if(g)escreve(g,v)}})}catch(e){}}
function livre(no){return marca(no)&&!dono.get(no)?no:null}
if(w.MutationObserver)new w.MutationObserver(function(ms){
for(var i=0;i<ms.length;i++){
var m=ms[i],a=m.addedNodes,r=m.removedNodes,f=null,j,t;
if(!r.length)continue;
for(j=0;j<a.length&&!f;j++)f=livre(a[j]);
f=f||livre(m.previousSibling)||livre(m.nextSibling);
for(j=0;f&&j<r.length;j++){
t=r[j].parentNode&&!f.contains(r[j])?null:r[j].nodeType===3?r[j]:dono.get(r[j]);
if(t){anota(t,f);f=null}}
}}).observe(d,{childList:true,subtree:true});
})(window)`
