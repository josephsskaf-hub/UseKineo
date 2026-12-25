// KINEO-ESCRITOR-DO-FILME-2512 — quem escreve o filme de 15 s que nasce de uma ideia. Em 25/12 dois juízes que não sabiam quem escreveu leram 24 ideias em quatro versões e escolheram a mesma
// melhor em 21: gpt-6.1-sol pensando pouco, 7,29, contra 6,00 do gpt-4o, que a OpenAI desliga em 14/01/2027. Nota de roteiro não é nota de filme: metade das contas recebe o novo, a outra o
// de sempre, e a nota dos filmes decide. Preço parecido (US$ 2 e 10 por milhão, contra 2,50 e 10). O novo demora uns 5 s a mais; se falhar, recusar ou passar do prazo, o de sempre escreve.
import { pedirAoCandidato2512, type CandidatoDeJaneiro2512, type Cliente, type Criar } from '@/lib/escritorDeJaneiro2512'

export type ModoDoEscritor2512 = 'off' | 'metade' | 'public'
/** 'off' = o mesmo cliente de sempre, o mesmo objeto. Régua, com 20 filmes avaliados pelo Gemini em cada metade: novo pior em 0,3 ou mais → 'off'; melhor em 0,3 ou mais → 'public'. */
export const ESCRITOR_DO_FILME_2512: ModoDoEscritor2512 = 'metade'
export const ESCRITOR_NOVO_2512: CandidatoDeJaneiro2512 = 'sol-low'
/** Quanto o novo pode demorar, e quanto da rota (60 s) fica guardado para o de sempre escrever no lugar dele. */
export const PRAZO_DO_NOVO_MS_2512 = 20_000
const ROTA_MS = 57_000, GUARDADO_PARA_O_DE_SEMPRE_MS = 18_000, MINIMO_MS = 5_000

/** A metade da conta: sempre a mesma para a mesma pessoa, sorteada pelo id. */
export function grupoDoEscritor2512(userId: string): 'novo' | 'atual' {
  let h = 2166136261
  for (const c of 'escritor-do-filme-2512:' + userId) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13
  return (h & 1) === 1 ? 'novo' : 'atual'
}

/** O que vai para o script_written. `escritor`: quem escreveu mesmo ('misto' = o novo começou e o de sempre terminou). `ms`: a primeira resposta. */
export type RastroDoEscritor2512 = { escritor_grupo: 'novo' | 'atual'; escritor: string; escritor_ms: number | null; escritor_caiu: string | null }
const textosDe = (choices: readonly unknown[] | undefined): string[] => (choices ?? []).map((c) => (c as { message?: { content?: string | null } } | null)?.message?.content?.trim() ?? '')
const motivoDaQueda = (e: unknown): string => {
  const s = (e as { status?: unknown } | null)?.status, m = e instanceof Error ? `${e.name} ${e.message}` : String(e)
  return typeof s === 'number' ? 'http_' + s : /time?d?\s?-?out|abort/i.test(m) ? 'prazo' : 'erro'
}

/** O cliente que a rota usa para escrever. `vale`: só o filme de 15 s em três momentos, onde o novo foi medido. Só o pedido ao gpt-4o muda; moderação, juízes e voz passam intactos. */
export function escritorDoFilme2512<T extends object>(
  cliente: T, p: { userId: string; vale: boolean; direto: () => object; inicio: number; recusa: (texto: string) => boolean }, modo: ModoDoEscritor2512 = ESCRITOR_DO_FILME_2512,
): { cliente: T; rastro: RastroDoEscritor2512 | null } {
  if (modo === 'off' || !p.vale) return { cliente, rastro: null }
  const novo = modo === 'public' || grupoDoEscritor2512(p.userId) === 'novo'
  const rastro: RastroDoEscritor2512 = { escritor_grupo: novo ? 'novo' : 'atual', escritor: novo ? ESCRITOR_NOVO_2512 : 'gpt-4o', escritor_ms: null, escritor_caiu: null }
  const doSite = () => (cliente as unknown as Cliente).chat.completions
  let respostas = 0
  const criar: Criar = async (corpo, opcoes) => {
    if (corpo?.model !== 'gpt-4o') return doSite().create(corpo, opcoes)
    const comecou = Date.now(), gasto = () => Date.now() - p.inicio
    const pronto = <R>(r: R): R => { respostas++; rastro.escritor_ms ??= Date.now() - comecou; return r }
    if (novo && rastro.escritor_caiu === null) {
      const prazo = Math.min(PRAZO_DO_NOVO_MS_2512, ROTA_MS - GUARDADO_PARA_O_DE_SEMPRE_MS - gasto())
      if (prazo < MINIMO_MS) rastro.escritor_caiu = 'sem_tempo'
      else try {
        const r = await pedirAoCandidato2512((p.direto() as Cliente).chat.completions, corpo, opcoes, ESCRITOR_NOVO_2512, prazo), textos = textosDe(r.choices)
        if (textos.some((t) => t !== '' && !p.recusa(t))) return pronto(r)
        rastro.escritor_caiu = textos.some((t) => t !== '') ? 'recusa' : 'vazio'
      } catch (e) { rastro.escritor_caiu = motivoDaQueda(e) }
      rastro.escritor = respostas > 0 ? 'misto' : 'gpt-4o'
      console.warn(`[generate-script] KINEO-ESCRITOR-DO-FILME-2512 o novo caiu (${rastro.escritor_caiu}) em ${Date.now() - comecou} ms; o de sempre escreve`)
    }
    return pronto(await doSite().create(corpo, novo ? { ...opcoes, timeout: Math.max(1_000, Math.min(opcoes?.timeout ?? 35_000, ROTA_MS - gasto())) } : opcoes))
  }
  return { cliente: new Proxy(cliente, { get: (alvo, k) => (k === 'chat' ? { completions: { create: criar } } : Reflect.get(alvo, k, alvo)) }), rastro }
}
