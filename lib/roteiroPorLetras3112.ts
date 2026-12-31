import { imagemUtilDoMultiBloco0912, MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912 } from '@/lib/cinematic/reguaMultiBloco0912'

type Modo = 'off' | 'internal' | 'public'
export const ROTEIRO_POR_LETRAS_3112: Modo = 'public'

// Códigos latinos do catálogo com contagem por palavras, inclusive os que
// usam a faixa geral do escritor em vez da calibração inglesa de 09/12.
const latinas = new Set('en pt es fr de it nl pl tr id vi ro cs fi da ms sk sv hr hu no sl ca nn af'.split(' '))

export function reguaPorLetras3112(p: {
  segundos: number; emBlocos: boolean; nosso: boolean; casa: boolean; language: string
  speed?: number | null; modo?: Modo
}) {
  const modo = p.modo ?? ROTEIRO_POR_LETRAS_3112
  if (!p.nosso || !p.emBlocos || p.segundos <= 15 || !latinas.has(p.language) ||
      !(modo === 'public' || (modo === 'internal' && p.casa))) return null
  const util = imagemUtilDoMultiBloco0912({ segundos: p.segundos })
  if (util == null) return null
  const velocidade = typeof p.speed === 'number' && Number.isFinite(p.speed) && p.speed > 0
    ? Math.min(2, Math.max(0.5, p.speed)) : 1
  const taxa = 16.8 * velocidade
  const teto = Math.floor(util * taxa + 1e-9)
  // A previsão de 506 caracteres (30,12 s) ainda cobre o caso real de
  // 29 s. Só a decisão de gastar uma apara admite meio segundo de erro.
  const limiteApara = Math.floor((util + MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912) * taxa + 1e-9)
  const piso = (faixa: { min: number; max: number }) => Math.ceil(teto * faixa.min / faixa.max)
  // Recebe só a fala do parser ou a que vai à voz. Espaço entre cenas conta uma vez.
  const contar = (fala: string) => Array.from(fala.normalize('NFC').replace(/\s+/g, ' ').trim()).length
  const medir = (fala: string, palavras: number, pps: number) => {
    const porPalavras = palavras / pps
    const porLetras = contar(fala) / taxa
    const decimo = (n: number) => Math.round(n * 10) / 10
    return { segundos: Math.max(porPalavras, porLetras),
      speech_seconds_by: { words: decimo(porPalavras), letters: decimo(porLetras) } }
  }
  return { teto, limiteApara, util, piso, contar, medir }
}

export type ReguaPorLetras3112 = NonNullable<ReturnType<typeof reguaPorLetras3112>>

// A guarda de revelação e a de nomes novos continuam valendo. Conferir
// também o que sumiu, inclusive siglas, números decimais e citações.
export function guardaFatos3112(antes: string, depois: string, pedido = ''): boolean {
  const marcas = (s: string) => s.normalize('NFC').match(/\d+(?:[.,:/-]\d+)*%?|[“"][^”"\n]+[”"]|\b[A-Z]{2,}\b/gu) ?? []
  if (JSON.stringify(marcas(antes)) !== JSON.stringify(marcas(depois))) return false
  const palavras = (s: string) => new Set(s.normalize('NFC').match(/[\p{L}’'-]+/gu) ?? [])
  const citadas = palavras(pedido), novas = palavras(depois)
  const texto = antes.normalize('NFC').replace(/\s+/g, ' ').trim()
  for (const m of texto.matchAll(/(?<!\p{L})\p{Lu}[\p{L}’'-]*/gu)) {
    // Uma inicial maiúscula depois de ponto pode ser só gramática.
    // Se o pedido já citava a palavra, protegê-la também nessa posição.
    const inicio = !m.index || /[.!?…]/.test(texto[m.index - 2])
    if ((!inicio || citadas.has(m[0])) && !novas.has(m[0])) return false
  }
  return true
}
