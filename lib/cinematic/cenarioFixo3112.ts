// Os curtas narrados verticais e horizontais têm montadores diferentes.
export const CENARIO_FIXO_3112: 'off' | 'public' = 'public'
export const CLAUSULA_CENARIO_FIXO_3112 =
  'FIXED SET: unless the story moves elsewhere, every shot is in the same place: walls, doors, windows, furniture and lamps stay where they were first seen, and the light keeps the same colour. If someone new arrives, they walk into frame from the side and are clearly another person: another face, another build, clothes of another colour.'

// Só a instrução do cabeçalho é dispensável. Nunca remover texto de um plano.
export function semCenarioFixo3112(prompt: string): string {
  const fim = prompt.indexOf('\n')
  if (fim < 0 || CENARIO_FIXO_3112 !== 'public') return prompt
  return prompt.slice(0, fim).replace(' ' + CLAUSULA_CENARIO_FIXO_3112, '') + prompt.slice(fim)
}
