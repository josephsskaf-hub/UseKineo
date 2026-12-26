// KINEO-MESMA-DESCRICAO-2612 — personagem de obra não vai ao motor pelo nome: a cena 1 diz "Two tiny cartoon surfers, one square and yellow, one pink and star-shaped" e as outras só "the two tiny cartoon
// surfers". Sem nome não há ficha, e em cada cena o motor desenhava outros dois. Aqui a descrição que a PRÓPRIA cena já deu acompanha as seguintes, palavra por palavra. Não há lista de famosos nem chamada nova:
// só entra em filme em que um nome próprio da história não aparece em cena nenhuma, só para quem a história já apresentou, e nunca acrescenta aparência que o texto não tinha. Na dúvida, nada muda.
export type ModoMesmaDescricao2612 = 'off' | 'public'
export const MESMA_DESCRICAO_2612: ModoMesmaDescricao2612 = 'public'
export const MESMA_DESCRICAO_2612_VERSAO = 'mesma_descricao_2612_v1'
const TETO = 110

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim(), escapa = (s: string) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&')
/** Só acompanha o que não muda de uma cena para a outra: cor, forma, tamanho, material, estampa. Corpo e roupa, pela mesma lista da ficha. Palavra que não conhecemos ("muddy", "clean", "tired", "by the window") = não leva nada. */
const ESTAVEL = /^(?:red|blue|green|yellow|orange|purple|violet|pink|brown|black|white|gr[ea]y|gold|golden|silver|bronze|beige|cream|teal|turquoise|crimson|navy|dark|light|bright|pale|square|round|oval|triangular|rectangular|cubic|cylindrical|flat|pointy|pointed|\p{L}+-shaped|\p{L}+-colou?red|tall|short|long|thin|slim|skinny|fat|chubby|plump|stocky|muscular|wide|narrow|curvy|fluffy|furry|hairy|bald|spiky|smooth|striped|spotted|dotted|checkered|plaid|wooden|metal|metallic|plastic|stone|glass|leather|woollen|rubber|paper|clay|electric|robotic|female|male|elderly|bearded|horned|winged|one-eyed|big-eyed|red-haired|human|sponge|star|starfish|blocky|boxy|sleeveless|matching)$/iu
const LIGA = /^(?:one|the|first|second|third|other|and|an?|with|in|its|his|her|two|three|four|very)$/iu, TRACOS = /^(?:eyes|hair|fur|ears|tail|cheeks|face|nose|skin|spikes|wings|shell|hat|cap|gloves|shoes|shorts|suit|scarf|cape|stripes|spots|antennae?|head|body|teeth|legs|arms|boots|shirt|dress|trousers|pants|tie|apron|jacket|coat|beard|moustache|mustache|glasses|horns?|beak|belly)$/iu
const soTracoEstavel = (descricao: string, nucleo: string): boolean => { const ws = descricao.split(/[\s,]+/).filter(Boolean); return ws.every((w) => w.toLowerCase() === nucleo || LIGA.test(w) || COMUM.test(w) || ESTAVEL.test(w) || TRACOS.test(w)) && ws.some((w) => ESTAVEL.test(w)) }
const COMUM = /^(?:tiny|small|little|big|large|huge|giant|young|old|new|good|great|same|other|first|second|third|last|next|main|only|two|three|four|both|cartoon|animated)$/iu
const SEM_CORPO = /^(?:shot|view|scene|frame|camera|street|room|house|beach|ocean|sea|wave|waves|sky|light|forest|city|road|field|door|window|table|box|car|boat|ship|building|wall|floor|night|day|morning|line|group|crowd|moment)s?$/iu

const TRACO = /^\s*with\s+((?:[\p{L}-]+\s+){0,4}?(?:eyes|hair|fur|ears|tail|cheeks|face|nose|skin|spikes|wings|shell|hat|cap|gloves|shoes|shorts|suit|scarf|cape|stripes|spots|antennae?|head|body|teeth|legs|arms)(?:\s+and\s+(?:[\p{L}-]+\s+){0,3}?(?:eyes|hair|fur|ears|tail|cheeks|face|nose|skin|spikes|wings|shell|hat|cap|gloves|shoes|shorts|suit|scarf|cape|stripes|spots|antennae?|head|body|teeth|legs|arms))?)(?![\p{L}])/iu
/** "A small yellow mouse with red cheeks jumps…": as palavras até o verbo; a última é o que ele é. */
function umSo(frase: string): { nucleo: string; descricao: string } | null {
  const m = /^(an?)\s+/iu.exec(frase); if (!m) return null
  const resto = frase.slice(m[0].length), ws: string[] = []
  for (const w of resto.split(' ')) { if (ws.length && /^(?:with|in|on|at|of|from|and|is|has|who|that|to|by|\p{L}+(?<![us])s)$/iu.test(w.replace(/[,.;]$/u, ''))) break; ws.push(w.replace(/[,.;]$/u, '')); if (/[,.;]$/u.test(w) || ws.length > 5) break }
  if (ws.length < 1 || ws.length > 5 || ws.some((w) => !/^[\p{L}-]+$/u.test(w))) return null
  const traco = TRACO.exec(resto.slice(ws.join(' ').length))
  return { nucleo: ws[ws.length - 1], descricao: `a${/^[aeiou]/iu.test(ws[0]) ? 'n' : ''} ${ws.join(' ')}${traco ? ' with ' + traco[1] : ''}` }
}

export interface Apresentado2612 { nucleo: string; descricao: string; cena: number; /** como foi apresentado ("tiny cartoon riders"): só para comparar com a citação */ como: string }
/** Quem a cena apresenta com aparência: o grupo ("Two tiny surfers, one square and yellow, one pink…") ou um só ("A small yellow mouse with red cheeks"), como sujeito da frase. */
export function apresentados2612(planos: readonly string[]): Apresentado2612[] {
  const r: Apresentado2612[] = []
  planos.forEach((p, cena) => {
    for (const frase of limpa(p).split(/(?<=[.!?])\s+/u)) {
      const g = /^(?:two|three|the\s+two|the\s+three|both)\s+((?:[\p{L}-]+\s+){0,3}[\p{L}-]+),\s+((?:one|the\s+(?:first|second|third|other))\s+[^,.;:]{3,45}(?:(?:,\s*(?:and\s+)?|\s+and\s+)(?:one|the\s+(?:first|second|third|other))\s+[^,.;:]{3,45}){1,2})(?=[,.;])/iu.exec(frase)
      const u = g ? null : umSo(frase), nucleo = (g ? g[1].split(' ').pop()! : u?.nucleo ?? '').toLowerCase(), descricao = limpa(g ? g[2] : u?.descricao ?? '').replace(/[\s,]+$/u, '')
      if (!nucleo || nucleo.length < 3 || SEM_CORPO.test(nucleo) || descricao.length > TETO || !soTracoEstavel(descricao, nucleo) || r.some((x) => x.nucleo === nucleo)) continue
      r.push({ nucleo, descricao, cena, como: g ? g[1] : descricao })
    }
  })
  return r
}

/** Os nomes próprios da história que não estão em plano nenhum (nem por uma parte do nome). */
export const nomesQueSumiram2612 = (nomes: readonly string[], planos: readonly string[]): string[] => {
  const t = planos.join('\n').toLowerCase()
  return [...new Set(nomes.map(limpa))].filter((n) => /^\p{Lu}/u.test(n) && n.length >= 3 && !n.split(' ').filter((w) => w.length >= 3).some((w) => new RegExp('(?<![\\p{L}])' + escapa(w.toLowerCase()) + '(?![\\p{L}])', 'u').test(t)))
}

const TAMANHOS = [/^(?:tiny|small|little|short|mini)$/iu, /^(?:big|large|huge|giant|tall)$/iu]
/** "The clean dog", "the large dog" (o apresentado era pequeno), "the other dog": a cena já fala de outro, ou de outro jeito, e a palavra dela vale. */
const descreveOutro = (citacao: string, a: Apresentado2612): boolean => {
  const d = `${a.como} ${a.descricao}`.toLowerCase().split(/[\s,]+/)
  return citacao.toLowerCase().split(/\s+/).slice(1, -1).some((w) => !d.includes(w) && !/^(?:two|three|both|same|cartoon|animated)$/u.test(w) && !TAMANHOS.some((r) => r.test(w) && d.some((x) => r.test(x)) && !TAMANHOS.some((o) => o !== r && d.some((x) => o.test(x)))))
}
/** Duas apresentações do mesmo tipo de ser ("A small brown dog… A large white dog…", "another dog"): não dá para saber de qual a cena fala. */
const ambiguo = (nucleo: string, planos: readonly string[]): boolean => {
  const um = escapa(nucleo.replace(/(?:es|s)$/u, '')), re = new RegExp('(?<![\\p{L}])(?:(?<!(?:the|these|those|both)\\s)(?:an?|one|two|three|four|several|some|many)|another|other|second)\\s+(?:[\\p{L}-]+,?\\s+){0,4}?' + um + '(?:e?s)?(?![\\p{L}-])', 'giu')
  return planos.reduce((n, p) => n + [...p.matchAll(re)].length, 0) > 1
}

/** Os planos com a mesma descrição em toda cena que volta a citar quem foi apresentado. O mesmo array se não há o que fazer. Nunca lança. */
export function comMesmaDescricao2612(planos: readonly string[], nomes: readonly string[], modo: ModoMesmaDescricao2612 = MESMA_DESCRICAO_2612): { planos: string[]; levou: Array<{ nucleo: string; cenas: number[] }> } {
  const nada = { planos: [...planos], levou: [] as Array<{ nucleo: string; cenas: number[] }> }
  if (modo !== 'public' || planos.length < 2) return nada
  try {
    const sumiram = nomesQueSumiram2612(nomes, planos)
    if (!sumiram.length) return nada
    const saida = [...planos], levou: Array<{ nucleo: string; cenas: number[] }> = []
    for (const a of apresentados2612(planos)) {
      const grupo = /^(?:one|the\s)/iu.test(a.descricao)
      if (ambiguo(a.nucleo, planos)) continue
      if (grupo && sumiram.length < 2) continue // dois sem nome pedem dois nomes que sumiram
      const cita = new RegExp('(?<![\\p{L}])((?:the|both|these|those)\\s+(?:[\\p{L}-]+\\s+){0,4}?' + escapa(a.nucleo) + ')(?![\\p{L}\'’-])(?!\\s*,\\s*(?:one|an?|the)\\s)', 'iu'), cenas: number[] = []
      for (let i = a.cena + 1; i < saida.length; i++) {
        if (saida[i].toLowerCase().includes(a.descricao.toLowerCase())) continue
        const nova = saida[i].replace(cita, (m) => (descreveOutro(m, a) ? m : `${m}, ${a.descricao},`))
        if (nova !== saida[i]) { saida[i] = nova.replace(/,\s*(?=[.,;:!?])/gu, ''); cenas.push(i + 1) }
      }
      if (cenas.length) levou.push({ nucleo: a.nucleo, cenas })
    }
    return levou.length ? { planos: saida, levou } : nada
  } catch { return nada }
}
