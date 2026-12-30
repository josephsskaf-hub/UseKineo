/** A restauração e a âncora podem ter rolado antes da hidratação.
 * Se chegar um scroll real primeiro, descarte a fotografia antiga. */
export function primeiraPosicao(alvo: Element, aplicar: (retangulo: DOMRectReadOnly, tela: DOMRectReadOnly) => void) {
  if (typeof IntersectionObserver !== 'function') return () => {}
  let ativa = true
  const parar = () => { if (ativa) { ativa = false; olho.disconnect() } }
  const olho = new IntersectionObserver(entradas => {
    if (!ativa) return
    parar()
    const ultima = entradas[entradas.length - 1]
    if (ultima?.rootBounds) aplicar(ultima.boundingClientRect, ultima.rootBounds)
  })
  olho.observe(alvo)
  return parar
}

/** A barra acompanha a marca da cena, inclusive quando quem rola é o body. */
export function acompanharMenu(marca: HTMLElement, menu: HTMLElement) {
  let antes = 0, pedido = 0
  function atualizar(agora: number, altura: number) {
    const mudou = Math.abs(agora - antes) > 6
    if (agora < altura * .5) {
      if (menu.dataset.hz) delete menu.dataset.hz
    } else if (mudou) {
      const sentido = agora > antes ? 'desce' : 'volta'
      if (menu.dataset.hz !== sentido) menu.dataset.hz = sentido
    }
    if (mudou) antes = agora
  }
  const parar = primeiraPosicao(marca, (r, tela) => atualizar(-r.top, tela.height))
  function rolou() {
    if (pedido) return
    parar()
    pedido = requestAnimationFrame(() => {
      pedido = 0
      atualizar(-marca.getBoundingClientRect().top, window.innerHeight)
    })
  }
  window.addEventListener('scroll', rolou, { passive: true, capture: true })
  return () => {
    parar()
    cancelAnimationFrame(pedido)
    window.removeEventListener('scroll', rolou, true)
    delete menu.dataset.hz
  }
}
