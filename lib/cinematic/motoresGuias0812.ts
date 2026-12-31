// KINEO-MOTORES-GUIAS-0812 [CEO 07/12 23:22 · MOTORES-OBRA-DOS-GUIAS-E-ENVELOPE-50-0812]:
// Aplica no texto de pedido dos motores as regras dos guias oficiais do Gemini Omni Flash 1.2 e do Kling 4.0
// levantadas em docs/semana-3/MOTORES-GUIAS-0812.md — SÓ texto de pedido, cada conserto atrás de chave própria
// ('off' | 'internal' | 'public') nascendo em 'internal' (só contas da casa; cliente externo = e6e3cf0b4 byte a byte).
//
// Consertos Gemini Omni:
//   G1 (OMNI_MULTIBLOCO_REF_NATURAL_0812)   — referência em linguagem natural no multi-bloco (zero <IMAGE_REF_N>)
//   G2 (OMNI_SEM_DIALOGO_E_CAIXA_0812)      — cabeçalho "No dialogue. No on-screen text, no white text boxes, no subtitles."
//   G3 (OMNI_CONTINUO_E_SINCRONIA_0812)     — "In a single continuous shot, no scene cuts." em bloco de 1 plano + sincronia V1
//   G7 (OMNI_HERANCA_SEGUNDO_0812)          — herança V2 travando idade e aparência do 1º e do 2º personagem em todo bloco
//
// Consertos Kling 4:
//   K1 (KLING4_SEM_LEGENDA_MUSICA_0812)     — "No subtitles, no background music."
//   K2 (KLING4_PAPEL_SEM_TRAVAR_ROUPA_0812) — papel de cada referência e o que não herdar, sem travar roupa fixa
//   K3 (KLING4_ELENCO_FECHADO_0812)         — "EXACT N UNIQUE CHARACTERS — NO DUPLICATES."
//   K4 (KLING4_QUADRO_FINAL_FOLHA_0812)     — "Finished-frame output only, no sheet grid or borders." quando vai folha
//   K7 (KLING4_MID_GESTURE_HARD_CUTS_0812)  — "Mid-gesture, hard cuts, no fades."
//
// Fora desta ponta (por ordem explícita da CEO): prompt único 26k (K5), destravar 16-30 s no Kling (K9),
// teto de 90 s, H3, Clips e Recreate. Módulo 100% puro (sem rede, sem banco, sem env).

export type ModoMotorGuia0812 = 'off' | 'internal' | 'public'

export const MOTORES_GUIAS_0812_VERSAO = 'motores_guias_0812_v1'

// ── 4 chaves Gemini Omni (todas nascem 'internal': só contas da casa) ──
export const OMNI_MULTIBLOCO_REF_NATURAL_0812: ModoMotorGuia0812 = 'public' // KINEO-LONGO-JA-1112 G1 [CEO 11/12 15:37: ensaio de 35 s com 2 referências saiu certo → entra] — só o multibloco usa (0 <IMAGE_REF_N> nos planos)
export const OMNI_SEM_DIALOGO_E_CAIXA_0812: ModoMotorGuia0812 = 'public' // KINEO-CONSERTO-LIGA-PARA-TODOS-1112 [dono 11/12 ~13:20] — G2 para todas as contas: a chave decide, o chamador não barra mais o cliente
export const OMNI_CONTINUO_E_SINCRONIA_0812: ModoMotorGuia0812 = 'internal'
export const OMNI_HERANCA_SEGUNDO_0812: ModoMotorGuia0812 = 'public' // KINEO-LONGO-JA-1112 [CEO 11/12 15:40 + Fable] — G7 para todas as contas (só texto, US$ 0); G1 e G3 seguem 'internal'

// ── 5 chaves Kling 4 (todas nascem 'internal': só contas da casa) ──
// 31/12: as cinco somavam perto de 200 letras num plano de 512 e tiravam a ação da cena, só nos filmes da casa. Desligadas, a casa recebe o texto do cliente.
export const KLING4_SEM_LEGENDA_MUSICA_0812: ModoMotorGuia0812 = 'off'
export const KLING4_PAPEL_SEM_TRAVAR_ROUPA_0812: ModoMotorGuia0812 = 'off'
export const KLING4_ELENCO_FECHADO_0812: ModoMotorGuia0812 = 'off'
export const KLING4_QUADRO_FINAL_FOLHA_0812: ModoMotorGuia0812 = 'off'
export const KLING4_MID_GESTURE_HARD_CUTS_0812: ModoMotorGuia0812 = 'off'

export type ModosGuias0812 = {
  g1?: ModoMotorGuia0812
  g2?: ModoMotorGuia0812
  g3?: ModoMotorGuia0812
  g7?: ModoMotorGuia0812
  k1?: ModoMotorGuia0812
  k2?: ModoMotorGuia0812
  k3?: ModoMotorGuia0812
  k4?: ModoMotorGuia0812
  k7?: ModoMotorGuia0812
}

export const OMNI_CLAUSULA_SEM_DIALOGO_CAIXA_0812 =
  'No dialogue. No on-screen text, no white text boxes, no subtitles.'
export const OMNI_CLAUSULA_PLANO_CONTINUO_0812 =
  'In a single continuous shot, no scene cuts.'
export const KLING4_CLAUSULA_SEM_LEGENDA_MUSICA_0812 =
  'No subtitles, no background music.'
export const KLING4_CLAUSULA_QUADRO_FINAL_FOLHA_0812 =
  'Finished-frame output only, no sheet grid or borders.'
export const KLING4_CLAUSULA_MID_GESTURE_HARD_CUTS_0812 =
  'Mid-gesture, hard cuts, no fades.'

export function guiaMotorLigado0812(modo: ModoMotorGuia0812, casaExata: boolean): boolean {
  if (modo === 'off') return false
  if (modo === 'public') return true
  return modo === 'internal' && casaExata === true
}

export type RefResumo0812 = {
  tipo?: 'humano' | 'animal' | 'criatura'
  descricao?: string
}

const ORDINAL_0812 = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'] as const
const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()

export function substantivoRefNatural0812(tipo?: 'humano' | 'animal' | 'criatura'): 'person' | 'animal' | 'character' {
  return tipo === 'animal' ? 'animal' : tipo === 'criatura' ? 'character' : 'person'
}

export function fraseRefNatural0812(idx: number, tipo?: 'humano' | 'animal' | 'criatura'): string {
  const ord = ORDINAL_0812[idx] ?? `#${idx + 1}`
  return `the ${substantivoRefNatural0812(tipo)} in the ${ord} reference image`
}

/** G1 — Substitui @Image1/@Image2 e <IMAGE_REF_0>/<IMAGE_REF_1> por linguagem natural (sem tags descontinuadas). */
export function traduzirRefsNaturaisOmni0812(
  texto: string,
  refs: readonly RefResumo0812[],
  opts: { casaExata: boolean; modo?: ModoMotorGuia0812 },
): string {
  if (!guiaMotorLigado0812(opts.modo ?? OMNI_MULTIBLOCO_REF_NATURAL_0812, opts.casaExata)) return texto
  let out = texto
  for (let i = 0; i < refs.length; i++) {
    const natural = fraseRefNatural0812(i, refs[i]?.tipo)
    out = out.replace(new RegExp(`@Image${i + 1}\\b`, 'g'), natural)
    out = out.replace(new RegExp(`<IMAGE_REF_${i}>`, 'g'), natural)
  }
  return out
}

/** G1 — Rótulo de referência em linguagem natural para o cabeçalho REFERENCES do multi-bloco (zero <IMAGE_REF_N>). */
export function rotuloRefNaturalOmni0812(ref: RefResumo0812, idx: number, maxDescChars = 140): string {
  const ord = ORDINAL_0812[idx] ?? `#${idx + 1}`
  const ser = substantivoRefNatural0812(ref.tipo)
  const desc = limpa(ref.descricao)
  const descCurta = desc.length > maxDescChars ? desc.slice(0, maxDescChars).replace(/\s+\S*$/, '').trim() : desc
  return descCurta
    ? `the ${ord} reference image shows ${descCurta} (${ser})`
    : `the ${ord} reference image shows the ${ser}`
}

/** G1 — Cláusula de vínculo em primeiro plano usando linguagem natural (zero <IMAGE_REF_N>). */
export function clausulaVinculoNaturalOmni0812(
  citadas: ReadonlyArray<{ idx: number; nome: string }>,
  refs: readonly RefResumo0812[],
): string {
  if (citadas.length >= 2) {
    const f0 = fraseRefNatural0812(citadas[0].idx, refs[citadas[0].idx]?.tipo)
    const f1 = fraseRefNatural0812(citadas[1].idx, refs[citadas[1].idx]?.tipo)
    return `Both ${citadas[0].nome} (${f0}) and ${citadas[1].nome} (${f1}) clearly visible together in the foreground performing the action.`
  }
  const f0 = fraseRefNatural0812(citadas[0].idx, refs[citadas[0].idx]?.tipo)
  return `${citadas[0].nome} (${f0}) clearly visible in the foreground.`
}

/** G2 — Anexa "No dialogue. No on-screen text, no white text boxes, no subtitles." ao cabeçalho do Omni narrado. */
export function aplicarCabecalhoSemDialogoOmni0812(
  cabecalho: string,
  opts: { casaExata: boolean; modo?: ModoMotorGuia0812 },
): string {
  if (!guiaMotorLigado0812(opts.modo ?? OMNI_SEM_DIALOGO_E_CAIXA_0812, opts.casaExata)) return cabecalho
  if (/No white text boxes/i.test(cabecalho)) return cabecalho
  const limpo = cabecalho.trimEnd()
  const sep = /[.!?]$/.test(limpo) ? ' ' : '. '
  return `${limpo}${sep}${OMNI_CLAUSULA_SEM_DIALOGO_CAIXA_0812}`
}

/** G2 — Aplica o cabeçalho sem diálogo/caixa branca apenas na 1ª linha de um prompt Omni multi-linha já montado. */
export function aplicarG2NaPrimeiraLinhaOmni0812(
  prompt: string,
  opts: { casaExata: boolean; modo?: ModoMotorGuia0812 },
): string {
  if (!guiaMotorLigado0812(opts.modo ?? OMNI_SEM_DIALOGO_E_CAIXA_0812, opts.casaExata)) return prompt
  const idx = prompt.indexOf('\n')
  if (idx < 0) return aplicarCabecalhoSemDialogoOmni0812(prompt, opts)
  return `${aplicarCabecalhoSemDialogoOmni0812(prompt.slice(0, idx), opts)}${prompt.slice(idx)}`
}

/** G3 — Cláusula de plano contínuo quando um bloco tem apenas 1 plano; também ativa sincronia de fala V1 na casa. */
export function clausulaContinuoBlocoOmni0812(
  qtdPlanos: number,
  opts: { casaExata: boolean; modo?: ModoMotorGuia0812 },
): string {
  if (qtdPlanos !== 1) return ''
  if (!guiaMotorLigado0812(opts.modo ?? OMNI_CONTINUO_E_SINCRONIA_0812, opts.casaExata)) return ''
  return OMNI_CLAUSULA_PLANO_CONTINUO_0812
}

export function sincroniaFalaV1Guia0812(opts: { casaExata: boolean; modo?: ModoMotorGuia0812 }): boolean {
  return guiaMotorLigado0812(opts.modo ?? OMNI_CONTINUO_E_SINCRONIA_0812, opts.casaExata)
}

/** G7 — Reforço de herança V2: trava idade, rosto, cabelo e aparência do 1º e do 2º personagem em todo bloco. */
export function clausulaHerancaPersonagensOmni0812(
  refs: readonly RefResumo0812[],
  opts: { casaExata: boolean; modo?: ModoMotorGuia0812 },
): string {
  if (!refs.length) return ''
  if (!guiaMotorLigado0812(opts.modo ?? OMNI_HERANCA_SEGUNDO_0812, opts.casaExata)) return ''
  const desc0 = limpa(refs[0]?.descricao).slice(0, 90)
  if (refs.length >= 2) {
    const desc1 = limpa(refs[1]?.descricao).slice(0, 90)
    const p0 = desc0 ? `first reference (${desc0})` : 'first reference'
    const p1 = desc1 ? `second reference (${desc1})` : 'second reference'
    return `CHARACTER CONTINUITY: Keep exact age, face, hair and appearance of both the ${p0} and the ${p1} unchanged across every block, with no age drift or face swap.`
  }
  const p0 = desc0 ? `first reference (${desc0})` : 'first reference'
  return `CHARACTER CONTINUITY: Keep exact age, face, hair and appearance of the ${p0} unchanged across every block, with no age drift or face swap.`
}

// ── Kling 4 (K1, K2, K3, K4, K7) ──

const CAUDA_BOCA_0812 = ' Mouth closed, no speaking.'

/** K2 — Papel da referência sem travar roupa fixa, declarando explicitamente o que NÃO herdar. */
export function papelReferenciaKling4_0812(prompt: string, opts: { casaExata: boolean; modo?: ModoMotorGuia0812 }): string {
  if (!guiaMotorLigado0812(opts.modo ?? KLING4_PAPEL_SEM_TRAVAR_ROUPA_0812, opts.casaExata)) return prompt
  let out = prompt
  out = out.replace(
    /Keep the face and outfit of (@Image[12])\./g,
    '$1 defines face and hair only; do not inherit backdrop or fixed wardrobe.',
  )
  out = out.replace(
    /Keep the exact character design of (@Image[12])\./g,
    '$1 defines character design only; do not inherit sheet backdrop.',
  )
  return out
}

function cortarNoTetoCp(texto: string, teto: number, fechar = false): string {
  if (teto <= 0) return ''
  const cps = Array.from(texto)
  const ponto = fechar && !/[.!?]$/u.test(texto) ? '.' : ''
  if (cps.length + ponto.length <= teto) return texto + ponto
  const corte = cps.slice(0, teto).join('')
  if (/[.!?]$/u.test(corte)) return corte
  const fim = Math.max(corte.lastIndexOf('. '), corte.lastIndexOf('! '), corte.lastIndexOf('? '))
  if (fim >= Math.floor(teto * 0.55)) return corte.slice(0, fim + 1).trim()
  const esp = corte.lastIndexOf(' ')
  const base = esp >= Math.floor(teto * 0.5) ? corte.slice(0, esp) : cps.slice(0, teto - 1).join('')
  return base.replace(/[,;:\s]+$/u, '').trim() + '.'
}

/** Aplica K1, K2, K3, K4 e K7 no texto de um plano do Kling 4 respeitando o teto de 512 code points. */
export function aplicarGuiasKling4NoPlano0812(args: {
  prompt: string
  shotIndex: number
  numRefs: number
  temFolhaRef: boolean
  casaExata: boolean
  teto?: number
  modos?: ModosGuias0812
}): string {
  const teto = args.teto ?? 512
  const m = args.modos ?? {}
  const k1 = guiaMotorLigado0812(m.k1 ?? KLING4_SEM_LEGENDA_MUSICA_0812, args.casaExata)
  const k2 = guiaMotorLigado0812(m.k2 ?? KLING4_PAPEL_SEM_TRAVAR_ROUPA_0812, args.casaExata)
  const k3 = guiaMotorLigado0812(m.k3 ?? KLING4_ELENCO_FECHADO_0812, args.casaExata)
  const k4 = guiaMotorLigado0812(m.k4 ?? KLING4_QUADRO_FINAL_FOLHA_0812, args.casaExata)
  const k7 = guiaMotorLigado0812(m.k7 ?? KLING4_MID_GESTURE_HARD_CUTS_0812, args.casaExata)
  if (!k1 && !k2 && !k3 && !k4 && !k7) return args.prompt

  let texto = k2 ? papelReferenciaKling4_0812(args.prompt, { casaExata: args.casaExata, modo: m.k2 }) : args.prompt
  const temBoca = texto.endsWith(CAUDA_BOCA_0812)
  let corpo = temBoca ? texto.slice(0, -CAUDA_BOCA_0812.length).trimEnd() : texto.trimEnd()
  const cenaMatch = /^(Scene \d+: (?:use the start image\.|use middle keyframe \d+\.|text-directed shot, no new keyframe for this scene\.)\s*)/.exec(corpo)
  const etiquetaCena = cenaMatch ? cenaMatch[1] : ''
  if (etiquetaCena) corpo = corpo.slice(etiquetaCena.length)

  const prefixos: string[] = []
  if (args.shotIndex === 0) {
    if (k3 && args.temFolhaRef && args.numRefs >= 1) {
      const n = Math.max(1, Math.floor(args.numRefs))
      const tag = `EXACT ${n} UNIQUE CHARACTER${n > 1 ? 'S' : ''} — NO DUPLICATES.`
      if (!corpo.includes('UNIQUE CHARACTER')) prefixos.push(tag)
    }
    if (k4 && args.temFolhaRef && !/Finished-frame output/i.test(corpo)) {
      prefixos.push(KLING4_CLAUSULA_QUADRO_FINAL_FOLHA_0812)
    }
    if (k7 && !/hard cuts,\s*no fades/i.test(corpo)) {
      prefixos.push(KLING4_CLAUSULA_MID_GESTURE_HARD_CUTS_0812)
    }
  }

  const sufixos: string[] = []
  if (k1 && !/no subtitles,\s*no background music/i.test(corpo)) {
    sufixos.push(KLING4_CLAUSULA_SEM_LEGENDA_MUSICA_0812)
  }

  const blocoPre = `${etiquetaCena}${prefixos.length ? prefixos.join(' ') + ' ' : ''}`
  const blocoSuf = sufixos.length ? ' ' + sufixos.join(' ') : ''
  const cauda = temBoca ? CAUDA_BOCA_0812 : ''
  const fixoCp = Array.from(blocoPre).length + Array.from(blocoSuf).length + Array.from(cauda).length
  const orcCorpo = teto - fixoCp

  if (orcCorpo < 60) {
    // Segurança: se o plano inteiro fosse pequeno demais, prioriza manter o corpo legível dentro do teto
    return teto < cauda.length ? '' : cortarNoTetoCp(`${corpo}${blocoSuf}`, teto - cauda.length) + cauda
  }

  // Preserva cláusulas finais de referência (@Image1/@Image2) se existirem no fim do corpo
  const refMatch = /\s+(@Image[12]\s+defines[^.]+\.(?:\s+@Image[12]\s+defines[^.]+\.)?|Keep the (?:face and outfit|exact character design) of @Image[12]\.(?:\s+Keep the (?:face and outfit|exact character design) of @Image[12]\.)?)$/.exec(corpo)
  // A proteção também pode vir imediatamente antes da referência.
  const protecao = Array.from(corpo).length > orcCorpo
    ? [...corpo.matchAll(/,?\s+no (?:readable text|legible words)\b/giu)].pop() : undefined
  const fimFixo = protecao && Array.from(corpo.slice(protecao.index)).length <= orcCorpo - 40 ? protecao : refMatch
  if (fimFixo) {
    const corpoSemRef = corpo.slice(0, fimFixo.index).trimEnd()
    const blocoRef = corpo.slice(fimFixo.index)
    const orcAcao = orcCorpo - Array.from(blocoRef).length
    if (orcAcao >= 40) {
      const acaoAjustada = blocoRef.startsWith(',')
        ? cortarNoTetoCp(corpoSemRef, orcAcao).replace(/\.$/u, '')
        : cortarNoTetoCp(corpoSemRef, orcAcao, true)
      return `${blocoPre}${acaoAjustada}${blocoRef}${blocoSuf}${cauda}`
    }
  }

  const corpoAjustado = cortarNoTetoCp(corpo, orcCorpo, !!blocoSuf)
  return `${blocoPre}${corpoAjustado}${blocoSuf}${cauda}`
}
