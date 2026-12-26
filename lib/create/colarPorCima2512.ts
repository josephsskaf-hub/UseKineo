// COLAR-POR-CIMA-2512 — a caixa abre com uma ideia nossa e a pessoa cola o próprio pedido: ele entra no lugar da ideia, e não atrás dela, senão o filme conta duas histórias.
// Um pedaço curto (um nome, um lugar) continua entrando onde o cursor está.
export const COLA_MIN_LETRAS_2512 = 25
/** O texto que a caixa passa a ter, ou null quando a cola normal do navegador é a certa. `nossa`: a caixa guarda uma ideia nossa, sem mudança. */
export function colarPorCima2512(nossa: boolean, colado: string | null | undefined): string | null {
  const texto = (colado ?? '').replace(/\r\n?/g, '\n').trim()
  return nossa && [...texto].length >= COLA_MIN_LETRAS_2512 ? texto : null
}
