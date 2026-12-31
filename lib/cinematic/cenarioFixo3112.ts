// Os curtas narrados verticais e horizontais têm montadores diferentes.
export const CENARIO_FIXO_3112: 'off' | 'public' = 'public'
const LUGAR = 'FIXED SET: unless the story moves elsewhere, every shot is in the same place: walls, doors, windows, furniture and lamps stay where they were first seen, and the light keeps the same colour unless the story changes it.'
const ENTRA = ' If someone new arrives, they walk into frame from the side and are clearly '
const PESSOA = 'another person: another face, another build, clothes of another colour.'
const FIGURA = 'a different character: another face, another shape, other colours.'
export const CLAUSULA_CENARIO_FIXO_3112 = LUGAR + ENTRA + PESSOA

// Alguém igual de propósito, um reflexo ou uma porta que se abre: aí quem manda é a história.
const iguais = /(?<!\p{L})(?:twins?|clon(?:e[ds]?|ing)|identical|look[- ]?alikes?|doppelg[aä]ngers?|mirrors?|reflections?|g[êe]me[oa]s?|espelhos?|reflexos?|gemel[oa]s?|espejos?|reflejos?|jumeaux|jumelles?|miroirs?|zwillinge?|spiegel\p{L}*)(?!\p{L})/iu
export function clausulaCenarioFixo3112(historia: string, desenho: boolean, porta = false): string {
  return porta || iguais.test(historia) ? LUGAR : LUGAR + ENTRA + (desenho ? FIGURA : PESSOA)
}

// Só a instrução do cabeçalho é dispensável. Nunca remover texto de um plano.
// Vale também com a chave desligada: um pedido já assinado pode trazer a frase.
export function semCenarioFixo3112(prompt: string): string {
  const fim = prompt.indexOf('\n')
  if (fim < 0) return prompt
  let cabeca = prompt.slice(0, fim)
  for (const frase of [CLAUSULA_CENARIO_FIXO_3112, LUGAR + ENTRA + FIGURA, LUGAR]) cabeca = cabeca.replace(' ' + frase, '')
  return cabeca + prompt.slice(fim)
}
