// TEMPORADA-2612 — o que é uma temporada, o que a pessoa escolhe e o que o código confere. Puro: serve à tela e ao servidor.
// Regra só no texto do pedido falha; por isso nome, repetição, famoso e final são conferidos aqui, palavra por palavra.
import type { StyleLook } from '@/lib/cinematic/sceneStyle'
import { HISTORICAL_FIGURE_RE, semFamosoNoTextoDoMotor2511 } from '@/lib/hollywood/realPeople'
import { conhecidoNoDesenho2412 } from '@/lib/cinematic/conhecidoNoDesenho2412'
import { contaSegredo, copiaExemplo, copiaTitulo, linhaFraca, naoENome, mesmoAcontecimento, tituloVago } from './fraca'

/** Só os visuais que o motor sabe fazer (lib/cinematic/sceneStyle). */
export const VISUAIS = ['photoreal', 'animated3d', 'anime', 'illustration', 'noir'] as const satisfies readonly StyleLook[]
export const HISTORIAS = ['adventure', 'mystery', 'history', 'drama', 'romance', 'scifi', 'kids', 'scary'] as const
export const TAMANHOS = [4, 8, 12] as const
export const LINGUAS = ['en', 'es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl'] as const
export type Visual = (typeof VISUAIS)[number]
export type Historia = (typeof HISTORIAS)[number]
export type Tamanho = (typeof TAMANHOS)[number]
export type Lingua = (typeof LINGUAS)[number]
export type Escolhas = { visual: Visual; historia: Historia; episodios: Tamanho; voz: 'narrador' | 'personagens'; lingua: Lingua; elenco: 'criado' | 'minha_foto'; final: 'gancho' | 'fechado'; /** O filme da própria pessoa que esta temporada continua. Só o número: o personagem dele é lido no servidor. */ filme?: string }
export const ESCOLHAS_PADRAO: Escolhas = { visual: 'photoreal', historia: 'adventure', episodios: 8, voz: 'narrador', lingua: 'en', elenco: 'criado', final: 'gancho' }
export const IDEIA_MIN = 8, IDEIA_MAX = 600

/** Personagem fala só em inglês, por enquanto: noutra língua, quem conta é o narrador. */
export const podeFalar = (lingua: Lingua): boolean => lingua === 'en'
/** O que já se escreve e ainda não se filma. A compra recusa com o mesmo motivo (estoque.ts e app/api/temporada/comprar); a tela diz antes, no lugar do botão. */
export const aindaNaoSeFilma = (e: Pick<Escolhas, 'voz' | 'elenco'>): 'voice' | 'photo' | null => e.voz === 'personagens' ? 'voice' : e.elenco === 'minha_foto' ? 'photo' : null
const um = <T extends string | number>(lista: readonly T[], v: unknown, padrao: T): T => lista.includes(v as T) ? v as T : padrao
export function lerEscolhas(v: unknown): Escolhas {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, p = ESCOLHAS_PADRAO, lingua = um(LINGUAS, o.lingua, p.lingua)
  return { visual: um(VISUAIS, o.visual, p.visual), historia: um(HISTORIAS, o.historia, p.historia), episodios: um(TAMANHOS, o.episodios, p.episodios), lingua,
    voz: podeFalar(lingua) ? um(['narrador', 'personagens'] as const, o.voz, p.voz) : 'narrador', elenco: um(['criado', 'minha_foto'] as const, o.elenco, p.elenco), final: um(['gancho', 'fechado'] as const, o.final, p.final),
    ...(typeof o.filme === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(o.filme) ? { filme: o.filme } : {}) }
}

export type Personagem = { nome: string; papel: string; idade: number; aparencia: string; roupa: string; /** Veio do filme da pessoa: como a ficha do filme o chama (lib/temporada2612/doFilme). A aparência dele não se muda. */ doFilme?: string }
export type Coisa = { nome: string; descricao: string }
export type Episodio = { titulo: string; linha: string; acontece: string; fim: string; pergunta: string; quem: string[]; lugar: string }
/** A bíblia da temporada. `aparencia`, `roupa` e as descrições vão ao motor de imagem, em inglês; o resto está na língua da pessoa. */
/** `segredo`: o que a temporada esconde, decidido antes dos episódios. Não aparece na tela; serve ao escritor dos roteiros. */
export type Temporada = { nome: string; resumo: string; segredo: string; elenco: Personagem[]; lugares: Coisa[]; objetos: Coisa[]; episodios: Episodio[] }
export const LIMITES = { nome: 48, resumo: 200, segredo: 600, personagem: 28, papel: 32, titulo: 40, linha: 72, acontece: 420, fim: 160, pergunta: 90, visual: 260, elenco: 4, lugares: 5, objetos: 4 } as const

const limpo = (v: unknown, teto: number): string => {
  const t = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().replace(/^["“”«»„]+|["“”«»]+$/g, '').trim() : ''
  if (t.length <= teto) return t
  const c = t.slice(0, teto + 1), i = c.lastIndexOf(' ')
  return c.slice(0, i > teto * 0.6 ? i : teto).replace(/[\s,;:–—-]+$/, '')
}
const lista = (v: unknown): Record<string, unknown>[] => Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : []
/** Limpa o que veio do modelo ou do navegador. null = não é uma temporada. `rascunho`: a pessoa está mudando, e um campo vazio no meio do caminho não joga a temporada fora. */
export function lerTemporada(v: unknown, rascunho = false): Temporada | null {
  if (!v || typeof v !== 'object') return null
  // O que a pessoa já tem não é cortado ao recarregar: um nome mais comprido no elenco pode passar do tamanho da carta.
  const texto = (x: unknown, teto: number) => limpo(x, rascunho ? teto * 4 : teto)
  const o = v as Record<string, unknown>, coisas = (x: unknown, teto: number): Coisa[] => lista(x).map(c => ({ nome: texto(c.nome, LIMITES.papel), descricao: texto(c.descricao, LIMITES.visual) })).filter(c => c.nome).slice(0, teto)
  const t: Temporada = {
    nome: texto(o.nome, LIMITES.nome), resumo: texto(o.resumo, LIMITES.resumo), segredo: texto(o.segredo, LIMITES.segredo),
    elenco: lista(o.elenco).map(p => ({ nome: texto(p.nome, LIMITES.personagem), papel: texto(p.papel, LIMITES.papel), idade: Math.round(Number(p.idade)) || 0, aparencia: texto(p.aparencia, LIMITES.visual), roupa: texto(p.roupa, LIMITES.visual), ...(typeof p.doFilme === 'string' && p.doFilme.trim() ? { doFilme: p.doFilme.trim().slice(0, 80) } : {}) })).filter(p => p.nome || rascunho).slice(0, LIMITES.elenco),
    lugares: coisas(o.lugares, LIMITES.lugares), objetos: coisas(o.objetos, LIMITES.objetos),
    episodios: lista(o.episodios).map(e => ({ titulo: texto(e.titulo, LIMITES.titulo), linha: texto(e.linha, LIMITES.linha), acontece: texto(e.acontece, LIMITES.acontece), fim: texto(e.fim, LIMITES.fim), pergunta: texto(e.pergunta, LIMITES.pergunta),
      quem: (Array.isArray(e.quem) ? e.quem : []).map(n => texto(n, LIMITES.personagem)).filter(Boolean).slice(0, LIMITES.elenco), lugar: texto(e.lugar, LIMITES.papel) })).slice(0, 12),
  }
  return (t.nome || rascunho) && t.elenco.length && t.episodios.length ? t : null
}

const raso = (t: string) => t.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase()
const palavras = (t: string): string[] => raso(t).match(/[\p{L}\p{N}]+/gu) ?? []
/** Famoso de verdade, figura histórica da lista, personagem de obra ou marca que fala. */
export const temFamoso = (t: string): boolean => {
  HISTORICAL_FIGURE_RE.lastIndex = 0
  return semFamosoNoTextoDoMotor2511(t) !== t || HISTORICAL_FIGURE_RE.test(t) || conhecidoNoDesenho2412(t)
}

/** Maiúscula que não é nome de gente: calendário, línguas e povos mais comuns, e o "I" do inglês. */
const COMUNS = new Set(palavras(`I Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December Christmas Easter Halloween
  English Spanish French German Italian Russian Dutch Polish Hebrew American British European Chinese Japanese Earth Moon Mars Sun God Dad Mom Mum Grandma Grandpa Mr Mrs Ms Dr Captain Doctor North South East West Arctic Antarctic Atlantic Pacific TV SOS UFO`))
/** Nomes próprios citados no texto que não estão entre os permitidos. O alemão escreve todo substantivo com maiúscula e o hebraico não tem maiúscula: lá, só `quem` decide. */
export function nomesSoltos(t: string, permitidos: ReadonlySet<string>, lingua: Lingua): string[] {
  if (lingua === 'de' || lingua === 'he') return []
  const fora = new Set<string>()
  // Só no meio da frase. Depois de ponto, dois-pontos, pergunta ou aspas a maiúscula é de começo de frase: "Could it be her?" virou uma pessoa chamada Could.
  for (const m of t.matchAll(/(?<=[\p{L}\p{N},][ ]+[(]?)\p{Lu}[\p{L}\p{M}'’-]+/gu)) {
    const n = m[0].replace(/['’]s$|['’]$/u, ''), p = palavras(n)
    if (naoENome(n, lingua)) continue
    // Nas línguas que declinam, "Ameliom" é a Amelia: basta o começo do nome.
    if (p.length && !p.every(x => COMUNS.has(x) || [...permitidos].some(q => q === x || (q.length >= 4 && x.length >= 4 && q.slice(0, Math.max(3, q.length - 2)) === x.slice(0, Math.max(3, q.length - 2)))))) fora.add(n)
  }
  return [...fora]
}
const semelhanca = (a: string, b: string, nomes: ReadonlySet<string>): number => {
  const f = (t: string) => new Set(palavras(t).filter(p => p.length >= 4 && !nomes.has(p)).map(p => p.slice(0, 6)))
  const x = f(a), y = f(b); if (x.size < 3 || y.size < 3) return 0
  let i = 0; for (const p of x) if (y.has(p)) i++
  return i / Math.min(x.size, y.size)
}

export type Problema = { codigo: 'quantos' | 'vazio' | 'titulo_repetido' | 'fora_do_elenco' | 'nome_solto' | 'repete' | 'linha_fraca' | 'titulo_vago' | 'famoso' | 'final' | 'elenco_repetido' | 'menor_falando' | 'sem_descricao' | 'segredo_contado' | 'copiada' | 'sem_principal'; episodio?: number; personagem?: number; detalhe?: string }
/** Sem isto resolvido a temporada não sai. O resto vira um aviso na carta, e a pessoa ajusta. */
export const grave = (p: Problema): boolean => ['quantos', 'vazio', 'famoso', 'fora_do_elenco', 'menor_falando', 'elenco_repetido', 'sem_descricao'].includes(p.codigo)

/** O que vende a temporada. O código tenta arrumar sozinho depois do conserto (garantir, abaixo); o que ainda sobrar é recusa: temporada sem graça não sai. */
export const semVenda = (p: Problema): boolean => ['linha_fraca', 'titulo_vago', 'repete', 'segredo_contado', 'copiada', 'sem_principal'].includes(p.codigo)

export function conferirTemporada(t: Temporada, e: Escolhas, ideia: string): Problema[] {
  const r: Problema[] = [], elenco = t.elenco.map(p => p.nome), nomes = elenco.map(raso), doElenco = new Set(t.elenco.flatMap(p => palavras(p.nome)))
  const permitidos = new Set([...doElenco, ...palavras([ideia, t.nome, ...t.lugares.map(x => x.nome), ...t.objetos.map(x => x.nome)].join(' '))])
  if (t.episodios.length !== e.episodios) r.push({ codigo: 'quantos', detalhe: String(t.episodios.length) })
  t.elenco.forEach((p, i) => {
    if (nomes.indexOf(raso(p.nome)) !== i) r.push({ codigo: 'elenco_repetido', personagem: i, detalhe: p.nome })
    if (!p.papel || !p.aparencia || !p.roupa) r.push({ codigo: 'sem_descricao', personagem: i, detalhe: p.nome })
    if (e.voz === 'personagens' && p.idade < 18) r.push({ codigo: 'menor_falando', personagem: i, detalhe: p.nome })
    if (temFamoso([p.nome, p.papel, p.aparencia, p.roupa].join('. '))) r.push({ codigo: 'famoso', personagem: i, detalhe: p.nome })
  })
  const titulos = t.episodios.map(x => palavras(x.titulo).join(' ')), contado = t.episodios.map(x => [x.linha, x.acontece].join('. '))
  const principal = t.elenco.find(p => p.doFilme !== undefined)?.nome
  t.episodios.forEach((x, i) => {
    // O personagem do filme é quem a pessoa quer ver de novo, e a foto dele vai em todo episódio.
    if (principal && !x.quem.some(n => raso(n) === raso(principal))) r.push({ codigo: 'sem_principal', episodio: i, detalhe: principal })
    const tudo = [x.titulo, x.linha, x.acontece, x.fim, x.pergunta].join('. ')
    if (!x.titulo || !x.linha || !x.acontece || !x.fim || !x.quem.length) r.push({ codigo: 'vazio', episodio: i })
    if (titulos[i] && titulos.indexOf(titulos[i]) !== i) r.push({ codigo: 'titulo_repetido', episodio: i, detalhe: x.titulo })
    for (const n of x.quem) if (!nomes.includes(raso(n))) r.push({ codigo: 'fora_do_elenco', episodio: i, detalhe: n })
    for (const n of nomesSoltos([x.linha, x.acontece, x.fim, x.pergunta].join('. '), permitidos, e.lingua)) r.push({ codigo: 'nome_solto', episodio: i, detalhe: n })
    if (temFamoso(tudo)) r.push({ codigo: 'famoso', episodio: i })
    if (e.final === 'gancho' ? !x.pergunta : Boolean(x.pergunta) || /[?؟…]\s*$/.test(x.fim)) r.push({ codigo: 'final', episodio: i })
    if (x.linha && linhaFraca(x.linha, e.lingua, elenco, ideia)) r.push({ codigo: 'linha_fraca', episodio: i, detalhe: x.linha })
    if (copiaExemplo(x.linha) || copiaTitulo(x.titulo)) r.push({ codigo: 'copiada', episodio: i, detalhe: copiaExemplo(x.linha) ? x.linha : x.titulo })
    if (x.titulo && tituloVago(x.titulo, e.lingua)) r.push({ codigo: 'titulo_vago', episodio: i, detalhe: x.titulo })
    const igual = contado.findIndex((c, k) => k < i && (semelhanca(c, contado[i], doElenco) > 0.6 || mesmoAcontecimento(t.episodios[k].linha, x.linha, e.lingua, elenco)))
    if (igual >= 0) r.push({ codigo: 'repete', episodio: i, detalhe: String(igual + 1) })
    // O último episódio é o que revela. Antes dele, a pergunta do cartão não traz a resposta.
    if (i < t.episodios.length - 1 && x.pergunta && t.segredo && contaSegredo(x.pergunta, t.segredo, e.lingua)) r.push({ codigo: 'segredo_contado', episodio: i, detalhe: x.pergunta })
  })
  if (tituloVago(t.nome, e.lingua)) r.push({ codigo: 'titulo_vago', detalhe: t.nome })
  if (temFamoso([t.nome, t.resumo, t.segredo, ...[...t.lugares, ...t.objetos].flatMap(x => [x.nome, x.descricao]), ...t.episodios.map(x => x.lugar)].join('. '))) r.push({ codigo: 'famoso' })
  return r
}

/** O que o código sabe arrumar sozinho, sem outra leitura: quem aparece no texto entra em `quem`, e o final obedece à escolha quando dá. */
export function arrumar(t: Temporada, e: Escolhas): Temporada {
  const oficial = (n: string) => t.elenco.find(p => raso(p.nome) === raso(n)) ?? t.elenco.find(p => palavras(p.nome)[0] === palavras(n)[0])
  return { ...t, episodios: t.episodios.map(x => {
    const citados = t.elenco.filter(p => { const n = palavras(p.nome)[0]; return n && palavras([x.linha, x.acontece].join(' ')).includes(n) }).map(p => p.nome)
    const quem = [...new Set([...x.quem.map(n => oficial(n)?.nome ?? n), ...citados])]
    return { ...x, quem, pergunta: e.final === 'fechado' ? '' : x.pergunta, fim: e.final === 'fechado' ? x.fim.replace(/…\s*$/, '.') : x.fim }
  }) }
}

/** Sem outra leitura: a linha fraca ou repetida é trocada por uma frase que o próprio episódio já tem, o título vago pelo objeto ou lugar dele, e a pergunta que entrega a resposta sai do cartão. Só
 *  troca pelo que passa na mesma conferência. */
export function garantir(t: Temporada, e: Escolhas, ideia: string): Temporada {
  const elenco = t.elenco.map(p => p.nome), r: Temporada = { ...t, episodios: t.episodios.map(x => ({ ...x })) }, ruim = (i: number, c: Problema['codigo']) => conferirTemporada(r, e, ideia).some(p => p.episodio === i && p.codigo === c)
  // O conserto do escritor não mexe em lugares e objetos. "A poster of a famous singer": sai a descrição, ou sai a coisa, e a cena fica com o resto.
  r.objetos = r.objetos.filter(o => !temFamoso(o.nome + '. ' + o.descricao))
  r.lugares = r.lugares.filter(l => !temFamoso(l.nome)).map(l => temFamoso(l.descricao) ? { ...l, descricao: '' } : l)
  for (const x of r.episodios) if (temFamoso(x.lugar)) x.lugar = ''
  const problemas = conferirTemporada(t, e, ideia).filter(semVenda)
  for (const i of [...new Set(problemas.flatMap(p => p.episodio ?? []))]) {
    const x = r.episodios[i]
    if (ruim(i, 'segredo_contado')) x.pergunta = ''
    if (ruim(i, 'sem_principal')) x.quem = [r.elenco.find(p => p.doFilme !== undefined)!.nome, ...x.quem]
    if (x.linha && (ruim(i, 'linha_fraca') || ruim(i, 'repete') || copiaExemplo(x.linha))) {
      const antes = x.linha, serve = [...x.acontece.split(/(?<=[.!?…])\s+/), x.fim].map(y => y.trim()).filter(y => y && y !== antes && y.length <= LIMITES.linha && !linhaFraca(y, e.lingua, elenco, ideia) && !copiaExemplo(y))
      x.linha = serve.find(y => { x.linha = y; return !ruim(i, 'repete') }) ?? antes
    }
    if (ruim(i, 'titulo_vago') || copiaTitulo(x.titulo)) {
      const texto = raso([x.linha, x.acontece, x.fim].join(' ')), nomes = [...r.objetos.filter(o => texto.includes(raso(o.nome))), ...r.lugares.filter(l => l.nome === x.lugar)].map(c => c.nome.slice(0, LIMITES.titulo))
      x.titulo = nomes.find(n => n && !tituloVago(n, e.lingua) && !r.episodios.some((y, k) => k !== i && raso(y.titulo) === raso(n))) ?? x.titulo
    }
  }
  if (tituloVago(r.nome, e.lingua)) r.nome = [...r.objetos, ...r.lugares].map(c => c.nome).find(n => !tituloVago(n, e.lingua) && n.length <= LIMITES.nome) ?? r.nome
  return r
}

/** Outro do elenco já se chama assim? Também o primeiro nome: "Ana" e "Ana Prado" se confundem na voz. */
export const nomeOcupado = (t: Temporada, indice: number, novo: string): boolean => { const n = palavras(novo); return n.length > 0 && t.elenco.some((p, i) => i !== indice && (raso(p.nome) === raso(novo.trim()) || palavras(p.nome)[0] === n[0])) }
/** Trocar o nome no elenco troca na temporada inteira, de uma vez só: o nome novo nunca é trocado outra vez. */
export function renomear(t: Temporada, indice: number, novo: string): Temporada {
  const antes = t.elenco[indice]?.nome, nome = limpo(novo, LIMITES.personagem)
  if (!antes || !nome || antes === nome || nomeOcupado(t, indice, nome)) return t
  // Também o primeiro nome sozinho, quando nenhum outro do elenco o tem.
  const primeiro = antes.split(' ')[0], so = primeiro !== antes && primeiro.length > 1 && t.elenco.filter(p => p.nome.split(' ')[0] === primeiro).length === 1
  const fuga = (n: string) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), re = new RegExp('(?<![\\p{L}\\p{N}])(?:' + [antes, ...(so ? [primeiro] : [])].map(fuga).join('|') + ')(?![\\p{L}\\p{N}])', 'gu')
  const muda = (s: string) => s.replace(re, m => m === antes ? nome : nome.split(' ')[0]), coisa = (c: Coisa): Coisa => ({ nome: muda(c.nome), descricao: muda(c.descricao) })
  return { ...t, nome: muda(t.nome), resumo: muda(t.resumo), segredo: muda(t.segredo), lugares: t.lugares.map(coisa), objetos: t.objetos.map(coisa),
    elenco: t.elenco.map((p, k) => ({ ...p, nome: k === indice ? nome : p.nome, papel: muda(p.papel), aparencia: muda(p.aparencia), roupa: muda(p.roupa) })),
    episodios: t.episodios.map(x => ({ ...x, titulo: muda(x.titulo), linha: muda(x.linha), acontece: muda(x.acontece), fim: muda(x.fim), pergunta: muda(x.pergunta), lugar: muda(x.lugar), quem: x.quem.map(n => n === antes ? nome : n) })) }
}
