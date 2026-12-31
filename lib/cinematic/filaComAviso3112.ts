// Os módulos de montagem de prompts também chegam ao browser. Só o servidor
// instala o leitor do contexto assíncrono. Nenhum endereço fica em estado global.
let consultar: (() => string | undefined) | undefined
export function contextoFila3112(leitor: () => string | undefined) {
  consultar = leitor
}

export function filaComAviso3112(url: string) {
  const aviso = consultar?.()
  return aviso ? url + '?fal_webhook=' + encodeURIComponent(aviso) : url
}
