import { OMNI_CLAUSULA_SEM_DIALOGO_CAIXA_0812 } from './motoresGuias0812'
import { AUDIO_TOMADA_3112 } from './cenaDoRoteirista3112'
import { SOM_DE_CENA_0101, somLigado0101 } from './somDeCena0101'

export const PEDIDO_SOM_0101 = 'No on-screen text or subtitles. Nobody speaks, mouths stay closed. SOUND: only the natural sounds of what the picture shows, close and clear: steps, cloth, objects being touched and moved, doors, animals, weather, and the quiet of the room. No narrator, no voice, no singing, no music.'

// Só na cópia final do Omni. Assim a escolha de uma tomada (que compara comprimentos)
// e os textos de reserva continuam exatamente os mesmos.
export function pedidoSom0101<T extends { prompt: string; duration: number }>(
  entrada: T, casa: boolean, segundos: number, narrado: boolean, modo: typeof SOM_DE_CENA_0101 = SOM_DE_CENA_0101, semVoz = false,
): T {
  if (!somLigado0101(casa, modo) || !narrado || segundos !== 15 || entrada.duration !== 15) return entrada
  const [cabeca, ...planos] = entrada.prompt.split('\n')
  if (!semVoz && !/^15-second (vertical 9:16|widescreen 16:9) /.test(cabeca)) return entrada
  const antiga = cabeca.includes('ONE single continuous shot') || /film in (?:TWO|THREE) continuous shots,/.test(cabeca) ? AUDIO_TOMADA_3112 : OMNI_CLAUSULA_SEM_DIALOGO_CAIXA_0812
  if (!cabeca.includes(antiga)) return semVoz ? { ...entrada, prompt: (PEDIDO_SOM_0101 + '\n' + entrada.prompt).slice(0, 20_000) } : entrada
  const som = cabeca.includes('THE CAST ALREADY PRESENT:') || cabeca.includes('{{set:') ? PEDIDO_SOM_0101.replace('mouths stay closed.', 'mouths stay closed except for scripted physical actions.') : PEDIDO_SOM_0101
  const inicio = cabeca.replace(antiga, som)
    .replace(' Off-screen narration only. No lip sync or invented dialogue. Keep mouths relaxed and closed except during scripted actions.', '')
    .replace('Treat story beats as off-screen narration,', 'Treat story beats as visual context,')
  // As falas literais da casa são pistas visuais. Remover apenas a instrução de voz dos rótulos.
  const prompt = [inicio, ...planos].join('\n')
    .replace(/(Story(?: beat)?) \((?:off-screen narrator voice-over added later; nobody on screen says these words and every mouth stays closed; never shown as text|voice-over added later, never shown as text or spoken on screen)\): "/g, '$1 (visual context only): "')
  return semVoz ? { ...entrada, prompt: prompt.slice(0, 20_000) } : prompt.length <= 20_000 ? { ...entrada, prompt } : entrada
}
