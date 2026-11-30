// ═══ KINEO-FICHA-SO-ONDE-CITA-3011 [CEO semana 3, 30/11: pacote "Direção do filme", item 1 — auditoria 1 do diretor Gemini] ═══════════════════════
// A ficha inventada saiu em 4 de 10 filmes da amostra (02, 03, 09, 10) e nos casos da fila (North Sentinel dab56674, ZA c9272ee9, Shiro e3864c10,
// Alcatraz 7fabc95b). Causa por etapa, conferida nos claims de 26-29/11 (docs/semana-3/DIRECAO-DO-FILME-DIAGNOSTICO-3011.md):
//   (a) a ficha vai a TODO plano: protagonistaEmTodaCena (lib/filmes/filme15Elenco) força "The only person in this shot is the same main character (…)"
//       em toda cena que não cita o elenco, e a metade de cena fundida do Kling 4 (promptDaSecao) herda "Identity: …" da cena-mãe. O plano aéreo da
//       ilha (02) e o museu de fósseis (10) ganharam um homem de jaqueta;
//   (b) roteiro SEM protagonista ganha ficha: "Home to the Sentinelese tribe" virou "the sentinelese warrior" (elenco determinístico, sem nome
//       próprio, nenhum pronome de pessoa no roteiro) e foi às 4 cenas do documentário;
//   (c) ser não humano tipado como humano: "Kevin la banane" (03, tipo humano, origem autor) e "the top hunter" (10, o Alossauro: "made it the top
//       hunter") levaram a ficha de gente — homem de jaqueta no lugar da banana, jaqueta e calça no dinossauro.
// Aqui, num passe FINAL sobre os prompts que vão ao still e ao motor (depois de toda injeção de ficha):
//   1. a ficha de um personagem só fica no plano cujo texto do AUTOR (a fala do plano e o marcador [Pexels: …]) o cita — pelo nome próprio, pelo
//      núcleo do papel ("warrior", "hunter"), pelo pronome de pessoa da 3ª pessoa (o protagonista) ou pela 1ª pessoa (o narrador protagonista);
//   2. roteiro sem protagonista (ninguém do elenco citado em plano nenhum, elenco só determinístico e sem nome próprio): a ficha sai de todo plano;
//   3. ser que o roteiro diz não humano ("Kevin la banane", "the pineapple boss", "made it the top hunter" com o Alossauro na frase): a ficha de gente
//      sai do plano; para comida personificada entra a ficha da própria coisa com rosto (descricaoDoSerPersonificado).
// Cego por língua (o nome do papel em inglês e a fala em outra língua, ninguém citado em plano nenhum) com personagem do AUTOR = nada muda (hoje).
// Descrever em positivo o que ocupa o quadro: nada de "no protagonist" — o plano fica com a ação e o sujeito que já tem.
// Puro e determinístico; sem rede. Guardião com mutantes: scripts/test-ficha-so-onde-cita-3011.mjs. 'off' = byte a byte.
import { semFichaDoPlano, trechosDaFichaDoPlano } from '@/lib/cinematic/fichaReprovada1911'
import { descricaoDoSerPersonificado } from '@/lib/cinematic/seresFieis'
import { ESPECIES_DA_FOLHA } from '@/lib/cinematic/folhaDePersonagem'

export type ModoFichaSoOndeCita = 'off' | 'internal' | 'all'
/** CEO 30/11: 'internal' = só a conta exata do ensaio (isDryRunAccount); 'all' só com revisor independente, prova e o sim da CEO. */
export const FICHA_SO_ONDE_CITA_3011: ModoFichaSoOndeCita = 'internal'
export const fichaSoOndeCitaLigada = (modo: ModoFichaSoOndeCita, contaDoEnsaio: boolean): boolean => modo === 'all' || (modo === 'internal' && contaDoEnsaio)
export const FICHA_SO_ONDE_CITA_VERSAO = 'ficha_so_onde_cita_3011_v2' // v2: a trava e a folha não devolvem a ficha tirada; comida personificada vira a ficha do elenco

export interface PersonagemDaFicha { nome: string; nucleo?: string | null; origem?: string | null; tipo?: string | null; protagonista?: boolean | null }
/** O texto do AUTOR de um plano: a fala que toca nele e o marcador do roteiro ([Pexels: …]). Nada do texto que nós escrevemos. */
export interface TextoDoPlano { fala?: string | null; marcador?: string | null }
export interface RelatoFichaSoOndeCita {
  versao: string
  /** planos (1-based) que perderam a ficha, e de quem */
  sem_ficha: Array<{ plano: number; nomes: string[]; motivo: 'nao_citado' | 'sem_protagonista' | 'nao_humano' }>
  /** planos (1-based) em que a ficha de gente virou a ficha da coisa personificada */
  ser_personificado: Array<{ plano: number; nome: string; especie: string }>
  /** personagens que o roteiro diz não humanos, com a espécie */
  nao_humanos: Array<{ nome: string; especie: string; comida: boolean }>
  /** roteiro sem protagonista: ninguém do elenco ganha ficha nem folha */
  sem_protagonista: boolean
  /** os trechos de ficha de quem não ganha folha (sem protagonista; bicho tipado como gente) — vão ao registro fichaCortada1311 da rota */
  trechos_sem_folha: string[]
  /** personagens cegos por língua (ninguém citado e ficha do autor): ficaram como hoje */
  cegos: string[]
  mudou: boolean
}

const norm = (s: unknown) => String(s ?? '').normalize('NFC')
const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const ARTIGO_RE = /^(?:the|a|an|o|a|os|as|el|la|los|las|le|les|l'|der|die|das)\s+/iu
const palavra = (w: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escapa(w)}(?:'s|’s)?(?![\\p{L}\\p{N}])`, 'iu')

/** As chaves com que o autor cita o personagem: as palavras de nome próprio (maiúscula) ou, sem nome próprio, o núcleo do papel (a última palavra). */
export function chavesDoPersonagem(p: PersonagemDaFicha): string[] {
  const nome = norm(p.nome).trim().replace(ARTIGO_RE, '')
  const palavras = nome.split(/[\s,]+/u).filter(Boolean)
  const proprias = palavras.filter((w) => /^\p{Lu}/u.test(w) && w.length >= 2)
  const chaves = new Set<string>()
  if (proprias.length) for (const w of proprias) chaves.add(w.toLowerCase())
  else {
    const nucleo = (norm(p.nucleo).trim() || palavras[palavras.length - 1] || '').toLowerCase().split(/\s+/u).pop() ?? ''
    if (nucleo.length >= 2) { chaves.add(nucleo); chaves.add(`${nucleo}s`); if (/(?:s|x|ch|sh)$/u.test(nucleo)) chaves.add(`${nucleo}es`); if (nucleo.endsWith('man')) chaves.add(`${nucleo.slice(0, -3)}men`) }
  }
  return [...chaves]
}
const temNomeProprio = (p: PersonagemDaFicha) => norm(p.nome).trim().replace(ARTIGO_RE, '').split(/\s+/u).some((w) => /^\p{Lu}/u.test(w) && w.length >= 2)

// pronomes de PESSOA (não "it"/"its"/"they"): 3ª pessoa do singular e 1ª pessoa do singular, nas línguas dos roteiros dos clientes.
// Ambíguo (fr "il"/"elle" também é coisa; de "sie" também é "eles") só AUMENTA a citação: o plano fica com a ficha, como hoje.
const TERCEIRA_RE = /(?<![\p{L}\p{N}'’])(?:he|she|him|her|his|hers|himself|herself|ele|ela|dele|dela|él|ella|il|elle|lui|lei|egli|er|sie|ihm|ihn|ihr|sein|seine|o|ona|onu|onun|ona)(?![\p{L}\p{N}'’])/iu
// "I" só maiúsculo (o resto sem caixa: "My", "Je", "Mi" abrem frase)
const PRIMEIRA_RE = /(?<![\p{L}\p{N}'’])I(?![\p{L}\p{N}'’])|(?<![\p{L}\p{N}'’])(?:me|my|mine|myself|eu|meu|minha|meus|minhas|comigo|yo|mi|mí|mis|conmigo|je|moi|mon|ma|mes|ich|mich|mir|mein|meine|io|mio|mia|ben|beni|benim|bana)(?![\p{L}\p{N}'’])|(?<![\p{L}\p{N}])[jJ]['’]/u
const PRIMEIRA_SEM_CAIXA_RE = new RegExp(PRIMEIRA_RE.source.replace('(?<![\\p{L}\\p{N}\'’])I(?![\\p{L}\\p{N}\'’])|', ''), 'iu')
const primeiraPessoa = (t: string) => /(?<![\p{L}\p{N}'’])I(?![\p{L}\p{N}'’])/u.test(t) || PRIMEIRA_SEM_CAIXA_RE.test(t)
// a pessoa sem nome do texto do autor ("An 18-year-old leaves home", "A wealthy man wakes up", "Someone was standing outside"): conta como o
// protagonista quando ele é a ÚNICA pessoa do elenco — é ele, dito por outra palavra.
const PESSOA_SEM_NOME_RE = /(?<![\p{L}\p{N}])(?:\d{1,2}[- ]year[- ]old|man|woman|boy|girl|guy|lady|teen|teenager|student|kid|child|person|someone|somebody|homem|mulher|menino|menina|rapaz|moça|jovem|alguém|hombre|mujer|chico|chica|niño|niña|joven|alguien|homme|femme|garçon|fille|quelqu'un|mann|frau|junge|mädchen|jemand|adam|kadın|kız|oğlan|biri)(?![\p{L}\p{N}])/iu
// "o"/"ona" (turco "ele/ela") e "o" (pt artigo) — o artigo português "o" daria citação falsa em todo plano: só conta com a fala em turco (ı, ş, ğ, ü).
const TURCO_RE = /[ıİşŞğĞ]/u
function citaPorPronome(texto: string, re: RegExp): boolean {
  if (re === PRIMEIRA_RE) return primeiraPessoa(texto)
  if (re !== TERCEIRA_RE) return re.test(texto)
  const t = TURCO_RE.test(texto) ? texto : texto.replace(/(?<![\p{L}\p{N}'’])(?:o|ona|onu|onun)(?![\p{L}\p{N}'’])/giu, ' ')
  return re.test(t)
}

// ── (c) o roteiro diz que o personagem NÃO é gente ───────────────────────────────────────────────────────────────────────────────────────────
/** Comida e bicho nas línguas dos roteiros, para o nome da espécie em inglês (a ficha da coisa é escrita em inglês). */
const ESPECIE_TRADUZIDA: Record<string, string> = {
  banane: 'banana', banana: 'banana', plátano: 'banana', platano: 'banana', banano: 'banana',
  ananas: 'pineapple', piña: 'pineapple', pina: 'pineapple', abacaxi: 'pineapple', pineapple: 'pineapple',
  pomme: 'apple', maçã: 'apple', manzana: 'apple', apple: 'apple', tomate: 'tomato', tomato: 'tomato', carotte: 'carrot', cenoura: 'carrot', zanahoria: 'carrot', carrot: 'carrot',
  brocoli: 'broccoli', brócolis: 'broccoli', brócoli: 'broccoli', broccoli: 'broccoli', avocat: 'avocado', abacate: 'avocado', aguacate: 'avocado', avocado: 'avocado',
  citron: 'lemon', limão: 'lemon', limón: 'lemon', lemon: 'lemon', fraise: 'strawberry', morango: 'strawberry', fresa: 'strawberry', strawberry: 'strawberry',
  pastèque: 'watermelon', melancia: 'watermelon', sandía: 'watermelon', watermelon: 'watermelon', oignon: 'onion', cebola: 'onion', cebolla: 'onion', onion: 'onion',
  'pomme de terre': 'potato', batata: 'potato', patata: 'potato', potato: 'potato', œuf: 'egg', ovo: 'egg', huevo: 'egg', egg: 'egg',
}
const COMIDA_EN = new Set(['broccoli', 'avocado', 'banana', 'tomato', 'carrot', 'potato', 'cabbage', 'lettuce', 'onion', 'garlic', 'cucumber', 'eggplant', 'pumpkin', 'apple', 'lemon', 'lime', 'grape', 'strawberry', 'pear', 'pineapple', 'watermelon', 'melon', 'coconut', 'kiwi', 'mushroom', 'egg', 'bread', 'toast', 'donut', 'cookie', 'cupcake', 'pizza', 'burger', 'taco', 'cheese', 'muffin', 'croissant', 'pancake', 'pickle', 'peanut', 'sausage', 'hotdog'])
const BICHO_RE = new RegExp(`^(?:${ESPECIES_DA_FOLHA.animais}|${ESPECIES_DA_FOLHA.criaturas}|tyrannosaurus|allosaurus|velociraptor|triceratops|stegosaurus|brachiosaurus|spinosaurus|predator|beast|creature|animal)s?$`, 'iu')
const GENERO_DE_DINO_RE = /^\p{Lu}?\p{Ll}{2,}(?:saurus|sauros|raptor|ceratops|odon|therium|pithecus|mimus|titan|venator|suchus|pteryx|nychus)$/iu
const especieDaPalavra = (w: string): { especie: string; comida: boolean } | null => {
  const b = w.toLowerCase()
  const t = ESPECIE_TRADUZIDA[b]
  if (t) return { especie: t, comida: true }
  if (COMIDA_EN.has(b)) return { especie: b, comida: true }
  if (BICHO_RE.test(b) || GENERO_DE_DINO_RE.test(w)) return { especie: b === 't-rex' || b === 'trex' ? 'tyrannosaurus' : /(?:us|ss)$/u.test(b) ? b : b.replace(/s$/u, ''), comida: false }
  return null
}
const frases = (t: string) => norm(t).replace(/\[[^\]]*\]/gu, ' ').split(/(?<=[.!?…])\s+|\n+/u).map((x) => x.trim()).filter(Boolean)

/** A espécie, quando o ROTEIRO diz que o personagem é comida, bicho ou criatura; senão null (gente, como hoje). */
export function especieNaoHumana(roteiro: string, p: PersonagemDaFicha): { especie: string; comida: boolean } | null {
  const nome = norm(p.nome).trim().replace(ARTIGO_RE, '')
  if (!nome) return null
  // 1. o próprio papel é a coisa: "the pineapple boss", "the dinosaur"
  for (const w of nome.split(/\s+/u)) { const e = especieDaPalavra(w); if (e) return e }
  const texto = norm(roteiro).replace(/\[[^\]]*\]/gu, ' ')
  // 2. aposto colado ao nome: "Kevin la banane", "Kevin the banana", "Kevin, a banana", "Kevin o abacaxi"
  const ap = new RegExp(`(?<![\\p{L}\\p{N}])${escapa(nome)}\\s*,?\\s+(?:the|a|an|la|le|l'|el|o|um|uma|un|une|der|die|das)\\s+([\\p{L}-]+)`, 'giu')
  for (const m of texto.matchAll(ap)) { const e = especieDaPalavra(m[1]); if (e) return e }
  // 3. papel sem nome próprio dito com "it/its" (inglês) e uma espécie na mesma frase ou na anterior: "the Allosaurus. Its agility … made it the top hunter"
  if (!temNomeProprio(p)) {
    const chaves = chavesDoPersonagem(p)
    const fs = frases(texto)
    for (let i = 0; i < fs.length; i++) {
      if (!chaves.some((c) => palavra(c).test(fs[i]))) continue
      if (!/(?<![\p{L}])(?:it|its|itself)(?![\p{L}])/iu.test(fs[i]) || TERCEIRA_RE.test(fs[i].replace(/(?<![\p{L}])(?:o|ona|onu|onun|il|elle|sie|ihr|sein|seine)(?![\p{L}])/giu, ' '))) continue
      for (const f of [fs[i], fs[i - 1] ?? '']) for (const w of f.split(/[^\p{L}-]+/u)) { const e = especieDaPalavra(w); if (e) return e }
    }
  }
  return null
}

// ── o dono de cada trecho de ficha do plano ──────────────────────────────────────────────────────────────────────────────────────────────────
const ROTULO_RE = /^(?:The only person in this shot is the same main character \(|The same main character appears in this scene, consistent design:\s*|(?:Identity|Visible(?:, seen from behind)?):\s*|(?:Named )?[Cc]haracters? in this shot:\s*|Recurring characters, identical face, hair and costume in every scene where they appear:\s*|Character in this scene:\s*)/u
const semArtigo = (s: string) => norm(s).trim().toLowerCase().replace(ARTIGO_RE, '')
/** Os personagens do elenco cuja ficha está neste trecho (o nome vem antes da 1ª vírgula de cada pessoa do trecho). */
export function donosDoTrecho(trecho: string, elenco: readonly PersonagemDaFicha[]): PersonagemDaFicha[] {
  const corpo = norm(trecho).replace(ROTULO_RE, '')
  const nomes = corpo.split(/;\s*/u).map((x) => semArtigo(x.split(',')[0] ?? ''))
  return elenco.filter((p) => nomes.some((n) => n && (n === semArtigo(p.nome) || n.startsWith(`${semArtigo(p.nome)} `))))
}

/**
 * O passe final. `planos` = os prompts que vão ao still e ao motor; `textos` = o texto do autor de cada plano (mesma ordem); `roteiro` = o roteiro
 * inteiro (para o aposto e o "it"). Devolve os prompts (iguais quando nada muda) e o relato.
 */
export function fichaSoOndeCita(a: { planos: readonly string[]; textos: readonly TextoDoPlano[]; elenco: readonly PersonagemDaFicha[]; roteiro: string; /** false no plano do Kling 4 (teto de 512): a ficha da coisa já veio da cena; aqui só sai a de gente */ acrescentarSer?: boolean }): { planos: string[]; relato: RelatoFichaSoOndeCita } {
  const planos = a.planos.map((p) => String(p ?? ''))
  const relato: RelatoFichaSoOndeCita = { versao: FICHA_SO_ONDE_CITA_VERSAO, sem_ficha: [], ser_personificado: [], nao_humanos: [], sem_protagonista: false, trechos_sem_folha: [], cegos: [], mudou: false }
  if (!planos.length || !a.elenco.length || a.textos.length !== planos.length) return { planos, relato }
  const textos = a.textos.map((t) => `${norm(t.fala)} ${norm(t.marcador)}`.trim())
  const primeiraNoFilme = textos.some((t) => citaPorPronome(t, PRIMEIRA_RE))
  const protagonista = a.elenco.find((p) => p.protagonista) ?? a.elenco[0]
  const humanos = a.elenco.filter((p) => (p.tipo ?? 'humano') === 'humano')
  const naoHumano = new Map<string, { especie: string; comida: boolean }>()
  for (const p of a.elenco) { const e = especieNaoHumana(a.roteiro, p); if (e) { naoHumano.set(p.nome, e); relato.nao_humanos.push({ nome: p.nome, especie: e.especie, comida: e.comida }) } }
  // quem cada plano cita
  const citados = new Map<string, boolean[]>()
  for (const p of a.elenco) {
    const chaves = chavesDoPersonagem(p)
    const peloNome = textos.map((t) => chaves.some((c) => palavra(c).test(t)))
    const eProtagonista = p === protagonista && (p.tipo ?? 'humano') === 'humano' && !naoHumano.has(p.nome)
    const unicoHumano = humanos.length <= 1
    citados.set(p.nome, textos.map((t, k) => peloNome[k]
      || (eProtagonista && unicoHumano && citaPorPronome(t, TERCEIRA_RE))
      || (eProtagonista && unicoHumano && PESSOA_SEM_NOME_RE.test(t))
      || (eProtagonista && primeiraNoFilme && citaPorPronome(t, PRIMEIRA_RE))))
  }
  const semProtagonista = a.elenco.every((p) => p.origem === 'deterministica' && !temNomeProprio(p)) && [...citados.values()].every((c) => c.every((x) => !x))
  relato.sem_protagonista = semProtagonista
  const semFolha = (p: PersonagemDaFicha) => semProtagonista || (naoHumano.has(p.nome) && !naoHumano.get(p.nome)!.comida)
  for (const p of a.elenco) if (!semProtagonista && !naoHumano.has(p.nome) && (citados.get(p.nome) ?? []).every((x) => !x)) relato.cegos.push(p.nome)
  const saida = planos.map((plano, k) => {
    const trechos = trechosDaFichaDoPlano(plano)
    if (!trechos.length) return plano
    const donos = trechos.map((t) => donosDoTrecho(t, a.elenco))
    if (donos.some((d) => d.length === 0)) return plano // ficha de alguém que não está no elenco: não é nossa para julgar
    const todos = [...new Set(donos.flat())]
    // a ficha que JÁ é da coisa (a banana com rosto que a cena recebeu) é do personagem certo: fica onde ele é citado
    const jaEDaCoisa = (p: PersonagemDaFicha) => { const e = naoHumano.get(p.nome); return !!e && trechos.filter((_t, i) => donos[i].includes(p)).every((t) => palavra(e.especie).test(t) && /not a human|anthropomorphic|no clothes/iu.test(t)) }
    const fica = (p: PersonagemDaFicha) => !semProtagonista && (!naoHumano.has(p.nome) || jaEDaCoisa(p)) && (relato.cegos.includes(p.nome) || (citados.get(p.nome)?.[k] ?? false))
    if (todos.some(fica)) return plano // alguém citado no plano: a ficha fica inteira (v1 não separa a ficha de duas pessoas)
    trechos.forEach((t, i) => { if (donos[i].every(semFolha)) relato.trechos_sem_folha.push(t) })
    let novo = semFichaDoPlano(plano).replace(/\s{2,}/gu, ' ').trim()
    const motivo = semProtagonista ? 'sem_protagonista' : todos.some((p) => naoHumano.has(p.nome)) ? 'nao_humano' : 'nao_citado'
    relato.sem_ficha.push({ plano: k + 1, nomes: todos.map((p) => p.nome), motivo })
    // a coisa personificada citada no plano ganha a ficha DELA (a banana com rosto), na forma da cláusula de sempre
    for (const p of todos) {
      const e = naoHumano.get(p.nome)
      if (a.acrescentarSer === false || !e || !e.comida || !(citados.get(p.nome)?.[k] ?? false)) continue
      const ficha = descricaoDoSerPersonificado(norm(p.nome).trim(), e.especie)
      novo = `${novo.replace(/\s+$/u, '')} The same main character appears in this scene, consistent design: ${ficha}.`
      relato.ser_personificado.push({ plano: k + 1, nome: p.nome, especie: e.especie })
    }
    return novo
  })
  relato.mudou = saida.some((p, k) => p !== planos[k])
  if (!relato.mudou) relato.trechos_sem_folha = []
  return { planos: relato.mudou ? saida : planos, relato }
}

/** O elenco depois do passe: a comida personificada (o Kevin banana) passa a ter a ficha da coisa e o tipo criatura — a folha dela sai banana, e a
 *  trava devolve a ficha certa. O resto fica igual (quem não ganha folha sai pelo registro da rota, com os trechos_sem_folha). */
export function elencoDepoisDoPasse<T extends PersonagemDaFicha & { canonica?: string | null }>(elenco: readonly T[], relato: RelatoFichaSoOndeCita): T[] {
  if (!relato.mudou) return [...elenco]
  return elenco.map((f) => {
    const n = relato.nao_humanos.find((x) => x.nome === f.nome && x.comida)
    return n ? ({ ...f, tipo: 'criatura', canonica: descricaoDoSerPersonificado(norm(f.nome).trim(), n.especie) } as T) : f
  })
}
