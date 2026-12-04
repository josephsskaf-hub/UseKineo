// ═══ KINEO-ABERTURA-SUJEITO-SEGUINTE-0412 [CEO 04/12, ENSAIO-PARTE-A-N4-0412.md + V13] ═══
// Na cena 1 com fala vaga + etiqueta só de entorno ("A seventy-year-old mystery still has no answer." + [Pexels: foggy forest path];
// "Nobody expected what happened that night." + [Pexels: rainy street neon]), a instrução só de LLM (PLANO_SEM_LUGAR_2511 parte A)
// falhou 2 de 2 na abertura: o descritor entregou trilha vazia / rua vazia, o supervisor devolveu KEEP (o sujeito está na cena 2,
// não na fala 1) e sujeitoEmTodosOsMotores pulou a cena 1 porque a cena 2 já mostra o sujeito.
//
// Este módulo é PURO (sem rede, sem custo, determinístico):
//   1. detectarAberturaVaga0412(scenes): dispara SOMENTE quando cena 1 tem fala vaga (sem sujeito concreto próprio) + etiqueta só de
//      entorno/clima/cenário genérico + cena 2 traz tema/sujeito concreto (ex.: "a silver airliner", "Mia, a young baker").
//      Filmes cujo assunto literal É o lugar vazio ("empty exhibition hall", "abandoned Mary Celeste") NÃO disparam.
//   2. enriquecerDescritorAbertura0412(system, userMsg, scenes): fora do bloco recortado pelos guardiões antigos, orienta o descritor
//      na cena 1 a mostrar o sujeito da cena 2 dentro do entorno da cena 1.
//   3. garantirSujeitoNaAbertura0412(scenes): rede determinística pós-descritor/supervisor — se a cena 1 ainda saiu só como entorno
//      vazio (trilha/floresta/rua/corredor/ondas/arco-íris sem o sujeito da cena 2), promove o sujeito da cena 2 para a 1ª frase.
// Chave ABERTURA_SUJEITO_SEGUINTE_0412: false = origin/main byte a byte.

export const ABERTURA_SUJEITO_SEGUINTE_0412_VERSAO = 'abertura_sujeito_seguinte_0412_v1'
export const ABERTURA_SUJEITO_SEGUINTE_0412: boolean = true // desligar = false (origin/main byte a byte)

export interface CenaAbertura0412 {
  voiceover?: string | null
  stockSearchQuery?: string | null
  description?: string | null
  aiPrompt?: string | null
}

export interface AberturaVaga0412 {
  entorno: string
  temaSeguinte: string
  chavesTema: string[]
}

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()

/** Ganchos abstratos / teasers que abrem sem nomear o sujeito físico real (EN / PT / ES). */
const FALA_VAGA_RE = /\b(?:mystery|mysteries|secret|secrets|unsolved|unanswered|nobody expected|no one expected|what happened|changed forever|never knew|you won'?t believe|truth about|hidden truth|that night|one night|years ago|decades ago|still has no answer|this tiny animal|something strange|something terrible|everything changed|mistério|segredo|ninguém esperava|o que aconteceu|mudou para sempre|naquela noite|misterio|secreto|nadie esperaba|lo que pasó|esa noche)\b/i

/** Substantivos concretos na fala 1 que provam que a própria cena 1 JÁ tem um sujeito físico real (ex.: avião, navio, salão vazio, farol, pessoa nomeada). */
const SUJEITO_CONCRETO_FALA1_RE = /\b(?:plane|airliner|aircraft|jet|ship|boat|lighthouse|hall|room|office|bakery|hospital|prison|temple|church|pyramid|statue|tower|bridge|train|car|truck|robot|dragon|fox|dog|puppy|cat|rabbit|fish|clownfish|shark|turtle|bird|bee|bees|ant|ants|shrimp|king|queen|captain|doctor|father|mother|man|woman|boy|girl|teenager|athlete|keeper|baker|engineer|guard|soldier|warrior|mirror|watch|compass|book|clock|table|door|phone|tablet|ring|key|skull|fossil|skeleton|dumbbells|boots|globe|black hole|galaxy|planet|earth|nails|uñas|peixe|peixinho|coelho|navio|avião|farol|salão)\b/i

/** Palavras que compõem uma etiqueta PURAMENTE de entorno/clima/paisagem/cenário genérico (sem personagem/veículo/objeto-chave). */
const PALAVRA_ENTORNO_RE = /^(?:a|an|the|in|on|at|of|to|for|with|and|or|by|under|over|through|into|at|dark|dim|dimly|lit|misty|foggy|fog|mist|hazy|forest|woods|trees|tree|path|trail|road|street|alley|rain|rainy|wet|soaked|storm|stormy|clouds|cloudy|sky|night|evening|dawn|dusk|morning|sunset|sunrise|neon|lights|light|shadows|shadow|moody|eerie|mysterious|empty|quiet|silent|lonely|wide|aerial|drone|shot|view|scene|background|landscape|ocean|sea|waves|water|cliffs|beach|shore|corridor|hallway|colorful|doors|rainbow|window|wind|breeze|leaves|stars|deep|space|void|3d|animated|animation|cinematic|slow|push|pan|tracking|medium|low|angle|bright|lighting|vibrant|lush|dense|jungle|canopy|city|urban|suburban|porch|colorido|arco-iris|animacao|janela|aberta|arvores|vento|nuvens|chuva|rua|floresta|trilha|neblina|noite)$/i

/** Stopwords para extrair palavras-chave do tema da cena 2 (para conferir se a cena 1 já o mostrou). */
const STOP_TEMA = new Set([
  'a', 'an', 'the', 'in', 'on', 'at', 'of', 'to', 'for', 'with', 'and', 'or', 'by', 'from', 'into', 'over', 'under',
  'is', 'are', 'was', 'were', 'has', 'have', 'had', 'be', 'been', 'it', 'its', 'his', 'her', 'their', 'this', 'that',
  'still', 'only', 'just', 'very', 'more', 'most', 'then', 'when', 'while', 'where', 'after', 'before', 'until',
  'keep', 'keeps', 'kept', 'open', 'late', 'early', 'never', 'ever', 'about', 'through', 'across', 'around', 'out',
  'shot', 'view', 'scene', 'close', 'wide', 'medium', 'aerial', 'dark', 'dim', 'bright', 'warm', 'cold', 'old', 'new',
  'young', 'little', 'small', 'big', 'large', 'one', 'two', 'three', 'first', 'last', 'same', 'own', 'all', 'every',
])

const normalizaAscii = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

/** Verifica se um nome próprio (fora da 1ª palavra da frase) aparece na fala — sinal de que a fala 1 já nomeia um sujeito. */
function temNomeProprioInterno(vo: string): boolean {
  const limpo = limpa(vo).replace(/\[[^\]]*\]/g, ' ')
  // ignora a 1ª palavra de cada frase e meses/dias/pronomes "I"
  const palavras = limpo.split(/\s+/).slice(1)
  const NAO_PROPRIO = new Set(['I', 'In', 'On', 'At', 'The', 'A', 'An', 'And', 'But', 'Or', 'No', 'Not', 'Nobody', 'Nothing', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])
  return palavras.some((w) => {
    const t = w.replace(/^["'“‘(]+|["'”’),.!?;:]+$/g, '')
    return t.length >= 3 && /^[A-Z][a-z]{2,}$/.test(t) && !NAO_PROPRIO.has(t)
  })
}

/** A fala da cena 1 é vaga/abstrata (não nomeia sujeito físico concreto próprio)? */
export function falaAberturaVaga0412(voiceover: string | null | undefined): boolean {
  const vo = limpa(voiceover).replace(/\[[^\]]*\]/g, ' ').trim()
  if (!vo || vo.length < 8) return false
  if (SUJEITO_CONCRETO_FALA1_RE.test(vo)) return false
  if (temNomeProprioInterno(vo)) return false
  return FALA_VAGA_RE.test(vo)
}

/** A etiqueta visual da cena 1 descreve apenas entorno/clima/paisagem genérica? */
export function etiquetaSoEntorno0412(hint: string | null | undefined): boolean {
  const h = limpa(hint)
  if (!h) return false
  const tokens = normalizaAscii(h).replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(Boolean)
  if (tokens.length === 0 || tokens.length > 10) return false
  return tokens.every((tok) => PALAVRA_ENTORNO_RE.test(tok) || /^\d+s?$/.test(tok))
}

/** Extrai o tema/sujeito concreto da cena seguinte (preferindo sujeito da fala 2 e/ou dica concreta da cena 2). */
export function extrairTemaDaSecaoSeguinte0412(scene2: CenaAbertura0412 | null | undefined): { tema: string; chaves: string[] } | null {
  if (!scene2) return null
  const vo2 = limpa(scene2.voiceover).replace(/\[[^\]]*\]/g, ' ').trim()
  const hint2 = limpa(scene2.stockSearchQuery || scene2.description)
  const hint2Concreto = hint2 && !etiquetaSoEntorno0412(hint2) ? hint2 : ''

  // Prioridade 1: frase concisa da fala 2 (sem ano/preâmbulo inicial como "In 1955, ") quando nomeia sujeito concreto ou nome próprio
  let tema = ''
  if (vo2) {
    const primeira = vo2.split(/(?<=[.!?])\s+/)[0] ?? vo2
    const semPreambulo = primeira.replace(/^(?:in\s+\d{4}|on\s+[^,]{3,25}|for\s+[^,]{3,25}|then|suddenly|meanwhile|however),?\s+/i, '').trim()
    if (SUJEITO_CONCRETO_FALA1_RE.test(semPreambulo) || /^[A-Z][a-z]{2,}\b/.test(semPreambulo)) {
      tema = semPreambulo.replace(/[.!?]+$/, '').trim().slice(0, 95)
    }
  }
  if (!tema && hint2Concreto) {
    tema = hint2Concreto.slice(0, 80)
  }
  if (!tema) return null

  const fonteChaves = `${tema} ${hint2Concreto}`
  const chaves = [...new Set(
    normalizaAscii(fonteChaves)
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_TEMA.has(w) && !PALAVRA_ENTORNO_RE.test(w) && !/^\d+$/.test(w)),
  )]
  if (chaves.length === 0) return null
  return { tema, chaves }
}

/**
 * Detecta abertura com fala vaga + etiqueta só de entorno onde a cena 2 já traz o sujeito concreto do filme.
 * Devolve null se a chave estiver desligada ou se qualquer condição falhar (byte a byte a origin/main).
 */
export function detectarAberturaVaga0412(
  scenes: ReadonlyArray<CenaAbertura0412>,
  ativo: boolean = ABERTURA_SUJEITO_SEGUINTE_0412,
): AberturaVaga0412 | null {
  if (!ativo || !Array.isArray(scenes) || scenes.length < 2) return null
  const s1 = scenes[0]
  const hint1 = limpa(s1?.stockSearchQuery || s1?.description)
  if (!falaAberturaVaga0412(s1?.voiceover)) return null
  if (!etiquetaSoEntorno0412(hint1)) return null
  const seguinte = extrairTemaDaSecaoSeguinte0412(scenes[1])
  if (!seguinte) return null
  return { entorno: hint1, temaSeguinte: seguinte.tema, chavesTema: seguinte.chaves }
}

/** Regra curta injetada no sistema do descritor SOMENTE quando detectarAberturaVaga0412 disparou. */
export const REGRA_ABERTURA_SUJEITO_0412 = (ab: AberturaVaga0412): string =>
  `\n- KINEO-ABERTURA-SUJEITO-0412: Scene 1's narration is a vague hook and its visual hint ("${ab.entorno}") is surroundings only. ` +
  `Exception to "absent from the scene": Scene 1 MUST immediately show the concrete subject from Scene 2 ("${ab.temaSeguinte}") visible inside that atmosphere — ` +
  `NEVER render an empty forest path, empty street, corridor, sky or landscape alone.`

/** Ajusta system + userMsg do descritor para a cena 1 quando a abertura é vaga + só entorno (sem tocar no bloco recortado pelos guardiões antigos). */
export function enriquecerDescritorAbertura0412(
  system: string,
  userMsg: string,
  scenes: ReadonlyArray<CenaAbertura0412>,
  ativo: boolean = ABERTURA_SUJEITO_SEGUINTE_0412,
): { system: string; userMsg: string; abertura: AberturaVaga0412 | null } {
  const ab = detectarAberturaVaga0412(scenes, ativo)
  if (!ab) return { system, userMsg, abertura: null }
  const nextSystem = system + REGRA_ABERTURA_SUJEITO_0412(ab)
  const notaScene1 = `\n\n[OPENING SHOT REQUIREMENT — Scene 1 has a vague hook and surroundings-only hint "${ab.entorno}". Show "${ab.temaSeguinte}" clearly in Scene 1 inside that atmosphere; never show "${ab.entorno}" alone.]`
  return { system: nextSystem, userMsg: userMsg + notaScene1, abertura: ab }
}

/** Confere se o plano da cena 1 já menciona pelo menos uma palavra-chave do sujeito/tema da cena 2. */
export function planoMostraTema0412(plano: string | null | undefined, chaves: ReadonlyArray<string>): boolean {
  const p = normalizaAscii(limpa(plano))
  if (!p || chaves.length === 0) return false
  return chaves.some((k) => {
    const stem = k.length >= 5 ? k.slice(0, -1) : k
    return new RegExp(`\\b${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(p)
  })
}

/**
 * Rede de segurança determinística pós-descritor e pós-supervisor (0 LLM):
 * se a cena 1 ainda saiu sem NENHUMA palavra-chave do tema da cena 2 (ex.: trilha vazia na névoa, rua vazia),
 * antepõe o sujeito concreto da cena 2 na 1ª frase da cena 1, preservando o entorno já descrito.
 */
export function garantirSujeitoNaAbertura0412(
  scenes: ReadonlyArray<CenaAbertura0412>,
  ativo: boolean = ABERTURA_SUJEITO_SEGUINTE_0412,
): { corrigido: boolean; novoPrompt: string | null; abertura: AberturaVaga0412 | null } {
  const ab = detectarAberturaVaga0412(scenes, ativo)
  if (!ab) return { corrigido: false, novoPrompt: null, abertura: null }
  const atual = limpa(scenes[0]?.aiPrompt || scenes[0]?.stockSearchQuery || scenes[0]?.description)
  if (!atual || planoMostraTema0412(atual, ab.chavesTema)) {
    return { corrigido: false, novoPrompt: null, abertura: ab }
  }
  const semPontoFinal = atual.replace(/[.!?]+$/, '').trim()
  const primeiraMinuscula = semPontoFinal.charAt(0).toLowerCase() + semPontoFinal.slice(1)
  const novoPrompt = `${ab.temaSeguinte}, seen within ${primeiraMinuscula}.`
  return { corrigido: true, novoPrompt, abertura: ab }
}
