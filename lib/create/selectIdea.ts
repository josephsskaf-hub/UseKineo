// Click runs after the browser has positioned the caret. Only fields showing
// a sample opt in. A real input before hydration invalidates the server marker.
export const SELECT_IDEA = `(function(){
var selected=new WeakMap();
window.addEventListener('click',function(e){
 var f=e.target;
 if(f.tagName!=='TEXTAREA'||!f.value||!f.closest('[data-idea-sample]'))return;
 var early=f.form?.earlyIdea;
 if((early?early.typed||early.text!==f.value:f.value!==f.defaultValue)||selected.get(f)===f.value)return;
 selected.set(f,f.value);
 if(f.selectionStart!==f.selectionEnd)return;
 f.select();
 // On touch, a tap inside an existing selection can open the menu instead
 // of placing the caret. Release just our full selection before native hit testing.
 f.addEventListener('pointerdown',function(ev){
  if(ev.pointerType==='touch'&&f.closest('[data-idea-sample]')&&selected.get(f)===f.value&&f.selectionStart===0&&f.selectionEnd===f.value.length)f.setSelectionRange(0,0)
 },{once:true})
},true)
})()`
