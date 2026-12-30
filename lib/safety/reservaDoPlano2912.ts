// Os adaptadores recebem strings já montadas. Recupere as cláusulas dos produtores
// antes de mexer na ação. A proteção nova é passada separadamente, sem precisar
// que o compactador conheça o texto dela.
import { encurtaFichasAteCaber1112 } from '../cinematic/cenaComAcao1112'
import { frasesDeSuperficie } from '../cinematic/superficieSemTexto'
import { ROMANCE_ADULT_SUFFIX } from '../cinematic/romanceGuard'
import { FRASE_CLOSE_SEM_MARCA_0112 } from '../cinematic/closeSemMarca0112'
import { CLAUSULA_ESCRITA_BORRADA_1112 } from '../cinematic/escritaEmObjeto1112'

export const ROUPA_CLAUSULA = 'Every person, statue and figure shown is fully clothed.'
export const TETO_ITEM_2912 = 512
const tamanho = (s: string) => Array.from(s).length
// Compatibilidade com o texto já serializado pelo planejamento e pelos adaptadores.
const fixas = [ROUPA_CLAUSULA, ROMANCE_ADULT_SUFFIX, FRASE_CLOSE_SEM_MARCA_0112, CLAUSULA_ESCRITA_BORRADA_1112]

export function separarPlano2912(texto: string) {
  const protecoes: string[] = []
  let acao = texto
  for (const frase of fixas) if (acao.includes(frase)) {
    protecoes.push(frase)
    acao = acao.split(frase).join('')
  }
  acao = acao.replace(/\b(?:No people, no human figures and no faces anywhere in this shot|no readable text(?:, letters, numbers, labels or signage)?(?: anywhere in the frame)?(?:, no subtitles)?(?:, no watermarks)?|no legible words|Mouth closed, no speaking)\.?/giu, m => {
    protecoes.push(m)
    return ''
  })
  return { acao: acao.trim().replace(/ +/gu, ' '), protecoes }
}

// Só as cláusulas de letra, superfície e boca fechada cedem, da última para a primeira, quando não sobra espaço para a
// ação. Qualquer outra proteção fica, mesmo uma que este arquivo não conheça. Um filme nunca para por causa do texto.
const ACAO_MINIMA = 80
const cede = (p: string) => p === CLAUSULA_ESCRITA_BORRADA_1112 || /^(?:no readable text|no legible words|mouth closed)\b/iu.test(p) ||
  frasesDeSuperficie(p).some(f => p.toLowerCase().startsWith(f.toLowerCase()))
function semUma(protecoes: readonly string[]): string[] | null {
  for (let i = protecoes.length - 1; i >= 0; i--) if (cede(protecoes[i])) return protecoes.filter((_, k) => k !== i)
  return null
}

/** Só a ação é recortável. O estilo e a época cedem primeiro. */
export function reservarPlano2912(acao: string, protecoes: readonly string[], teto: number, estilo = '', regra = ''): string {
  const fim = [...new Set(protecoes.filter(Boolean))].join(' ').replace(/ ,/gu, ',')
  const montar = (a: string, e = '') => {
    const inicio = [regra, e, a].filter(Boolean).join(' ').replace(/[\s,;:]+$/u, '')
    if (!fim) return inicio
    if (!inicio) return fim.replace(/^,\s*/u, '')
    return inicio + (fim.startsWith(',') ? '' : /[.!?…]$/u.test(inicio) ? ' ' : '. ') + fim
  }
  const completo = montar(acao, estilo)
  if (tamanho(completo) <= teto) return completo
  const simples = montar(acao)
  if (tamanho(simples) <= teto) return simples
  const livre = teto - tamanho(montar('x')) + 1
  if (livre < Math.min(ACAO_MINIMA, tamanho(acao))) {
    const menos = semUma(protecoes)
    if (menos) return reservarPlano2912(acao, menos, teto, '', regra)
    if (regra) return reservarPlano2912(acao, protecoes, teto)
    if (livre < 1) return Array.from(fim).slice(0, teto).join('')
  }
  // Uma ficha longa antes da ação não pode ocupar sozinha o espaço da imagem.
  // No Kling a ficha Visible chega antes de virar Identity no Omni. O trecho
  // após o ponto e vírgula é a instrução de estilo, não a ação seguinte.
  const semEstilo = acao.replace(/\b(Visible: [^.;]+);[^.]*\./gu, '$1.')
  const corpo = encurtaFichasAteCaber1112(semEstilo, livre).texto
  if (tamanho(corpo) <= livre) return montar(corpo)
  const cabe = Array.from(corpo).slice(0, livre).join('')
  const fimFrase = Math.max(...['.', '!', '?', '…', ','].map(c => cabe.lastIndexOf(c)))
  const curta = fimFrase > 0 ? cabe.slice(0, fimFrase + 1) : cabe.replace(/\s+\S*$/u, '')
  return montar(curta.trim())
}

/** Última passagem nos adaptadores que reservam espaço para referências. */
export function limitarPlano2912(texto: string, teto: number): string | null {
  if (tamanho(texto) <= teto) return texto
  let { acao, protecoes } = separarPlano2912(texto)
  for (const f of frasesDeSuperficie(acao)) {
    const frase = f.charAt(0).toUpperCase() + f.slice(1) + '.'
    if (acao.includes(frase)) {
      acao = acao.replace(frase, '').trim()
      protecoes.push(frase)
    }
  }
  return protecoes.some(p => !/^Mouth closed,/iu.test(p))
    ? reservarPlano2912(acao, protecoes, teto) : null
}
