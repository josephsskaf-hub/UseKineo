// KINEO-DIALOGO-VIRA-FALA-2412 — o que a tela diz quando o filme não pode sair com os personagens falando. Os códigos internos viram poucas razões que a
// pessoa entende e pode resolver. Leve de propósito: a tela não carrega as réguas do servidor.
export type RazaoDaTela2412 = 'language' | 'duration' | 'aspect' | 'motor' | 'account' | 'style' | 'minor' | 'known' | 'adult' | 'animal' | 'crowd' | 'lines' | 'describe' | 'long' | 'blocked' | 'retry' | 'engine' | 'single'
/** O crédito na hora da pergunta: nada foi cobrado (false), já voltou (true), ou o estorno ainda não se confirmou. */
export type EstornoDaFala2412 = boolean | 'confirmando'
export function razaoDaTela2412(motivo: string | null | undefined, porFalante = false): RazaoDaTela2412 {
  if (porFalante === true) {
    switch (motivo) {
      case 'fala_figura': return 'known'
      case 'fala_lingua': return 'language'
      case 'secao_longa': case 'fala_longa': return 'long'
      case 'falantes': case 'falas_na_secao': case 'fala_vazia': case 'falante_fora': return 'lines'
    }
  }
  switch (motivo) {
    case 'single': return 'single'
    case 'lingua': return 'language'
    case 'estilo': return 'style'
    case 'menor': return 'minor'
    case 'pessoa_unica': return porFalante ? 'single' : 'known'
    case 'figura': case 'nome_de_gente': case 'conhecida': return 'known'
    case 'sem_adulto': case 'papel': case 'nome_inventado': return 'adult'
    case 'nao_humano': return 'animal'
    case 'muitos': case 'papel_de_nome': return 'crowd' // PAPEL-DE-NOME-2812: quase sempre são dois personagens de desenho que a pessoa inventou; "Try someone you made up" confundia
    case 'sem_falas': return 'lines'
    case 'sem_descricao': return 'describe'
    case 'longo': return 'long'
    default: return 'retry'
  }
}
export const RAZOES_DA_TELA_2412: readonly RazaoDaTela2412[] = ['language', 'duration', 'aspect', 'motor', 'account', 'style', 'minor', 'known', 'adult', 'animal', 'crowd', 'lines', 'describe', 'long', 'blocked', 'retry', 'engine', 'single']
export const lerRazaoDaTela2412 = (x: unknown): RazaoDaTela2412 => (RAZOES_DA_TELA_2412 as readonly unknown[]).includes(x) ? x as RazaoDaTela2412 : 'retry'
