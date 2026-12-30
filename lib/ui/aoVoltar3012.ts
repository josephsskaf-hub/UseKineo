// JANEIRO-50-3012 — o computador dormiu, ou a aba ficou para trás: os timers não tocaram e a tela pode mostrar um preço que acabou. Chama `volta` quando a pessoa retorna (a aba aparece,
// a página volta do histórico, a janela ganha o foco) e `toque` no começo de qualquer toque ou clique, antes de ele chegar ao botão. Devolve a limpeza, que também chama `fim`.
export function aoVoltar(volta: () => void, fim: () => void = () => {}, toque: () => void = volta): () => void {
  const naVolta = () => { if (document.visibilityState !== 'hidden') volta() }
  document.addEventListener('visibilitychange', naVolta)
  window.addEventListener('pageshow', naVolta)
  window.addEventListener('focus', naVolta)
  window.addEventListener('pointerdown', toque, true)
  return () => {
    document.removeEventListener('visibilitychange', naVolta)
    window.removeEventListener('pageshow', naVolta)
    window.removeEventListener('focus', naVolta)
    window.removeEventListener('pointerdown', toque, true)
    fim()
  }
}
