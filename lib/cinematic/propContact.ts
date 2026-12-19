import { identityBoundary, shotWithoutTechnicalTail } from './omni15Continuity'

// Role-neutral directions only. Never use the full story, design card or
// another shot as evidence that an object is being handled in this shot.
const ambiguous = /\b(?:no|not|never|cannot|without|before|until|instead|other|another|two|second|unless|if|would|should|will|could|might|maybe|want\w*|tr(?:y|ies|ied)|fail\w*|dream\w*|pretend\w*|imagin\w*|refus\w*|stuck|nao|nem|sem|sin|nunca|ninguem|nadie|antes|ate|hasta|talvez|quiza|quer|queria|quiere|tenta\w*|tentou|intenta\w*|intento|falha\w*|travou|presa|outr[oa]|otr[oa]|duas|dois|dos|segunda|sonh\w*|suena|si|picture|painting|poster|photograph|photo|reflection|mirror|keys|chaves|llaves|doors|portas|puertas)\b|n['’]t\b|[?"“”]/i
const key = /\b(?:key|chave|llave)\b/
const opens = /\b(?:opens|opened|abre|abriu|abrio) (?:the |a |la |uma |una )?(?:(?:blue|red|green|wooden|old|small|tiny) ){0,2}(?:door|porta|puerta)\b/
const instrument = /\b(?:with|using|com|con|usando) (?:the |a |la |uma |una |his |her |its |su )?(?:(?:golden|silver|brass|small|tiny) ){0,2}(?:key|chave|llave)\b/
const turns = /\b(?:turns|turned|twists|twisted|gira|girou|giro) (?:the |a |la |his |her |its )?(?:golden |brass |silver )?(?:key|chave|llave)\b/
const seated = /\b(?:already (?:inserted|in the lock)|(?:ja|ya) (?:inserida|encaixada|insertada|na fechadura|en la cerradura))\b/
// Match only the clause immediately preceding this door-opening verb.
const findBeforeDoor = /\b(?:finds|found|encontra|encontrou|acha|achou|encuentra|encontro) (?:a |the |uma |una |la )?(?:golden |small |silver |tiny )?(?:key|chave|llave)(?: dourada| dorada)? (?:and|e|y) $/
const indirect = /\b(?:nobody|no one|levita\w*|magic\w*|magia|fe[iy]tic\w*|hechizo|spell|telekin\w*|telecine\w*|telequi\w*|remote\w*|remot[oa]\w*|a distancia|magnet\w*|ima|iman|crane|guindaste|grua|pulley|roldana|polea|automatically|automaticamente)\b/

function words(s: string) {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g,' ').trim()
    .replace(/\bportinha\b/g, 'porta').replace(/\bpuertita\b/g, 'puerta')
    .replace(/\bno (?:tronco|jardim|parque|chao|bosque|quintal)\b/g, ' ')
}

function keyAction(text: string) {
  if (!key.test(text) || /\b(?:but|pero|mas|stays closed|remains closed|stays shut|continua fechada|sigue cerrada|in (?:his|her|a|the) pocket|no bolso|en el bolsillo|key card|key chain|key ring|chave de fenda)\b/.test(text)) return ''
  const turn = turns.exec(text)
  if (turn) {
    const rest = text.slice(turn.index + turn[0].length)
    return /^(?: (?:dourada|dorada))? (?:in the (?:lock|keyhole)|na fechadura|en la cerradura)\b/.test(rest) ||
      seated.test(rest) ? 'turn' : ''
  }
  const action = opens.exec(text)
  if (!action || (text.match(/\b(?:door|porta|puerta)\b/g) ?? []).length !== 1) return ''
  // Require the instrument in the same clause, not "opens the door.
  // Inside, she plays with a key" or "opens the door and runs with a key".
  const start = text.slice(0,action.index)
  const end = text.slice(action.index + action[0].length).replace(/^ (?:azul|vermelha|roja|verde)\b/,'').trimStart()
  const pre = instrument.exec(start)
  const post = instrument.exec(end)
  if ((post?.index === 0 && /^(?: dourada| dorada)?(?:$|[.,;!]| (?:e|y|and|then)\b)/.test(end.slice(post[0].length))) ||
      (pre && /^(?: dourada| dorada)?,? $/.test(start.slice(pre.index+pre[0].length)))) return 'open'
  if (findBeforeDoor.test(start) && !/^(?:with|using|com|con|usando)\b/.test(end)) return 'found'
  return ''
}

const press = /\b(?:presses|pressed|pressing|pushes|pushed|aperta|apertou|pressiona|pressionou|pulsa|pulso|presiona|presiono) /
const lift = /\b(?:picks? up|picked up|picking up|lifts|lifted|levanta|levantou|pega|pegou|recoge|recogio) /
const pressTargets = [/^(?:button|botao|boton)\b/, /^(?:switch|interruptor)\b/]
const liftTargets = [/^(?:key|chave|llave)\b/, /^(?:ball|bola|pelota)\b/, /^(?:coin|moeda|moneda)\b/, /^(?:box|caixa|caja)\b/]
function target(text: string, motion: RegExp, targets: RegExp[]) {
  const verb = motion.exec(text)
  if (!verb) return
  const noun = text.slice(verb.index + verb[0].length)
    .replace(/^(?:a|an|the|his|her|its|uma|um|o|un|una|la|el|su) /, '')
    .replace(/^(?:(?:small|red|green|blue|yellow|golden|brass|silver|wooden) ){1,2}/, '')
  return targets.find(t => t.test(noun))
}

export function contactDirection(visual: string, speech: string, shot: number): string {
  // A trait may rule contact out (telekinesis), but never proves contact.
  const card = identityBoundary(visual)
  if (card && (ambiguous.test(words(card.design)) || indirect.test(words(card.design)))) return ''
  const line = words(speech)
  const plan = words(shotWithoutTechnicalTail(visual.replace('Natural animal anatomy, no human limbs, no human characters.', '').trim())
    .replace(/\bLead character: [^.\n]{1,520}\.\s*/g, '')
    .replace(/\bStory continuity in every scene: [^.\n]{1,520}\.\s*/g, ''))
  if (!line || !plan || ambiguous.test(line) || ambiguous.test(plan)) return ''
  if (indirect.test(line) || indirect.test(plan)) return ''
  if (/\b(?:fails?|failed|stops? short|lets? go|finge|largar?|solt[ao]|suelta|quase|almost|casi)\b/.test(line+' '+plan)) return ''
  const label = 'Shot ' + shot + ': '
  const action = keyAction(line)
  const seen = keyAction(plan)
  if (action && seen) {
    if (action === 'turn' || seen === 'turn' || seated.test(line) || seated.test(plan)) {
      return label + 'Keep the key seated during the visible turn. Match the lock axis across cuts.'
    }
    const align = action === 'found' || seen === 'found' ? 'If using the key, align' : 'Align'
    return label + align + ' the tip with the keyhole, seat it fully, then turn before the door moves. Keep contact visible on one axis.'
  }
  const button = target(line, press, pressTargets)
  if (button && button === target(plan, press, pressTargets)) return label + 'Show the press in contact with the surface. Motion follows pressure.'
  const held = target(line, lift, liftTargets)
  if (held && held === target(plan, lift, liftTargets)) return label + 'Show contact before lifting. Keep the grip and object moving together until release.'
  return ''
}
