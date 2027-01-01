export const EM_PE_0101: 'off' | 'internal' | 'public' = 'internal'

export function emPe0101(casa: boolean, modo: typeof EM_PE_0101 = EM_PE_0101) {
  return modo === 'public' || (modo === 'internal' && casa)
}
