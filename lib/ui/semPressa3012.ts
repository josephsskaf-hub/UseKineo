// TELA-PRETA-3012 — as páginas cujo editor chega depois do HTML. Nelas, o que muda em volta (conta, idioma) entra como transição:
// o React espera o editor em vez de trocar a página pronta por "Loading…". Ler o endereço do navegador: quem chama está num efeito.
export function semPressa(): boolean {
  return /^\/create\/(?:film|cartoon)\/?$/.test(window.location?.pathname ?? '')
}
