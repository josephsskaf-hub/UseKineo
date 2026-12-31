import { contaDaCasaExata } from '@/lib/internalAccounts'

type Modo = 'off' | 'internal' | 'public'
export const CONVERSA_COM_MOVIMENTO_3112: Modo = 'internal'

export function conversaComMovimento3112(email: string | null | undefined, comoCliente: unknown, pedido: unknown, modo: Modo = CONVERSA_COM_MOVIMENTO_3112) {
  return modo === 'public' || (modo === 'internal' && contaDaCasaExata(email) && (comoCliente !== true || pedido === true))
}

export const movimentoDoEscritor3112 = (campo: 'action' | 'cue') =>
  `Exactly one speaker per shot. In "${campo}" give the speaker a clear move or a whole-body gesture with a story prop while speaking, never just a feeling. Move within the same side in shot1 and make the gesture big in shot3. ` +
  'In each shot also write "reaction": 3 to 6 English words starting with a third-person present verb. Show the silent listener responding physically to that action, mouth closed. No names, speech, facial cues, camera directions or changes of side. In shot4 react only after the last word. '

export function comReacao3112(cena: { required: readonly string[]; properties: object }) {
  return { ...cena, required: [...cena.required, 'reaction'], properties: { ...cena.properties, reaction: { type: 'string' } } }
}

// A marca passa pelo editor. Confira de novo antes de usá-la, inclusive em roteiros colados.
export const MARCA_REACAO_3112 = '; listener '
export const NEUTRA_3112 = 'leans back slightly'
export function gestoSilencioso3112(t: string): boolean {
  return t.length <= 68 && /^[a-z]+(?: [a-z'-]+){2,5}$/i.test(t) &&
    /^(?:leans|steps|tilts|nods|rocks|shifts|raises|lowers|lifts|drops|folds|crosses|clutches|holds|grips|pulls|pushes|hugs|hides|tucks|points|taps|jerks|jumps|hops|backs|slides|sways|shakes|flinches|recoils|ducks|bends|crouches|shrugs|stiffens|freezes|springs|bounces|tips|sinks|reaches|braces|turns|flaps|stumbles|retreats|straightens|trembles|flattens|flicks) /i.test(t) &&
    !/\b(?:mouth|beak|lips?|jaw|tongue|teeth|face|voice|words?|open\w*|say\w*|talk\w*|speak\w*|sing\w*|tell\w*|whisper\w*|shout\w*|scream\w*|laugh\w*|smil\w*|grin\w*|gasp\w*|yawn\w*|repl\w*|camera|shot|text|sign|subtitle\w*|screen|side[sd]?|left|right|across|out|away|behind|and|then|while|as|to say)\b/i.test(t)
}

export function separarReacao3112(marca: string) {
  const i = marca.lastIndexOf(MARCA_REACAO_3112)
  const gesto = i < 0 ? '' : marca.slice(i + MARCA_REACAO_3112.length).trim()
  return { cena: i < 0 ? marca : marca.slice(0, i), reacao: gestoSilencioso3112(gesto) ? gesto : NEUTRA_3112 }
}

export function quadroEmMovimento3112(k: number, fala: string, escuta: string, reacao: string) {
  const quadro = [
    `Medium-wide full-body two-shot. ${fala} moves forward on the same side while speaking.`,
    `Closer medium two-shot. Slowly push in toward ${fala}.`,
    `Low-angle two-shot. ${fala} makes a sweeping whole-body gesture toward ${escuta}.`,
    'Tightest two-shot, both faces and upper bodies clear.',
  ][k]
  return `${quadro} Keep both characters in frame throughout. ${fala} faces the camera while speaking. ` +
    (k === 3 ? 'Only after the last word, ' : '') + `${escuta} ${reacao}, mouth closed. `
}
