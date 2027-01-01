// KINEO-DESENHO-FICHA-ROTA-0312 — a admissão da referência e a leitura da folha têm chaves independentes.
export type ModoDesenhoFichaRota0312 = 'off' | 'internal' | 'public'
/** 'off' = a main byte a byte. 'internal' = só a casa exata. 'public' = todos (prova paga + sim do dono antes). */
export const DESENHO_FICHA_ROTA_0312: ModoDesenhoFichaRota0312 = 'public'
export const DESENHO_FICHA_ROTA_0312_VERSAO = 'desenho_ficha_rota_0312_v1'

export function desenhoFichaRotaLigada0312(modo: ModoDesenhoFichaRota0312, casaExata: boolean): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata === true)
}

export type DecisaoDesenhoFicha0312 = { admissao: boolean; juiz: boolean; folha: boolean }
export const DESENHO_FICHA_NADA_0312: DecisaoDesenhoFicha0312 = Object.freeze({ admissao: false, juiz: false, folha: false })

/** A referência exige um protagonista. O Cartoon infantil tem admissão própria. */
export function decidirDesenhoFicha0312(s: {
  modo: ModoDesenhoFichaRota0312; casaExata: boolean; estilizado: boolean; fotoBicho?: boolean; infantil?: boolean
  elenco: ReadonlyArray<{ protagonista?: unknown; tipo?: unknown } | null | undefined> | null | undefined
}): DecisaoDesenhoFicha0312 {
  if (s.infantil || !desenhoFichaRotaLigada0312(s.modo, s.casaExata)) return DESENHO_FICHA_NADA_0312
  if (!Array.isArray(s.elenco)) return DESENHO_FICHA_NADA_0312
  const leads = s.elenco.filter((c) => !!c && typeof c === 'object' && c.protagonista === true)
  if (leads.length !== 1) return DESENHO_FICHA_NADA_0312
  // [revisor Gemini, Pedido AH] lista positiva: só humano, animal ou criatura. Tipo ausente ou torto (objeto, null, 'person') = nada decidido, como hoje
  const tipo = leads[0]!.tipo
  if (tipo !== 'humano' && tipo !== 'animal' && tipo !== 'criatura') return DESENHO_FICHA_NADA_0312
  const naoHumano = tipo === 'animal' || tipo === 'criatura'
  if (s.estilizado !== true && !naoHumano) return DESENHO_FICHA_NADA_0312
  if (s.estilizado !== true && s.casaExata !== true && !(s.fotoBicho && tipo === 'animal')) return DESENHO_FICHA_NADA_0312
  return { admissao: true, juiz: false, folha: true }
}
