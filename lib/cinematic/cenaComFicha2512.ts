// KINEO-CENA-COM-FICHA-2512 — no filme grátis com personagem (ficha), a imagem de cada cena nascia do descritor fraco, e a descrição do descritor forte, já pedida e
// paga em paralelo, era jogada fora. Medido em 21 dias, só filmes com uma cena por parte do roteiro: com a descrição forte, 27 avaliações e 7% com cena errada; com
// ficha, 24 avaliações e 46%. O fraco mostra o telefone na mesa quando a fala é da pessoa que lê o telefone.
// Aqui a cena que conta UMA parte do roteiro passa a nascer da descrição forte dessa parte, antes da imagem-chave, da revisão fala x imagem e da ficha, que seguem
// iguais. Cena que juntou partes, descrição vazia ou recusada, prazo estourado = a cena de antes. Nenhuma chamada nova. Módulo puro.
import { secoesDasCenas, type SecaoDoRoteiro } from '@/lib/kling4QuatroPlanos'

export type ModoCenaComFicha2512 = 'off' | 'public'
/** 'off' = as cenas de antes, byte a byte. */
export const CENA_COM_FICHA_2512: ModoCenaComFicha2512 = 'public'
export const CENA_COM_FICHA_2512_VERSAO = 'cena_com_ficha_2512_v1'
/** KINEO-ABERTURA-DO-MOVIMENTO-2512 — sem ficha, o movimento já nascia da descrição forte e a imagem inicial da fraca: o filme abria num pão e o padeiro atravessava por cima dele
 *  no primeiro segundo. Agora a imagem nasce do mesmo texto do movimento. 'off' = só com ficha, como antes. */
export const ABERTURA_DO_MOVIMENTO_2512: ModoCenaComFicha2512 = 'public'
/** As duas descrições correm juntas desde o começo: isto só cobre a diferença. */
export const CENA_COM_FICHA_ESPERA_MS_2512 = 12_000

/** Com ficha manda a chave da ficha; sem ficha, a da abertura. Ficha herdada, estrela e desenho da casa têm regra própria e ficam fora das duas. */
export const cenaComFichaVale2512 = (f: { fichas: number; historia: boolean; herdada: boolean; estrela: boolean; desenhoDaCasa: boolean }, modo: ModoCenaComFicha2512 = CENA_COM_FICHA_2512, abertura: ModoCenaComFicha2512 = ABERTURA_DO_MOVIMENTO_2512): boolean =>
  (f.fichas > 0 ? modo : abertura) === 'public' && f.historia && !f.herdada && !f.estrela && !f.desenhoDaCasa

/** As descrições das cenas com a forte onde ela existe. Nunca lança; na dúvida, as mesmas. */
export async function cenasComDescricaoForte2512(a: {
  fortes: Promise<readonly (string | null)[]> | null; secoes: readonly SecaoDoRoteiro[]; falas: readonly string[]; atuais: readonly (string | null | undefined)[]
  recusa: (texto: string) => boolean; esperaMs?: number
}): Promise<{ descricoes: (string | null | undefined)[]; trocadas: number[] }> {
  const hoje = { descricoes: [...a.atuais], trocadas: [] as number[] }
  let relogio: ReturnType<typeof setTimeout> | null = null
  try {
    const grupos = secoesDasCenas(a.secoes, a.falas)
    if (!a.fortes || !grupos || grupos.length !== a.atuais.length || !grupos.some((g) => g.length === 1)) return hoje
    const fortes = await Promise.race([a.fortes, new Promise<null>((ok) => { relogio = setTimeout(() => ok(null), a.esperaMs ?? CENA_COM_FICHA_ESPERA_MS_2512) })])
    if (!fortes || fortes.length !== a.secoes.length) return hoje
    const trocadas: number[] = []
    const descricoes = a.atuais.map((atual, i) => {
      const forte = grupos[i].length === 1 ? String(fortes[grupos[i][0]] ?? '').replace(/\s+/g, ' ').trim() : ''
      if (forte.length < 12 || forte === atual || a.recusa(forte)) return atual
      trocadas.push(i)
      return forte
    })
    return { descricoes, trocadas }
  } catch { return hoje } finally { if (relogio) clearTimeout(relogio) }
}
