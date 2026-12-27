// CENA-REESCRITA-2712 — a foto da cena mostrou que ela não é o que a pessoa pediu: o escritor bom escreve a ação dela de novo, uma vez, e só a ação troca. A câmera, o estilo, a ficha, o lugar, a época e as proibições
// ficam letra por letra, e a fala não é tocada. Do plano trocado nascem a foto nova, o texto do Gemini e a reserva do Kling 4: os três leem o mesmo plano.
// Módulo puro, fora quem escreve, que chega pronto da rota. Na dúvida, o plano de antes.
import { soCamera } from '@/lib/cinematic/acaoInteira2412'
import { donosDoTrecho } from '@/lib/cinematic/fichaSoOndeCita3011'
import { semFichaDoPlano, trechosDaFichaDoPlano } from '@/lib/cinematic/fichaReprovada1911'
import { garantirFichasNoPrompt } from '@/lib/cinematic/elencoTrava'
import { CLAUSULA_SEM_GENTE, cenasDoElenco } from '@/lib/cinematic/personagemAjuste'
import { quantaGentePorPlano2512 } from '@/lib/cinematic/maisGente2512'
import { quemEstaNoPlano2612 } from '@/lib/cinematic/planoFiel2612'
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { contaErro2712, type Apontada2712, type CenaVista2712, type Errado2712, type VereditoDasFotos2712 } from '@/lib/cinematic/fotoContraPedido2712'

export const CENA_REESCRITA_2712_VERSAO = 'cena_reescrita_2712_v1'
export const CENA_REESCRITA_2712_EVENTO = 'foto_contra_pedido'
export type ModoCenaReescrita2712 = 'off' | 'casa' | 'public'
/** 'casa' = só a conta da casa. Desligar = 'off': ninguém olha as fotos contra o pedido, e o filme é o de antes, letra por letra. */
export const CENA_REESCRITA_2712: ModoCenaReescrita2712 = 'casa'
/** A casa desliga num pedido com `juiz_do_pedido_2712: false`; no ensaio "como cliente", que não leva chave da casa, só liga com `true`. */
export const cenaReescritaLigada2712 = (o: { casa: boolean; comoCliente?: boolean; pedido?: unknown }, modo: ModoCenaReescrita2712 = CENA_REESCRITA_2712): boolean =>
  modo === 'public' ? !(o.casa && o.pedido === false) : modo === 'casa' && o.casa && (o.comoCliente ? o.pedido === true : o.pedido !== false)
/** O tempo de cada leitor (o terceiro leva 9 s no meio, os outros dois 3); quanto o filme espera pelos dois rápidos, contado de quando a leitura começou; e o que cabe depois que uma cena é reprovada. */
export const PRAZO_DO_LEITOR_2712_MS = 11_000, ESPERA_DOS_DOIS_2712_MS = 7_000, PRAZO_DO_CONSERTO_2712_MS = 20_000
/** O que se conserta numa cena. O estilo é do filme inteiro. */
export const consertavel2712 = (x: Pick<Apontada2712, 'errado'>): boolean => x.errado !== 'estilo'

const limpa = (t: unknown): string => String(t ?? '').replace(/\s+/g, ' ').trim()
const semPonto = (t: unknown): string => limpa(t).replace(/[\s.,;:]+$/u, '')
/** O que vem depois da ação no plano pronto: a ficha de quem aparece, a moldura e as frases de proteção. */
const DEPOIS_DA_ACAO = /(?:[.,;]?\s*)(?:The same main character appears in this scene, consistent design:|Recurring characters, identical|(?:Named )?[Cc]haracters? in this shot:|No other characters\b|Every (?:screen|page|sign|surface)\b|The main person, if one is shown|The [a-z' -]+ in this shot (?:is|are) |faceless cinematic b-roll|(?:9:16|16:9|1:1) (?:vertical|horizontal|square) framing)/u
/** O que pode vir na frente da ação, depois do estilo: a ordem da abertura, o enquadramento e o reforço do assunto. */
const NA_FRENTE = /^(?:Opening shot:|Main subject clearly visible in frame:)[^.\n]*\.\s*/u
const ACAO_MAX = 900

/** Onde a ação está no plano, de letra a letra. Primeiro a descrição crua, que quase sempre continua lá inteira; se alguma etapa trocou um nome dentro dela, o trecho entre a frase do estilo e o que vem depois.
 *  null = não dá para saber: a cena fica como estava. */
export function ondeEstaAAcao2712(plano: string, crua: string | null | undefined, estilo: string): readonly [number, number] | null {
  const acao = semPonto(crua), marca = `${semPonto(estilo)}. `
  if (acao.length >= 12) { const i = plano.indexOf(acao); if (i >= 0 && plano.indexOf(acao, i + 1) < 0) return [i, i + acao.length] }
  if (marca.length < 8) return null
  const moldura = /(?:9:16|16:9|1:1) (?:vertical|horizontal|square) framing|, faceless cinematic b-roll/u.exec(plano)
  if (!moldura) return null
  const k = plano.lastIndexOf(marca, moldura.index)
  if (k < 0) return null
  let de = k + marca.length
  for (;;) {
    const resto = plano.slice(de), frase = NA_FRENTE.exec(resto)?.[0] ?? /^[^.]+\.\s+/u.exec(resto)?.[0] ?? ''
    if (!frase || de + frase.length >= moldura.index || !(NA_FRENTE.test(frase) || soCamera(frase))) break
    de += frase.length
  }
  const depois = DEPOIS_DA_ACAO.exec(plano.slice(de)), ate = depois ? de + depois.index : -1
  return ate - de >= 8 && ate - de <= ACAO_MAX && /\p{L}{3}/u.test(plano.slice(de, ate)) ? [de, ate] : null
}
/** O mesmo plano com a ação nova no lugar da antiga. null = não achou a ação, ou a nova não serve. */
export function comOutraAcao2712(plano: string, crua: string | null | undefined, estilo: string, nova: string | null | undefined): string | null {
  const acao = semPonto(nova), onde = acao.length >= 12 && acao.length <= ACAO_MAX ? ondeEstaAAcao2712(plano, crua, estilo) : null
  if (!onde) return null
  const antes = plano.slice(0, onde[0]).replace(/Main subject clearly visible in frame:[^.\n]*\.\s*$/u, ''), depois = plano.slice(onde[1])
  return `${antes}${acao}${/^[.,;!?]/u.test(depois) ? '' : '.'}${depois}`
}
const ABRE_A_ORDEM = 'The only person in this shot is the same main character (', semArtigo = (t: string): string => limpa(t).toLowerCase().replace(/^(?:the|an?)\s+/u, '')
/** Quem está na cena, dito pelo escritor na frente dela: "[Rosa, others] Rosa serves soup…". null = ele não disse, ou se contradisse. */
export interface QuemDiz2712 { nomes: string[]; outros: boolean }
/** O papel de cada um ("Anton, the clockmaker, …" = clockmaker): o escritor às vezes diz o papel no lugar do nome. */
const papelDe = (f: Pick<FichaDePersonagem, 'nome' | 'canonica'>): string => /^\s*(?:the|an?)\s+([^,;]*)/iu.exec(limpa(f.canonica).split(/[,;]/)[1] ?? '')?.[1].split(/\s+(?:with|in|who|wearing|of|from|at|on)\s/iu)[0].trim().split(/\s+/).pop()?.toLowerCase() ?? ''
export function quemDiz2712(texto: string, elenco: ReadonlyArray<Pick<FichaDePersonagem, 'nome' | 'canonica'>>): { texto: string; diz: QuemDiz2712 | null } {
  const m = /^\s*\[([^\]\n]{1,120})\]\s*[:\-–—]?\s*/u.exec(texto)
  const resto = limpa((m ? texto.slice(m[0].length) : texto).replace(/\[[^\]\n]{0,120}\]/gu, ' ')) // colchete nenhum vai ao motor
  if (!m) return { texto: resto, diz: null }
  // primeiro os nomes inteiros, do mais comprido ao mais curto ("Tom and Jerry" é um nome só); o que sobra é gente de fora, ou ninguém
  const nomes = elenco.map((f) => f.nome)
  let dentro = limpa(m[1]).toLowerCase()
  const achados = [...nomes].sort((a, b) => b.length - a.length).filter((n) => { const k = semArtigo(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), re = new RegExp(`(?<![\\p{L}\\p{N}])${k}(?![\\p{L}\\p{N}])`, 'gu'); if (!k || !re.test(dentro)) return false; dentro = dentro.replace(re, ' '); return true })
  const sobra = dentro.split(/,|\band\b|&/u).map(semArtigo).filter((x) => /\p{L}/u.test(x) && !/^(?:the|an?)$/u.test(x)).filter((x) => { const dele = elenco.filter((f) => papelDe(f).length >= 3 && x.split(/\s+/).pop() === papelDe(f)); if (dele.length === 1) achados.push(dele[0].nome); return dele.length !== 1 }), vazio = sobra.some((x) => /^(?:nobody|no one|none|no people|empty)$/u.test(x)), diz: QuemDiz2712 = { nomes: nomes.filter((n) => achados.includes(n)), outros: sobra.length > 0 && !vazio }
  if (!achados.length && !sobra.length) return { texto: resto, diz: null }
  return { texto: resto, diz: vazio && (achados.length > 0 || sobra.length > 1 || quemEstaNoPlano2612(resto, [], []).alguem) ? null : diz }
}
/** A última conferência do texto do motor (planoFiel2612) só deixa a ficha onde o plano mostra a pessoa. Se o escritor disse que ela está na cena e a frase não a chama pelo nome da ficha, o nome vai na frente: sem ele, a cena perderia o rosto. */
function comNome(texto: string, diz: QuemDiz2712 | null, elenco: readonly FichaDePersonagem[]): string {
  if (!diz?.nomes.length || !texto) return texto
  const { nomes, alguem } = quemEstaNoPlano2612(texto, elenco, []), todos = diz.nomes.every((n) => nomes.includes(n)) || (diz.nomes.length === 1 && !nomes.length && alguem)
  return todos ? texto : `${diz.nomes.join(' and ').replace(/^\p{L}/u, (l) => l.toUpperCase())}: ${texto}`
}
/** A ação nova pode pôr ou tirar gente da cena. Quem continua fica com a ficha que já estava no plano, letra por letra; quem entrou ganha a dele; e quem saiu leva a dele embora, para não voltar à cena pelo texto.
 *  Vale o que o escritor disse; se ele não disse, ninguém sai: fica quem estava, e entra quem a regra de sempre acha na ação e na fala (acoes e falas = as do filme inteiro, porque "ele" é quem a cena de antes disse).
 *  semFicha = a ficha saiu deste plano de propósito, numa etapa de antes: ela não volta. A ordem "a única pessoa é ele" sai quando a cena tem mais gente, ou dois dele. */
export function comQuemEsta2712(a: { indice: number; errado: Errado2712; diz: QuemDiz2712 | null; plano: string; acoes: readonly string[]; falas: readonly string[]; elenco: readonly FichaDePersonagem[]; semFicha: boolean }): { plano: string; quem: string[] } {
  const acao = a.acoes[a.indice], comFicha = (p: string): string[] => [...new Set(trechosDaFichaDoPlano(p).flatMap((x) => donosDoTrecho(x, a.elenco)).map((x) => x.nome))]
  const lido = quemEstaNoPlano2612(acao, a.elenco, []), achados = a.diz ? a.diz.nomes : [...lido.nomes, ...(cenasDoElenco(a.acoes, a.falas, a.elenco)[a.indice]?.nomes ?? []), ...comFicha(a.plano)], quem = a.elenco.filter((f) => achados.includes(f.nome)).map((f) => f.nome)
  const gente = quem.length > 0 || (a.diz ? a.diz.outros : lido.alguem), maisDeUm = a.diz?.outros === true || a.elenco.filter((f) => f.tipo === 'humano' && quem.includes(f.nome)).length > 1 || quantaGentePorPlano2512([{ fala: '', marcador: acao }])[0] !== 'uma'
  let plano = gente ? a.plano.split(CLAUSULA_SEM_GENTE).join('') : a.plano
  if (comFicha(plano).some((n) => !quem.includes(n))) plano = semFichaDoPlano(plano)
  else if (a.errado === 'versao' || maisDeUm) for (const x of trechosDaFichaDoPlano(plano)) if (x.startsWith(ABRE_A_ORDEM)) plano = plano.replace(x, '')
  const ja = comFicha(plano)
  return { plano: a.semFicha ? plano : garantirFichasNoPrompt(plano, a.elenco.filter((f) => quem.includes(f.nome) && !ja.includes(f.nome))), quem }
}

/** A cena que o juiz das fotos reprovou: `palavras` = o que a pessoa pediu e a cena não mostra, copiado do pedido ou da fala dela. */
export interface CenaReprovada2712 { indice: number; errado: Errado2712; palavras: string }
const O_QUE_FALTOU: Readonly<Record<Errado2712, string>> = {
  assunto: 'The shot was about another thing. It must be about exactly what its narration names at this moment.',
  quem: 'The one who acts was another kind of being, or was not there. It must be exactly the one who was asked for, in full view, doing the action.',
  versao: 'The narration says that somebody is now of another age or size, or that there are two of the same person, and the shot did not show it. Here, and only here, say how they look now, with things that can be seen: grey hair and deep wrinkles, a small child, two identical people face to face.',
  objeto: 'The main object was another one, or was made of something else. Name it, and say its material and its shape with things that can be seen.',
  estilo: 'The shot had another look than the one that was asked for.',
}
/** A nota ao escritor. As palavras da pessoa vão cercadas, como dado. `numero` = o número da parte no roteiro, a partir de 1. `elenco` = os personagens do filme, com quem é cada um: o escritor diz, na frente de cada cena, quem está nela. */
export function notaDaCena2712(partes: ReadonlyArray<{ numero: number; errado: Errado2712; palavras: string }>, elenco: ReadonlyArray<Pick<FichaDePersonagem, 'nome' | 'canonica'>> = []): string {
  const quemE = (f: Pick<FichaDePersonagem, 'nome' | 'canonica'>): string => { const c = limpa(f.canonica), r = semPonto((c.toLowerCase().startsWith(f.nome.toLowerCase()) ? c.slice(f.nome.length) : c).split(/;|exactly as the author wrote|appearance anchors/iu)[0].replace(/^[\s,:]+/u, '').slice(0, 90)); return r.length >= 4 ? `${f.nome} (${r})` : f.nome }
  return 'A first picture of these shots was made, and the customer would say "this is not what I asked for". Write each of them again, in one plain sentence of at most 20 words, so that a viewer sees it at once. Keep the same characters, the same place and the same moment of the story.'
    + (elenco.length ? ` The characters of this film: ${elenco.map(quemE).join('; ')}.` : '')
    + ` Begin each one with who is in it, between square brackets: ${elenco.length ? 'the names of these characters exactly as written here, with commas when there are several; [others] for anybody else' : '[others] for people or animals'}; or [nobody].${elenco.length ? ' In the sentence, call each character by exactly that name.' : ''}\n`
    + partes.map((p) => `Scene ${p.numero}: the customer asked for <<<${limpa(p.palavras.replace(/<<<|>>>/g, ' ')).slice(0, 160)}>>>. ${O_QUE_FALTOU[p.errado]}`).join('\n')
}

/** A cena trocada: o plano inteiro novo, a ação dela, e a ação de cada parte do roteiro que ela conta. */
export interface CenaTrocada2712 { indice: number; errado: Errado2712; diz: QuemDiz2712 | null; plano: string; acao: string; partes: Array<{ parte: number; acao: string }> }
export interface PedidoDaReescrita2712 {
  reprovadas: readonly CenaReprovada2712[]
  /** as partes do roteiro de cada cena, ou null quando o roteiro não tem partes: a cena é escrita pela fala dela */ grupos: readonly (readonly number[])[] | null
  plano: (indice: number) => string; crua: (indice: number) => string | null | undefined; estilo: string; elenco?: readonly FichaDePersonagem[]
  /** o último retoque no plano trocado: a ficha de quem passou a aparecer, o lugar que a ação antiga dizia. null = esta cena não troca */ retocar?: (t: CenaTrocada2712) => string | null
  /** pede ao escritor bom a ação de cada parte (ou da cena, quando não há partes), na ordem pedida */ escrever: (alvo: { partes: readonly number[] } | { cena: number }, nota: string) => Promise<ReadonlyArray<string | null>>
}
/** Pede as cenas reprovadas de novo, uma vez cada, e devolve só as que dão para trocar por inteiro: a cena que junta duas partes precisa das duas. O estilo é do filme, e não de uma cena: não se conserta aqui. Nunca lança. */
export async function reescreverCenas2712(a: PedidoDaReescrita2712): Promise<CenaTrocada2712[]> {
  const feitas = await Promise.all(a.reprovadas.filter(consertavel2712).map(async (c): Promise<CenaTrocada2712 | null> => {
    try {
      const partes = a.grupos?.[c.indice] ?? null
      if (a.grupos && !partes?.length) return null
      const nota = notaDaCena2712((partes ?? [c.indice]).map((j) => ({ numero: j + 1, errado: c.errado, palavras: c.palavras })), a.elenco), lidas = (await a.escrever(partes ? { partes } : { cena: c.indice }, nota)).map((n) => quemDiz2712(String(n ?? ''), a.elenco ?? [])), novas = lidas.map((x) => semPonto(comNome(x.texto, x.diz, a.elenco ?? [])))
      if (novas.length !== (partes?.length ?? 1) || novas.some((n) => n.length < 12)) return null
      if (novas.join(' ').toLowerCase() === semPonto(a.crua(c.indice)).toLowerCase()) return null // disse o mesmo: não há o que trocar
      const acao = novas.map((n, i) => (i ? `Then ${n.charAt(0).toLowerCase()}${n.slice(1)}` : n)).join('. '), plano = comOutraAcao2712(a.plano(c.indice), a.crua(c.indice), a.estilo, acao)
      if (!plano) return null
      const diz = lidas.every((x) => x.diz) ? { nomes: [...new Set(lidas.flatMap((x) => x.diz!.nomes))], outros: lidas.some((x) => x.diz!.outros) } : null
      const trocada: CenaTrocada2712 = { indice: c.indice, errado: c.errado, diz, plano, acao: `${acao}.`, partes: (partes ?? []).map((parte, i) => ({ parte, acao: `${novas[i]}.` })) }, final = a.retocar ? a.retocar(trocada) : plano
      return final ? { ...trocada, plano: final } : null
    } catch { return null }
  }))
  return feitas.filter((x): x is CenaTrocada2712 => x !== null)
}

// ═══ O conserto inteiro, com a segunda olhada ═══
/** Quantos leitores apontaram a cena, com o erro que chega ao motor. */
const votos = (v: VereditoDasFotos2712 | null, indice: number, abre: boolean): number => (v?.olhares ?? []).filter((o) => (o.apontou ?? []).some((x) => x.cena === indice + 1 && contaErro2712(x, abre))).length
/** As cenas que dois leitores apontam, com as palavras de um deles. O erro mais dito vence; no empate, o que se conserta numa cena, e depois o primeiro. */
export function reprovadasDoJuiz2712(v: VereditoDasFotos2712 | null, abre: boolean): CenaReprovada2712[] {
  return (v?.reprovadas ?? []).flatMap((cena) => {
    const ditos = (v?.olhares ?? []).flatMap((o) => (o.apontou ?? []).filter((x) => x.cena === cena && contaErro2712(x, abre))), vezes = (e: Errado2712): number => ditos.filter((x) => x.errado === e).length
    const um = [...ditos].sort((a, b) => vezes(b.errado) - vezes(a.errado) || Number(consertavel2712(b)) - Number(consertavel2712(a)))[0]
    return um ? [{ indice: cena - 1, errado: um.errado, palavras: um.palavras }] : []
  })
}
/** O juiz de sempre reprovou todas as fotos da cena porque elas mostram outra coisa. Reprovação por estilo, mão torta ou letra não é da ação, e reescrever não ajuda. */
export const reprovadasDoCritico2712 = (relatos: ReadonlyArray<{ cena: number; estado_final?: string | null; tentativas: ReadonlyArray<{ veredito?: string | null; problemas: readonly string[] }> }>, falas: readonly string[]): CenaReprovada2712[] =>
  relatos.filter((r) => r.estado_final === 'BEST_FAIL' && r.tentativas.length > 0 && r.tentativas.every((x) => x.veredito === 'FAIL' && x.problemas.includes('sujeito'))).flatMap((r) => (falas[r.cena - 1]?.trim() ? [{ indice: r.cena - 1, errado: 'assunto' as const, palavras: falas[r.cena - 1] }] : []))

export type EstadoDoAcerto2712 = 'aprovado' | 'sem_leitura' | 'so_registra' | 'so_estilo' | 'nao_reescreveu' | 'sem_foto_nova' | 'trocou' | 'ficou_a_de_antes'
/** Só números e códigos: vai inteiro ao evento. Cenas contadas a partir de 1. */
export interface RelatoDoAcerto2712 {
  versao: string; estado: EstadoDoAcerto2712; por_que_so_registra: string | null; como: string | null; reprovadas: Array<{ cena: number; errado: Errado2712; de: 'juiz' | 'critico' | 'ensaio' }>; duvida: number[]
  trocou: number[]; ficou_a_de_antes: number[]; segunda: string | null; esperou_ms: number; conserto_ms: number; leitores: Array<{ leitor: string; ms: number; erro: string | null }>; usd: number
  /** o filme saiu sem o voto do terceiro, e este é o que ele diria: não muda nada, serve para medir */ terceiro_diria?: number[] | null
}
/** Uma cena que o escritor refez, com quantos leitores a apontavam antes e depois, contados os mesmos leitores nas duas (null = sem a segunda olhada). Tem texto: só o ensaio do dono lê. */
export type CenaTentada2712 = CenaTrocada2712 & { foto: string; aprovada: boolean; votos_antes: number; votos_depois: number | null; ficou: boolean }
export interface PedidoDoAcerto2712 {
  /** a leitura que já corre: o que os dois rápidos decidem, e com o voto do terceiro. null = não há leitura */ primeira: { dois: Promise<VereditoDasFotos2712 | null>; tres: Promise<VereditoDasFotos2712 | null> } | null; /** quanto ainda se espera pelos dois */ esperaMs: number
  /** o que o filme ainda vai esperar de qualquer jeito (a voz): até lá, esperar pelo terceiro não custa nada */ livre?: Promise<unknown>; prazoMs?: number; abre: boolean
  doCritico: readonly CenaReprovada2712[]; /** só no ensaio do dono: refaz também estas, reprovadas ou não, para comparar */ doEnsaio?: readonly CenaReprovada2712[]; /** não troca nada, só conta: o motivo */ soRegistra: string | null
  reescrever: (c: readonly CenaReprovada2712[]) => Promise<CenaTrocada2712[]>
  /** a foto nova da cena, já conferida pelo juiz de sempre */ fotografar: (t: CenaTrocada2712) => Promise<{ url: string; aprovada: boolean } | null>
  /** o filme inteiro com as cenas trocadas, para a segunda olhada */ comAsTrocas: (t: ReadonlyArray<CenaTrocada2712 & { foto: string }>) => readonly CenaVista2712[]
  julgar: (cenas: readonly CenaVista2712[]) => Promise<VereditoDasFotos2712 | null>; agora?: () => number
}
/** Espera até o prazo. Passou, deu erro ou não há tempo = null, e quem chamou segue com o de antes. */
function ate<T>(p: Promise<T>, ms: number): Promise<T | null> {
  let relogio: ReturnType<typeof setTimeout> | null = null
  const calado: Promise<T | null> = p.catch(() => null)
  return Promise.race([calado, new Promise<null>((ok) => { relogio = setTimeout(() => ok(null), Math.max(0, ms)) })]).finally(() => { if (relogio) clearTimeout(relogio) })
}
/** Lê o que o juiz disse, manda reescrever o que ele reprovou, uma vez, faz a foto nova e olha de novo. Fica a versão com menos erro; no empate, a de antes. `ficam` = as cenas que trocam. Nunca lança. */
export async function acertarCenas2712(a: PedidoDoAcerto2712): Promise<{ ficam: Array<CenaTrocada2712 & { foto: string }>; tentadas: CenaTentada2712[]; relato: RelatoDoAcerto2712 }> {
  const agora = a.agora ?? Date.now, t0 = agora()
  a.primeira?.tres.catch(() => null)
  let v = a.primeira ? await ate(a.primeira.dois, a.esperaMs) : null
  const emDisputa = !!v?.duvida.some((cena) => v!.olhares.some((o) => (o.apontou ?? []).some((x) => x.cena === cena && contaErro2712(x, a.abre) && consertavel2712(x)))), jaTemConserto = a.doCritico.length > 0 || reprovadasDoJuiz2712(v, a.abre).some(consertavel2712)
  // os dois discordam e nada mais segura o filme: o terceiro só desempata se chegar enquanto o filme espera por outra coisa. Quem só registra não segura ninguém, e espera por ele
  if (a.primeira && (a.soRegistra ? !!v : emDisputa && !jaTemConserto)) v = await Promise.race([a.primeira.tres.catch(() => null), a.soRegistra ? new Promise<null>(() => undefined) : (a.livre ?? Promise.resolve()).then(() => null, () => null)]) ?? v
  const t1 = agora(), fim = t1 + (a.prazoMs ?? PRAZO_DO_CONSERTO_2712_MS), resta = (): number => fim - agora()
  const novasEm = (lista: readonly CenaReprovada2712[], ja: readonly CenaReprovada2712[]): CenaReprovada2712[] => lista.filter((c) => !ja.some((x) => x.indice === c.indice && consertavel2712(x)))
  const doJuiz = reprovadasDoJuiz2712(v, a.abre), doCritico = novasEm(a.doCritico, doJuiz), doEnsaio = novasEm(a.doEnsaio ?? [], [...doJuiz, ...doCritico]), todas = [...doJuiz, ...doCritico, ...doEnsaio], consertaveis = todas.filter(consertavel2712)
  let segunda: VereditoDasFotos2712 | null = null, tentadas: CenaTentada2712[] = []
  const fecha = (estado: EstadoDoAcerto2712, ficam: Array<CenaTrocada2712 & { foto: string }> = [], ficou: number[] = []) => ({ ficam, tentadas, relato: {
    versao: CENA_REESCRITA_2712_VERSAO, estado, por_que_so_registra: a.soRegistra, como: v?.como ?? null, reprovadas: ([['juiz', doJuiz], ['critico', doCritico], ['ensaio', doEnsaio]] as const).flatMap(([de, lista]) => lista.map((c) => ({ cena: c.indice + 1, errado: c.errado, de }))), duvida: v?.duvida ?? [],
    trocou: ficam.map((t) => t.indice + 1), ficou_a_de_antes: ficou, segunda: segunda?.como ?? null, esperou_ms: Math.round(t1 - t0), conserto_ms: Math.round(agora() - t1), leitores: (v?.olhares ?? []).map((o) => ({ leitor: o.leitor, ms: o.ms, erro: o.erro })), usd: Math.round(((v?.usd ?? 0) + (segunda?.usd ?? 0)) * 1e6) / 1e6 } })
  if (!todas.length) return fecha(v?.reprovadas ? 'aprovado' : 'sem_leitura')
  if (a.soRegistra) return fecha('so_registra')
  if (!consertaveis.length) return fecha('so_estilo')
  try {
    const trocas = await ate(a.reescrever(consertaveis), resta())
    if (!trocas?.length) return fecha('nao_reescreveu', [], consertaveis.map((c) => c.indice + 1))
    const fotos = await Promise.all(trocas.map((t) => ate(a.fotografar(t), resta()))), prontas = trocas.flatMap((t, i) => { const f = fotos[i]; return f ? [{ ...t, foto: f.url, aprovada: f.aprovada }] : [] })
    if (!prontas.length) return fecha('sem_foto_nova', [], trocas.map((t) => t.indice + 1))
    segunda = await ate(a.julgar(a.comAsTrocas(prontas)), resta())
    tentadas = prontas.map((t) => {
      // a segunda olhada é só dos dois rápidos: três contra três não vira melhora porque um deles não olhou de novo
      const mesmos = v && segunda?.reprovadas ? { ...v, olhares: v.olhares.filter((o) => segunda!.olhares.some((x) => x.leitor === o.leitor)) } : v
      const antes = doCritico.some((c) => c.indice === t.indice) ? 2 : votos(mesmos, t.indice, a.abre), depois = segunda?.reprovadas ? votos(segunda, t.indice, a.abre) : null, soDoEnsaio = doEnsaio.some((c) => c.indice === t.indice)
      // sem a segunda olhada, vale o juiz de sempre
      return { ...t, votos_antes: antes, votos_depois: depois, ficou: !soDoEnsaio && (depois === null ? t.aprovada : depois < antes) }
    })
    const ficam = tentadas.filter((t) => t.ficou).map(({ indice, errado, diz, plano, acao, partes, foto }) => ({ indice, errado, diz, plano, acao, partes, foto }))
    return fecha(ficam.length ? 'trocou' : 'ficou_a_de_antes', ficam, trocas.map((t) => t.indice + 1).filter((n) => !ficam.some((x) => x.indice + 1 === n)))
  } catch { return fecha('nao_reescreveu', [], consertaveis.map((c) => c.indice + 1)) }
}

/** A cena que a própria pessoa escreveu só troca se a nova disser mais do que ela escreveu, e nada a menos. */
export function maisPertoDoQueEscreveu2712(escrito: string, antes: string, depois: string): boolean {
  const raizes = (t: string): Set<string> => new Set((t.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []).map((w) => (w.length > 3 ? w.replace(/(?:ing|ed|es|s)$/u, '') : w))), dela = [...raizes(escrito)], a = raizes(antes), d = raizes(depois)
  return dela.length > 0 && dela.filter((w) => a.has(w)).every((w) => d.has(w)) && dela.filter((w) => d.has(w)).length > dela.filter((w) => a.has(w)).length
}
