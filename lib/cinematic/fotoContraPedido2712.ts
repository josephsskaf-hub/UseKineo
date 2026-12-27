// FOTO-CONTRA-PEDIDO-2712 — a foto barata de cada cena é o ensaio do filme: muita coisa que sai errada nele já estava errada nela. O conferente das fotos compara a foto com o NOSSO texto; aqui a conta é com o que a
// pessoa pediu e com o que a voz diz naquela hora. O modelo olha, compara e copia as palavras; quem decide é o código.
//
// Foto errada com texto certo não conta: o motor lê o texto, e quem pintou a foto foi outro. A exceção é a foto de abertura, quando ela vai ao motor.
// Os mesmos dois leitores baratos do conferente das fotos, com o mesmo desempate, numa pergunta só para o filme inteiro: assim eles comparam uma cena com a outra ("dez anos mais velho").
// Quem usa: a sonda (app/api/admin/sonda-conferente, `fotos: true`) e a rota do filme, que manda reescrever a cena reprovada (lib/cinematic/cenaReescrita2712.ts).
import { citacaoNoTexto } from '@/lib/juizDoPlano'
import { DESEMPATE_2712, DOIS_LEITORES_2712 } from '@/lib/cinematic/olhoDoConferente2712'
import { LEITORES_2712, olharPelaFal2712, type Leitor2712, type Olhada2712 } from '@/lib/cinematic/olhoDaFal2712'

export const FOTO_CONTRA_PEDIDO_2712_VERSAO = 'foto_contra_pedido_2712_v1'
export interface CenaVista2712 { /** o que a voz diz */ fala: string; /** o que vai ao motor: um texto por plano (a cena que juntou duas partes tem dois) */ textos: readonly string[]; foto: string }
/** abre = a foto da primeira cena vai ao motor, como o primeiro quadro do filme. */
export interface FilmeVisto2712 { tipo: 'ideia' | 'roteiro'; pedido: string; cenas: readonly CenaVista2712[]; abre: boolean }
export type Errado2712 = 'assunto' | 'quem' | 'versao' | 'objeto' | 'estilo'
const ERRADO: Readonly<Record<string, Errado2712>> = { subject: 'assunto', who: 'quem', version: 'versao', object: 'objeto', look: 'estilo' }
export type Onde2712 = 'foto' | 'texto' | 'os_dois'
const ONDE: Readonly<Record<string, Onde2712>> = { picture: 'foto', text: 'texto', both: 'os_dois' }
/** citou = as palavras que o leitor copiou estão mesmo no pedido ou na fala. onde null = ele não disse onde está o erro, ou se contradisse: a pista fica guardada, e a cena fica em dúvida. palavras = as que ele copiou: vão ao escritor da cena, e nunca à resposta da sonda nem a um evento. */
export interface Apontada2712 { cena: number; errado: Errado2712; citou: boolean; onde: Onde2712 | null; palavras: string }

export const SISTEMA_DA_FOTO_2712 = 'You are the last check of a very short film before it is filmed. A person asked for it (REQUEST). The film has a few SHOTS. For each shot you get its LINE (what the voice says while the shot is on the screen, in any language), its TEXT (what the film crew will be told to film) and a PICTURE '
  + '(a quick sketch that a painter made from the same idea; the crew never sees it, unless it says that it opens the film).\n'
  + 'Look at each shot with the eyes of the person who asked. Would they say "this is not what I asked for"? Only something BIG counts:\n'
  + '"subject" = the shot is about another thing: the LINE names a thing, a place or an event that can be seen, and the shot shows a different one in its place.\n'
  + '"who" = the main person, animal or character is another kind of being, or is not there although the LINE is about them.\n'
  + '"version" = the LINE says that somebody is now much older, younger, bigger, or that there are two of the same person, and the shot shows them as before.\n'
  + '"object" = the one object that the story is about is another object, or is made of something else, such as a bird with feathers where a bird of folded paper was asked.\n'
  + '"look" = the REQUEST asks for a look (a drawing, stick figures, blocks, 3D animation, real life) and the shot has another one.\n'
  + 'Everything else is fine and is "": a missing detail, another pose, angle, light, colour, size or clothes, another person in the background, a poor painting, an empty place where the story happens, a close-up of one thing, a picture for a feeling or an idea that nobody could film. '
  + 'A LINE often tells more than one shot can show: when the shot shows ONE of the things of its LINE, it is fine. Captions, sound, voice, length, format and written words are not your business. When you are not sure, it is fine.\n'
  + 'Reply ONLY with JSON: {"shots":[one entry for each shot, in order, with exactly these fields: {"shot": <its number>, "asks": "<what a viewer must see, max 8 words>", "shows": "<what the PICTURE shows, max 8 words>", "wrong": "" | "subject" | "who" | "version" | "object" | "look", '
  + '"words": "<when wrong: the exact words, copied from the REQUEST or from the LINE in their own language, that the shot goes against, 1 to 10 words; otherwise \\"\\">", "where": "" | "picture" | "text" | "both"}]}. '
  + '"where" is only for a wrong shot: "picture" = the TEXT says the right thing and only the PICTURE is wrong; "text" = the TEXT is wrong or leaves it out; "both" = both are wrong.'

const PEDIDO_MAX = 1_900, FALA_MAX = 320, TEXTO_MAX = 760, CENAS_MAX = 6
const limpa = (t: unknown): string => String(t ?? '').replace(/\s+/g, ' ').trim()
/** O texto de cada plano sem a cauda da casa: "no readable text… Mouth closed…" e as frases de continuidade não dizem o que se vê. */
const oQueSeVe = (textos: readonly string[]): string => textos.map((t) => limpa(t).replace(/,?\s*no readable text\b.*$/iu, '')).filter(Boolean).join(' Then: ').slice(0, TEXTO_MAX)
export function textoDoFilme2712(e: FilmeVisto2712): string {
  return `REQUEST${e.tipo === 'roteiro' ? ' (the person wrote the whole script)' : ''}: ${limpa(e.pedido).slice(0, PEDIDO_MAX)}\n\n`
    + e.cenas.slice(0, CENAS_MAX).map((c, i) => `SHOT ${i + 1}\nLINE: ${limpa(c.fala).slice(0, FALA_MAX) || '(none)'}\nTEXT: ${oQueSeVe(c.textos) || '(none)'}\nIts sketch is PICTURE ${i + 1}.${i === 0 && e.abre ? ' This picture opens the film: the crew starts from it.' : ''}`).join('\n\n')
}

/** As cenas da resposta, uma por uma: dentro de "shots", numa lista solta, entre crases, ou numa resposta cortada no fim. Cada cena é um objeto simples. */
const cenasDaResposta = (cru: string): unknown[] => (cru.match(/\{[^{}]*\}/gu) ?? []).flatMap((x) => { try { return [JSON.parse(x) as unknown] } catch { return [] } })
/** O número da cena: 1, ou "1". `true`, [1] e "1.5" não são. */
const numeroDe = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' && /^\d{1,2}$/.test(v.trim()) ? Number(v) : NaN)
/** O que ele decidiu desta cena: um dos cinco erros, ou '' = está boa, dito com todas as letras. undefined = não decidiu: faltou o campo, ou é outra palavra. */
function decisaoDe(q: Record<string, unknown>): Errado2712 | '' | undefined {
  if (q.wrong === null || q.wrong === false) return ''
  const t = typeof q.wrong === 'string' ? limpa(q.wrong).toLowerCase() : '?'
  return /^(?:none|no|nothing|fine|ok)?$/u.test(t) ? '' : Object.prototype.hasOwnProperty.call(ERRADO, t) ? ERRADO[t] : undefined
}
/** O que o leitor apontou, com a cópia conferida, e de quantas cenas ele falou. Só conta a cena com a decisão escrita. A mesma cena com duas decisões diferentes não está decidida. null = nenhuma cena decidida.
 *  O erro tem de dizer onde está, porque foto errada com texto certo não conta: sem o lugar, ou com dois lugares, a cena fica em dúvida, em qualquer ordem. */
export function lerFotos2712(cru: string, e: FilmeVisto2712): { apontou: Apontada2712[]; lidas: number } | null {
  const vistas = new Map<number, { errado: Errado2712 | ''; onde: Onde2712 | null; decidida: boolean; apontada: Apontada2712 | null }>(), n = Math.min(e.cenas.length, CENAS_MAX)
  for (const x of cenasDaResposta(cru)) {
    const q = x && typeof x === 'object' ? x as Record<string, unknown> : {}, cena = numeroDe(q.shot), errado = decisaoDe(q)
    if (!Number.isInteger(cena) || cena < 1 || cena > n || errado === undefined) continue
    const lugar = limpa(q.where).toLowerCase(), onde = errado && Object.prototype.hasOwnProperty.call(ONDE, lugar) ? ONDE[lugar] : null, palavras = limpa(q.words)
    const nova = errado ? { cena, errado, citou: palavras.length >= 2 && citacaoNoTexto(palavras, `${e.pedido} ${e.cenas[cena - 1].fala}`), onde, palavras: palavras.slice(0, 160) } : null, ja = vistas.get(cena)
    if (!ja) { vistas.set(cena, { errado, onde, decidida: !errado || onde !== null, apontada: nova }); continue }
    // a segunda resposta sobre a mesma cena tem de dizer o mesmo, no erro e no lugar
    if (ja.errado !== errado || ja.onde !== onde) { const pista = ja.apontada ?? nova; ja.decidida = false; ja.apontada = pista && { ...pista, onde: null } }
  }
  const todas = [...vistas.values()]
  return todas.length ? { apontou: todas.flatMap((v) => v.apontada ?? []).sort((a, b) => a.cena - b.cena), lidas: todas.filter((v) => v.decidida).length } : null
}
/** A cena está errada mesmo: a cópia existe, e o erro chega ao motor. */
export const contaErro2712 = (a: Apontada2712, abre: boolean): boolean => a.citou && a.onde !== null && (a.onde !== 'foto' || (abre && a.cena === 1))

/** 'incompleta' = um leitor não falou de todas as cenas: o que ele calou não é aprovação. 'desempate_mudo' = os dois discordam e o terceiro não respondeu sobre a cena em disputa. 'em_disputa' = os dois discordam, e ninguém esperou pelo terceiro. */
export type Como2712 = 'concordam' | 'desempate' | 'desempate_mudo' | 'em_disputa' | 'incompleta' | 'um_so' | 'nenhum'
export interface OlharDoFilme2712 { leitor: Leitor2712; apontou: Apontada2712[] | null; /** de quantas cenas ele falou */ lidas: number; ms: number; usd: number; erro: string | null }
/** reprovadas = as cenas que dois leitores apontam; null = não dá para dizer: não conta como filme bom, e no filme nada muda. duvida = as cenas em disputa que ninguém desempatou. As pistas ficam em `olhares`. */
export interface VereditoDasFotos2712 { reprovadas: number[] | null; duvida: number[]; como: Como2712; olhares: OlharDoFilme2712[]; usd: number; ms: number }
/** pega = reserva o máximo de uma pergunta (false = não cabe); acerta = troca a reserva pelo que ela custou (null = ninguém disse quanto: fica o máximo). */
export interface Verba2712 { pega: (maximo: number) => boolean; acerta: (maximo: number, real: number | null) => void }
export interface Deps2712 { fetchImpl?: typeof fetch; chave?: string; agora?: () => number; prazoMs?: number; sistema?: string; detalhe?: 'low' | 'high'; verba?: Verba2712 }
/** Quem desempata pensa antes de responder, e o pensamento conta. */
const tokensDe = (leitor: Leitor2712): number => (leitor === DESEMPATE_2712 ? 1_400 : 800)
/** Nenhum token tem menos de um byte: os bytes do texto são um teto em qualquer alfabeto (fora do latim, dois ou três por letra). */
const bytes = (t: string): number => { let n = 0; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); n += c < 0x80 ? 1 : c < 0x800 ? 2 : 3 } return n }
/** O mais caro que esta pergunta pode sair: o texto dela, byte a byte, as fotos no maior número de tokens de cada tamanho, e a resposta inteira. */
export const custoMaximoDaPergunta2712 = (leitor: Leitor2712, o: { sistema: string; pergunta: string; fotos: number; detalhe: 'low' | 'high' }): number =>
  (bytes(o.sistema) + bytes(o.pergunta) + 200 + o.fotos * (o.detalhe === 'high' ? 1_700 : 1_200)) * LEITORES_2712[leitor].entrada + tokensDe(leitor) * LEITORES_2712[leitor].saida

/** quando = o terceiro olha 'depois', só se os dois discordam; 'junto', ao mesmo tempo; ou 'nunca'. aosDois = recebe o que os dois já decidem, com a cena em disputa em dúvida, antes de o terceiro responder. */
async function conferir(e: FilmeVisto2712, d: Deps2712, quando: 'depois' | 'junto' | 'nunca', aosDois: (v: VereditoDasFotos2712) => void = () => undefined): Promise<VereditoDasFotos2712> {
  const agora = d.agora ?? Date.now, t0 = agora(), texto = textoDoFilme2712(e), fotos = e.cenas.slice(0, CENAS_MAX).map((c) => c.foto), sistema = d.sistema ?? SISTEMA_DA_FOTO_2712, detalhe = d.detalhe ?? 'low'
  const umaVez = async (leitor: Leitor2712, pergunta: string): Promise<OlharDoFilme2712> => {
    const maximo = custoMaximoDaPergunta2712(leitor, { sistema, pergunta, fotos: fotos.length, detalhe }), nada = { leitor, apontou: null, lidas: 0, ms: 0, usd: 0 }
    if (d.verba && !d.verba.pega(maximo)) return { ...nada, erro: 'sem_verba' }
    const r: Olhada2712 = await olharPelaFal2712({ leitor, sistema, texto: pergunta, imagem: fotos[0], referencias: fotos.slice(1), detalhe, pensa: LEITORES_2712[leitor].pensa, maxTokens: tokensDe(leitor) }, { fetchImpl: d.fetchImpl, chave: d.chave, agora, timeoutMs: d.prazoMs ?? 9_000 })
    d.verba?.acerta(maximo, r.usd > 0 ? r.usd : null)
    const lido = r.conteudo === null ? null : lerFotos2712(r.conteudo, e)
    return { leitor, apontou: lido?.apontou ?? null, lidas: lido?.lidas ?? 0, ms: Math.round(r.ms), usd: r.usd, erro: lido ? null : r.conteudo !== null ? 'fora_do_formato' : (r.erro ?? 'sem_resposta').split(':')[0].slice(0, 24) }
  }
  const inteira = (o: OlharDoFilme2712): boolean => o.apontou !== null && o.lidas === fotos.length
  /** Quem não falou de todas as cenas é perguntado mais uma vez, e só ele. Vale a resposta mais completa. */
  const olhar = async (leitor: Leitor2712): Promise<OlharDoFilme2712> => {
    const a = await umaVez(leitor, texto)
    if (inteira(a) || a.erro === 'sem_verba') return a
    const b = await umaVez(leitor, `${texto}\n\nWrite one entry for EACH of the ${fotos.length} shots, once, and always fill in its field "wrong"; when it is wrong, also "where".`), melhor = b.lidas > a.lidas ? b : a
    return { ...melhor, erro: b.erro === 'sem_verba' ? 'sem_verba' : melhor.erro, ms: a.ms + b.ms, usd: a.usd + b.usd }
  }
  const pronto = (reprovadas: number[] | null, como: Como2712, olhares: OlharDoFilme2712[], duvida: number[] = []): VereditoDasFotos2712 => ({ reprovadas, duvida, como, olhares, usd: olhares.reduce((s, o) => s + o.usd, 0), ms: Math.round(agora() - t0) })
  if (!fotos.length || fotos.some((f) => !f)) return pronto(null, 'nenhum', [])
  try {
    const terceiro = quando === 'junto' ? olhar(DESEMPATE_2712) : null
    terceiro?.catch(() => null)
    const dois = await Promise.all(DOIS_LEITORES_2712.map(olhar)), valem = (o: OlharDoFilme2712): number[] => (o.apontou ?? []).filter((x) => contaErro2712(x, e.abre)).map((x) => x.cena)
    if (dois.some((o) => !o.apontou)) return pronto(null, dois.some((o) => o.apontou) ? 'um_so' : 'nenhum', dois)
    if (!dois.every(inteira)) return pronto(null, 'incompleta', dois)
    const [a, b] = dois.map(valem), juntas = a.filter((c) => b.includes(c)), soUm = [...new Set([...a, ...b])].filter((c) => !juntas.includes(c))
    if (!soUm.length) return pronto(juntas, 'concordam', dois)
    const aDois = pronto(juntas, 'em_disputa', dois, soUm.sort((x, y) => x - y))
    if (quando === 'nunca') return aDois
    aosDois(aDois)
    const c = await (terceiro ?? olhar(DESEMPATE_2712))
    // o terceiro também tem de falar de todas; calado, a cena em disputa fica em dúvida, e o filme só está decidido se os dois já concordavam em outra
    if (!inteira(c)) return pronto(juntas.length ? juntas : null, 'desempate_mudo', [...dois, c], soUm.sort((x, y) => x - y))
    return pronto([...juntas, ...valem(c).filter((x) => soUm.includes(x))].sort((x, y) => x - y), 'desempate', [...dois, c])
  } catch { return pronto(null, 'nenhum', []) }
}
/** Quais cenas a pessoa diria que não pediu, com os dois leitores rápidos e o terceiro só para desempatar. Nunca lança. */
export const conferirFotos2712 = (e: FilmeVisto2712, d: Deps2712 = {}): Promise<VereditoDasFotos2712> => conferir(e, d, 'depois')
/** O mesmo, sem desempate: a cena em disputa fica em dúvida. */
export const conferirADois2712 = (e: FilmeVisto2712, d: Deps2712 = {}): Promise<VereditoDasFotos2712> => conferir(e, d, 'nunca')
/** O filme que está para sair: os três olham ao mesmo tempo. `dois` = o que os rápidos decidem (uns 3 s). `tres` = com o voto do terceiro, que leva uns 9: só vale para quem já ia esperar por outra coisa. */
export function olharFotos2712(e: FilmeVisto2712, d: Deps2712 = {}): { dois: Promise<VereditoDasFotos2712>; tres: Promise<VereditoDasFotos2712> } {
  let entrega: (v: VereditoDasFotos2712) => void = () => undefined
  const dois = new Promise<VereditoDasFotos2712>((ok) => { entrega = ok }), tres = conferir(e, d, 'junto', entrega)
  void tres.then(entrega)
  return { dois, tres }
}
