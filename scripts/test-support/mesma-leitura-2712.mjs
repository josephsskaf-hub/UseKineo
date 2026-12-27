// Vários caminhos de uma mesma reconstrução chegam à mesma transformação.
// Reuso restrito à pilha síncrona atual, sem leitura de um teste anterior.
// A função, o arquivo, o índice de camada e o texto inteiro fazem parte da
// chave. Não normalizar nem os fins de linha: as provas comparam os bytes.
let pilha = null
export function naMesmaLeitura2712(transformar, texto, arquivo, indice) {
  if (typeof texto !== 'string' || typeof arquivo !== 'string') {
    return indice === undefined ? transformar(texto, arquivo) : transformar(indice, texto, arquivo)
  }
  const raiz = pilha === null
  if (raiz) pilha = new Map()
  try {
    const item = pilha.get(transformar)
    if (item && item.indice === indice && item.arquivo === arquivo && item.texto === texto) return item.saida
    const saida = indice === undefined ? transformar(texto, arquivo) : transformar(indice, texto, arquivo)
    // No máximo uma leitura por transformação. Nada é guardado se lançar.
    if (typeof saida === 'string') pilha.set(transformar, { indice, arquivo, texto, saida })
    return saida
  } finally {
    if (raiz) pilha = null
  }
}
