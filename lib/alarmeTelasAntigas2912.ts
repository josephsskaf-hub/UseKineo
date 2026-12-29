import { trackEvent } from './analytics'
import { ehTelaAntiga, rotaAntiga, type TelaAntiga } from './telasAntigas2912'
import { deviceClass } from './deviceClass'
import { esteAparelho } from './ui/instalar'

const marca = 'data-legacy-block', vistos = new Set<string>()

const chaveDoAlarme = (codigo: TelaAntiga, rota: string) => 'legacy:' + codigo + ':' + rota

function visivel(no: Element) {
  if (document.visibilityState !== 'visible' || !no.isConnected || no.closest('details:not([open]) > :not(summary)')) return false
  for (let pai: Element | null = no; pai; pai = pai.parentElement) {
    const s = getComputedStyle(pai)
    if (s.display === 'none' || s.visibility !== 'visible' || Number(s.opacity) === 0) return false
  }
  const r = no.getBoundingClientRect()
  const x = Math.max(0, r.left), y = Math.max(0, r.top), fim = Math.min(innerWidth, r.right), base = Math.min(innerHeight, r.bottom)
  if (fim <= x || base <= y || !r.width || !r.height) return false
  return [0.5, 0.25, 0.75].some(fracao => {
    const frente = document.elementFromPoint((x + fim) / 2, y + (base - y) * fracao)
    return frente && no.contains(frente) && !frente.closest('.ff-cortina')
  })
}

export function observarTelasAntigas() {
  try {
    const naTela = new Map<Element, { chave: string; desde: number } | null>()
    let timer: number | undefined
    function conferir() {
      window.clearTimeout(timer)
      const rota = rotaAntiga(location.pathname)
      for (const [no, inicio] of naTela) {
        try {
          const codigo = no.getAttribute(marca)
          if (!no.isConnected || !ehTelaAntiga(codigo)) { remover(no); continue }
          const chave = chaveDoAlarme(codigo, rota)
          if (vistos.has(chave)) { remover(no); continue }
          if (!visivel(no)) { naTela.set(no, null); continue }
          if (!inicio || inicio.chave !== chave) { naTela.set(no, { chave, desde: performance.now() }); continue }
          if (performance.now() - inicio.desde < 1000) continue
          const a = esteAparelho(), aparelho = a.nativo || a.instalado ? 'app' : a.celular || deviceClass() === 'mobile' ? 'celular' : 'computador'
          const novo = !!document.querySelector('[data-fluxo-a-filme],[data-fluxo-a],[data-create-shell],[data-dashboard-moldura="nova"]')
          vistos.add(chave)
          remover(no)
          try { sessionStorage.setItem(chave, '1') } catch {}
          void trackEvent('legacy_block_seen', { codigo, aparelho, novo }, rota)
        } catch { naTela.delete(no) }
      }
      if (naTela.size && document.visibilityState === 'visible') timer = window.setTimeout(conferir, 200)
    }
    const io = new IntersectionObserver(entradas => {
      for (const e of entradas) {
        if (!e.isIntersecting) naTela.delete(e.target)
        else if (!naTela.has(e.target)) naTela.set(e.target, null)
      }
      conferir()
    }, { threshold: [0, Number.EPSILON] })
    function remover(no: Element) { naTela.delete(no); io.unobserve(no) }
    function marcar(no: Element) {
      const codigo = no.getAttribute(marca)
      if (!ehTelaAntiga(codigo)) return
      const chave = chaveDoAlarme(codigo, rotaAntiga(location.pathname))
      try { if (sessionStorage.getItem(chave)) vistos.add(chave) } catch {}
      if (!vistos.has(chave)) io.observe(no)
    }
    function incluir(no: Node) {
      if (!(no instanceof Element)) return
      if (no.hasAttribute(marca)) marcar(no)
      no.querySelectorAll('[' + marca + ']').forEach(marcar)
    }
    const mudancas = new MutationObserver(lista => {
      try {
        for (const m of lista) {
          if (m.type === 'attributes' && m.target instanceof Element) {
            remover(m.target)
            if (m.target.hasAttribute(marca)) marcar(m.target)
          } else {
            if (naTela.size) m.removedNodes?.forEach(n => { for (const alvo of naTela.keys()) if (n.contains(alvo)) remover(alvo) })
            m.addedNodes.forEach(incluir)
          }
        }
      } catch {}
    })
    incluir(document.body)
    mudancas.observe(document.body, { childList: true, subtree: true, attributeFilter: [marca] })
    document.addEventListener('visibilitychange', conferir)
    return () => {
      mudancas.disconnect(); io.disconnect(); window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', conferir)
    }
  } catch { return }
}
