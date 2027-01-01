// KINEO-DESENHO-FICHA-ROTA-0312 [CEO 03/12, Div. 2 · pedido do dono "melhorar o desenho"; causa em docs/semana-3/DESENHO-CAUSA-0312.md, item 3 (a).1 e (a).2]
// Na main, a referência única do CLIENTE ('public_humano') barra o filme estilizado (animated3d, anime, illustration, desenho infantil) e o protagonista que
// não é humano: a folha do personagem nunca chega ao reference-to-video (Gemini / Kling 4.0) e o personagem muda de plano para plano. O juiz da folha
// (KINEO-JUIZ-DA-FOLHA-2411) e a folha devolvida à admissão (KINEO-FOLHA-DA-REFERENCIA-2411) também só rodam para a casa.
// Esta chave abre, SÓ para o filme com EXATAMENTE 1 protagonista e (estilizado OU protagonista não humano):
//   · admissao: a régua do desenho (admitirReferenciaComDesenho0312 em lib/cinematic/referenciaUnica2411.ts): 1 protagonista, 1 folha, a frase de
//     desenho (FRASE_REFERENCIA_DESENHO), a trava de figura conhecida de sempre e, para HUMANO desenhado, a régua de adulto/menor das duas pessoas;
//   · juiz: o juiz da folha lê a folha e a regera 1 vez se torta (o mesmo julgarAFolha da casa);
//   · folha: a folha que a rota tirou do retrato volta à admissão (o mesmo retratoDaReferencia2411 da casa).
// 'off' = a main byte a byte (nada decidido). 'internal' = só a conta da casa exata (o MESMO critério da porta dos 15 s: contaDaCasaExata, que a rota
// passa como booleano), que ensaia a régua do cliente; cliente = o de hoje. 'public' = todos, só com prova paga na casa e o sim do dono.
// Módulo PURO (sem import de lista de contas, sem banco, sem rede). Guardião: scripts/test-desenho-ficha-rota-0312.mjs.

export type ModoDesenhoFichaRota0312 = 'off' | 'internal' | 'public'
/** 'off' = a main byte a byte. 'internal' = só a casa exata. 'public' = todos (prova paga + sim do dono antes). */
export const DESENHO_FICHA_ROTA_0312: ModoDesenhoFichaRota0312 = 'public'
export const DESENHO_FICHA_ROTA_0312_VERSAO = 'desenho_ficha_rota_0312_v1'

export function desenhoFichaRotaLigada0312(modo: ModoDesenhoFichaRota0312, casaExata: boolean): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata === true)
}

export type DecisaoDesenhoFicha0312 = { admissao: boolean; juiz: boolean; folha: boolean }
export const DESENHO_FICHA_NADA_0312: DecisaoDesenhoFicha0312 = Object.freeze({ admissao: false, juiz: false, folha: false })

/**
 * A decisão (pura): a chave ligada para esta conta, o elenco com EXATAMENTE 1 protagonista, e o filme estilizado (o que a rota já sabe: isStylizedLook ou
 * desenho infantil) ou o protagonista não humano. Qualquer outra forma (desligada, 0 ou 2+ protagonistas, pessoa fotorreal, elenco torto) = nada.
 */
export function decidirDesenhoFicha0312(s: {
  modo: ModoDesenhoFichaRota0312; casaExata: boolean; estilizado: boolean
  elenco: ReadonlyArray<{ protagonista?: unknown; tipo?: unknown } | null | undefined> | null | undefined
}): DecisaoDesenhoFicha0312 {
  if (!desenhoFichaRotaLigada0312(s.modo, s.casaExata)) return DESENHO_FICHA_NADA_0312
  if (!Array.isArray(s.elenco)) return DESENHO_FICHA_NADA_0312
  const leads = s.elenco.filter((c) => !!c && typeof c === 'object' && c.protagonista === true)
  if (leads.length !== 1) return DESENHO_FICHA_NADA_0312
  // [revisor Gemini, Pedido AH] lista positiva: só humano, animal ou criatura. Tipo ausente ou torto (objeto, null, 'person') = nada decidido, como hoje
  const tipo = leads[0]!.tipo
  if (tipo !== 'humano' && tipo !== 'animal' && tipo !== 'criatura') return DESENHO_FICHA_NADA_0312
  const naoHumano = tipo === 'animal' || tipo === 'criatura'
  if (s.estilizado !== true && !naoHumano) return DESENHO_FICHA_NADA_0312
  // No filme realista a folha do bicho ainda sai desenhada, e o filme inteiro virava desenho: fica só na conta da casa até a folha ser uma foto.
  if (s.estilizado !== true && s.casaExata !== true) return DESENHO_FICHA_NADA_0312
  return { admissao: true, juiz: true, folha: true }
}
