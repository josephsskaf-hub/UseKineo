// MARCA-FORA-DA-CENA-2812 — o escritor forte pode pôr numa cena uma marca, uma obra, um personagem de terceiro ou uma pessoa famosa. O conferente de nomes só lia os planos depois da foto pronta, e nem sempre: o filme
// com personagem não passava por ele. E ele comparava com o "texto de hoje", que na cena de uma parte só já era o do próprio escritor forte: o nome contava como antigo e seguia para a foto, para o motor e para o reserva.
// Agora o texto forte de cada cena é conferido antes da foto, contra o do escritor de sempre. A cena que ganhou um nome de terceiro volta ao texto de sempre; as outras ficam. Com a cena já no texto de sempre, o conferente
// dos planos, onde ele roda, volta a ver o nome como novo. Sem nome de terceiro, o filme é o mesmo, letra por letra.
// A pergunta corre junto com o supervisor da fala × imagem. Falhou ou demorou: o texto fica como estava.
import { planosComNomeProprio } from '@/lib/kling4PlanoDaFala1911'

export type ModoMarcaForaDaCena2812 = 'off' | 'public'
/** 'off' = as cenas de antes, byte a byte. */
export const MARCA_FORA_DA_CENA_2812: ModoMarcaForaDaCena2812 = 'public'
export const MARCA_FORA_DA_CENA_2812_VERSAO = 'marca_fora_da_cena_2812_v1'
export const MARCA_FORA_DA_CENA_2812_EVENTO = 'marca_fora_da_cena_2812'
export const MARCA_FORA_DA_CENA_TETO_MS = 4_000

/** Dos números das cenas com texto forte (a partir de 1), as que nomeiam um terceiro que o texto de sempre não nomeava. null = não deu para conferir. Nunca lança. */
export async function cenasComMarca2812(a: {
  cenas: readonly number[]; textos: readonly string[]; deSempre: readonly string[]; pedido?: string | null
  conferir?: (planos: readonly string[], opts: { hoje: readonly string[]; pedido?: string | null }) => Promise<number[] | null>; tetoMs?: number
}): Promise<number[] | null> {
  let relogio: ReturnType<typeof setTimeout> | null = null
  try {
    const cenas = [...a.cenas]
    // o meio na frente: o conferente lê a ação do plano sem a 1ª peça curta, que aqui seria o próprio texto
    const planos = cenas.map((n) => `Photoreal film. ${String(a.textos[n - 1] ?? '').replace(/\s+/g, ' ').trim()}`)
    const r = await Promise.race([
      (a.conferir ?? planosComNomeProprio)(planos, { hoje: a.deSempre, pedido: a.pedido }),
      new Promise<null>((ok) => { relogio = setTimeout(() => ok(null), a.tetoMs ?? MARCA_FORA_DA_CENA_TETO_MS) }),
    ])
    return r === null ? null : r.map((k) => cenas[k]).filter((n) => typeof n === 'number')
  } catch { return null } finally { if (relogio) clearTimeout(relogio) }
}
