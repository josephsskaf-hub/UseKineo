// KINEO-OUTROS-NOMES-2612 — a história chama o protagonista por outro nome ("Dieser Spieler war der größte Noob… Der Noob zieht eine Krone hervor") e a última cena saía com outra pessoa. As regras em
// inglês (elencoDaIdeia2612) não leem alemão, espanhol, japonês nem árabe: 30% dos filmes. Aqui quem lê é o leitor do elenco, na MESMA chamada: ele copia o nome, a frase que prova e QUEM a frase diz que é.
// O código confere sem lista de apelidos por língua: a prova tem de estar no texto, o nome tem de estar na prova, e "quem" tem de ser o protagonista e mais ninguém ("o pai do menino" não é "o menino").
// Qualquer dúvida = não une: a cena fica como estava. 'off' = a pergunta de antes, byte a byte.
export type ModoOutrosNomes2612 = 'off' | 'public'
export const OUTROS_NOMES_2612: ModoOutrosNomes2612 = 'off'
export const OUTROS_NOMES_2612_VERSAO = 'outros_nomes_2612_v1'

export const REGRA_OUTROS_NOMES_2612 = '13. protagonist_other_names: the OTHER words the script uses to call the SAME protagonist: a nickname, an insult, a title or a role ("coward", "champion", "der Noob"). At most 3. Only when one sentence of the script SAYS that the protagonist IS that ("This knight was the biggest coward of all time"). For each one: "text": the noun as the script writes it, copied, never translated, without article; "english": the same noun in plain English, lowercase, without article; "proof": that sentence, copied exactly from the script; "who": the words of that sentence that name WHO is that, copied exactly, whole, without article or "this" ("knight"; in "The boy\'s father was the champion" it is "boy\'s father", so it is not the boy). Leave it out when the sentence is about somebody else (a relative, a rival, a friend, another person called by the same word), when it says the protagonist is NOT that ("was never a hero"), when it is a question, a dream or a lie, when "who" is only a pronoun, and when the word fits anybody (girl, boy, man, woman, kid, person). If you are not sure, leave it out: [] is a good answer.'
export const FORMA_OUTROS_NOMES_2612 = ',"protagonist_other_names":[{"text":string,"english":string,"proof":string,"who":string}]'

export interface OutroNome2612 { texto: string; ingles: string; prova: string }
export type RecusaDoNome2612 = 'formato' | 'fora_do_texto' | 'prova_fora_do_texto' | 'prova_sem_o_nome' | 'outro_dono' | 'negado' | 'so_na_mesma_frase' | 'serve_para_qualquer_um' | 'e_de_outro' | 'ja_e_o_papel'
type Pessoa = { name: string | null; role: string | null; role_text: string | null; species?: string | null; species_text?: string | null }

const norm = (s: unknown) => String(s ?? '').normalize('NFC').replace(/[\u064B-\u065F\u0640]/g, '').replace(/[“”„«»"「」『』]/g, '"').replace(/[‘’`´]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase()
/** Artigos e "este": palavras fechadas, só para comparar "este cavaleiro" com "cavaleiro". Uma língua que falta aqui não une ninguém. */
const DETERMINANTE = /^(?:the|this|that|an?|der|die|das|den|dem|des|dieser|diese|dieses|diesen|diesem|ein|eine|einen|einem|el|la|los|las|este|esta|ese|esa|un|una|o|a|os|as|esse|essa|aquele|aquela|um|uma|le|les|ce|cet|cette|une|il|lo|gli|questo|questa|uno|этот|эта|тот|та|bu|şu|o|ten|ta|to|هذا|هذه|ذلك|تلك|זה|הזה|यह|यह|वह|এই)\s+/u
const escapa = (s: string) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&')
const semDeterminante = (s: string) => { let t = norm(s).replace(/^["']+|["'.,!?;:。、！？]+$/gu, ''); for (let i = 0; i < 2; i++) t = t.replace(DETERMINANTE, ''); return t.replace(/^(?:l'|d')/u, '').replace(/^(?:この|その|あの|ある)/u, '').replace(/^ال(?=\p{L}{2,}$)/u, '').trim() }
/** "Quem" é o protagonista, inteiro: o nome, uma parte do nome, ou o papel. Nada a mais: "padre del niño" não é "niño". */
function eODono(quem: string, p: Pessoa, outros: readonly Pessoa[]): boolean {
  const q = semDeterminante(quem)
  if (q.length < 2) return false
  const nome = norm(p.name), doNome = nome ? [nome, ...nome.split(' ').filter((w) => w.length >= 3)] : [], papel = semDeterminante(p.role_text ?? ''), especie = semDeterminante(p.species_text ?? '')
  const bate = doNome.includes(q) || (!!papel && (papel === q || papel.endsWith(' ' + q))) || (!!especie && especie === q)
  return bate && !outros.some((o) => [norm(o.name), ...norm(o.name).split(' '), semDeterminante(o.role_text ?? ''), semDeterminante(o.species_text ?? '')].some((x) => !!x && x === q))
}
/** "der Vater des Jungen", "少年の父", "the boy's father": o protagonista está ali só como dono de outra pessoa. */
function soComoDono(prova: string, quem: string): boolean {
  // em QUALQUER menção: "Ana era forte e o pai de Ana virou o campeão" também é do pai
  for (let i = prova.indexOf(quem); i >= 0; i = prova.indexOf(quem, i + quem.length)) {
    const antes = prova.slice(0, i), depois = prova.slice(i + quem.length)
    if (/^(?:['’]s?(?![\p{L}])|s['’]|の)/u.test(depois) || /(?<![\p{L}])(?:of|del|de|do|da|dos|das|des|du|von|vom|di|della|dello|van)\s+(?:(?:the|this|la|el|le|a|o|dem|der)\s+)?$/u.test(antes)) return true
  }
  return false
}
/** Estar na mesma frase não prova nada ("The boy met the champion"): a frase tem de dizer que ele É aquilo. Palavras fechadas de cada língua, como os artigos; língua que falta não une ninguém. */
const E_AQUILO = "(?:is|was|became|becomes|ist|war|wurde|wird|es|era|fue|é|foi|virou|est|était|fut|devient|è|fu|был|была|стал|стала|является|jest|był|była|هو|هي|كان|كانت|أصبح|[—–-])", ENTRE = "(?:(?!(?:because|since|so|if|though|although|until|e|y|et|und|i|и|و|weil|dass|ob|porque|pois|se|si|parce|puisque|perché|потому|если|لأن|when|who|that|which|where|while|with|near|like|than|against|behind|beside|after|before|by|from|to|and|but|als|wenn|wie|bei|mit|neben|gegen|que|quando|cuando|com|con|como|perto|contra|avec|comme|près|quand|когда|который|с|со|как|рядом|против|مع|مثل|عندما|الذي)\\s)[\\p{L}\\p{N}'’-]+\\s+){0,5}?"
function dizQueEle(prova: string, quem: string, nome: string): boolean {
  const n = semDeterminante(nome), u = n.split(' ').pop() ?? '', q = escapa(quem), alvo = '[^\\s.,;:!?]{0,2}' + escapa(u.length >= 5 ? u.slice(0, u.length - 1) : u)
  if (/[\u3040-\u30ff\u4e00-\u9fff]/u.test(prova)) return new RegExp(q + '(?:は|が)[^。、！？]{0,20}?' + escapa(n) + '(?:だった|だ|です|でした|である|であった|になった)(?=$|[。、！？\\s])', 'u').test(prova + '。') // 騎士は史上最大の臆病者だった
  return new RegExp('(?<![\\p{L}])' + q + '\\s+(?:' + E_AQUILO + ')\\s+' + ENTRE + alvo, 'u').test(prova) || new RegExp('(?<![\\p{L}])(?:كان|كانت|أصبح|ليس|هو|هي)\\s+(?:(?:هذا|هذه|ذلك|تلك)\\s+)?' + q + '\\s+' + ENTRE + alvo, 'u').test(prova)
}
const NEGACAO = /(?<![\p{L}])(?:not|never|no|isn't|wasn't|nicht|nie|niemals|kein|keine|keinen|nem|não|nunca|jamais|jamás|ni|pas|non|mai|не|никогда|nigdy|nie|değil|hiç|ليس|ليست|لم|לא|नहीं)(?![\p{L}])|ではな|じゃな|ませんでした|なかった|不是|从未/iu
const QUALQUER_UM = /^(?:girl|boy|man|woman|kid|child|guy|lady|gentleman|lad|fellow|person|teenager|teen|baby|toddler|someone|somebody|people|human|being|one|friend|brother|sister|father|mother|son|daughter|husband|wife|parent|character|protagonist)$/u
/** O nome aparece na prova? Inteiro, ou com o final mudado pela língua ("Noob" / "Noobs", "трус" / "трусом"). */
const naProva = (prova: string, nome: string): boolean => { const n = semDeterminante(nome), u = n.split(' ').pop() ?? '', raiz = u.length >= 5 ? u.slice(0, u.length - 1) : u; return prova.includes(n) || (raiz.length >= 3 && prova.includes(raiz)) }

/** O que o modelo respondeu, conferido contra o texto. Nunca lança. */
export function lerOutrosNomes2612(bruto: unknown, protagonista: Pessoa | null, coadjuvantes: readonly Pessoa[], textoOriginal: string): { nomes: OutroNome2612[]; recusas: Array<{ texto: string; motivo: RecusaDoNome2612 }> } {
  const r = { nomes: [] as OutroNome2612[], recusas: [] as Array<{ texto: string; motivo: RecusaDoNome2612 }> }
  if (!protagonista || !Array.isArray(bruto)) return r
  const texto = norm(textoOriginal)
  for (const x of bruto.slice(0, 3)) {
    const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>, bruta = String(o.text ?? '').trim().slice(0, 60), nome = norm(o.text), ingles = norm(o.english).replace(/^(?:the|an?|this)\s+/u, '').replace(/[^\p{L}\s-]/gu, '').trim(), prova = norm(o.proof).replace(/^["']+|["']+$/gu, ''), quem = norm(o.who)
    const recusa = (motivo: RecusaDoNome2612) => { r.recusas.push({ texto: bruta, motivo }) }
    if (nome.length < 2 || nome.length > 40 || !/^[a-z][a-z\s-]{1,30}$/u.test(ingles) || ingles.split(' ').length > 3 || !quem) { recusa('formato'); continue }
    if (!texto.includes(semDeterminante(nome))) { recusa('fora_do_texto'); continue }
    if (prova.length < 6 || prova.length > 240 || !texto.includes(prova)) { recusa('prova_fora_do_texto'); continue }
    if (!naProva(prova, nome)) { recusa('prova_sem_o_nome'); continue }
    if (!prova.includes(quem) || !eODono(quem, protagonista, coadjuvantes) || soComoDono(prova, quem)) { recusa('outro_dono'); continue }
    if (NEGACAO.test(prova) || /[?？؟]/u.test(prova)) { recusa('negado'); continue }
    if (!dizQueEle(prova, quem, nome)) { recusa('so_na_mesma_frase'); continue }
    if (QUALQUER_UM.test(ingles) || QUALQUER_UM.test(ingles.split(' ').pop() ?? '')) { recusa('serve_para_qualquer_um'); continue }
    const nu = semDeterminante(nome)
    if (coadjuvantes.some((c) => [c.role_text, c.species_text, c.name].some((y) => !!y && (semDeterminante(y) === nu || semDeterminante(y).endsWith(' ' + nu))) || [c.role, c.species].some((y) => !!y && (norm(y) === ingles || norm(y).endsWith(' ' + ingles))))) { recusa('e_de_outro'); continue }
    if (ingles === norm(protagonista.name) || norm(protagonista.role).split(' ').pop() === ingles.split(' ').pop() || r.nomes.some((y) => y.ingles === ingles)) { recusa('ja_e_o_papel'); continue }
    r.nomes.push({ texto: bruta, ingles, prova: String(o.proof ?? '').trim() })
  }
  return r
}

type Leitura = { protagonist: (Pessoa & { kind?: string }) | null; outros_nomes?: readonly OutroNome2612[] } | null | undefined
/** O papel do protagonista sem nome, em inglês, quando o leitor provou outro nome para ele ("watchmaker"). Sem prova, null: fica o caminho de sempre. */
export const papelDoLeitor2612 = (l: Leitura): string | null => (l?.outros_nomes?.length && l.protagonist && !l.protagonist.name && l.protagonist.kind === 'human' ? norm(l.protagonist.role).split(' ').pop() || null : null)
/** Os apelidos das regras em inglês mais os que o leitor provou, só quando o leitor e a rota falam do mesmo protagonista. */
export function comNomesDoLeitor2612(apelidos: readonly string[], l: Leitura, papel: string, nomeProprio: string | null): string[] {
  const p = l?.protagonist, mesmo = !!p && (p.name ? !!nomeProprio && norm(p.name) === norm(nomeProprio) : !nomeProprio && norm(p.role).split(' ').includes(norm(papel)))
  return mesmo && l?.outros_nomes?.length ? [...new Set([...apelidos, ...l.outros_nomes.map((x) => x.ingles)])].filter((x) => x !== norm(papel)) : [...apelidos]
}

/** O que a porta de sonda da casa aceita: { tipo: 'nomes', texto }. */
export function lerPedidoDosNomes2612(b: unknown): { texto: string } | null {
  const o = b && typeof b === 'object' ? (b as Record<string, unknown>) : null
  return o?.tipo === 'nomes' && typeof o.texto === 'string' && o.texto.trim().length >= 10 && o.texto.length <= 4000 ? { texto: o.texto } : null
}
