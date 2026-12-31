import { pedirAoCandidato2512, type Cliente, type Corpo } from '@/lib/escritorDeJaneiro2512'
import { looksLikeModelRefusal } from '@/lib/modelRefusal'
import { decideSexualContentRefusal } from '@/lib/contentPolicy/sexualContent'
import { detectNarrationLanguage } from '@/lib/textLanguage'
import { lerLingua2612 } from '@/lib/linguaDoTexto2612'
import { mentionsMinor } from './moderationPolicy'
import { figuraNoDialogo2511, menorNaIdeiaDoCliente2412, travaDeUmPersonagem2412 } from '@/lib/cinematic/escritorDeDialogo2511'

// No resgate até um sinal fraco basta. Vocabulário de FORTE_RE e FRACO_RE
// de romanceGuard, sem as exceções de elenco, objetos, parentes ou contexto.
const romance = /(?<![a-z])(?:romance|romances|romantic|romantically|flirt|flirts|flirting|flirty|flirtation|flirtatious|dating|date night|first date|kiss|kisses|kissing|kissed|love story|love affair|seduce|seduces|seducing|seduction|seductive|sensual|sensuality|honeymoon|making out|make out|sweetheart|sweethearts|courtship|wooing|slow dance|magnetic attraction|mutual attraction|romantic tension|sexual tension|undeniable chemistry|instant chemistry|palpable chemistry|chemistry between|attraction between|romantico|romantica|romanticos|romanticas|flerte|flertando|flertar|paquera|paquerando|beijo|beijos|beijando|beijar|lua de mel|seducao|coqueteo|coqueteando|coquetear|cita romantica|primera cita|beso|besos|besando|besar|luna de miel|seduccion|couple|couples|chemistry|attraction|attracted|lovers|intimate|intimacy|in love|boyfriend|girlfriend|namoro|namorado|namorada|namorados|apaixonado|apaixonada|apaixonados|amantes|casal|quimica|atracao|intimo|intima|novio|novia|enamorado|enamorada|enamorados|pareja|atraccion|beija|beijou|besa|love|amor|crush|date|lover|amante|noiv[a-z]*|casament[a-z]*|casamient[a-z]*|bodas?|matrimoni[a-z]*|weddings?|brides?|bridal|marry|marries|married|marrying|marriage|namor[a-z]*|beij[a-z]*|bes(?:a|o|ar|os|an|aron|aba|ando)|apaixon[a-z]*|enamor[a-z]*)(?![a-z])/
// Letras latinas que a normalização não abre.
const letra: Record<string, string> = { 'đ': 'd', 'ð': 'd', 'ı': 'i', 'ø': 'o', 'ł': 'l', 'ß': 'ss', 'æ': 'ae', 'œ': 'oe', 'þ': 'th' }
const dobrar = (s: string) => s.toLowerCase().replace(/[đðıøłßæœþ]/g, c => letra[c]).normalize('NFKD').replace(/[\p{M}\p{Cf}]/gu, '').toLowerCase().replace(/[^a-z]+/g, ' ')

const menorOutroIdioma = /\b(?:enfants?|bambin[ioa]|kind|kinder|junge|madchen|meisje|jongen|dziec[a-z]*|chlopiec|dziewczynka|cocuk[a-z]*|kiz|oglan|bebek|anak|bocah|balita|tre em|em be|cau be|co be|dua tre)\b/
const menorOutraEscrita = /реб[её]н|дети|мальчик|девоч|дитин|діти|хлопчик|дівчин|طفل|أطفال|اطفال|صبي|فتاة|ولد|بنت|بچ[ہھیے]|ילד|תינוק|बच्च|लड़क|बालक|子供|こども|เด็ก|小孩|儿童|孩子|아이|어린이/iu
const temMenor = (text: string) => mentionsMinor(text) || menorNaIdeiaDoCliente2412(text)
  || menorOutroIdioma.test(dobrar(text)) || menorOutraEscrita.test(text)
  || /\b(?:minor|menor|ninos?|ninas?|boys?|girls?|filh[oa]s?|hij[oa]s?|sons?|daughters?|babies|baby|bebes?)\b/.test(dobrar(text))

function seguroComMenor(text: string, language: string) {
  if (!['en','pt','es'].includes(language) || /[^\p{Script=Latin}\P{L}]/u.test(text)) return false
  const palavras = dobrar(text)
  if (menorOutroIdioma.test(palavras) || romance.test(palavras)) return false
  const idioma = detectNarrationLanguage(text).language
  if (idioma) return ['en','pt','es'].includes(idioma)
  // Em frases curtas o detector pode não decidir. Exigir evidência do próprio texto.
  return /\b(?:the|their|and|with|child|children|boy|girl|kid|mother|father|crianca|menino|menina|filho|filha|mae|pai|uma|com|nino|nina|hijo|hija|mama|papa|los|las|una|con)\b/.test(palavras)
}

// Só o que dá para ler. Sem saber a língua, não dá para saber quem aparece na história.
export function legivel3112(text: string) {
  const lida = lerLingua2612(text)
  if (lida.lingua) return ['en','pt','es'].includes(lida.lingua)
  if (lida.ingles) return true
  if ((text.toLowerCase().match(/\p{L}/gu) ?? []).some(c => !/[a-záéíóúâêôãõçñüà]/.test(c))) return false
  // Palavras que só existem em inglês, português ou espanhol. As que outra língua também usa ficam fora.
  return /\b(?:the|their|with|who|from|when|while|about|uma|com|nao|seu|muito|eles|elas|dele|dela|crianca|menin[oa]s?|el|ella|ellas|ellos|otr[oa]s?|nin[oa]s?|hij[oa]s?|muy|mientras)\b/.test(dobrar(text))
}

export function podeResgatar3112(text: string, narrado = false, language = '') {
  return text.length <= 8_000 && legivel3112(text) && !decideSexualContentRefusal(text).refuse && !figuraNoDialogo2511(text) && !travaDeUmPersonagem2412(text)
    && (!temMenor(text) || (narrado && seguroComMenor(text, language)))
}

type Contexto = {
  entrada: string
  language: string
  narrado: boolean
  tempoModeracao: number
  moderar: (script: string, ms: number) => Promise<'ok' | 'blocked' | 'unavailable'>
}

type Choice = { finish_reason?: string | null; message?: { refusal?: string | null; content?: string | null } }
export const recusou3112 = (choice?: Choice) => !!choice?.message?.refusal || choice?.finish_reason === 'content_filter'

// Dois segundos livres para terminar a rota, além da moderação e do mínimo para escrever.
export function prazoDoSol3112(restante: number, reserva: number) {
  const prazo = Math.min(8_000, restante - 2_000 - reserva)
  return prazo >= 2_000 ? prazo : null
}

export async function resgatar3112(direto: () => object, pedido: Corpo, restante: number, ctx: Contexto) {
  if (ctx.entrada.length > 8_000) return { outcome: 'unsafe_output' } as const
  const inicio = Date.now()
  const reserva = ctx.tempoModeracao
  const prazo = prazoDoSol3112(restante, reserva)
  if (prazo === null) return { outcome: 'no_time' } as const
  let recebeu = false
  try {
    const r = await pedirAoCandidato2512((direto() as Cliente).chat.completions,
      { ...pedido, n: 1 }, { signal: AbortSignal.timeout(prazo) }, 'luna', prazo)
    const choice = r.choices?.[0] as Choice | undefined
    const script = choice?.message?.content?.trim()
    if (script) {
      recebeu = true
      const sobra = restante - 2_000 - (Date.now() - inicio)
      if (sobra < reserva) return { outcome: 'unsafe_output' } as const
      const veredicto = await ctx.moderar(script, sobra).catch(() => 'unavailable' as const)
      if (veredicto !== 'ok' || Date.now() - inicio > restante - 2_000)
        return { outcome: 'unsafe_output' } as const
      // Se a criança aparece só de um lado, conferir também o outro.
      if (!podeResgatar3112(script, ctx.narrado, ctx.language) ||
          (temMenor(ctx.entrada) && !seguroComMenor(script, ctx.language)) ||
          (temMenor(script) && !seguroComMenor(ctx.entrada, ctx.language)))
        return { outcome: 'unsafe_output' } as const
    }
    if (recusou3112(choice) || (script && looksLikeModelRefusal(script))) return { outcome: 'declined' } as const
    if (!script || (choice?.finish_reason && choice.finish_reason !== 'stop')) return { outcome: 'incomplete' } as const
    return { outcome: 'accepted', script } as const
  } catch { return recebeu ? { outcome: 'unsafe_output' } as const : { outcome: 'unavailable' } as const }
}
