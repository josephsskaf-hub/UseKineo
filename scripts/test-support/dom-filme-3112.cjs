// React DOM local, sem instalar react-test-renderer. O React executa os hooks,
// contextos, reconciliação, refs e eventos. Só o documento e a mídia são dublês.
const React = require('react')
const { createRoot } = require('react-dom/client')
const { act } = React.act ? React : require('react-dom/test-utils')
globalThis.IS_REACT_ACT_ENVIRONMENT = true

class Element extends EventTarget {
  constructor(type, doc) {
    super()
    this.ownerDocument = doc
    this.tagName = type.toUpperCase()
    this.nodeName = this.tagName
    this.nodeType = type === '#text' ? 3 : 1
    this.childNodes = []
    this.attrs = {}
    this.style = {}
    this.namespaceURI = 'http://www.w3.org/1999/xhtml'
    this.paused = true
    this.value = ''
  }
  get children() { return this.childNodes.map(el => el.nodeType === 3 ? el.nodeValue : el) }
  get firstChild() { return this.childNodes[0] || null }
  get lastChild() { return this.childNodes.at(-1) || null }
  get textContent() { return this.nodeValue ?? this.childNodes.map(el => el.textContent).join('') }
  set textContent(s) {
    this.childNodes = []
    if (s) this.appendChild(this.ownerDocument.createTextNode(s))
  }
  get props() { return this[Object.keys(this).find(k => k.startsWith('__reactProps'))] || {} }
  setAttribute(k,v) { this.attrs[k] = String(v) }
  getAttribute(k) { return this.attrs[k] ?? null }
  removeAttribute(k) { delete this.attrs[k] }
  insertBefore(el,ref) {
    el.parentNode?.removeChild(el)
    el.parentNode = this
    this.childNodes.splice(ref ? this.childNodes.indexOf(ref) : this.childNodes.length, 0, el)
  }
  prepend(el) { this.insertBefore(el,this.firstChild) }
  remove() { this.parentNode?.removeChild(this) }
  set className(v) { this.setAttribute('class',v) }
  appendChild(el) { this.insertBefore(el,null) }
  removeChild(el) { this.childNodes.splice(this.childNodes.indexOf(el),1); el.parentNode = null }
  all() { return [this, ...this.childNodes.flatMap(el => el.all())] }
  findAllByType(type) { return this.all().filter(el => el.tagName === type.toUpperCase()) }
  findByProps(attrs) {
    const matches = this.all().filter(el => Object.entries(attrs).every(([k,v]) => el.props[k] === v))
    if (matches.length !== 1) throw Error('Expected one element for ' + JSON.stringify(attrs))
    // react-test-renderer inclut les composants intermédiaires (UiLabel).
    const node = matches[0]
    if (typeof node.children[0] === 'string') return {
      children: [{ children: node.children }],
    }
    return node
  }
  querySelector(s) {
    return this.all().find(el => s.startsWith('.') ? el.attrs.class === s.slice(1)
      : s.startsWith('[') ? s.slice(1,-1) in el.attrs : el.tagName === s.toUpperCase()) || null
  }
  querySelectorAll(s) { return s.split(',').flatMap(t => this.findAllByType(t)) }
  showModal() { this.open = true }
  focus() { this.ownerDocument.activeElement = this }
  play() { this.paused = false; this.sound = !this.muted; return Promise.resolve() }
  pause() { this.paused = true }
}

function documentDouble() {
  const doc = Object.assign(new EventTarget(), { nodeType: 9, hidden: false, visibilityState: 'visible',
    createElementNS: (namespaceURI,type) => Object.assign(new Element(type,doc),{namespaceURI}),
    createElement: type => new Element(type,doc),
    createTextNode: s => Object.assign(new Element('#text',doc), { nodeValue: s }),
    querySelector: s => doc.body.querySelector(s), querySelectorAll: s => doc.body.querySelectorAll(s),
  })
  doc.body = doc.activeElement = doc.createElement('body')
  doc.defaultView = Object.assign(new EventTarget(), { document: doc, HTMLIFrameElement: class {},
    matchMedia: () => new EventTarget(), history: { state: {}, pushState(s) { this.state = s }, back() {} },
  })
  return doc
}
function create(el, doc = documentDouble()) {
  globalThis.window = doc.defaultView
  const root = doc.createElement('div')
  doc.body.appendChild(root)
  const renderer = createRoot(root)
  renderer.render(el)
  return { root, update: v => renderer.render(v), unmount: () => renderer.unmount() }
}

module.exports = { act, create, documentDouble, Element }
