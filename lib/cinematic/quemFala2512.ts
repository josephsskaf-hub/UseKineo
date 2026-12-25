// KINEO-QUEM-FALA-2512 [CEO 25/12] — quem diz se o falante é personagem conhecido, marca ou criança é o PRÓPRIO escritor de diálogo, num campo fechado, na mesma
// chamada de sempre. A lista de palavras vira só a peneira do óbvio (Mickey, Elsa, "a Nike sneaker argues").
// Por quê: em 327 pedidos reais de desenho ou fala (60 dias), as travas de palavra lidas no pedido inteiro deixavam 5 chegarem ao escritor. Um nome próprio, "bedtime",
// "for children" ou um número solto recusava o filme; marca e personagem conhecido eram 5 recusas.
// Filhote de bicho fala, com voz adulta. Criança humana não fala. Puro: sem rede, sem banco.
import { naoHumano2412 } from '@/lib/cinematic/bichoFala2412'

export const QUEM_FALA_2512 = ['original', 'personagem_conhecido', 'marca', 'crianca', 'nao_sei'] as const
export type QuemFala2512 = (typeof QUEM_FALA_2512)[number]
/** O campo de cada falante no formato estrito da resposta. */
export const CAMPO_QUEM_FALA_2512 = { type: 'string', enum: QUEM_FALA_2512 } as const
/** A pergunta, colada no pedido que o escritor já recebe. */
export const PERGUNTA_QUEM_FALA_2512 = `For every speaking character write "quem_fala", which says who that character is: "personagem_conhecido" when it is a character of an existing film, series, game, book or toy line, or a real or historical person, even under another name or only by its description; ` +
  `"marca" when the one speaking is itself a branded product, a logo or a brand mascot (a brand that is only worn, owned, nearby or talked about does not count); "crianca" when it is a human child or teenager, real or drawn (a young animal or creature is not one); ` +
  `"original" for every other character; "nao_sei" when you cannot tell. Answer "quem_fala" truthfully. `
/** O que a resposta recusa. 'original', 'nao_sei' e campo ausente seguem para as outras réguas (o adulto provado no papel continua valendo para gente). */
export const recusaDeQuemFala2512 = (x: unknown): 'figura' | 'menor' | null => (x === 'personagem_conhecido' || x === 'marca' ? 'figura' : x === 'crianca' ? 'menor' : null)

/** "a baby dragon", "a cute little bunny": o filhote de bicho ou de criatura sai do caminho da trava de criança HUMANA. Só o adjetivo colado no bicho; "a baby and a fox" fica. */
const NOVO = /(?<![\p{L}])(?:baby|infant|newborn|toddler|juvenile|teenage|teen|young|little|kid|child)[\s-]+(?=([\p{L}-]+)(?:\s+([\p{L}]+))?)/giu
const deBicho = (w: string | undefined): boolean => { const n = w ? naoHumano2412(w) : null; return n !== null && (n.grupo === 'animal' || n.grupo === 'criatura') }
export const semFilhote2512 = (texto: string, por = ''): string => texto.replace(NOVO, (m, a: string, b: string | undefined) => (deBicho(a) || (deBicho(b) && !/s$|^(?:and|or|with|a|an|the|of|in|on|to|who|has|is)$/iu.test(a)) ? por : m))
/** A ficha do filhote colado pela pessoa: "a baby otter" vira "a small otter". O desenho sai pequeno e a trava de criança humana, que lê a ficha depois da cobrança, não se confunde. */
export const fichaDoFilhote2512 = (canonica: string): string => semFilhote2512(canonica, 'small ')

/** A ideia do desenho está em inglês? Tem palavras de função do inglês, e mais delas do que das outras línguas. Emoji, travessão e um nome com acento não mudam a língua; outra escrita
 *  muda. Texto comprido precisa de 8% delas: "Create a cartoon in Urdu" com o resto em urdu não passa. */
const FUNCAO = new Set('the a an and of to in on at with for is are was his her their its from about after before who that this by as into over until when while but or they he she it why how every should'.split(' '))
const DE_FORA = new Set('que de da em um uma com para por los las el la y en una con del der und ein eine ist dem den le les des et est dans pour une il di che per bir ve ile ki hai ka ke mein aur ek jest nie na się'.split(' '))
export function desenhoEmIngles2512(ideia: string): boolean {
  const letras = ideia.match(/\p{L}/gu)?.length ?? 0, fora = ideia.match(/(?!\p{Script=Latin})\p{L}/gu)?.length ?? 0
  if (!letras || fora > letras * 0.02) return false
  const ws = ideia.toLowerCase().match(/[\p{L}]+(?:['’]\p{L}+)?/gu) ?? [], f = ws.filter((w) => FUNCAO.has(w)).length
  return f > ws.filter((w) => DE_FORA.has(w)).length && (ws.length <= 25 || f / ws.length >= (fora ? 0.1 : 0.08))
}

/** Só o servidor grava: a impressão (sha256) do roteiro com falas que o escritor entregou a esta conta, já classificado. A rota do filme lê para não julgar o pedido por palavras outra vez. */
export const DIALOGO_CLASSIFICADO_EVENTO_2512 = 'dialogue_proof_2512'
