import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { trackClosedEvent } from '@/lib/analytics'

// Capture above React's root. While a Suspense boundary is pending React can
// stop an input before it reaches the field. After a real edit remove the
// server default so React 18 won't write it back (and move the caret) on mount.
// A tab link with nothing to carry just opens. With text it waits for the editor,
// but never longer than 10 seconds.
export const earlyEditor = `(function(m){
var c=new AbortController(),o={capture:true,signal:c.signal},a=m.earlyEditor={stop:function(){c.abort()}};
function field(e){return e.target.id==='cx-ideia'&&m.contains(e.target)}
window.addEventListener('input',function(e){
 if(!field(e))return;
 var f=e.target;a.text=f.value;delete a.scene;delete a.menu;
 if(f.defaultValue)f.defaultValue='';
 e.stopPropagation()
},o);
window.addEventListener('keydown',function(e){
 if(field(e)&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat)m.querySelector('.fa-vai')?.click()
 }
},o);
window.addEventListener('click',function(e){
 if(!m.contains(e.target))return;
 var b=e.target.closest('[data-sv-tipo],.fa-carta,[data-cx-exemplo],[data-cx-chip],.fa-mais-ideias,.fa-vai,[data-create-tab]');
 if(!b||b.disabled||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 if(b.href&&a.text===undefined&&!a.style&&!a.scene&&!a.menu)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(b.matches('[data-sv-tipo]'))a.style=b;
 else if(b.matches('.fa-carta,[data-cx-exemplo]'))a.scene=b;
 else if(b.matches('.fa-vai,[data-create-tab]')){
  a.action=b;delete a.menu;
  if(b.href)setTimeout(function(){if(m.earlyEditor===a&&a.action===b)location.assign(b.href)},10000)
 }
 else a.menu=b
},o);
window.addEventListener('pagehide',function(){delete a.action},o)
})(document.currentScript.closest('main'))`

type Gestures = {
  stop: () => void
  text?: string
  style?: HTMLElement
  scene?: HTMLElement
  menu?: HTMLElement
  action?: HTMLElement
}
type Editor = HTMLElement & { earlyEditor?: Gestures }
const notified = new WeakSet<Document>()
export function keptEarlyText() {
  if (notified.has(document)) return
  notified.add(document)
  void trackClosedEvent('early_text_kept', { awake_ms: Math.round(performance.now()) }, location.pathname)
}

const beforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function useEarlyEditor(ref: RefObject<HTMLTextAreaElement>, write: (v: string) => void, ready: boolean, accountChanged = false) {
  const actor = useAccountActor()
  const owner = useRef(actor)
  const captured = useRef(false)
  const [pending, setPending] = useState<Gestures>()
  beforePaint(() => {
    const field = ref.current
    const root = field?.closest?.('main') as Editor | null
    const early = root?.earlyEditor
    if (!root || !field || !early) return
    early.stop()
    delete root.earlyEditor
    if (early.text !== undefined) {
      captured.current = true
      write(early.text)
      delete early.text
    } else if (!early.style && !early.scene && !early.menu && !early.action) return
    keptEarlyText()
    if (early.style || early.scene || early.menu || early.action) setPending(early)
  }, [])

  // Commit the input first, then each choice, before calling the same button
  // with the current state and the normal account, credit and validation gates.
  useEffect(() => {
    if (!pending || actor === undefined) return
    if (owner.current === undefined) owner.current = actor
    if (accountChanged || owner.current !== actor) { setPending(undefined); return }
    for (const key of ['scene', 'style', 'menu', 'action'] as const) {
      const button = pending[key]
      if (!button) continue
      if (key === 'action' && !ready) return
      setPending(key === 'action' ? undefined : { ...pending, [key]: undefined })
      if (button.matches('.fa-vai') && !ref.current?.value.trim()) return
      if (button.isConnected) button.click()
      return
    }
    setPending(undefined)
  }, [pending, actor, ready, accountChanged, ref])
  return captured
}
