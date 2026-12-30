// Click runs after the browser has positioned the caret. Only fields showing
// a sample opt in. A real input before hydration invalidates the server marker.
export const SELECT_IDEA = `(function(){
var selected=new WeakMap();
function select(e){
 var f=e.target;
 if(f.tagName!=='TEXTAREA'||!f.value||!f.closest('[data-idea-sample]'))return;
 if(f.selectionStart!==f.selectionEnd||f.value!==f.defaultValue||selected.get(f)===f.value)return;
 selected.set(f,f.value);f.select()
}
window.addEventListener('click',select,true);
window.addEventListener('paste',select,true)
})()`
