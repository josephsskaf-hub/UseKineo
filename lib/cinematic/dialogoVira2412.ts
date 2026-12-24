// KINEO-DIALOGO-VIRA-FALA-2412 — quem pede "Characters talk" recebe um filme falado, ou a tela conta antes. Três coisas atrapalhavam:
//   1. o escritor recusava ideia boa: o "3" de "3D" e o "15" de "15-second" eram lidos como idade de criança; um emoji ou um "•" como outra língua;
//   2. quando aceitava, o filme recusava depois: a ficha de quem fala só passa com IDADE de adulto escrita, e o escritor nunca escrevia idade nem aparência;
//   3. ninguém contava à pessoa.
// Aqui mora o que as três correções usam. Puro: sem rede, sem banco. As travas de criança, pessoa real e figura conhecida NÃO afrouxam.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { DESENHO_FICHA_ROTA_0312 } from '@/lib/cinematic/desenhoFichaRota0312'
import { descricoesDasMarcas2611, lerFalas2511, admitirFalantes2511, duracoesDaFala2511, PALAVRAS_POR_SEGUNDO_2511 } from '@/lib/cinematic/falaDosPersonagens2511'
import { textoDizMenor2511, escritaNaoLatina2511, pareceMenor2511 } from '@/lib/cinematic/referenciaUnica2411'
import { mentionsRealPerson } from '@/lib/hollywood/realPeople'

export const DIALOGO_VIRA_2412_VERSAO = 'dialogo_vira_fala_2412_v1'

// ── 1. números de PRODUÇÃO não são idade. Lista fechada: só some o número colado a uma palavra de filme ("3D", "15-second", "Scene 2", "0-3 sec", "9:16").
// "Ana, 16", "a 5-year-old", "a man of 17", "twelve" continuam lidos por inteiro.
const TEMPO = '(?:seconds?|secs?|minutes?|mins?)(?![\\p{L}\\p{N}])(?![\\s-]*(?:old|of\\s+age)(?![\\p{L}]))'
const PRODUCAO: readonly RegExp[] = [
  /(?<![\p{L}\p{N}])[2-8][\s-]?[dk](?![\p{L}\p{N}])/giu, // 2D, 3D, 4K, 8K
  /(?<![\p{N}.:])\d{1,2}:\d{1,2}(?![\p{N}:])/gu, // 9:16, 0:15
  new RegExp(`(?<![\\p{L}\\p{N}.,])\\d{1,3}(?:\\s*(?:-|–|—|to)\\s*\\d{1,3})?[\\s-]*${TEMPO}`, 'giu'), // 15-second, 0-3 sec, 10 minutes
  /(?<![\p{L}\p{N}.,])\d{1,3}(?:\s*(?:-|–|—)\s*\d{1,3})?s(?![\p{L}\p{N}])/gu, // 15s, 0–3s
  /(?<![\p{L}])(?:scene|shot|part|clip|episode|chapter|act|step|frame|take|version|cena|parte)s?\s*#?\s*\d{1,2}(?:\s*(?:-|–|—|to|and|&)\s*\d{1,2})?(?![\p{N}\p{L}%])(?!\s*-?\s*(?:years?|yrs?|y\/?o)(?![\p{L}]))/giu, // Scene 1, Part 2
  /(?<![\p{L}\p{N}.,])\d{1,2}[\s-]+(?:part|scene|shot|act|step|frame|clip)s?(?![\p{L}])/giu, // 3-part, 4 scenes
]
export function semNumerosDeProducao2412(texto: unknown): string {
  return PRODUCAO.reduce((t, re) => t.replace(re, ' '), typeof texto === 'string' ? texto : '')
}

// ── 2. inglês com enfeite: emoji, marcador, seta e letra acentuada solta ("café") não mudam a língua. Só letra latina, até 3 palavras com acento e, quando
// há enfeite, 15% de palavras de função (português e alemão ficam abaixo de 8%; o inglês comum, de 17% para cima).
export const FUNCAO_COM_ENFEITE_2412 = 0.15
export function semEnfeite2412(texto: unknown): string | null {
  const t = typeof texto === 'string' ? texto : ''
  if (escritaNaoLatina2511(t)) return null
  const acentuadas = t.match(/[\p{L}'’]*[^\x00-\x7F\P{L}][\p{L}'’]*/gu) ?? []
  if (acentuadas.length > 3) return null
  return t.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\x00-\x7F‘’“”…–—]/gu, ' ')
}

// ── 3. quem fala no filme do cliente hoje: só gente. A folha de bicho, desenho e objeto só chega ao motor com esta chave aberta; o escritor segue a MESMA chave.
export const naoHumanoFala2412 = (modo: string = DESENHO_FICHA_ROTA_0312): boolean => modo === 'public'

// ── 4. a aparência de quem fala. O papel já provou o adulto na ideia (régua positiva do escritor); o código escreve a idade, sempre de 25 a 80.
export type Aparencia2412 = { idade: number; genero: 'man' | 'woman' | null; traje: string }
const GENERO_NO_PAPEL = /(?<![\p{L}])(?:\p{L}*(?:man|men|woman|women)|father|mother|mom|mum|dad|grand(?:father|mother|pa|ma|dad)|granny|uncle|aunt|husband|wife|widow(?:er)?|lady|gentleman|bride|groom|step(?:father|mother)|nun|monk|priest|actress|waitress|stewardess|landlady|landlord|maid|butler)(?![\p{L}])/iu
const TRAJE_OK = /^[a-z][a-z' -]{2,70}$/i
/** O que o modelo escreveu sobre a aparência, limpo. Fora da régua = sem o detalhe, nunca erro: a folha decide o resto. */
export function lerAparencia2412(x: { age?: unknown; gender?: unknown; look?: unknown } | null | undefined, trechoDaIdeia: string): Aparencia2412 {
  const escrita = /(?<![\p{N}])(1[89]|[2-9]\d)[\s-]*(?:years?|yrs?)[\s-]*old/iu.exec(trechoDaIdeia)
  const n = escrita ? Number(escrita[1]) : typeof x?.age === 'number' && Number.isInteger(x.age) ? x.age : 0
  const velho = /(?<![\p{L}])(?:old|older|elderly|retired|grand\p{L}+|granny|veteran)(?![\p{L}])/iu.test(trechoDaIdeia)
  const idade = escrita ? n : n >= (velho ? 60 : 25) && n <= 80 ? n : velho ? 68 : 38
  const traje = String(x?.look ?? '').replace(/\s+/g, ' ').trim().replace(/^with\s+/i, '').replace(/[.,;]+$/, '')
  const serve = TRAJE_OK.test(traje) && traje.split(' ').length <= 12 && !textoDizMenor2511(traje) && !mentionsRealPerson(traje) && !/(?<![\p{L}])(?:young|boyish|girlish|teen\p{L}*|little|he|she|they|says?|like)(?![\p{L}])/iu.test(traje)
  return { idade, genero: x?.gender === 'man' || x?.gender === 'woman' ? x.gender : null, traje: serve ? traje : '' }
}
/** "Keeper, a 62-year-old male lighthouse keeper with a gray beard and a navy coat": sem vírgula por dentro, para o leitor do filme cortar no lugar certo. */
export function apostoDeQuemFala2412(rotulo: string, papel: string, a: Aparencia2412): string {
  const semIdade = papel.replace(/(?<![\p{L}\p{N}])\d{2}[\s-]*(?:years?|yrs?)[\s-]*old\s*/iu, '').trim()
  const genero = a.genero && !GENERO_NO_PAPEL.test(semIdade) ? (a.genero === 'man' ? 'male ' : 'female ') : ''
  return `${rotulo}, ${a.idade === 18 || (a.idade >= 80 && a.idade < 90) ? 'an' : 'a'} ${a.idade}-year-old ${genero}${semIdade}${a.traje ? ` with ${a.traje}` : ''}`
}
/** A marca da 1ª seção em que cada um aparece abre com o aposto dele; as outras ficam como o escritor fez. */
export function cuesComAparencia2412(cues: readonly string[], falantes: ReadonlyArray<{ rotulo: string; aposto: string }>): string[] {
  const cita = (cue: string, r: string) => new RegExp(`(?<![\\p{L}\\p{N}])${r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(cue)
  const dono = falantes.map((f) => cues.findIndex((c) => cita(c, f.rotulo)))
  return cues.map((c, i) => [...falantes.filter((_, k) => dono[k] === i).map((f) => f.aposto), c].join(', '))
}

// ── 5. o elenco do filme falado sai do PRÓPRIO roteiro: quem tem fala, e só quem tem. Antes o elenco vinha de uma leitura geral do texto, que punha a mais
// (o citado, o bicho do fundo) ou a menos, e qualquer um dos dois fazia o filme inteiro cair para o narrador.
export type MotivoDoFilmeFalado2412 = 'sem_falas' | 'muitos' | 'sem_descricao' | 'menor' | 'conhecida' | 'longo'
export type SecaoFalada2412 = { voiceover?: string | null; pexelsQuery?: string | null }
const ROTULO = /(?:^|[.!?…"”'’]\s*|\n\s*)(\p{Lu}[\p{L}'’.-]*(?:\s+\p{Lu}[\p{L}'’.-]*){0,2})\s*:/gu
const MULHER = /(?<![\p{L}])(?:female|\p{L}*woman|mother|mom|mum|grandmother|grandma|granny|aunt|wife|widow|lady|bride|stepmother|nun|actress|waitress|stewardess|landlady|maid)(?![\p{L}])/iu
const HOMEM = /(?<![\p{L}])(?:male|\p{L}*man|father|dad|grandfather|grandpa|granddad|uncle|husband|widower|gentleman|groom|stepfather|monk|priest|landlord|butler)(?![\p{L}])/iu
/** Quem fala neste roteiro, com a ficha pronta para a folha; ou por que o filme não pode sair falado (a tela conta antes de gastar). */
export function elencoDoDialogo2412(secoes: ReadonlyArray<SecaoFalada2412>, textoDoFilme: string): { elenco: FichaDePersonagem[] } | { motivo: MotivoDoFilmeFalado2412 } {
  const vozes = secoes.map((s) => String(s?.voiceover ?? '').trim()), marcas = secoes.map((s) => String(s?.pexelsQuery ?? ''))
  const rotulos: string[] = []
  for (const v of vozes) for (const m of v.matchAll(ROTULO)) if (!rotulos.some((r) => r.toLowerCase() === m[1].toLowerCase())) rotulos.push(m[1])
  if (rotulos.length === 0) return { motivo: 'sem_falas' }
  if (rotulos.length > 2) return { motivo: 'muitos' }
  const lidas = lerFalas2511(vozes, rotulos.map((r) => [r]), vozes.length)
  if ('motivo' in lidas) return { motivo: lidas.motivo === 'fala_longa' ? 'longo' : 'sem_falas' }
  const tempos = duracoesDaFala2511(lidas.falas)
  if (!tempos || lidas.falas.some((l, i) => l.reduce((n, f) => n + f.texto.split(/\s+/).filter(Boolean).length, 0) > Math.floor(PALAVRAS_POR_SEGUNDO_2511 * (tempos[i] ?? 0)))) return { motivo: 'longo' }
  if (mentionsRealPerson(textoDoFilme)) return { motivo: 'conhecida' }
  const descritas = descricoesDasMarcas2611(marcas, rotulos)
  const elenco: FichaDePersonagem[] = []
  for (const r of rotulos) {
    const inteira = descritas.get(r)
    if (!inteira) return { motivo: 'sem_descricao' }
    // o aposto do nosso escritor não tem vírgula por dentro: o que vem depois da 1ª é a ação do plano
    const curta = /^[^,]+,\s*[^,]*(?<![\p{N}])\d{2}-year-old\s+[^,\s]+(?:\s+[^,\s]+){1,}/iu.exec(inteira)?.[0] ?? inteira
    const palavra = r.toLowerCase().split(/\s+/).pop() as string
    elenco.push({ nome: r, nucleo: palavra, tipo: 'humano', canonica: curta.trim(), origem: 'autor', protagonista: elenco.length === 0, genero: MULHER.test(curta) ? 'woman' : HOMEM.test(curta) ? 'man' : null })
  }
  if (elenco.length === 2 && (textoDizMenor2511(textoDoFilme) || escritaNaoLatina2511(textoDoFilme))) return { motivo: 'menor' } // a régua das duas pessoas lê o filme inteiro
  if (elenco.some((f) => pareceMenor2511(f))) return { motivo: 'menor' }
  const quem = admitirFalantes2511(lidas.falas, elenco, elenco.map((f) => [f.nome, f.nucleo]), false)
  if (quem) return { motivo: quem === 'falante_conhecido' ? 'conhecida' : textoDizMenor2511(lidas.falas.flat().map((l) => l.texto).join(' ')) ? 'menor' : 'sem_descricao' }
  return { elenco }
}
/** Em que planos cada um fala (o plano com a fala de alguém sempre leva a imagem dele). null = nada a impor. */
export function falaNoPlano2412(vozes: ReadonlyArray<string | null | undefined>, nomes: readonly string[]): boolean[] {
  const re = new RegExp(`(?:^|[.!?…"”'’]\\s*|\\n\\s*)(?:${nomes.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\s*:`, 'iu')
  return vozes.map((v) => nomes.length > 0 && re.test(String(v ?? '').trim()))
}
