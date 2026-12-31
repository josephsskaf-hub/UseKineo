// KINEO-ESCRITOR-DO-FILME-2512 — quem escreve o filme de 15 s que nasce de uma ideia. Em 25/12 dois juízes que não sabiam quem escreveu leram 24 ideias em quatro versões e escolheram a mesma
// melhor em 21: gpt-6.1-sol pensando pouco, 7,29, contra 6,00 do gpt-4o, que a OpenAI desliga em 14/01/2027. Nota de roteiro não é nota de filme: metade das contas recebe o novo, a outra o
// de sempre, e a nota dos filmes decide. Preço parecido (US$ 2 e 10 por milhão, contra 2,50 e 10). O novo demora uns 5 s a mais; se falhar, recusar ou passar do prazo, o de sempre escreve.
import { pedirAoCandidato2512, type CandidatoDeJaneiro2512, type Cliente, type Criar, type Resposta } from '@/lib/escritorDeJaneiro2512'

export type ModoDoEscritor2512 = 'off' | 'metade' | 'public'
/** 'off' = o mesmo cliente de sempre, o mesmo objeto. Régua, com 20 filmes avaliados pelo Gemini em cada metade: novo pior em 0,3 ou mais → 'off'; melhor em 0,3 ou mais → 'public'. */
export const ESCRITOR_DO_FILME_2512: ModoDoEscritor2512 = 'metade'
export const ESCRITOR_NOVO_2512: CandidatoDeJaneiro2512 = 'sol-low'
/** Quanto o novo pode demorar, e quanto da rota (60 s) fica guardado para o de sempre escrever no lugar dele. */
export const PRAZO_DO_NOVO_MS_2512 = 20_000
export class PrazoDoEscritor2512 extends Error {}
const ROTA_MS = 57_000, GUARDADO_PARA_O_DE_SEMPRE_MS = 18_000, MINIMO_MS = 5_000, MINIMO_FINAL_MS = 2_000

/** Filmes de 30 a 60 s a partir de uma ideia. Em 25/12 três juízes que não sabiam quem escreveu leram 24 ideias em três versões, de 35 e 60 s: o novo 8,44, o de sempre 4,85, e o novo foi o
 *  melhor em 59 das 72 leituras (o de sempre, em uma). Aqui não há sorteio: todas as contas recebem o novo, com a mesma rede. 'off' = o de sempre. */
export const ESCRITOR_LONGO_2512: 'off' | 'public' = 'public'
/** O roteiro longo levou de 13 a 29 s na medida. */
export const PRAZO_DO_NOVO_LONGO_MS_2512 = 32_000
/** Só onde foi medido: motor Standard, narrado, ideia escrita por nós. Texto da própria pessoa, conversa e outros motores seguem como estavam. */
export const valeLongo2512 = (p: { segundos: number; engine: unknown; colado: boolean; dialogo: boolean }, modo: 'off' | 'public' = ESCRITOR_LONGO_2512): boolean =>
  modo === 'public' && p.segundos >= 30 && p.segundos <= 60 && (p.engine === 'cinematic_ai' || p.engine === 'seedance') && !p.colado && !p.dialogo

/** Duas ou mais falas com o nome de quem fala ("ANNA: … BEN: …"), em linhas separadas ou na mesma: é conversa, mesmo que ninguém tenha dito, e fica fora do sorteio. */
export const falasRotuladas2512 = (texto: string): boolean => (texto ?? '').split(/(?<=[.!?…؟۔।"”»;؛])\s+|(?<=[。！？」])|\n+/u)
  .filter((p) => /^\s*(?!https?:)[^\s:：\p{N}][^:：]{0,38}[:：]\s*\S/iu.test(p) && p.split(/[:：]/u)[0].trim().split(/\s+/).length <= 3).length >= 2

/** A metade da conta: sempre a mesma para a mesma pessoa, sorteada pelo id. */
export function grupoDoEscritor2512(userId: string): 'novo' | 'atual' {
  let h = 2166136261
  for (const c of 'escritor-do-filme-2512:' + userId) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13
  return (h & 1) === 1 ? 'novo' : 'atual'
}

/** O que vai para o script_written. `escritor`: quem escreveu a versão que FICOU ('incerto' = nenhuma versão divide frase com ela, ou as duas dividem igual). `chamadas`: quem respondeu, e
 *  quantas vezes. `ms`: a primeira resposta. `frases_da_pessoa`: no texto colado, quantas frases da versão que ficou já estavam no texto dela ("4/6"); aí `escritor` diz de quem é a versão, não as palavras. A comparação dos filmes é pelo GRUPO, que não muda quando o novo cai. */
export type RegistroDoEscritor2512 = { escritor_grupo: 'novo' | 'atual' | 'longo'; escritor: string; escritor_chamadas: string; escritor_ms: number | null; escritor_caiu: string | null; escritor_frases_da_pessoa: string | null }
const textosDe = (choices: readonly unknown[] | undefined): string[] => (choices ?? []).map((c) => (c as { message?: { content?: string | null } } | null)?.message?.content?.trim() ?? '')
const motivoDaQueda = (e: unknown): string => {
  const s = (e as { status?: unknown } | null)?.status, m = e instanceof Error ? `${e.name} ${e.message}` : String(e)
  return typeof s === 'number' ? 'http_' + s : /time?d?\s?-?out|abort/i.test(m) ? 'prazo' : 'erro'
}

/** As frases faladas de um roteiro, sem cabeçalho nem pista de imagem. O corte de tamanho tira frases inteiras, então as que ficam dizem de quem o texto veio. */
const frasesFaladas = (t: string): string[] => t.replace(/\[[^\]]*\]/g, ' ').replace(/^\s*(?:HOOK|MICRO REWARD(?: \d+)?|ESCALATION|RHYTHM[^:\n]*|PAYOFF)\s*:/gm, ' ')
  .split(/(?<=[.!?…])\s+|\n+/).map((f) => f.replace(/\s+/g, ' ').trim().toLowerCase()).filter(Boolean)
/** Corta a chamada no fim da rota, inclusive no plano B que o cliente do site tem por dentro (lib/llmFallback repassa o sinal). O sinal de quem chamou continua valendo. */
function sinalAte(ms: number, antes: AbortSignal | undefined): { signal: AbortSignal; solta: () => void } {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms), corta = () => c.abort()
  if (antes?.aborted) c.abort(); else antes?.addEventListener('abort', corta, { once: true })
  return { signal: c.signal, solta: () => { clearTimeout(t); antes?.removeEventListener('abort', corta) } }
}

/** O cliente que a rota usa para escrever. `vale`: o filme de 15 s que nós escrevemos, com sorteio: a partir de uma ideia, em três momentos, ou da história longa que a pessoa trouxe, condensada (25/12: em nove textos em inglês, três juízes às cegas deram 7,5 ao novo e 5,3 ao de sempre). `longo`: o de 30 a 60 s, todas as contas. Só o pedido ao gpt-4o muda; moderação, juízes e voz passam intactos. */
export function escritorDoFilme2512<T extends object>(
  cliente: T, p: { userId: string; vale: boolean; longo?: boolean; orcamento?: { restantes: number }; textoDaPessoa?: string | null; direto: () => object; inicio: number; limiteMs?: number; recusa: (texto: string) => boolean }, modo: ModoDoEscritor2512 = ESCRITOR_DO_FILME_2512,
): { cliente: T; registro: ((roteiro: string) => RegistroDoEscritor2512) | null } {
  if (!p.longo && (modo === 'off' || !p.vale)) {
    if (!p.orcamento) return { cliente, registro: null }
    // Fora da seleção de modelo, a mesma cota continua valendo para a escrita simples.
    const criar: Criar = async (corpo, opcoes) => {
      reservar()
      return (cliente as Cliente).chat.completions.create(corpo, opcoes)
    }
    return { cliente: new Proxy(cliente, { get: (alvo, k) => k === 'chat' ? { completions: { create: criar } } : Reflect.get(alvo, k, alvo) }), registro: null }
  }
  const limite = Math.min(ROTA_MS, p.limiteMs ?? ROTA_MS)
  const novo = p.longo === true || modo === 'public' || grupoDoEscritor2512(p.userId) === 'novo', prazoDoNovo = p.longo ? PRAZO_DO_NOVO_LONGO_MS_2512 : PRAZO_DO_NOVO_MS_2512
  // A cota conta pedidos ao escritor, sem substituir o transporte do site.
  function reservar() {
    if (!p.orcamento) return
    if (p.orcamento.restantes <= 0) throw new Error('writer call limit')
    p.orcamento.restantes--
  }
  const doSite = () => {
    reservar()
    return (cliente as Cliente).chat.completions
  }
  const versoes: Array<{ frases: ReadonlySet<string>; quem: string }> = [], chamadas: Record<string, number> = {}
  let ms: number | null = null, caiu: string | null = null
  const criar: Criar = async (corpo, opcoes) => {
    if (corpo?.model !== 'gpt-4o') return doSite().create(corpo, opcoes)
    const comecou = Date.now(), gasto = () => Date.now() - p.inicio
    const pronto = (r: Resposta, quem: string): Resposta => { chamadas[quem] = (chamadas[quem] ?? 0) + 1; for (const t of textosDe(r.choices)) if (t) versoes.push({ frases: new Set(frasesFaladas(t)), quem }); ms ??= Date.now() - comecou; return r }
    const doNovoJa = p.longo === true && versoes.some((v) => v.quem === ESCRITOR_NOVO_2512)
    if (novo && caiu === null) {
      const prazo = Math.min(prazoDoNovo, limite - (doNovoJa ? 0 : GUARDADO_PARA_O_DE_SEMPRE_MS) - gasto())
      if (prazo < MINIMO_MS) caiu = 'sem_tempo'
      else try {
        reservar()
        const r = await pedirAoCandidato2512(((p.orcamento ? cliente : p.direto()) as Cliente).chat.completions, corpo, opcoes, ESCRITOR_NOVO_2512, prazo), textos = textosDe(r.choices)
        if (textos.some((t) => t !== '' && !p.recusa(t))) return pronto(r, ESCRITOR_NOVO_2512)
        caiu = textos.some((t) => t !== '') ? 'recusa' : 'vazio'
      } catch (e) { caiu = motivoDaQueda(e) }
      // Uma história já aprovada encerrou a corrida. Não abrir outra chamada no cliente do site.
      if ((opcoes?.signal as AbortSignal | undefined)?.reason === 'historia_3112') throw new Error('writer aborted')
      // A primeira queda deixa uma chamada para a versão de reserva e outra para o resgate.
      if (p.orcamento && !doNovoJa) p.orcamento.restantes++
      console.warn(`[generate-script] KINEO-ESCRITOR-DO-FILME-2512 o novo caiu (${caiu}) em ${Date.now() - comecou} ms; ${doNovoJa ? 'fica a versão dele' : 'o de sempre escreve'}`)
    }
    // No longo, o que o novo escreveu só o novo reescreve: sem ele, a rota fica com a versão que já tem.
    if (doNovoJa) throw new Error('escritor do filme: fica a versão que o novo escreveu')
    // O prazo é um só para as duas metades, contado da entrada da rota: a segunda chamada (nova tentativa, apara) recebe o que sobrou, nunca outro tanto inteiro. Sem tempo para uma resposta, nem sai:
    // a rota fica com a versão que já tem. Na metade de sempre, o pedido que cabe vai intacto, com as mesmas opções.
    const resta = limite - gasto(), pedido = opcoes?.timeout ?? (novo ? 35_000 : Infinity)
    if (resta < MINIMO_FINAL_MS) throw new PrazoDoEscritor2512('escritor do filme: a rota não tem tempo para outra versão')
    if (!novo && pedido <= resta) return pronto(await doSite().create(corpo, opcoes), 'gpt-4o')
    const fim = sinalAte(resta, opcoes?.signal as AbortSignal | undefined)
    try { return pronto(await doSite().create(corpo, { ...opcoes, timeout: Math.min(pedido, resta), signal: fim.signal }), 'gpt-4o') } finally { fim.solta() }
  }
  /** De quem é a versão que ficou: a que mais divide frases com ela, cada frase contada uma vez. Os dois escreveram o mesmo texto = 'incerto'. */
  const autorDe = (roteiro: string): string => {
    const ficou = [...new Set(frasesFaladas(roteiro))], pontos: Record<string, number> = {}
    for (const v of versoes) pontos[v.quem] = Math.max(pontos[v.quem] ?? 0, ficou.filter((f) => v.frases.has(f)).length)
    const ordem = Object.entries(pontos).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
    return !ordem.length || (ordem.length > 1 && ordem[0][1] === ordem[1][1]) ? 'incerto' : ordem[0][0]
  }
  const daPessoa = p.textoDaPessoa ? new Set(frasesFaladas(p.textoDaPessoa)) : null
  const frasesDaPessoa = (roteiro: string): string | null => { if (!daPessoa) return null; const f = [...new Set(frasesFaladas(roteiro))]; return f.filter((x) => daPessoa.has(x)).length + '/' + f.length }
  return {
    cliente: new Proxy(cliente, { get: (alvo, k) => (k === 'chat' ? { completions: { create: criar } } : Reflect.get(alvo, k, alvo)) }),
    registro: (roteiro) => ({ escritor_grupo: p.longo ? 'longo' : novo ? 'novo' : 'atual', escritor: autorDe(roteiro), escritor_chamadas: Object.entries(chamadas).map(([q, n]) => q + ':' + n).join(' '), escritor_ms: ms, escritor_caiu: caiu, escritor_frases_da_pessoa: frasesDaPessoa(roteiro) }),
  }
}
