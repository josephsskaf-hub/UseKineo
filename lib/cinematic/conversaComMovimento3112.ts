import { cenaSegura3112 } from './acao3112'
import { apoioAnimal3112 } from './continuidade3112'
import { extrairAmbiente3112, marcarAmbiente3112 } from './cameraAmbiente3112'
import { gravarFixos3112, separarFixos3112 } from './continuidade3112'
import { contaDaCasaExata } from '@/lib/internalAccounts'

type Modo = 'off' | 'internal' | 'public'
export const CONVERSA_COM_MOVIMENTO_3112: Modo = 'public'
export const CONVERSA_UMA_TOMADA_0101: Modo = 'internal'
export function tomada0101(email: string | null | undefined, cliente: unknown, camera: unknown, modo: Modo = CONVERSA_UMA_TOMADA_0101) {
  return camera == null && (modo === 'public' || (modo === 'internal' && cliente !== true && contaDaCasaExata(email)))
}

export function dirigir0101<T extends { messages: unknown[] }>(pedido: T) {
  const sistema = pedido.messages[0] as { content?: string }
  if (!sistema?.content?.includes('"reaction" code')) return pedido
  const content = sistema.content + ' Treat shots as beats of one continuous take. In every action change the space: say who moves from where to where, or what falls, lands or truly flies. Keep objects supported. Keep the same short format.'
  return { ...pedido, messages: [{ ...sistema, content }, ...pedido.messages.slice(1)] }
}

export function conversaComMovimento3112(email: string | null | undefined, comoCliente: unknown, pedido: unknown, modo: Modo = CONVERSA_COM_MOVIMENTO_3112) {
  return modo === 'public' || (modo === 'internal' && contaDaCasaExata(email) && (comoCliente !== true || pedido === true))
}

// A ausência dos dois campos é o padrão vertical do Studio. Não herdar uma conversão do ensaio.
export function vertical3112({ aspect, aspect_ratio }: { aspect?: unknown; aspect_ratio?: unknown }) {
  return (aspect ?? '9:16') === '9:16' && (aspect_ratio ?? '9:16') === '9:16'
}

// Uma linha por intenção. Colunas na ordem pessoa, bicho, ave, objeto sem membros.
const gestos = {
  lean_back: ['leans back', 'leans back on its haunches', 'leans back with wings tucked', 'tilts backward'],
  lean_in: ['leans forward', 'leans forward on its forepaws', 'leans forward with wings tucked', 'tilts forward'],
  fold_arms: ['folds both arms', 'tucks both front paws close', 'folds both wings tight', 'draws upright and holds still'],
  shake_head: ['shakes their head', 'shakes its head', 'shakes its head', 'twists twice in place'],
  shrug: ['shrugs both shoulders', 'hunches its shoulders', 'lifts both wings slightly', 'bobs up and settles'],
  step_back: ['takes a short step back in place', 'shifts its weight onto its hind paws', 'rocks back on its feet', 'rocks backward and settles'],
  wide_eyes: ['widens both eyes', 'widens both eyes', 'widens both eyes', 'pops upright in surprise'],
  look_back: ['turns their face slightly then looks back', 'turns its head slightly then looks back', 'turns its head slightly then looks back', 'pivots slightly then turns back'],
  freeze: ['freezes mid-gesture', 'freezes with one paw raised', 'freezes with wings half raised', 'freezes mid-tilt'],
  stamp: ['stamps one foot in place', 'stamps one front paw in place', 'taps one foot in place', 'bounces once in place'],
  brows_up: ['raises both eyebrows', 'lifts its chin', 'raises its head', 'tips upward'],
  point: ['points at the speaker', 'points one paw at the speaker', 'angles one wing toward the speaker', 'angles toward the speaker'],
  hand_on_hip: ['plants one hand on their hip', 'braces its front paws apart', 'holds one wing akimbo', 'tilts to one side and holds'],
  look_down: ['slowly looks down', 'slowly lowers its head', 'slowly lowers its head', 'slowly tips downward'],
  double_take: ['does a quick double take', 'tilts its head twice', 'tilts its head twice', 'rocks twice in place'],
  recoil: ['recoils in place', 'draws its head back sharply', 'pulls its head back sharply', 'snaps backward in place'],
} as const
export type Reacao3112 = keyof typeof gestos
const codigos = Object.keys(gestos) as Reacao3112[]
export const gestoSilencioso3112 = (valor: unknown): valor is Reacao3112 =>
  typeof valor === 'string' && (codigos as string[]).includes(valor)

export const contraplano3112 = (movimento: boolean, ensaio: boolean, campo: unknown) =>
  movimento && ensaio && campo === 'contraplano'

export const movimentoDoEscritor3112 = (campo: 'action' | 'cue') =>
  `Exactly one speaker per shot. In "${campo}" give the speaker a clear move or a whole-body gesture with a story prop while speaking, never just a feeling. Move within the same side in shot1 and make the gesture big in shot3. ` +
  'At the root give "place" (3 to 8 words for the one setting) and "stays" (zero to two persistent objects or visible marks, 2 to 6 words each). Only details in the story, no people, lettering or brands. Keep poses across cuts and point at the object named in the line. ' +
  `For the silent listener choose one "reaction" code per shot from ${codigos.join(', ')}. Use four different codes. Save the strongest reaction for shot4, only after the last word. `

export function comReacao3112(cena: { required: readonly string[]; properties: object }) {
  return { ...cena, required: [...cena.required, 'reaction'], properties: { ...cena.properties, reaction: { type: 'string', enum: codigos } } }
}

// A marca atravessa o editor. Uma segunda marca também invalida o sufixo inteiro.
export const MARCA_REACAO_3112 = '; listener '
/** A pessoa lê a cena na tela de revisão: "listener shake head", sem sublinhado. A leitura aceita as duas formas. */
export const marcarReacao3112 = (r: Reacao3112) => MARCA_REACAO_3112 + r.replace(/_/g, ' ')
export function separarReacao3112(marca: string, ambiente = false, barra?: (s: string) => boolean) {
  const [cena, ...campos] = marca.split(/;\s*(?=(?:life|insert|corner|place|stays|listener)\b)/i)
  const partes = (tipo: RegExp) => campos.filter(p => tipo.test(p)).map(p => '; ' + p.trim()).join('')
  const ouvintes = campos.filter(p => /^listener\b/i.test(p))
  const codigo = ouvintes.length === 1 ? ouvintes[0].slice(8).trim().replace(/ +/g, '_') : ''
  const extras = ambiente ? extrairAmbiente3112(partes(/^(?:life|insert|corner)\b/i), barra).dados : undefined
  return { ...separarFixos3112(partes(/^(?:place|stays)\b/i), ambiente, barra), cena, extras, reacao: gestoSilencioso3112(codigo) ? codigo : undefined }
}

export function limparMarcas3112(roteiro: string, ambiente = false, barra?: (s: string) => boolean) {
  return roteiro.replace(/\[\s*pexels\b[^\]]*\]/gi, trecho => {
    const { cena, reacao, extras, ...fixos } = separarReacao3112(trecho.slice(0, -1), ambiente, barra)
    return cena + gravarFixos3112(fixos) + (extras ? marcarAmbiente3112(extras) : '') + (reacao ? marcarReacao3112(reacao) : '') + ']'
  })
}

export function cenasSeguras3112(secoes: readonly { voiceover?: string | null; pexelsQuery?: string | null }[], ambiente: boolean, barra: (s: string) => boolean) {
  const falas = secoes.map(s => s.voiceover ?? '')
  const nomes = falas.map(t => /^\s*(\p{Lu}[\p{L}'’.-]*(?:\s+\p{Lu}[\p{L}'’.-]*){0,2})\s*:/u.exec(t)?.[1])
  const dupla = [...new Set(nomes)]
  const originais = secoes.map(s => s.pexelsQuery ?? '')
  if (dupla.length !== 2 || dupla.includes(undefined)) return undefined
  const fichas = originais.map(t => t.split(';', 1)[0])
  // Só a conversa de duas pessoas tira pata, rabo e asa. A ficha de gente sempre traz a idade:
  // quem é apresentado sem ela é bicho, criatura ou objeto, e o gesto é dele.
  const fichaDe = (n: string) => new RegExp('(?:^|, )' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ',\\s*((?:an?|the) [^,;]+)', 'iu')
  const outroSer = dupla.some(n => fichas.some(t => { const f = fichaDe(n!).exec(t)?.[1]; return !!f && !/\b\d+-year-old\b/i.test(f) }))
  const humanos = !outroSer && (fichas.some(t => /\b\d+-year-old\b/i.test(t)) ||
    !fichas.some(t => /\b(?:cat|dog|mouse|rabbit|owl|duck|animal|bird|fox|bear|penguin)\b(?!['’]s)/i.test(t)))
  const trava = (s: string) => barra(s) || (humanos && apoioAnimal3112(s))
  const marcas = originais.map(t => separarReacao3112(t, ambiente, trava))
  const contexto = [...falas, ...marcas.flatMap(m => m.stays)].join(' ')
  return marcas.map(({ cena, extras, reacao, ...fixos }, i) => {
    const segura = cenaSegura3112(cena, nomes[i]!, dupla.find(n => n !== nomes[i])!, trava, contexto)
    return segura + gravarFixos3112(fixos) + (extras ? marcarAmbiente3112(extras) : '') + (reacao ? marcarReacao3112(reacao) : '')
  })
}

// No roteiro só gravamos escolhas válidas. No motor, até cenas sem marca ganham direção local.
export function reacoes3112(valores: readonly unknown[], preencher = false) {
  const usadas = new Set<Reacao3112>()
  return valores.slice(0, 4).map((valor, i) => {
    if (!preencher && !gestoSilencioso3112(valor)) return undefined
    let pos = gestoSilencioso3112(valor) ? codigos.indexOf(valor) : i === 3 ? codigos.length - 1 : i
    while (usadas.has(codigos[pos])) pos = (pos + 1) % codigos.length
    usadas.add(codigos[pos])
    return codigos[pos]
  })
}

export function gestoDoOuvinte0101(reacao: Reacao3112, boca: string, humano: boolean) {
  return gestos[reacao][boca === 'face still' ? 3 : boca === 'beak closed' ? 2 : humano ? 0 : 1]
}

export function quadroEmMovimento3112(k: number, fala: string, escuta: string, reacao: Reacao3112, boca: string, humano: boolean, reverso = false, alvo = '', altura = 'table', pose = '', camera = '') {
  const fechado = reverso && (k === 1 || k === 2)
  const quadro = reverso ? [
    'Wide full-body two-shot.',
    `Over-the-shoulder close-up of ${fala} speaking, only a blurred sliver of ${escuta} at the edge.`,
    `Reverse over-the-shoulder close-up of ${fala} speaking, only a blurred sliver of ${escuta} at the opposite edge.`,
    `Two-shot at ${altura} height, both characters and the full reaction visible.`,
  ][k] : [
    `Medium-wide full-body two-shot. ${fala} moves forward on the same side while speaking.`,
    `Closer medium two-shot. Slowly push in toward ${fala}.`,
    `Low-angle two-shot. ${fala} makes a sweeping whole-body gesture toward ${alvo || escuta}.`,
    'Tightest two-shot, both faces and upper bodies clear. Include the full reaction in frame.',
  ][k]
  const gesto = gestoDoOuvinte0101(reacao, boca, humano)
  const vivo = boca === 'face still' ? 'rocks subtly in place' : pose.startsWith('lying') ? 'blinks and shifts slightly while lying down' : 'blinks and shifts weight naturally'
  return (camera || quadro) + (camera || fechado ? ' ' : ` Keep both characters in frame throughout. ${fala} faces the camera while speaking. `) +
    `While ${fala} speaks, ${escuta} ${vivo}, ${boca}. ` +
    (k === 3 ? 'Only after the last word, ' : '') + `${escuta} ${gesto}, ${boca}. ` +
    (k === 3 ? 'Make this the strongest reaction and hold it to the end of this same shot. ' : 'Keep the reaction subtle. ')
}

// Na foto o modelo também lê papéis fora do vocabulário do desenho. O verbo no
// plural indica diálogo, sem conceder idade, papel ou aprovação a nenhum falante.
export const conversaExplicita3112 = (ideia: string) =>
  /\b[\p{L}’-]+ and (?:[\p{L}’'-]+ ){1,5}(?:argue|debate|disagree|quarrel|chat|talk|discuss)\b/iu.test(ideia)

// Restrito ao erro do formato. Preserva strict, campos obrigatórios e enums.
export function formatoRecusado3112(erro: unknown, formato: unknown) {
  const e = erro as { status?: number; param?: string; code?: string; message?: string; error?: { param?: string; code?: string; message?: string } } | null
  if (e?.status !== 400) return null
  const campo = e.param ?? e.error?.param ?? ''
  const codigo = e.code ?? e.error?.code
  const msg = e.message ?? e.error?.message ?? ''
  if (codigo !== 'invalid_json_schema' && !/invalid (?:json )?schema|schema for response_format/i.test(msg) &&
    !(/^response_format\b/.test(campo) && /pattern|maxItems|schema/i.test(msg))) return null
  const original = JSON.stringify(formato)
  if (!original || !/"(?:pattern|maxItems)":/.test(original)) return null
  return JSON.parse(original, (k, valor) => k === 'pattern' || k === 'maxItems' ? undefined : valor)
}
