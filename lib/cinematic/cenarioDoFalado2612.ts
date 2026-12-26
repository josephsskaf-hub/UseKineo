// KINEO-CENARIO-DO-FALADO-2612 — o filme falado em duas metades acontece no MESMO lugar, com os mesmos objetos. No 1º filme (26/12) a cozinha de azulejo claro com panelas na parede virou outra, de
// prateleiras de madeira, aos 15 s, e a tigela verde virou marrom: o motor só recebia "a quiet restaurant kitchen at night" e cada pedido inventava o resto. Agora os dois pedidos levam, letra por letra:
//   · a ficha do lugar (paredes, bancada, móveis, luz, janela) e uma FOTO do lugar vazio, a mesma nas duas metades (o Gemini Omni aceita até dez imagens);
//   · a ficha de cada objeto que aparece em dois planos ou mais, com a conferência de lib/cinematic/objetoDaHistoria2512 (cor da história, tipo, nada escrito).
// Leitura que falha, ou lugar que muda na história = o texto de antes, sem travar o filme.
import { conferirObjeto2512, ESQUEMA_OBJETO_2512, type ObjetoDaHistoria2512 } from '@/lib/cinematic/objetoDaHistoria2512'
import { opcoesDoModelo2512 } from '@/lib/cinematic/leitorDoElenco2512'
import { perguntaSemantica, type OpcoesSemanticas } from '@/lib/cinematic/sujeitoObrigatorio'

export const CENARIO_DO_FALADO_2612_VERSAO = 'cenario_do_falado_2612_v1'
export type Cenario2612 = { /** "a narrow restaurant kitchen with white square tiles…" */ lugar: string | null; objetos: Pick<ObjetoDaHistoria2512, 'nome' | 'visual'>[] }
const OBJETOS_MAX = 3
const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()

export const SISTEMA_CENARIO_2612 = 'You are the production designer of a short film with one set. Read the story and the shots and write what must look identical in every shot. '
  + '"same_place": false when the story moves to another place or jumps to another time of day, otherwise true. '
  + '"place": one sentence in English, 30 to 60 words, starting with "a" or "an", that a painter could follow: the kind of room or outdoor spot, the walls and their material and colour, the main counter or table, two or three pieces of furniture or equipment with material, colour and side (left, right, behind), the window or door, the lamps and the colour of the light, the time of day. Keep every detail the shots give. Where they are silent, choose the most ordinary version. '
  + 'No people, no animals, no names, no brands, nothing written, no camera words, nothing that changes during the story, and none of the props below. null when same_place is false. '
  + '"props": up to three objects that people hold, use or look at in at least two shots, the most important first. For each one: "object": the plain English noun, one to three words, as the shots call it; "kind": two to four words ending with that noun; '
  + '"look": 8 to 24 words starting with "a" or "an" and containing the kind, with the material and colour of every main part the camera sees, keeping every detail the story gives and never a state that changes (full, empty, lit, dirty) nor anything written on it; '
  + '"one": true only when the story says there is exactly one; "shots": the numbers of all the shots where the camera sees it; "names": other words those shots use for it, copied exactly; "word": the word the story uses for it, copied exactly, or null.'
export const ESQUEMA_CENARIO_2612 = { type: 'object', additionalProperties: false, required: ['same_place', 'place', 'props'], properties: { same_place: { type: 'boolean' }, place: { type: ['string', 'null'] }, props: { type: 'array', items: ESQUEMA_OBJETO_2512 } } } as const

const GENTE_OU_BICHO = /\b(?:man|woman|men|women|people|person|persons|someone|somebody|boy|girl|child|children|kid|chef|cook|waiter|waitress|customers?|guests?|crowd|staff|workers?|he|she|they|his|her|their|dog|cat|bird|horse)\b/i
const ESCRITA = /\b(?:logo|brand(?:ed)?|text|sign(?:s|age)?|poster|label(?:s|ed)?|lettering|written|words?|numbers?|menu|calendar|reads|says|name[ds]?)\b/i
const CAMERA = /\b(?:close-?up|camera|shot|frame|lens|zoom|pan|angle|foreground|background|bokeh|blurred)\b/i
const CORES = 'red|blue|green|yellow|orange|purple|pink|white|black|brown|gold|golden|silver|gr[ae]y|bronze|copper|brass|steel|wooden|stone|brick|marble|turquoise|beige'
const cor = (s: string) => s.toLowerCase().replace(/^golden$/, 'gold').replace(/^grey$/, 'gray')
/** "a green door" nos planos e "a white door" na ficha: a história manda. */
function contradiz(lugar: string, planos: readonly string[]): boolean {
  const pares = (t: string) => [...t.toLowerCase().matchAll(new RegExp(`(?<![\\p{L}])(${CORES})\\s+(?:(?:${CORES})\\s+)?([\\p{L}]{3,}?)s?(?![\\p{L}])`, 'giu'))].map((m) => [m[2], cor(m[1])] as const)
  const ditos = pares(planos.join('. ')), escritos = pares(lugar)
  return ditos.some(([coisa, c]) => { const mesma = escritos.filter(([x]) => x === coisa); return mesma.length > 0 && !mesma.some(([, x]) => x === c) })
}
/** O ensaio sem gasto não lê nada: esta ficha só mostra o lugar do texto e o tamanho do pedido. */
export const CENARIO_DO_ENSAIO_2612: Cenario2612 = { lugar: '[REHEARSAL: the set is written when the film is really sent, 30 to 60 words, the same in both halves]', objetos: [] }
/** Só o que passa na conferência entra no pedido; o lugar e cada objeto caem sozinhos. */
export function conferirCenario2612(bruto: unknown, f: { historia: string; planos: readonly string[] }): Cenario2612 {
  const o = bruto && typeof bruto === 'object' ? (bruto as Record<string, unknown>) : {}, cru = limpa(o.place).replace(/[.\s]+$/u, ''), palavras = cru.split(' ').length
  const lugar = o.same_place === true && /^an? [\p{L}\d ,'’()-]+$/iu.test(cru) && palavras >= 20 && palavras <= 75 && !GENTE_OU_BICHO.test(cru) && !ESCRITA.test(cru) && !CAMERA.test(cru) && !contradiz(cru, f.planos) ? cru : null
  const objetos: Cenario2612['objetos'] = []
  for (const p of (Array.isArray(o.props) ? o.props : []).slice(0, 6)) {
    const { objeto } = conferirObjeto2512(p, f)
    if (objeto && objetos.length < OBJETOS_MAX && !objetos.some((x) => x.nome === objeto.nome)) objetos.push({ nome: objeto.nome, visual: objeto.visual })
  }
  return { lugar, objetos }
}
/** Lê o cenário das duas metades de uma vez. null = não deu (o pedido sai como antes). Nunca lança. */
export async function lerCenario2612(f: { historia: string; planos: readonly string[] }, opts: OpcoesSemanticas = {}): Promise<Cenario2612 | null> {
  const planos = f.planos.map((p) => limpa(p).slice(0, 400)), historia = limpa(f.historia).slice(0, 3_000)
  if (!historia || !planos.some(Boolean)) return null
  const r = await perguntaSemantica({ system: SISTEMA_CENARIO_2612, user: `STORY:\n${historia}\n\nSHOTS:\n${planos.map((p, i) => `${i + 1}. ${p || '-'}`).join('\n')}`, nome: 'cenario', schema: ESQUEMA_CENARIO_2612 as unknown as Record<string, unknown>,
    ler: (x) => (x && typeof x === 'object' && 'place' in x ? conferirCenario2612(x, { historia, planos }) : null), maxTokens: 900 }, { ...opcoesDoModelo2512('substituto'), timeoutMs: 9_000, prazoTotalMs: 9_000, tentativasExtras: 0, ...opts }).catch(() => null)
  return r?.ok && (r.valor.lugar || r.valor.objetos.length) ? r.valor : null
}
/** A foto do lugar vazio, no estilo do filme. */
export const promptDoLugarVazio2612 = (lugar: string, look: string): string =>
  `An empty film set with nobody in it: ${lugar}. Eye-level view from the middle of the place, everything in focus, the room ready for two people to stand in front of it. No people, no animals, no text, no letters, no logo, one single frame. ${limpa(look)}`
const ORDINAL = ['first', 'second', 'third', 'fourth'] as const
/** O trecho do pedido, igual nas duas metades. `lugarDaFoto` = a posição da foto do lugar na lista de imagens (0 = a primeira); null = sem foto. */
export function textoDoCenario2612(c: Cenario2612 | null | undefined, lugarDaFoto: number | null): string {
  if (!c) return ''
  const foto = lugarDaFoto !== null && ORDINAL[lugarDaFoto] ? ` The ${ORDINAL[lugarDaFoto]} reference image shows this place empty: it is only the set, every shot happens inside it, and nothing in it moves or changes colour.` : ''
  return [c.lugar ? `PLACE, identical in every shot: ${c.lugar}.${foto}` : '', c.objetos.length ? `PROPS, identical in every shot where they appear: ${c.objetos.map((o) => `the ${o.nome} is ${o.visual}`).join('; ')}.` : ''].filter(Boolean).join('\n')
}

/** O grisalho é do CABELO: "short grey hair", "grey-haired", "hair going grey". "a white jacket, black hair" não [volta do GPT 26/12]. */
const CABELO_GRISALHO = /\b(?:gr[ae]y(?:ing)?|silver|white|salt-and-pepper)(?:[\s-]+(?:short|long|medium|curly|wavy|straight|thick|thin|fine|cropped|messy|neat|braided|tied|slicked|shoulder|length|back|up|and|black|brown|dark|streaked)){0,4}[\s-]+(?:hair(?:ed)?|beard(?:ed)?|bun|braids?|curls|ponytail)\b|\bhair\s+(?:is\s+|has\s+|has\s+gone\s+|has\s+turned\s+|going\s+|turning\s+|streaked\s+with\s+|with\s+)?(?:gr[ae]y|silver|white)\b/iu
/** [CEO 26/12] a chef de 45 anos saiu com rosto de 65: o cabelo grisalho puxou. O retrato passa a dizer como é um rosto DESSA idade. Vazio para bicho, criatura, quem não tem idade escrita e quem tem 70 ou mais. */
export function rostoDaIdade2612(f: { canonica: string; tipo?: unknown }): string {
  const n = Number(/(?<!\d)(\d{2})(?:-|\s+)years?(?:-|\s+)old/iu.exec(f.canonica)?.[1] ?? /\baged?\s+(\d{2})\b/iu.exec(f.canonica)?.[1])
  if (f.tipo !== 'humano' || !(n >= 18 && n < 70)) return ''
  const pele = n < 35 ? 'smooth young adult skin with no wrinkles' : n < 55 ? 'firm skin with only faint lines at the eyes, no deep wrinkles, no sagging cheeks or neck' : 'some clear lines on the forehead and around the eyes, still firm and full of energy'
  const grisalho = n < 55 && CABELO_GRISALHO.test(f.canonica) ? ' The hair went grey early and is the only sign of age.' : ''
  return ` The face looks exactly ${n} years old, not older: ${pele}.${grisalho}`
}
