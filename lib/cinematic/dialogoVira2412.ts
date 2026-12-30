// KINEO-DIALOGO-VIRA-FALA-2412 — quem pede "Characters talk" recebe um filme falado, ou a tela conta antes. Três coisas atrapalhavam:
//   1. o escritor recusava ideia boa: o "3" de "3D" e o "15" de "15-second" eram lidos como idade de criança; um emoji ou um "•" como outra língua;
//   2. quando aceitava, o filme recusava depois: a ficha de quem fala só passa com IDADE de adulto escrita, e o escritor nunca escrevia idade nem aparência;
//   3. ninguém contava à pessoa.
// Aqui mora o que as três correções usam. Puro: sem rede, sem banco. As travas de criança, pessoa real e figura conhecida NÃO afrouxam.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { conhecidoNoDesenho2412, marcaNoFalante2412, semAsFalas2412 } from '@/lib/cinematic/conhecidoNoDesenho2412' // KINEO-DESENHO-FALA-PUBLICO-2412
import { semVocativoNasFalas3012, semTamanhoDeBicho2812, fichaDoFilhote2512, formaDeGente2512, semFilhote2512 } from '@/lib/cinematic/quemFala2512' // KINEO-QUEM-FALA-2512
import { doisComBicho2412, dizFilhote2412, soaDeCrianca2412, desenhoFamoso2412, especieDaFicha2412 } from '@/lib/cinematic/bichoFala2412'
import { descricoesDasMarcas2611, lerFalas2511, admitirFalantes2511, duracoesDaFala2511, PALAVRAS_POR_SEGUNDO_2511 } from '@/lib/cinematic/falaDosPersonagens2511'
import { textoDizMenor2511, escritaNaoLatina2511, pareceMenor2511, adultoProvado2511, figuraNaReferencia2511 } from '@/lib/cinematic/referenciaUnica2411'
import { mentionsRealPerson } from '@/lib/hollywood/realPeople'
import { leituraDeIdade3012, semTamanhoOuFilhote3012 } from '@/lib/cinematic/idadeDeBicho3012'
import { DUPLA_LEITOR_3012 } from '@/lib/cinematic/modoLeitor3012'
import type { ProvaDeIdade3012 } from '@/lib/cinematic/referenciaUnica2411'

import { semEspacoSobrando2512, aniversarioDeMenor2512, idadePresaAPessoa2512, idadeDeOutraEscrita2512 } from '@/lib/cinematic/idadePresa2512'
import { NUMEROS_TECNICOS_2512, semItensNumerados2512 } from '@/lib/cinematic/numerosTecnicos2512'

export const DIALOGO_VIRA_2412_VERSAO = 'dialogo_vira_fala_2412_v1'

// ── 1. números de PRODUÇÃO não são idade. Lista fechada e curta: "3D", "9:16", "15-second film", "0-3 sec", "Scene 2", "3-part", "in 4 scenes". "steps", "clips",
// "acts" e "parts" também são verbos ("a cashier of 16 steps outside"): fora destas formas o número fica e é lido como idade. Na dúvida, fica.
const NAO_IDADE = '(?![\\s-]*(?:old|of\\s+age|years?|yrs?|y\\.?\\s*\\/?\\s*o)(?![\\p{L}]))'
const DEPOIS_DE_PESSOA = '(?<!(?<![\\p{L}])(?:of|at|is|was|am|are|be|being|aged?|turn(?:s|ed|ing)?|acts?|looks?|just|only|barely|about|almost|nearly|[\'’](?:s|m|re))\\s*)'
const FILME = '(?=\\s+(?:[\\p{L}-]+\\s+){0,2}(?:video|film|movie|short|reel|clip|animation|cartoon|teaser|trailer|commercial|ad)s?(?![\\p{L}]))'
const PRODUCAO: readonly RegExp[] = [
  ...NUMEROS_TECNICOS_2512, // "15 seconds", "Step 1", "Top 5 reasons", "Folge 1"
  /(?<![\p{L}\p{N}])[2-8]-?[dk](?![\p{L}\p{N}])/giu, // 2D, 3D, 4K, 8K
  /(?<![\p{N}.:])\d{1,2}:\d{1,2}(?![\p{N}:])/gu, // 9:16, 0:15
  new RegExp('(?<![\\p{L}\\p{N}.,])\\d{1,3}\\s*(?:-|–|—|to)\\s*\\d{1,3}\\s*(?:seconds?|secs?|s)(?![\\p{L}\\p{N}])' + NAO_IDADE, 'giu'), // 0-3 sec, 0–3s
  new RegExp('(?<![\\p{L}\\p{N}.,])' + DEPOIS_DE_PESSOA + '\\d{1,3}-(?:seconds?|secs?|minutes?|mins?)(?![\\p{L}\\p{N}])' + NAO_IDADE, 'giu'), // 15-second
  new RegExp('(?<![\\p{L}\\p{N}.,])' + DEPOIS_DE_PESSOA + '\\d{1,3}s(?![\\p{L}\\p{N}])' + FILME, 'giu'), // 15s video ("in her 10s" fica)
  new RegExp('(?<![\\p{L}\\p{N}.,])' + DEPOIS_DE_PESSOA + '\\d{1,3}\\s+(?:seconds?|secs?|minutes?|mins?)(?![\\p{L}\\p{N}])' + NAO_IDADE + FILME, 'giu'), // 15 second vertical video
  new RegExp('(?<![\\p{L}])(?:scene|shot|clip|episode|chapter|part)\\s*#?\\s*\\d{1,2}(?![\\p{N}\\p{L}%])' + NAO_IDADE + '(?=\\s*(?:[.,:;)\\]\\n–—-]|$))', 'giu'), // Scene 1: · Part 2.
  new RegExp('(?<=(?:^|[\\n.;!?])\\s*)(?:scene|shot|clip|episode|chapter|part)\\s*#?\\s*\\d{1,2}(?![\\p{N}\\p{L}%])' + NAO_IDADE, 'giu'), // no começo da frase
  new RegExp('(?<![\\p{L}\\p{N}.,])' + DEPOIS_DE_PESSOA + '\\d{1,2}-(?:part|scene|shot|act|step|clip)(?![\\p{L}])(?![\\s-]*time)', 'giu'), // 3-part
  /(?<=(?<![\p{L}])(?:in|into)\s+)\d{1,2}\s+(?:scenes|shots|parts|clips)(?![\p{L}])/giu, // in 4 scenes
]
export function semNumerosDeProducao2412(texto: unknown): string {
  return PRODUCAO.reduce((t, re) => t.replace(re, ' '), semItensNumerados2512(semEspacoSobrando2512(typeof texto === 'string' ? texto : '')))
}

// ── 2. inglês com enfeite: emoji, marcador, seta e a palavra emprestada de sempre ("café") não mudam a língua. Fechado: nome com acento, número ou letra em
// forma especial e caractere invisível continuam barrados como outra língua (por ali passariam uma idade ou um nome que a régua não lê).
export const FUNCAO_COM_ENFEITE_2412 = 0.15
const EMPRESTADAS = new Set('café cafés cliché clichés décor façade fiancé fiancée naïve résumé jalapeño piñata sauté sautéed crème brûlée entrée déjà touché soufflé purée matinée'.split(' '))
export function semEnfeite2412(texto: unknown): string | null {
  const t = (typeof texto === 'string' ? texto : '').normalize('NFC')
  if (escritaNaoLatina2511(t)) return null
  if (/\p{Cf}/u.test(t.replace(/(?<=[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F])\u200D(?=\p{Extended_Pictographic})/gu, ''))) return null // invisível no meio da palavra
  if (/(?![0-9])\p{N}|[\u24B6-\u24E9\u{1F100}-\u{1F1FF}]/u.test(t)) return null // ⑯, １６, 🅰
  if ((t.match(/[\p{L}\p{M}'’]*[^\x00-\x7F\P{L}][\p{L}\p{M}'’]*/gu) ?? []).some((p) => !EMPRESTADAS.has(p))) return null
  return t.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\x00-\x7F‘’“”…–—]/gu, ' ')
}
/** As formas em que a ideia do cliente é lida pelas travas de menor e de figura: crua, sem acento e sem os símbolos (com e sem espaço no lugar deles). */
export function formasDaIdeia2412(texto: unknown): string[] {
  const t = typeof texto === 'string' ? texto : '', n = t.normalize('NFKC').replace(/\p{Cf}/gu, ''), s = n.normalize('NFKD').replace(/\p{M}/gu, '')
  return [...new Set([t, n, s, s.replace(/[^\x00-\x7F‘’“”…–—]/gu, ' '), s.replace(/[^\x00-\x7F‘’“”…–—]/gu, '')])]
}
/** Emoji de criança ou de bebê: vale como a palavra. */
export const emojiDeCrianca2412 = (texto: unknown): boolean => /[👶🧒👦👧👼🍼🚸🚼👪🤱🎒🧸]/u.test(typeof texto === 'string' ? texto : '')
/** Papel que pode ser de menor ("a student baker", "a freshman cashier"): só fala com a idade de adulto escrita na ideia, nunca com a que o código escreve. */
const TALVEZ_MENOR = '(?<![\\p{L}])(?:students?|fresh(?:man|men)|sophomores?|undergrad\\p{L}*|pupils?|class\\s*mates?|school\\s*mates?|apprentices?|trainees?|interns?|novices?|cadets?|juniors?|rookies?|scouts?|school\\s*yards?)(?![\\p{L}\'’])' // "a student's mother" é a mãe
export const podeSerMenor2412 = (trecho: string, ideia = '', papel = ''): boolean => {
  if (/(?<![\p{N}])(?:1[89]|[2-9]\d)[\s-]*(?:years?|yrs?)[\s-]*old/iu.test(trecho)) return false
  if (new RegExp(TALVEZ_MENOR, 'iu').test(trecho)) return true
  if (!papel) return false
  // o que a ideia diz DELE logo depois do papel: "a cashier who is a student", "a baker, a college freshman,"
  const depois = '(?<![\\p{L}\\p{N}])' + papel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:\\s*[,(]\\s*|\\s*[—–-]\\s*|\\s+(?:(?:who|that)\\s+)?(?:is|was)\\s+|\\s+and\\s+(?!an?\\s|the\\s))(?:still\\s+|also\\s+|only\\s+|just\\s+)*(?:an?\\s+|the\\s+)?(?:[\\p{L}-]+\\s+){0,3}?'
  return new RegExp(depois + TALVEZ_MENOR, 'iu').test(ideia)
}
/** Idade de menor escrita como aniversário, série ou ano de nascimento: "her sixteenth birthday", "in her 10s", "born in 2012". */
// O aniversário mora em aniversarioDeMenor2512 (idadePresa2512.ts), que sabe de quem ele é.
export const idadePorOutroCaminho2412 = (texto: string): boolean => {
  if (/(?<![\p{L}])(?:thirteenth|fourteenth|fifteenth|sixteenth|seventeenth)\s+year|(?<![\p{L}\p{N}])(?:his|her|their|my|early|mid|late)[\s-]+(?:10|1[1-7])s(?![\p{L}\p{N}])/iu.test(texto)) return true
  const limite = new Date().getUTCFullYear() - 18
  return [...texto.matchAll(/(?<![\p{L}])born\s+(?:[\p{L}]+\s+){0,3}?(?:\d{1,2},?\s+)?(20\d\d)(?![\p{N}])/giu)].some((m) => Number(m[1]) >= limite)
}

// Sem contexto de desenho, o escritor de foto mantém a restrição a pessoas.
export const naoHumanoFala2412 = doisComBicho2412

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
export function elencoDoDialogo2412(secoes: ReadonlyArray<SecaoFalada2412>, textoDoFilme: string, bicho: { estilizado: boolean } | null = null, permiteDupla = false, ideiaClassificada?: string): { elenco: FichaDePersonagem[]; textoIdade?: ProvaDeIdade3012 } | { motivo: MotivoDoFilmeFalado2412 } {
  const vozes = secoes.map((s) => String(s?.voiceover ?? '').trim()), marcas = secoes.map((s) => String(s?.pexelsQuery ?? ''))
  const rotulos: string[] = []
  for (const v of vozes) for (const m of v.matchAll(ROTULO)) if (!rotulos.some((r) => r.toLowerCase() === m[1].toLowerCase())) rotulos.push(m[1])
  if (rotulos.length === 0) return { motivo: 'sem_falas' }
  if (rotulos.length > 2) return { motivo: 'muitos' }
  const lidas = lerFalas2511(vozes, rotulos.map((r) => [r]), vozes.length)
  if ('motivo' in lidas) return { motivo: lidas.motivo === 'fala_longa' ? 'longo' : 'sem_falas' }
  const tempos = duracoesDaFala2511(lidas.falas)
  if (!tempos || lidas.falas.some((l, i) => l.reduce((n, f) => n + f.texto.split(/\s+/).filter(Boolean).length, 0) > Math.floor(PALAVRAS_POR_SEGUNDO_2511 * (tempos[i] ?? 0)))) return { motivo: 'longo' }
  const formas = formasDaIdeia2412(textoDoFilme)
  if (formas.some((f) => mentionsRealPerson(f))) return { motivo: 'conhecida' }
  const dupla = permiteDupla && bicho?.estilizado && rotulos.length === 2
  if (bicho?.estilizado && rotulos.length > 1 && !dupla) return { motivo: 'muitos' }
  if (dupla && lidas.falas.some((l) => new Set(l.map((f) => f.ref)).size !== 1)) return { motivo: 'sem_falas' }
  const descritas = descricoesDasMarcas2611(marcas, rotulos)
  const elenco: FichaDePersonagem[] = []
  for (const r of rotulos) {
    const descricao = descritas.get(r)
    const inteira = dupla ? descricao?.split(',', 2).join(',') : descricao
    if (!inteira) return { motivo: 'sem_descricao' }
    // o aposto do nosso escritor não tem vírgula por dentro: o que vem depois da 1ª é a ação do plano
    const curta = /^[^,]+,\s*[^,]*(?<![\p{N}])\d{2}-year-old\s+[^,\s]+(?:\s+[^,\s]+){1,}/iu.exec(inteira)?.[0] ?? inteira
    const palavra = r.toLowerCase().split(/\s+/).pop() as string
    const especie = bicho ? especieDaFicha2412(inteira, !!dupla) : null // KINEO-BICHO-FALA-2412: a espécie só pela ficha dele; com idade de gente escrita, é gente
    if (especie) {
      const ficha = fichaDoFilhote2512(/^[^,]+,\s*[^,]+/u.exec(inteira)?.[0].trim() ?? inteira)
      elenco.push({ nome: r, nucleo: especie.palavra, tipo: especie.tipo, canonica: ficha, origem: 'autor', protagonista: elenco.length === 0, genero: MULHER.test(ficha) ? 'woman' : HOMEM.test(ficha) ? 'man' : null })
      continue
    }
    elenco.push({ nome: r, nucleo: palavra, tipo: 'humano', canonica: curta.trim(), origem: 'autor', protagonista: elenco.length === 0, genero: MULHER.test(curta) ? 'woman' : HOMEM.test(curta) ? 'man' : null })
  }
  if (!dupla && elenco.length > 1 && elenco.some((f) => f.tipo !== 'humano')) return { motivo: 'muitos' }
  // Só o escritor ou a confirmação do roteiro inteiro pelo servidor fornece a ideia.
  // A classificação não dispensa conferir de novo ambas as fichas e o pedido anexado.
  const ideia = dupla && DUPLA_LEITOR_3012 !== 'off' && ideiaClassificada
  const leitura = ideia && textoDoFilme.endsWith('\n' + ideia) &&
    elenco.every(f => f.tipo !== 'humano' && /\badult\b/i.test(f.canonica.split(' with ')[0])) &&
    leituraDeIdade3012(ideia, elenco.map(f => ({ nome: f.nome, especie: f.nucleo })))
  const idade = leitura && ideia ? textoDoFilme.slice(0, -ideia.length) + leitura : textoDoFilme
  const formasIdade = idade === textoDoFilme ? formas : formasDaIdeia2412(idade)
  if (dupla) {
    const filhote = leitura ? formasIdade.some(f => dizFilhote2412(semTamanhoOuFilhote3012(f)))
      : formasDaIdeia2412(semVocativoNasFalas3012(textoDoFilme, vozes)).some(f => dizFilhote2412(semTamanhoDeBicho2812(f)))
    if (filhote || lidas.falas.flat().some((l) => soaDeCrianca2412(l.texto))) return { motivo: 'menor' }
  }
  // o filme inteiro (o roteiro e o pedido) é lido também com UMA pessoa: a idade do código nunca pode cobrir uma idade de menor escrita em outro lugar
  if (emojiDeCrianca2412(textoDoFilme) || formas.some((f) => idadePorOutroCaminho2412(f)) ||
    formasIdade.some((f) => textoDizMenor2511(semNumerosDeProducao2412(!dupla && elenco.every((q) => q.tipo !== 'humano') ? semFilhote2512(f) : f)))) return { motivo: 'menor' }
  if ((dupla || elenco.some((q) => q.tipo === 'humano' || formaDeGente2512(q.nucleo))) && formas.some((f) => idadePresaAPessoa2512(semNumerosDeProducao2412(f)) || idadeDeOutraEscrita2512(f) || aniversarioDeMenor2512(f))) return { motivo: 'menor' } // IDADE-PRESA-A-PESSOA-2512
  if (elenco.length === 2 && (textoDizMenor2511(textoDoFilme) && (idade === textoDoFilme || textoDizMenor2511(idade)) || escritaNaoLatina2511(textoDoFilme))) return { motivo: 'menor' } // a régua das duas pessoas lê o texto cru
  if (elenco.some((f) => pareceMenor2511(f))) return { motivo: 'menor' }
  if (bicho && (bicho.estilizado || elenco.some((f) => f.tipo !== 'humano'))) { // KINEO-BICHO-FALA-2412: as mesmas duas travas do escritor, para o roteiro colado
    if (desenhoFamoso2412(textoDoFilme)) return { motivo: 'conhecida' }
    if (bicho.estilizado && formas.some((f) => conhecidoNoDesenho2412(semAsFalas2412(f, rotulos)) || marcaNoFalante2412(f, rotulos))) return { motivo: 'conhecida' } // KINEO-DESENHO-FALA-PUBLICO-2412
  }
  if (elenco.some((f) => figuraNaReferencia2511(f, textoDoFilme))) return { motivo: 'conhecida' } // a mesma régua da admissão, que só rodava depois da cobrança
  const quem = admitirFalantes2511(lidas.falas, elenco, elenco.map((f) => [f.nome, f.nucleo]), false, !!bicho)
  if (quem) return { motivo: quem === 'falante_conhecido' ? 'conhecida' : textoDizMenor2511(lidas.falas.flat().map((l) => l.texto).join(' ')) ? 'menor' : 'sem_descricao' }
  if (idade === textoDoFilme || !textoDizMenor2511(textoDoFilme)) return { elenco }
  const aceitas = elenco.map(({ nome, nucleo }) => ({ nome, nucleo }))
  return { elenco, textoIdade: (original, fichas) => original === textoDoFilme && aceitas.every(p =>
    fichas.some(f => f.nome === p.nome && f.nucleo === p.nucleo)) ? idade : original }
}
/** Episódio novo: quem volta usa a ficha do episódio anterior (o mesmo rosto) quando ela prova o adulto; o elenco continua sendo só quem fala, com um protagonista. */
export function elencoDoEpisodio2412(falantes: readonly FichaDePersonagem[], herdado: readonly FichaDePersonagem[]): FichaDePersonagem[] {
  return falantes.map((f) => {
    const h = herdado.find((x) => x.nome.toLowerCase() === f.nome.toLowerCase())
    return h && h.tipo === 'humano' && adultoProvado2511(h) && !pareceMenor2511(h) ? { ...h, nome: f.nome, protagonista: f.protagonista, genero: h.genero ?? f.genero } : { ...f }
  })
}
/** Em que planos cada um fala (o plano com a fala de alguém sempre leva a imagem dele). null = nada a impor. */
export function falaNoPlano2412(vozes: ReadonlyArray<string | null | undefined>, nomes: readonly string[]): boolean[] {
  const re = new RegExp(`(?:^|[.!?…"”'’]\\s*|\\n\\s*)(?:${nomes.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\s*:`, 'iu')
  return vozes.map((v) => nomes.length > 0 && re.test(String(v ?? '').trim()))
}
