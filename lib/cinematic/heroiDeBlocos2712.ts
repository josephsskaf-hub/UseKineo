// ═══ HEROI-DE-BLOCOS-2712 — num pedido de blocos, o boneco é o herói e fica até o fim ═══
// "A Roblox noob finds a door… The noob steps inside… He runs…": com "boy" no lugar de "noob" o filme saía com a ficha do menino em toda cena; com "noob", "avatar", "character" ou "bacon hair" saía sem ficha
// nenhuma, e a cena dele ainda ganhava "No people, no human figures". Nenhuma lista da casa conhecia essas palavras como alguém. Aqui, e SÓ quando o pedido se passa num jogo de blocos:
//   1. quem é o herói: o nome que a pessoa deu ou, sem nome, a palavra que ela usou, contanto que ele seja o protagonista e seja um só ("two noobs" é um grupo: fica como estava);
//   2. um nome só do começo ao fim: outra palavra de boneco vira o nome dele só com PROVA ("this player was the biggest noob"). "A noob enters. The player blocks the gate." não diz se são um ou dois: fica como está;
//   3. uma ficha só no TEXTO, com as palavras da pessoa: nenhuma foto paga a mais, e nada de cabelo, pele ou idade de gente;
//   4. "He runs" no começo da cena passa a dizer quem corre, se a história não tem mais ninguém; "No people" sai do plano que mostra o boneco, e fica no que só o cita (bonecoNaCena2712);
//   5. o avatar é o boneco, não o apresentador.
// O nosso texto não leva nome de jogo; o que a pessoa escreveu vai como ela escreveu. Módulo puro: sem rede, sem banco. Dúvida = como estava. Fora de blocos, nada daqui roda.
import { bonecosDaCena2712, soQuemEsta2712 } from '@/lib/cinematic/bonecoNaCena2712'
import { DO_PEDIDO_2612 } from '@/lib/cinematic/fichaFielChave2612'
import { ehPalavraDeGente2612 } from '@/lib/cinematic/fichaLimpa2612'
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { ESTILO_3D_2612, HEROI_DE_BLOCOS_2712, JOGO_2712, jogadorDentroDoJogo2612, PEDE_BLOCOS_2412, pedeBlocos2412, type ModoHeroiDeBlocos2712 } from '@/lib/cinematic/estiloBlocos2412'
import { semEstiloNegado } from '@/lib/cinematic/sceneStyle'
import { textoDoLook } from '@/lib/cinematic/textoDoLook2712'
import { formatoComPessoaDoPedido, pessoaDoPedido } from '@/lib/cinematic/pessoaDoPedido'
import { decidirFormato, type DecisaoFormato } from '@/lib/cinematic/visualMode'
import { formatoComFalaDaIdeia } from '@/lib/cinematic/formatoDaIdeia'

export const HEROI_DE_BLOCOS_2712_VERSAO = 'heroi_de_blocos_2712_v1'

/** O pedido se passa num jogo de blocos? Vale o texto que decide o estilo, e não o estilo tocado na tela: quem pede "a Roblox noob" e toca em Anime continua com o noob. */
export function pedidoEmBlocos2712(roteiro: string, ideia: unknown, pedidoInteiro?: unknown, modo: ModoHeroiDeBlocos2712 = HEROI_DE_BLOCOS_2712): boolean {
  try { return modo === 'public' && ESTILO_3D_2612 === 'public' && pedeBlocos2412(semEstiloNegado(textoDoLook(roteiro, ideia, pedidoInteiro).slice(0, 8_000))) } catch { return false }
}

/** Para medir: a lista antiga não reconhecia este pedido, foi a regra da frase. */
export const soPelaRegra2712 = (historia: string): boolean => !PEDE_BLOCOS_2412.some((re) => re.test(historia)) && !jogadorDentroDoJogo2612(historia)

// ── as palavras do boneco ──
export type Boneco2712 = 'noob' | 'avatar' | 'character' | 'player' | 'bacon hair'
/** Um só, e vários. A palavra em inglês é a que as cenas usam: elas são sempre escritas em inglês. */
const BONECOS: ReadonlyArray<readonly [Boneco2712, string, string]> = [
  ['bacon hair', 'bacon[- ]hair(?![- ]+(?:avatar|noob|character|player|boy|girl|guy|kid)s?)', 'bacon[- ]hairs'],
  ['noob', 'noob|нуб(?:а|у|ом)?|(?:ال)?نوب|नूब', 'noobs|нубы|нубов|нубами'],
  ['avatar', 'avatar|awatar|аватар(?:а|у|ом)?|अवतार', 'avatars|avatares|avatare|awatary|avatarlar|аватары'],
  ['character', 'character|personaje|personagem|personnage|personaggio|charakter|figur|figuur|personage|postać|postaci|персонаж(?:а|у|ем)?|karakter(?:i|im)?|tokoh|(?:ال)?شخصية|किरदार|पात्र|דמות|bonec[oa]|muñec[oa]|blockfigur|blockcharakter|blockmännchen', 'characters|personajes|personagens|personnages|personaggi|charaktere|figuren|personages|postacie|персонажи|персонажей|karakterler|bonec[oa]s|muñec[oa]s|شخصيات|blockfiguren'],
  ['player', 'player(?:[- ]character)?|jugadora?|jogadora?|joueu(?:r|se)|giocat(?:ore|rice)|spieler(?:in)?|speler|gracz|игрок(?:а|у|ом)?|oyuncu|(?:ال)?لاعب|खिलाड़ी', 'players|jugador[ae]s|jogador[ae]s|joueu(?:rs|ses)|giocatori|spelers|gracze|игроки|игроков|oyuncular|لاعبين'],
]
const FORA = '(?![\\p{L}\\p{N}])', ANTES = '(?<![\\p{L}\\p{N}])', JOGO = '(?:roblox|minecraft|blocky|block|роблокс|майнкрафт)'
const RE = BONECOS.map(([classe, um, varios]) => ({ classe, um: new RegExp(ANTES + `(?:${JOGO}[-–])?(?:` + um + ')' + FORA, 'giu'), varios: new RegExp(ANTES + '(?:' + varios + ')' + FORA, 'iu') }))
const classeDe = (t: string | null | undefined): Boneco2712 | null => { const s = String(t ?? ''); let achada: { classe: Boneco2712; em: number } | null = null; for (const r of RE) { r.um.lastIndex = 0; for (const m of s.matchAll(r.um)) if (!achada || m.index >= achada.em) achada = { classe: r.classe, em: m.index } } return achada?.classe ?? null } // o núcleo é a última: "bacon hair avatar" é um avatar
/** "Spieler" é um ou vários: quem diz é o artigo. */
const SO_COM_ARTIGO = /(?<![\p{L}])(?:ein|der|dieser|den|dem|diesem|diesen|mein|sein|unser|jeder)\s+(?:[\p{L}-]+\s+){0,2}$/iu
type Mencao = { classe: Boneco2712; em: number; fim: number }
const mencoes = (texto: string): Mencao[] => RE.flatMap((r) => [...texto.matchAll(r.um)].filter((m) => !/spieler$/iu.test(m[0]) || SO_COM_ARTIGO.test(texto.slice(Math.max(0, m.index - 40), m.index))).map((m) => ({ classe: r.classe, em: m.index, fim: m.index + m[0].length }))).sort((a, b) => a.em - b.em)
/** "main character", "character design", "keep the character consistent": palavra de quem encomenda, não uma pessoa nova na história. */
const DE_PRODUCAO = /(?<![\p{L}])(?:main|same|consistent|title|lead|each|every|any|principal|mism[oa]|mesm[oa])\s+$/iu, DE_PRODUCAO_DEPOIS = /^\s+(?:designs?|consistency|consistent|sheet|style|models?|animation|movements?|reference|profile|picture|photo|creator|creation|screen|select|limit)(?![\p{L}])/iu

// ── quem é o herói ──
type Lida2712 = { name: string | null; role: string | null; role_text: string | null; kind?: string | null; species?: string | null; species_text?: string | null }
export interface Heroi2712 { /** "Zip" ou "the noob" */ nome: string; /** a palavra que as cenas usam para ele; null = a pessoa só deu o nome */ papel: Boneco2712 | null; /** a palavra como a história a escreve: "personaje", "Spieler" */ noOriginal: string | null; temNome: boolean; /** outras palavras de boneco que são ele */ apelidos: Boneco2712[]; /** como a pessoa o escreveu, sem artigo: "clumsy Roblox noob" */ comoEscreveu: string | null; /** o que ela disse dele: "a Roblox noob, with a red cap" */ descricao: string | null }
const limpa = (s: unknown): string => String(s ?? '').replace(/\s+/g, ' ').trim(), escapa = (s: string): string => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&')
const NOME_PROPRIO = /^\p{Lu}[\p{L}\p{M}'’.-]*(?:\s+\p{Lu}[\p{L}\p{M}'’.-]*){0,2}$/u
/** "Roblox Noob", "Bacon Hair": o leitor copia a palavra com maiúscula, e ela não é nome de ninguém. */
const nomeDado = (n: unknown): string | null => { const s = limpa(n); return NOME_PROPRIO.test(s) && RE.reduce((x, r) => x.replace(r.um, ' '), s).replace(new RegExp(ANTES + '(?:' + JOGO + '|the|el|la|o|a|der|le|il)' + FORA, 'giu'), ' ').trim() ? s : null }
/** Entre a palavra que abre e o boneco só cabe adjetivo: "a second later the noob" e "a door and the noob" não apresentam ninguém. */
const MEIO = '(?:(?!(?:the|an?|and|or|but|then|when|while|as|later|after|before|to|of|el|la|los|las|un|una|y|pero|cuando|o|um|uma|e|mas|quando|le|les|une|et|mais|quand|der|die|das|den|dem|ein|eine|einen|und|aber|als|wenn|il|lo|ma|и|а|но|когда)\\s)[\\p{L}-]+\\s+){0,3}$'
const UM = '(?:an?|one|un|una|uno|um|uma|une|ein|eine|einen|einem|einer|een|bir|jeden|один)'
/** Mais um igual, ou outro qualquer: "another noob", "a second player", "otro jugador", "der andere Spieler". */
const OUTRO = new RegExp('(?<![\\p{L}])(?:another|others?|second|third|fourth|rival|enemy|otr[oa]|segund[oa]|outr[oa]|autre|deuxième|ander[a-z]{1,2}|zweite[a-z]?|altr[oa]|second[oa]|inny|drugi|другой|второй|başka|diğer|ikinci)\\s+' + MEIO, 'iu')
const UM_NOVO = new RegExp('(?<![\\p{L}])' + UM + '\\s+' + MEIO, 'iu')
/** Diz o que ELE é: "is the biggest noob", "as a player", "like a noob". "As the player laughs" e "like the player" falam de outro. */
const E_ISTO = new RegExp('(?<![\\p{L}])(?:(?:is|was|are|were|becomes?|became|es|era|fue|é|foi|est|était|ist|war|wurde|wird|è|jest|był|это|был)\\s+(?:(?:not|never|no|longer|não|nunca|nicht|kein[a-z]{0,2}|pas|non|nie|не|the|just|only|still|now|el|la|o|a|le|il|lo|der|die|das|de|het|' + UM + ')\\s+){0,3}|(?:as|like|como|comme|als|wie|come|jako|как)\\s+' + UM + '\\s+)' + MEIO, 'iu')
/** Diz a cara dele: "with a bacon hair avatar", "mit seinem Avatar". Só o avatar e o cabelo: "with a player" é companhia. */
const COM_A_CARA = new RegExp('(?<![\\p{L}])(?:with|con|com|avec|mit|z|с|met|ile)\\s+(?:(?:his|her|its|their|su|seu|sua|son|sa|sein[a-z]{0,2}|ihr[a-z]{0,2}|' + UM + ')\\s+)?' + MEIO, 'iu')
const NEGADO = /(?<![\p{L}])(?:not|never|no|isn['’]t|wasn['’]t|não|nunca|nicht|nie|kein\p{L}*|pas|jamais|non|mai|не|sin|sem|without)(?![\p{L}])/iu
const PRONOME = /(?<![\p{L}])(?:he|she|él|ella|ele|ela|il|elle|er|sie|lui|lei|он|она|ona?|hij|zij)\s*$/iu
/** A frase diz que ELE é isto, e o sujeito é ele: "This player was the biggest noob", "a player with a bacon hair avatar". "The king is a noob" fala do rei. `ele`: as palavras dele. `soEle`: não há mais ninguém que "he" possa ser. */
function dizDele(historia: string, v: { classe: Boneco2712; em: number }, ele: { papel: Boneco2712 | null; nome: string | null }, soEle: boolean): boolean {
  const antes = historia.slice(Math.max(0, v.em - 110), v.em).split(/[.!?;:\n]/u).pop() ?? '', m = OUTRO.test(antes) ? null : E_ISTO.exec(antes) ?? (v.classe === 'avatar' || v.classe === 'bacon hair' ? COM_A_CARA.exec(antes) : null)
  if (!m || NEGADO.test(m[0])) return false // "is not a player anymore"
  const sujeito = antes.slice(0, m.index)
  if (!sujeito.trim()) return false
  return soEle && PRONOME.test(sujeito) ? true : (mencoes(sujeito).some((x) => x.classe === ele.papel) || (!!ele.nome && new RegExp(ANTES + escapa(ele.nome) + FORA, 'iu').test(sujeito))) && !sujeito.split(/[^\p{L}]+/u).some((w) => ehPalavraDeGente2612(w) && !classeDe(w)) && !JOGO_2712.seres(sujeito).some((w) => !classeDe(w))
}

/** Onde a história apresenta gente comum ("a boy", "the king") antes do boneco: aí o herói é essa pessoa, e o caminho dela já existe. */
function genteAntes(historia: string, ate: number): boolean {
  for (const m of historia.slice(0, ate).matchAll(/(?<![\p{L}])(?:an?|the|this|my|one|un|una|el|la|um|uma|o|a|une|le|ein|eine|der|die|il|lo|een|de)\s+((?:[\p{L}-]+\s+){0,3}[\p{L}-]+)/giu)) if (m[1].split(/\s+/).some((w) => ehPalavraDeGente2612(w) && !classeDe(w))) return true
  return false
}
/** Esta outra palavra de boneco é o mesmo herói? Só com prova, e na dúvida não: "A noob enters the castle. The player blocks the gate." são dois, ou pode ser um, e o texto não diz.
 *  Vale a história dizer ("this player was the biggest noob", "a player with a bacon hair avatar"), o leitor ter copiado a frase que diz, ou a palavra ser só de quem descreveu a cena e não haver mais ninguém que ela possa ser. */
function eOMesmo(historia: string, classe: Boneco2712, heroi: { papel: Boneco2712 | null; nome: string | null }, vistas: Mencao[], sozinho: boolean, outroSer: boolean, leitor: Leitor2712): boolean {
  if ((leitor?.supporting ?? []).some((s) => classeDe(s.role) === classe)) return false // o leitor pôs esta palavra em outra pessoa
  if (RE.find((r) => r.classe === classe)?.varios.test(historia)) return false // "the players laugh at him"
  const dela = vistas.filter((v) => v.classe === classe)
  if (!dela.length) return sozinho === true && (classe !== 'character' || !outroSer) // "the character" também pode ser o dragão
  if (dela.some((v) => OUTRO.test(historia.slice(Math.max(0, v.em - 50), v.em)))) return false
  return (leitor?.outros_nomes ?? []).some((n) => classeDe(n.ingles) === classe) || dela.some((v) => dizDele(historia, v, heroi, sozinho)) || vistas.some((v) => v.classe === heroi.papel && dizDele(historia, v, { papel: classe, nome: null }, false))
}

type Leitor2712 = { protagonist: Lida2712 | null; supporting?: ReadonlyArray<Pick<Lida2712, 'name' | 'role' | 'kind'>>; /** os outros nomes que o leitor provou com uma frase da história */ outros_nomes?: ReadonlyArray<{ ingles: string }> } | null | undefined
/** Bicho ou ser de fantasia além do herói: o que o leitor leu, e o que a história cita e ele esqueceu. Cada um com as palavras dele; vários ("zombies") nunca são "he". */
function outrosSeres(historia: string, leitor: Leitor2712): string[][] {
  const lidos = (leitor?.supporting ?? []).map((s) => [limpa(s.name), ...limpa(s.role).split(/[^\p{L}]+/u)].filter((w) => w.length > 2)).filter((ws) => ws.length > 0), ja = new Set(lidos.flat().map((w) => w.toLowerCase()))
  return [...lidos, ...[...new Set(JOGO_2712.seres(historia).map((w) => w.toLowerCase()))].filter((w) => !classeDe(w) && !ja.has(w) && !/^(?:hero(?:es)?|heroines?|figures?|pets?|animals?)$/u.test(w) && !(/s$/u.test(w) && !/ss$/u.test(w))).map((w) => [w])]
}
/** O herói do pedido de blocos, ou null. `leitor`: o elenco que a casa já leu (uma chamada só, a de sempre). */
export function heroiDeBlocos2712(a: { historia: string; ideia?: unknown; leitor?: Leitor2712; nomeado?: string | null }): Heroi2712 | null {
  const historia = limpa(a.historia)
  if (!historia) return null
  const vistas = mencoes(historia).filter((v) => !(v.classe === 'character' && (DE_PRODUCAO.test(historia.slice(Math.max(0, v.em - 24), v.em)) || DE_PRODUCAO_DEPOIS.test(historia.slice(v.fim, v.fim + 24))))), lido = a.leitor?.protagonist ?? null
  const nome = nomeDado(lido?.name) ?? nomeDado(a.nomeado)
  // a palavra do leitor vale; se ele leu outro ser ("boy", "dragon"), o herói é aquele e nada muda
  let papel = lido ? classeDe(lido.role) ?? classeDe(lido.role_text) ?? classeDe(lido.species) ?? classeDe(lido.species_text) : null
  if (!papel && nome) { const i = historia.search(new RegExp(ANTES + escapa(nome) + FORA, 'iu')); papel = i < 0 ? null : vistas.find((v) => Math.abs(v.em - i) < 60 && !/[.!?;\n]/u.test(historia.slice(Math.min(v.em, i), Math.max(v.em, i))))?.classe ?? null } // "a noob named Zip", "Zip the noob"; só o nome: ele continua sendo o boneco dela
  if (!papel && !lido && !nome) papel = vistas[0] && !genteAntes(historia, vistas[0].em) ? vistas[0].classe : null // o leitor não respondeu: quem abre a história
  if (!papel && !nome) return null
  const dele = vistas.filter((v) => v.classe === papel), escritos = dele.map((v) => comoEscreveu2712(historia, v)).filter((t): t is string => !!t)
  const umSo = !!papel && !RE.find((r) => r.classe === papel)?.varios.test(historia) && !dele.some((v) => OUTRO.test(historia.slice(Math.max(0, v.em - 50), v.em)))
  if (!nome && !umSo) return null // "two noobs", "the noobs": um grupo não tem um rosto só
  const base = { papel, nome }, outroSer = outrosSeres(historia, a.leitor).length > 0, sao = (soEle: boolean) => BONECOS.map(([c]) => c).filter((c) => c !== papel && eOMesmo(historia, c, base, vistas, soEle, outroSer, a.leitor))
  const apelidos = sao(!outraPessoa(historia, base, sao(false), vistas, a.leitor)) // primeiro os provados; depois, se não sobrou mais ninguém, a palavra de quem descreveu a cena
  return { nome: nome ?? `the ${papel}`, papel, noOriginal: dele[0] ? historia.slice(dele[0].em, dele[0].fim).replace(new RegExp('^' + JOGO + '[-–]', 'iu'), '') : null, temNome: !!nome, apelidos: nome && papel && umSo ? [papel, ...apelidos] : apelidos, // com nome dado, "the noob" também é ele, se não houver outro igual
    comoEscreveu: escritos.find((t) => /roblox|minecraft|blocky/iu.test(t)) ?? escritos.find((t) => /\s/.test(t)) ?? escritos[0] ?? null, descricao: papel ? descricaoDele2712(a.ideia ?? historia, papel) ?? descricaoDele2712(historia, papel) : null }
}
/** Outra pessoa na história: aí "he" pode ser dela. Sem o leitor não se sabe, e a dúvida conta como outra. */
function outraPessoa(historia: string, ele: { papel: Boneco2712 | null; nome: string | null }, apelidos: readonly Boneco2712[], vistas: Mencao[], leitor: Leitor2712): boolean {
  if (!leitor || (leitor.supporting ?? []).some((s) => s.kind === 'human')) return true
  if (vistas.some((v) => v.classe !== ele.papel && !apelidos.includes(v.classe) && !dizDele(historia, v, ele, false) && !E_ISTO.test(historia.slice(Math.max(0, v.em - 50), v.em)))) return true // "The player blocks the gate": outra palavra de boneco, sem prova de que é ele, conta como outra pessoa
  const naoEGente = new Set((leitor.supporting ?? []).flatMap((s) => `${s.name ?? ''} ${s.role ?? ''}`.toLowerCase().split(/[^\p{L}]+/u))) // "a tiny robot chef": o leitor já disse que é criatura
  return [...historia.matchAll(/(?<![\p{L}])(?:an?|the|another|his|her|un|una|el|la|um|uma|une|le|ein|eine|der|die|il)\s+((?:[\p{L}-]+\s+){0,2}[\p{L}-]+)/giu)].some((m) => !E_ISTO.test(historia.slice(Math.max(0, m.index - 40), m.index)) && m[1].split(/\s+/).some((w) => ehPalavraDeGente2612(w) && !classeDe(w) && !naoEGente.has(w.toLowerCase()) && !(/(?:s|men|women|people|children|family|crew|team)$/iu.test(w) && !/ss$/iu.test(w)))) // "the fishermen" são eles, nunca "he"
}
/** As palavras dela em volta da primeira menção: o que vem entre o artigo e o nome, e "do Roblox" depois dele. */
function comoEscreveu2712(historia: string, v: { em: number; fim: number }): string | null {
  const antes = /(?<![\p{L}])(?:an?|the|this|my|one|un|una|el|la|este|mi|um|uma|o|esse|este|meu|une|le|ce|mon|ein|eine|einen|der|dieser|mein|il|lo|un|questo|een|de)\s+((?:(?!(?:and|or|but|of|in|on|at|to|with|then|when|while|y|e|et|und|en|em|dans|im|in|mit|con|com|avec|de|и|в)\s)[\p{L}\p{N}-]+\s+){0,4})$/iu.exec(historia.slice(Math.max(0, v.em - 70), v.em))?.[1] ?? /((?:roblox|minecraft|blocky)[\s-]+(?:styled?[\s-]+)?)$/iu.exec(historia.slice(Math.max(0, v.em - 24), v.em))?.[1] ?? ''
  const depois = /^\s+(?:de|del|do|da|di|von|aus|van|z|из|from|in|en|no|w|в)\s+(?:the\s+)?(?:roblox|minecraft)\p{L}{0,2}(?![\p{L}])/iu.exec(historia.slice(v.fim))?.[0] ?? ''
  const t = limpa(antes + historia.slice(v.em, v.fim) + depois)
  return /["“”<>@{}]|https?:/iu.test(t) || t.length > 70 ? null : t
}
/** "A Roblox noob with a red cap finds…": o que ela disse da cara e da roupa dele, com o leitor de gente que a casa já tem. */
function descricaoDele2712(texto: unknown, papel: Boneco2712): string | null {
  if (typeof texto !== 'string') return null
  const dele = new RegExp('(?<![\\p{L}])(an?|the)\\s+((?:[\\p{L}-]+\\s+){0,3})' + escapa(papel) + '(?![\\p{L}-])', 'iu'), m = dele.exec(texto.slice(0, 4_000))
  if (!m) return null
  const dito = pessoaDoPedido(texto.slice(m.index, m.index + 700).replace(dele, 'a person'))
  return dito && /^an? person,\s/iu.test(dito) ? `${/^[aeiou]/iu.test(m[2] || papel) ? 'an' : 'a'} ${limpa(m[2] + papel)}, ${dito.replace(/^an? person,\s+/iu, '')}` : null
}

/** A ficha do boneco. Nunca diz pele, cabelo nem idade que a pessoa não escreveu. */
export const MESMO_BONECO_2712 = 'the same block figure in every shot'
export function fichaDoHeroi2712(h: Heroi2712, protagonista: boolean): FichaDePersonagem {
  const quem = h.descricao ? `${DO_PEDIDO_2612} ${h.descricao}` : h.comoEscreveu && h.comoEscreveu.toLowerCase() !== h.papel ? `exactly as the author wrote: "${h.comoEscreveu}"` : h.temNome && h.papel ? `the ${h.papel}` : null
  return { nome: h.nome, nucleo: h.noOriginal ?? h.papel ?? h.nome, tipo: 'criatura', canonica: [h.nome, quem].filter(Boolean).join(', ') + (quem ? '; ' : ', ') + MESMO_BONECO_2712, origem: 'autor', protagonista, genero: null }
}

/** O que a rota guarda do filme de blocos: o herói, e quem mais pode ser "he". */
export interface NoJogo2712 { heroi: Heroi2712 | null; /** a história, para saber de quem é o "he" de cada frase dela */ historia: string; /** há outra pessoa que "he" ou "she" possa ser */ outro: boolean; /** os outros seres da história, cada um com as palavras dele: "He roars" depois de "the dragon" é o dragão */ outros: string[][] }
/** O elenco do filme de blocos: a ficha que já existe fica e passa a atender pela palavra dele; sem ficha, entra a de texto. */
export function noJogoDeBlocos2712<F extends FichaDePersonagem>(a: { historia: string; ideia?: unknown; leitor?: Leitor2712; elenco: readonly F[] }): { jogo: NoJogo2712; elenco: F[]; ficha: FichaDePersonagem | null; onde: 'elenco' | 'texto' | 'nenhuma' } {
  const heroi = heroiDeBlocos2712({ historia: a.historia, ideia: a.ideia, leitor: a.leitor, nomeado: a.elenco.find((x) => x.protagonista && nomeDado(x.nome))?.nome ?? null })
  const jogo: NoJogo2712 = { heroi, historia: limpa(a.historia), outro: !heroi || outraPessoa(limpa(a.historia), { papel: heroi.papel, nome: heroi.temNome ? heroi.nome : null }, heroi.apelidos, mencoes(limpa(a.historia)), a.leitor), outros: outrosSeres(limpa(a.historia), a.leitor) }
  if (!heroi) return { jogo, elenco: [...a.elenco], ficha: null, onde: 'nenhuma' }
  const eEle = (x: F): boolean => (heroi.temNome ? x.nome.toLowerCase() === heroi.nome.toLowerCase() : [x.nucleo, x.nome].some((n) => new RegExp(ANTES + escapa(heroi.papel ?? '') + '$', 'iu').test(n)))
  if (!a.elenco.some(eEle)) return { jogo, elenco: [...a.elenco], ficha: fichaDoHeroi2712(heroi, a.elenco.length === 0), onde: 'texto' }
  return { jogo, elenco: a.elenco.map((x) => (heroi.papel && (!heroi.temNome || heroi.apelidos.includes(heroi.papel)) && eEle(x) ? { ...x, nucleo: heroi.papel } : x)), ficha: null, onde: 'elenco' }
}

// ── o texto das cenas ──
const LINHA = /^(\d+(?:\.\d+)?-\d+(?:\.\d+)?\s+s\s+\(shot\s+\d+[^)]*\):\s)([\s\S]*)$/u, SEM_GENTE = /\s*No people, no human figures and no faces anywhere in this shot\./gu
/** As frases da casa não são a cena: rótulos, fichas e avisos ao motor. Viram espaço, letra por letra, para a posição não mudar. ("Depict this exact action and setting: He tastes…" É a cena.) */
const DA_CASA = /(?:Identity|Visible(?:, seen from behind)?|(?:Named )?Characters? in this shot|Main subject of this shot|Main subject clearly visible in frame|(?<!action and )Setting|Place|Surroundings|Film visual medium|Opening shot|The same main character appears in this scene, consistent design):\s[^\n]*?\.(?=\s|$)|,?\s*(?:no other |same )?characters?\s+(?:act naturally|where present)[^.\n]*\.?|No other characters[^.\n]*\.?|Match returning designs[^.\n]*\./giu
const soACena = (t: string): string => t.replace(DA_CASA, (m) => ' '.repeat(m.length))
const ALGUM_BONECO = ANTES + '(?:' + BONECOS.map(([, um, varios]) => um + '|' + varios).join('|') + '|spielers|noob(?:a|em|ie|ów|i|owi)|gracz\\p{L}{1,4}|awatar\\p{L}{1,4}|postac\\p{L}{1,3}|oyuncu\\p{L}{1,6}|karakter\\p{L}{1,6}|avatar\\p{L}{1,5}|npcs?|villagers?|block(?:y)?\\s+(?:figures?|people|m[ae]n|boys?|girls?|kids?))' + FORA
const BONECOS_NA_CENA = new RegExp(ALGUM_BONECO, 'giu')
type ComNome = Pick<Heroi2712, 'nome' | 'temNome'> | null
/** Cada boneco que a cena cita, e por que ele não está nela (null = está). */
export const bonecosNaCena2712 = (cena: string, h: ComNome) => bonecosDaCena2712(cena, BONECOS_NA_CENA, h?.temNome ? h.nome : null)
const soQuemEsta = (cena: string, h: ComNome): string => soQuemEsta2712(cena, BONECOS_NA_CENA, h?.temNome ? h.nome : null)
/** "the avatar of the king", "the player behind the wall", "the character in the back": é outro. (O do cartaz e o "character design" a leitura da cena já tira.) */
const NAO_E_ELE = '(?![\\p{L}-]|\\s+(?:in\\s+the\\s+(?:first|second)|of|from|who|whose|named|called|next|across|behind|(?:on|in)\\s+(?:the|an?|his|her)\\s+(?:wall|left|right|back|front|distance|corner))(?![\\p{L}]))'
/** "He opens the door" no começo da cena é dele quando a história não tem mais ninguém que possa ser "he". Com um dragão nela, "He roars" fica como está; o ser que a própria frase cita não conta ("He runs from the dragon"). */
function eDoHeroi(frase: string, jogo: NoJogo2712): boolean {
  const ela = /^\s*she/iu.test(frase), diz = (re: RegExp): boolean => re.test(jogo.historia), dele = diz(/(?<![\p{L}])(?:he|him|his)(?![\p{L}])/iu), dela = diz(/(?<![\p{L}])(?:she|her|hers)(?![\p{L}])/iu)
  if (ela ? dele && !dela : dela && !dele) return false // a história só diz "he": este "she" é de outra pessoa
  return jogo.outros.every((ws) => ws.some((w) => new RegExp(ANTES + escapa(w) + FORA, 'iu').test(frase)))
}
/** Uma cena com o nome dele, e só o dele. */
function cenaDoHeroi(cena: string, h: Heroi2712, jogo: NoJogo2712): string {
  let t = cena
  const nomeSo = h.nome.replace(/^the\s+/u, ''), palavra = (s: string) => (s === 'player' ? 'player(?:[- ]character)?' : escapa(s).replace(/ /g, '[- ]')), leitura = (s: string) => bonecosNaCena2712(soACena(s), h)
  // "A player attacks the noob", "The player looks at the avatar": duas palavras dele na mesma cena são duas pessoas. "Zip the noob" é uma só
  const aqui = leitura(t).filter((b) => !b.porque).map((b) => { const e = t.slice(b.em, b.ate); return { ...b, qual: e.toLowerCase() === nomeSo.toLowerCase() ? h.papel ?? 'nome' : classeDe(e) } }).filter((b) => b.qual && (b.qual === h.papel || b.qual === 'nome' || h.apelidos.includes(b.qual as Boneco2712)))
  const dois = aqui.some((x, i) => { const y = aqui[i + 1]; return !!y && (y.qual !== x.qual || (h.temNome && t.slice(x.em, x.ate).toLowerCase() !== t.slice(y.em, y.ate).toLowerCase())) && !/^\s*,?\s*(?:(?:the|an?)\s+)?$/iu.test(t.slice(x.ate, y.em)) })
  if (!dois) for (const a of h.apelidos) {
    const naoEEle = (s: string) => new Set(leitura(s).filter((b) => /^(?:imagem|nome colado|escrito|comparado|lenda)$/u.test(b.porque ?? '')).map((b) => b.em)), fora = naoEEle(t), soSeEsta = (m: string, em: number, novo: string): string => (fora.has(em + m.toLowerCase().search(new RegExp(palavra(a) + '$', 'iu'))) ? m : novo) // "the character on the poster" fica
    // "The clumsy player lifts…": o adjetivo fica; com nome próprio, saem o artigo e o adjetivo
    t = t.replace(new RegExp('(?<![\\p{L}])(the|this)\\s+((?:(?!(?:other|second|third|next|last|rival|enemy|same|main|title)\\s)[\\p{Ll}-]+\\s+){0,2})' + palavra(a) + NAO_E_ELE, 'giu'), (m: string, o: string, adj: string, em: number) => soSeEsta(m, em, h.temNome ? h.nome : `${o} ${adj}${nomeSo}`))
    // "A Roblox player stands…": só onde a frase começa, que é onde a cena apresenta quem está nela
    const fora2 = naoEEle(t)
    if (!h.temNome) t = t.replace(new RegExp('(^|[.!?:]\\s+)(an?|one)\\s+((?:[\\p{L}-]+\\s+){0,3}?)' + palavra(a) + NAO_E_ELE, 'giu'), (m: string, ini: string, um: string, adj: string, em: number) => (fora2.has(em + m.toLowerCase().search(new RegExp(palavra(a) + '$', 'iu'))) ? m : ini + (/^one$/iu.test(um) ? um : um[0] + (/^[aeiou]/iu.test(adj || nomeSo) ? 'n' : '')) + ' ' + adj + nomeSo))
  }
  if (h.apelidos.length && !dois) t = t.replace(new RegExp(ANTES + '(' + palavra(nomeSo) + ')(?:\\s+(?:' + [nomeSo, ...h.apelidos].map(palavra).join('|') + '))+' + FORA, 'giu'), '$1') // "the player character"
  const visto = soQuemEsta(soACena(t), h), cita = (s: string, quem: readonly string[]): boolean => quem.length > 0 && new RegExp(ANTES + '(?:' + quem.map(palavra).join('|') + ')' + FORA, 'iu').test(s)
  if (h.temNome ? new RegExp(ANTES + escapa(h.nome) + FORA, 'u').test(visto) || cita(visto, h.apelidos) : cita(visto, [nomeSo])) return t
  const comFicha = (): string => t.replace(/(?=\s+(?:no readable text|any writing on it|Mouth closed|9:16|16:9))|$/u, ` Identity: ${h.nome}.`) // a ficha dele entra inteira no passo final
  if (mencoes(visto).some((v) => visto.slice(v.em, v.fim).toLowerCase() !== v.classe && (v.classe === h.papel || h.apelidos.includes(v.classe)))) return comFicha() // a cena na língua da pessoa: "O personagem bate na parede"
  if (jogo.outro) return t
  // o pronome só vira o nome dele quando abre a cena e ninguém foi citado antes nela, nem ele: no meio da frase, ou depois de "the noob is gone", fica como está
  const antes = soACena(t), p = /(?:^\s*|[.!?:]\s+)(He|She)(?=\s+\p{Ll})/u.exec(antes)
  if (!p) return t
  const em = p.index + p[0].length - p[1].length, dantes = antes.slice(0, em)
  if (cita(dantes, [nomeSo]) || JOGO_2712.seres(dantes).length || !eDoHeroi(antes.slice(em).split(/[.!?\n]/u)[0], jogo)) return t
  return t.slice(0, em) + (h.temNome ? h.nome : 'The ' + nomeSo) + t.slice(em + p[1].length)
}
/** Vai na ficha, para o passo final: a cena só com quem está nela. Fora de blocos nenhuma ficha a leva, e o passo final lê a cena inteira, como sempre. */
export const leituraDaCena2712 = (jogo: NoJogo2712): ((cena: string) => string) => (cena) => soQuemEsta(cena, jogo.heroi)
/** O pedido ao motor, ou o texto de uma foto, com o herói no lugar. Só mexe nas linhas de cena; o cabeçalho passa letra por letra. */
export function comHeroiDeBlocos2712(texto: string, jogo: NoJogo2712): string {
  const umaCena = (c: string): string => { const t = jogo.heroi ? cenaDoHeroi(c, jogo.heroi, jogo) : c; return bonecosNaCena2712(soACena(t), jogo.heroi).some((b) => !b.porque) || (!!jogo.heroi && t.includes(` Identity: ${jogo.heroi.nome}.`)) ? t.replace(SEM_GENTE, '') : t }
  const linhas = texto.split('\n')
  if (!linhas.some((l) => LINHA.test(l))) return umaCena(texto) // a foto de uma cena
  return linhas.map((l) => { const m = LINHA.exec(l); return m ? m[1] + umaCena(m[2]) : l }).join('\n')
}

// ── o formato ──
/** Em pedido de blocos o avatar é o boneco: a decisão é a do mesmo texto com "character" no lugar. Quem pede alguém falando para a câmera continua com apresentador. */
export const semAvatarDeBlocos2712 = (t: string): string => t.replace(/(?<![\p{L}])avatar(?:e?s)?(?![\p{L}])/giu, (m) => (/s$/iu.test(m) ? 'characters' : 'character'))
/** A decisão de sempre, com o avatar lido como boneco. E a história de blocos com herói não é documentário sem rosto. Nunca tira um apresentador pedido com outras palavras. */
export function formatoDeBlocos2712(atual: DecisaoFormato, a: { roteiro: string; ideia: string | null; faceless: boolean; pessoa: string | null; /** a ideia também pode pedir alguém falando */ falaNaIdeia: boolean; historia: string }): DecisaoFormato {
  let f = atual
  if (f.modo === 'presenter') { f = formatoComPessoaDoPedido(decidirFormato(semAvatarDeBlocos2712(a.roteiro), a.faceless), a.pessoa); if (a.falaNaIdeia && a.ideia) f = formatoComFalaDaIdeia(f, semAvatarDeBlocos2712(a.ideia), a.faceless) }
  return !a.faceless && f.modo === 'documentary_faceless' && heroiDeBlocos2712({ historia: a.historia }) ? { ...f, modo: 'character_story', motivo: 'o pedido se passa num jogo de blocos e tem um herói' } : f
}
