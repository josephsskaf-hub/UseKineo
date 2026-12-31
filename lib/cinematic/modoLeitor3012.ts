// Só depois da autorização da dupla de 15 s. A chave da dupla continua independente.
export const CONVERSA_LIDA_3112: 'off' | 'internal' | 'public' = 'internal'
export function usarConversa3112(casa: boolean, pedido: unknown, segundos: number, modo: 'off' | 'internal' | 'public' = CONVERSA_LIDA_3112) {
  return segundos === 15 && (modo === 'public' || (modo === 'internal' && casa && pedido === true))
}
export type ModoLeitor3012 = 'internal' | 'all' | 'off'
export const DUPLA_LEITOR_3012: ModoLeitor3012 = 'all'
export const leitorLigado3012 = (casa: boolean, modo: ModoLeitor3012 = DUPLA_LEITOR_3012) =>
  modo === 'all' || (modo === 'internal' && casa)

// Vocabulário adicional restrito à dupla desenhada. Não altera o parser da ideia nem a régua de uma pessoa.
// Palavras ambíguas só valem no substantivo composto inteiro.
export function especieExtra3012(papel: string) {
  const m = /(?:^| )(catfish|capybara|earthworm|chihuahua|great dane|hairbrush|freezer|eraser|ladder|(?:salt|pepper) shaker|washing machine|garden hose|trash can|recycling bin|lawn mower)$/i.exec(papel)
  if (!m) return null
  const animal = /^(?:catfish|capybara|earthworm|chihuahua|great dane)$/i.test(m[1])
  return { palavra: m[1].toLowerCase().split(' ').at(-1)!, grupo: animal ? 'animal' as const : 'maquina' as const }
}
