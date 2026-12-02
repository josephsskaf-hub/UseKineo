// ═══ KINEO-FILTROS-2-3-0112 (d) [dono 01/12 22:47, Mesa do Gemini: "lista numerada pedida ('3 rules') é entregue completa"] ═══
// O escritor da ideia solta (lib/meta95/ideiaNoEscritor) aceitava o roteiro que passava na régua de tamanho, mesmo quando a ideia pedia "3 rules" e a fala
// parava na segunda. Aqui, PURO (sem rede): listaPedida0112 lê a lista que a ideia pede (2 a 10 itens, en/pt/es, número ou por extenso, "top 5") e
// listaCompleta0112 confere se a fala chega ao ÚLTIMO item (o ordinal dele, "rule three", "3.", "#3", "number three"; ou "last/finally" junto do
// penúltimo). O escritor refaz UMA vez com o pedido explícito; se ainda faltar, o caminho de antes (o fallback que a função já tinha), com o motivo
// 'lista_incompleta' no rastro. Ideia sem lista: nada muda.
export const LISTA_PEDIDA_0112_VERSAO = 'lista_pedida_0112_v1'

const NUM_EN = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'] as const
const NUM_PT = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'] as const
const NUM_ES = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'] as const
const ORD_EN = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'] as const
const ORD_PT = ['', 'primeir[oa]', 'segund[oa]', 'terceir[oa]', 'quart[oa]', 'quint[oa]', 'sext[oa]', 'sétim[oa]', 'oitav[oa]', 'non[oa]', 'décim[oa]'] as const
const ORD_ES = ['', 'primer[oa]?', 'segund[oa]', 'tercer[oa]?', 'cuart[oa]', 'quint[oa]', 'sext[oa]', 'séptim[oa]', 'octav[oa]', 'noven[oa]', 'décim[oa]'] as const

const NOMES = 'rules?|tips?|ways?|reasons?|facts?|steps?|secrets?|signs?|habits?|mistakes?|things?|lessons?|laws?|hacks?|tricks?|ideas?|questions?|myths?|truths?|principles?|keys?|stages?|places?|foods?|books?|movies?|films?|countries|cities|animals?|inventions?|rules of|commandments?|' +
  'regras?|dicas?|motivos?|razões|razoes|fatos?|passos?|segredos?|sinais?|hábitos?|habitos?|erros?|coisas?|lições|licoes|leis?|truques?|ideias?|perguntas?|mitos?|verdades?|lugares?|países|paises|cidades?|animais|' +
  'reglas?|consejos?|razones|hechos?|pasos?|secretos?|señales|senales|errores|cosas?|lecciones|trucos?|preguntas?|verdades|ciudades|animales'
const NUMERO = `(10|[2-9]|${[...NUM_EN.slice(2), ...NUM_PT.slice(2), ...NUM_ES.slice(2), 'duas', 'três', 'tres'].join('|')})`
// KINEO-FILTROS-2-3-0112 (d) volta 2 [revisor independente 02/12] — só o padrão EXPLÍCITO de lista: o número COLADO no nome da lista ("3 rules",
// "5 reasons", "top 5", "list of 7", com no máximo um adjetivo de lista no meio: "5 biggest mistakes"). "A Tale of Two Cities", "10 years ago things
// changed", "the 3 little pigs" não são lista. Número por extenso só de 3 em diante e em minúscula (ou abrindo o texto).
const ADJ_DE_LISTA = 'best|worst|biggest|top|simple|easy|golden|key|essential|important|common|surprising|weird|strange|hidden|secret|unwritten|basic|crucial|proven|quick|main|greatest|deadliest|richest|melhores|piores|maiores|principais|simples|grandes|mejores|peores|principales|sencill[oa]s'
const LISTA_RE = new RegExp(`(?<![\\p{L}\\p{N}])(?:top\\s+)?${NUMERO}\\s+(?:(?:${ADJ_DE_LISTA})\\s+)?(?:${NOMES})(?![\\p{L}])`, 'giu')
const TOP_RE = /(?<![\p{L}\p{N}])(?:top|list\s+of|lista\s+(?:de|com))\s+(10|[2-9])(?![\p{L}\p{N}])/iu

function valorDoNumero(w: string): number | null {
  const t = w.toLowerCase()
  if (/^\d+$/.test(t)) return Number(t)
  if (t === 'duas') return 2
  for (const tabela of [NUM_EN, NUM_PT, NUM_ES]) { const i = (tabela as readonly string[]).indexOf(t); if (i >= 2) return i }
  return null
}

/** A lista que a ideia pede: { itens: N } com 2 ≤ N ≤ 10; null = a ideia não pede lista numerada. */
// volta 3 [revisor independente 02/12: VOLTA] — "She visited 3 countries in a week", "He wrote 3 books before dying", "He had 3 secrets he never told",
// "A family of 5 animals in the zoo" viravam lista. Agora o número (com "the"/"os"/"las" no máximo) tem que ABRIR o pedido, uma linha, uma frase ou
// um título (depois de ":", aspas, travessão ou marcador); ou vir com "top"/"list of"/"lista de" (TOP_RE). Número no meio de uma narração não conta.
const ABRE_ANTES_RE = /(?:^|[\n.!?:;"“”«»'‘’(\[—–•*#-])\s*(?:(?:the|os|as|las|los|el|la|o|a)\s+)?$/iu
export function listaPedida0112(ideia: unknown): { itens: number } | null {
  const t = typeof ideia === 'string' ? ideia.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').trim() : ''
  if (!t) return null
  for (const m of t.matchAll(LISTA_RE)) {
    const w = m[1], n = valorDoNumero(w)
    if (n === null || n < 2 || n > 10) continue
    if (!ABRE_ANTES_RE.test(t.slice(0, m.index ?? 0))) continue // o número abre o pedido, a frase ou o título
    if (!/^\d+$/.test(w) && n < 3) continue // por extenso: de 3 em diante
    return { itens: n }
  }
  const top = TOP_RE.exec(t)
  const n = top ? valorDoNumero(top[1]) : null
  return n !== null && n >= 2 && n <= 10 ? { itens: n } : null
}

/** O marcador do item k na fala: ordinal (en/pt/es), "#k", "k." / "k)" / "k:", "number/rule/tip k", "nº k", e o cardinal por extenso depois de um nome de lista. */
function marcaDoItem(k: number): RegExp {
  const card = [String(k), NUM_EN[k], NUM_PT[k], NUM_ES[k], ...(k === 2 ? ['duas'] : [])].filter(Boolean).join('|')
  const ord = [ORD_EN[k], ORD_PT[k], ORD_ES[k]].join('|')
  return new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${ord})(?![\\p{L}])` +
    `|(?<![\\p{L}\\p{N}])#\\s*${k}(?![\\p{N}])` +
    `|(?:^|[\\s(])${k}\\s*[.):](?![\\p{N}])` +
    `|(?<![\\p{L}])(?:number|no\\.|nº|n\\.º|número|numero|${NOMES})\\s*#?\\s*(?:${card})(?![\\p{L}\\p{N}])`,
    'imu',
  )
}
const ULTIMO_RE = /(?<![\p{L}])(?:last|final|finally|lastly|por último|por ultimo|por fim|finalmente|por fin|el último|la última|o último|a última)(?![\p{L}])/iu

/** Os rótulos de seção do roteiro marcado ("MICRO REWARD 3:", "HOOK (0-2s):") não são fala: "3:" ali não é o 3º item. */
const ROTULO_DE_SECAO_RE = /^[ \t]*(?:HOOK|GANCHO|MICRO[ \t]+REWARD|MICRO[ \t]+RECOMPENSA|ESCALATION|ESCALADA|RHYTHM|RITMO|PAYOFF|PAGAMENTO|DESFECHO|INTRO|OUTRO|CTA|SCENE|CENA|BEAT)\b[^:\n]*:/gmu

/** A fala chega ao último item da lista (as pistas entre colchetes e os rótulos de seção não contam: "[Pexels: 3 rules]" não é fala). */
export function listaCompleta0112(roteiro: unknown, itens: number): boolean {
  const fala = (typeof roteiro === 'string' ? roteiro : '').replace(/\[[^\]]*\]/g, ' ').replace(ROTULO_DE_SECAO_RE, ' ')
  if (!(itens >= 2)) return true
  if (marcaDoItem(itens).test(fala)) return true
  return ULTIMO_RE.test(fala) && marcaDoItem(itens - 1).test(fala)
}

/** O pedido explícito que vai ao escritor na 2ª tentativa (em inglês: o escritor lê o tema em qualquer língua e escreve na língua do filme). */
export function temaComListaCompleta0112(tema: string, itens: number): string {
  return `${tema}\n\nDeliver ALL ${itens} items of the list, in order, each one named with its number in the narration (one, two, three…), and finish the last one before the ending.`
}
