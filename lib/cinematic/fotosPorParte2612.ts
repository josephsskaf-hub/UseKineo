// KINEO-FOTO-POR-PARTE-2612 — a cena que juntou duas partes do roteiro tem uma foto para cada parte.
// O gravador fazia uma foto por cena. Quando a cena junta duas partes em lugares diferentes, a foto única mistura as duas ("ondas nas pedras enquanto ela desenrola a
// página sob o lampião"), e o vídeo segue a mistura. Aqui cada parte ganha a sua, e o plano daquela parte aponta para ela. Só dentro da chave das fotos das cenas
// (hoje, só pedido da casa). Parte sem foto aprovada segue pelo texto: nunca volta para a foto misturada.
// Sem rede aqui: quem chama entrega como gerar e como julgar.
export type ModoFotoPorParte2612 = 'off' | 'on'
/** 'off' = uma foto por cena, como antes. */
export const FOTO_POR_PARTE_2612: ModoFotoPorParte2612 = 'on'
export const FOTO_POR_PARTE_2612_VERSAO = 'foto_por_parte_2612_v1'
/** Um filme de 60 s tem quatro blocos de até cinco planos; acima disto a parte segue pelo texto. */
export const MAX_FOTOS_POR_FILME_2612 = 12
export const PRAZO_DAS_FOTOS_2612_MS = 75_000

export type ParteComFoto2612 = { prompt: string; voiceover: string; pleno?: string; stillUrl?: string | null }
export type RelatoDasFotos2612 = { versao: string; pedidas: number; feitas: number; aprovadas: number; falhas: number; ms: number }

/** Devolve as partes de cada cena com a foto delas (null = sem foto aprovada). Cena de uma parte só: null, vale a foto da cena. Nunca lança. */
export async function fotosPorParte2612(e: {
  partes: ReadonlyArray<readonly ParteComFoto2612[] | null | undefined>
  gerar: (pleno: string, cena: number, parte: number) => Promise<string | null>
  /** A foto pode ir ao motor? Sem resposta = não. */
  julgar: (url: string, pleno: string, cena: number, parte: number) => Promise<boolean>
  largura?: number; prazoMs?: number; maximo?: number; agora?: () => number; modo?: ModoFotoPorParte2612
}): Promise<{ partes: Array<ParteComFoto2612[] | null>; relato: RelatoDasFotos2612 | null }> {
  const agora = e.agora ?? (() => Date.now()), t0 = agora()
  const saida = e.partes.map((p) => (p && p.length >= 2 ? p.map((x) => ({ ...x })) : null))
  if ((e.modo ?? FOTO_POR_PARTE_2612) !== 'on') return { partes: saida, relato: null }
  const fila = saida.flatMap((ps, cena) => (ps ?? []).map((p, parte) => ({ cena, parte, p }))).filter((x) => !!x.p.pleno?.trim())
  if (!fila.length) return { partes: saida, relato: null }
  for (const x of fila) x.p.stillUrl = null
  const daVez = fila.slice(0, e.maximo ?? MAX_FOTOS_POR_FILME_2612), relato: RelatoDasFotos2612 = { versao: FOTO_POR_PARTE_2612_VERSAO, pedidas: 0, feitas: 0, aprovadas: 0, falhas: 0, ms: 0 }
  const fim = t0 + (e.prazoMs ?? PRAZO_DAS_FOTOS_2612_MS)
  let aberto = true
  const vaga = async (): Promise<void> => {
    while (daVez.length && aberto && agora() < fim) {
      const x = daVez.shift()!
      relato.pedidas++
      try {
        const url = await e.gerar(x.p.pleno!, x.cena, x.parte)
        if (!url || !/^https:\/\/\S+$/.test(url)) { relato.falhas++; continue }
        relato.feitas++
        if ((await e.julgar(url, x.p.pleno!, x.cena, x.parte)) !== true) continue
        if (aberto) { x.p.stillUrl = url; relato.aprovadas++ }
      } catch { relato.falhas++ }
    }
  }
  const trabalho = Promise.all(Array.from({ length: Math.max(1, Math.min(e.largura ?? 4, daVez.length)) }, vaga))
  let relogio: ReturnType<typeof setTimeout> | undefined
  await Promise.race([trabalho, new Promise<void>((ok) => { relogio = setTimeout(ok, Math.max(0, fim - agora())) })])
  aberto = false
  if (relogio) clearTimeout(relogio)
  relato.ms = agora() - t0
  return { partes: saida, relato }
}
