// KINEO-FALA-DOS-PERSONAGENS-2511 [dono 25/11 17:48: NOTA 10 aos dois filmes com fala; "um vídeo que fala com o motor sincronizado e o som junto", "não quero
// deixar mais caro", "não quero correr o risco de falhar", "não quero erros"; decisão: docs/estrategia/DECISAO-PERSONAGEM-FALANDO-2511.md] — o modo
// "personagens falam" do filme grátis de 15 s: UM pedido ao Gemini Omni Flash 1.2 com a fala escrita no plano e o áudio nativo do motor (incluído no preço
// por segundo). Nenhuma etapa de voz nem de sincronia à parte; o mesmo débito. Este módulo é PURO (sem rede, sem banco): a chave, o pedido do corpo, a leitura
// das falas do roteiro, a voz de cada personagem pela ficha, o pedido falado ao Gemini e a conferência da fala (as palavras ditas × as escritas).
//
// Onde entra: só onde o Gemini entra (referência admitida, clipe de 15 s). Fora disso, ou se o Gemini cair para o Kling 4 (a entrada guardada do Kling 4 é a de
// hoje, com "Mouth closed"), o filme sai NARRADO como hoje, e o claim grava o motivo. O cliente nunca vê erro por causa do modo.
// Formato aceito (1ª entrega: só o roteiro do autor, 'verbatim'): cada seção do roteiro traz uma ou mais linhas "Nome: fala" (aspas opcionais), o Nome é um
// dos personagens COM referência (no máximo 2), até ~2,2 palavras por segundo do plano. Texto fora do formato, nome fora do elenco ou fala longa = narrado.
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { ambienteDoFilme3112, cortes3112, enquadrarAmbiente3112, linhasAmbiente3112, type Corte3112 } from './cameraAmbiente3112'
import { cenaSegura3112 } from './acao3112'
import { apoioAnimal3112, alvo3112, descreverFixos3112, fixosDoFilme3112, pose3112, tempoDeFala3112, tempos3112 } from './continuidade3112'
import { coreografia0101 } from './umaTomada0101'
import { gestoDoOuvinte0101, quadroEmMovimento3112, reacoes3112, separarReacao3112, type Reacao3112 } from './conversaComMovimento3112'
import { nomeFamoso2512, quadroDoPlano2512, roupaDaFicha2512, semCameraQueAnda2512, semONome2512, trocarNome2512, cabecaSemNome2512, type FichaNoQuadro2512 } from '@/lib/cinematic/quadroFalado2512' // KINEO-QUADRO-FALADO-2512
// [CEO 25/11] o piso do filme FALADO (12 palavras), lido pelos dois portões de tamanho; mora no módulo sem import para o escritor do servidor ler sem a régua
export { PALAVRAS_MIN_NO_FILME_FALADO_2511, falasDoRoteiroSemElenco2511, roteiroFaladoNoPortao2511 } from '@/lib/cinematic/roteiroFalado2511'
import { PALAVRAS_MIN_NO_FILME_FALADO_2511 } from '@/lib/cinematic/roteiroFalado2511' // KINEO-FALA-NO-ENSAIO-2611 — o piso do falado, também no ensaio
import { semFichaDoPlano } from '@/lib/cinematic/fichaReprovada1911'
import { ANTES_DE_OUTRA_PESSOA_2511, semMedidaDeEstilo2412, FRASE_REFERENCIA_PESSOA, FRASE_SEGUNDA_PESSOA, FRASE_REFERENCIA_DESENHO, FRASE_SEGUNDA_DESENHO } from '@/lib/cinematic/referenciaUnica2411' // [revisora 52b12696, boca errada] o mesmo corte da régua
import { falanteConhecido2511, falanteAdulto2511, falanteBicho2412 } from '@/lib/cinematic/reguaDaPessoaNaFala2511' // [revisora 392f0a52, T1 e T2] quem fala
import { maiorSequenciaComum } from '@/lib/captionScriptSpelling'
import { NO_READABLE_TEXT_SUFFIX } from '@/lib/cinematic/sceneStyle'
import { especieDaFicha2412, vozDoBicho2412 } from '@/lib/cinematic/bichoFala2412' // KINEO-BICHO-FALA-2412

export const FALA_DOS_PERSONAGENS_2511_VERSAO = 'fala_dos_personagens_2511_v1'
export type ModoFalaDosPersonagens2511 = 'off' | 'internal' | 'public'
/** 'internal' = só a lista EXATA da casa; cliente e 'off' = o pedido de hoje, byte a byte (nenhum campo novo). Voltar: 'off'. */
export const FALA_DOS_PERSONAGENS_2511: ModoFalaDosPersonagens2511 = 'public'
export const falaDosPersonagensLigada = (modo: ModoFalaDosPersonagens2511, email: string | null | undefined): boolean =>
  modo === 'public' || (modo === 'internal' && contaDaCasaExata(email))

/** [CEO 25/11, contrato combinado com o GPT] o corpo do pedido: voice_mode 'characters' = o modo falado; 'narrator', qualquer outra coisa ou nada = o narrador de
 *  sempre (o pedido de hoje, byte a byte). Não depende de script_mode: o roteiro do cliente ou o do nosso escritor, com linhas "Nome: fala", vale igual. */
export type VozDoFilme2511 = 'narrador' | 'personagens'
export function vozPedida2511(body: unknown): VozDoFilme2511 {
  const v = body && typeof body === 'object' ? (body as { voice_mode?: unknown }).voice_mode : undefined
  return v === 'characters' ? 'personagens' : 'narrador'
}

export type MotivoNarrado2511 =
  | 'lingua' | 'sem_gemini' | 'sem_referencia' | 'roteiro_sem_falas' | 'fala_fora_do_formato' | 'falante_fora_do_elenco' | 'fala_longa'
  | 'planos_desencontrados' | 'falante_fora_do_plano' | 'plano_sem_cauda' | 'fala_com_pessoa_real' | 'gemini_recusou_no_envio' | 'gemini_caiu'
  | 'falante_conhecido' /* [T1] quem fala é figura conhecida, pessoa real, personagem de obra ou de marca */ | 'falante_menor' /* [T2] filme fotorreal: quem fala não é adulto provado */
  | 'fala_moderada' /* KINEO-FALA-PARA-CLIENTE-2611 (2) as falas não passaram na moderação (ou a moderação não respondeu): narrado */
export type LinhaDeFala2511 = { ref: 0 | 1; nome: string; texto: string }
/** O marcador que viaja no claim (kling4_trial.fala_2511) e que o compose lê. */
export type MarcadorDaFala2511 = { versao: string; pedida: 'characters'; modo: 'falado' | 'narrado'; motivo: MotivoNarrado2511 | null; falas?: LinhaDeFala2511[][]; cortes_3112?: Corte3112[] }

/** [revisora 392f0a52, T4] no modo falado não há narração a medir: o tempo de cada plano no pedido FALADO sai das palavras (duracoesDaFala2511), e o teto é
 *  de 3 palavras por segundo do plano repartido (fala rápida, ainda natural). No filme inteiro: até 45 palavras (3 × 15 s). O roteiro-limite do escritor (até 8
 *  por seção, 25 a 35 no filme) sempre cabe. */
export const PALAVRAS_POR_SEGUNDO_2511 = 3
export const PALAVRAS_NO_FILME_2511 = 45
/** O piso de cada plano no pedido falado (o plano calado também fica na tela). */
export const PISO_DO_PLANO_FALADO_2511 = 2
const palavras = (t: string) => String(t ?? '').trim().split(/\s+/u).filter(Boolean)
const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const limpaFala = (t: string) => String(t ?? '').replace(/\s+/gu, ' ').trim().replace(/^["“”'‘’]+|["“”'‘’]+$/gu, '').trim().replace(/["“”]/gu, "'")

/** As falas de cada plano, lidas da fala (voiceover) de cada plano. `nomes[k]` = os nomes do personagem da referência k (o 1º é o que vai ao motor).
 *  `planos` = quantos planos o pedido tem (a fala de cada plano é uma entrada). Fora do formato = o motivo (o filme sai narrado). */
export function lerFalas2511(falasDosPlanos: ReadonlyArray<string>, nomes: ReadonlyArray<ReadonlyArray<string>>, planos: number):
  { falas: LinhaDeFala2511[][] } | { motivo: MotivoNarrado2511 } {
  if (!Array.isArray(falasDosPlanos) || falasDosPlanos.length === 0 || falasDosPlanos.length !== planos) return { motivo: 'planos_desencontrados' }
  const rotulos: Array<{ re: string; ref: 0 | 1; nome: string }> = []
  nomes.slice(0, 2).forEach((lista, k) => {
    const principal = String(lista?.[0] ?? '').trim()
    for (const n of lista ?? []) { const t = String(n ?? '').trim(); if (t) rotulos.push({ re: escapa(t), ref: k as 0 | 1, nome: principal || t }) }
  })
  if (!rotulos.length) return { motivo: 'sem_referencia' }
  rotulos.sort((a, b) => b.re.length - a.re.length)
  // "Nome:" no começo do texto ou depois de um fim de frase/aspas; o nome inteiro, sem letra colada
  const rotulo = new RegExp(`(^|[.!?…"”'’]\\s*|\\n\\s*)(${rotulos.map((r) => r.re).join('|')})\\s*:`, 'giu')
  const qualquerRotulo = /(^|[.!?…"”'’]\s*|\n\s*)(\p{Lu}[\p{L}'’.-]*(?:\s+\p{Lu}[\p{L}'’.-]*){0,2})\s*:/u
  const falas: LinhaDeFala2511[][] = []
  for (let i = 0; i < falasDosPlanos.length; i++) {
    const texto = String(falasDosPlanos[i] ?? '').trim()
    const linhas: LinhaDeFala2511[] = []
    if (texto) {
      const marcas = [...texto.matchAll(rotulo)]
      if (!marcas.length) return { motivo: qualquerRotulo.test(texto) ? 'falante_fora_do_elenco' : 'fala_fora_do_formato' }
      const inicio = (marcas[0].index ?? 0) + marcas[0][1].length
      if (texto.slice(0, inicio).trim()) return { motivo: 'fala_fora_do_formato' }
      for (let j = 0; j < marcas.length; j++) {
        const m = marcas[j], ini = (m.index ?? 0) + m[0].length, fim = j + 1 < marcas.length ? (marcas[j + 1].index ?? texto.length) + marcas[j + 1][1].length : texto.length
        const fala = limpaFala(texto.slice(ini, fim))
        if (!fala) return { motivo: 'fala_fora_do_formato' }
        if (qualquerRotulo.test(' ' + fala)) return { motivo: 'falante_fora_do_elenco' } // "Tom: …" no meio de uma fala de quem tem referência
        const r = rotulos.find((x) => new RegExp(`^${x.re}$`, 'iu').test(m[2].trim()))!
        linhas.push({ ref: r.ref, nome: r.nome, texto: fala })
      }
    }
    falas.push(linhas)
  }
  if (!falas.some((l) => l.length)) return { motivo: 'roteiro_sem_falas' }
  if (falas.flat().reduce((s, l) => s + palavras(l.texto).length, 0) > PALAVRAS_NO_FILME_2511) return { motivo: 'fala_longa' }
  return { falas }
}

/** [T4] O tempo de cada plano no pedido FALADO: o piso de 2 s para cada um e o resto dos 15 s repartido pelas palavras (maior resto), inteiros, soma 15.
 *  Sem nenhuma palavra = partes iguais. Fora do formato (planos demais para o piso) = null. */
export function duracoesDaFala2511(falas: ReadonlyArray<ReadonlyArray<LinhaDeFala2511>>, total = 15): number[] | null {
  const n = falas.length
  if (!n || n * PISO_DO_PLANO_FALADO_2511 > total) return null
  const w = falas.map((l) => l.reduce((s, x) => s + palavras(x.texto).length, 0))
  const letras = falas.map((l) => l.reduce((s, x) => s + x.texto.length, 0)) // no empate de palavras, o plano de 3 s fica com a fala mais curta de dizer
  const W = w.reduce((a, b) => a + b, 0), resto = total - n * PISO_DO_PLANO_FALADO_2511
  const quota = w.map((x) => (W ? (resto * x) / W : resto / n))
  const d = quota.map((q) => PISO_DO_PLANO_FALADO_2511 + Math.floor(q))
  let falta = total - d.reduce((a, b) => a + b, 0)
  const ordem = quota.map((q, i) => [q - Math.floor(q), i] as const).sort((a, b) => b[0] - a[0] || Number(b[1] === n - 1) - Number(a[1] === n - 1) || letras[b[1]] - letras[a[1]] || a[1] - b[1]) // FIM-COM-FOLGA-2512: no empate o segundo que sobra vai primeiro ao ÚLTIMO plano (8, 8, 8 e 8 palavras davam 4, 4, 4 e 3: a última fala era cortada no fim do filme)
  for (let k = 0; falta > 0; k = (k + 1) % n, falta--) d[ordem[k][1]]++
  return d
}

// Quando a estimativa por letras não fecha, vale a mesma admissão por palavras do filme anterior.
export function temposDaConversa3112(falas: ReadonlyArray<ReadonlyArray<LinhaDeFala2511>>) {
  const textos = falas.map(p => p.map(l => l.texto).join(' '))
  const novos = tempos3112(textos)
  if (novos) return novos
  const antigos = duracoesDaFala2511(falas)
  if (!antigos || textos.some((t, i) => palavras(t).length > Math.floor(PALAVRAS_POR_SEGUNDO_2511 * antigos[i]))) return null
  const alvo = Math.min(6, Math.ceil(tempoDeFala3112(textos[3], true)))
  while (antigos[3] < alvo) {
    const folga = antigos.slice(0, 3).map((d, i) =>
      d - Math.max(3, Math.ceil(palavras(textos[i]).length / PALAVRAS_POR_SEGUNDO_2511), Math.ceil(tempoDeFala3112(textos[i]))))
    const i = folga.indexOf(Math.max(...folga))
    if (folga[i] < 1) break
    antigos[i]--
    antigos[3]++
  }
  return antigos
}

/** [T1 e T2] quem fala pode falar: nenhuma figura conhecida, pessoa real, personagem de obra ou de marca; no filme FOTORREAL, só adulto provado (falha
 *  fechada). `fichas[k]` = a ficha do personagem da referência k (nome, núcleo, canônica); sem ficha = só os nomes (sem sinal de adulto = barra). */
/** KINEO-BICHO-FALA-2412 — a prova de adulto vale também no DESENHO (`estilizado` já não a pula). Com a chave da conta (`bicho`), quem não é gente passa sem
 *  idade, desde que nada nele nem na fala diga filhote ou menor. */
export function admitirFalantes2511(falas: ReadonlyArray<ReadonlyArray<LinhaDeFala2511>>, fichas: ReadonlyArray<{ nome?: unknown; nucleo?: unknown; canonica?: unknown; tipo?: unknown } | null>,
  nomes: ReadonlyArray<ReadonlyArray<string>>, estilizado: boolean, bicho = false): MotivoNarrado2511 | null {
  void estilizado
  const quem = [...new Set(falas.flat().map((l) => l.ref))]
  for (const r of quem) {
    const f = fichas[r] ?? { nome: nomes[r]?.[0], nucleo: nomes[r]?.[1] ?? nomes[r]?.[0] }
    if (falanteConhecido2511(f) || (nomes[r] ?? []).some((n) => falanteConhecido2511({ nome: n }))) return 'falante_conhecido'
  }
  for (const r of quem) {
    const f = fichas[r] ?? { nome: nomes[r]?.[0], nucleo: nomes[r]?.[1] ?? nomes[r]?.[0] }
    const ditas = falas.flat().map((l) => l.texto), tipo = fichas[r]?.tipo, ficha = bicho ? semMedidaDeEstilo2412(f) : f // KINEO-ESTILO-NAO-E-IDADE-2412: o "3D" da nossa frase de estilo não é idade
    if (bicho && (tipo === 'animal' || tipo === 'criatura') ? !falanteBicho2412(ficha, ditas) : !falanteAdulto2511(ficha, ditas)) return 'falante_menor'
  }
  return null
}

// [CEO 25/11, combinado com a 2c5749dd (volta 7): REGRA ÚNICA DO RÓTULO] quem fala pelo PAPEL usa o NÚCLEO do papel ("Keeper", "Captain"). O personagem COM nome
// ("a pirate captain named Rosa") fica no elenco só como "Rosa", e o escritor não põe nome de gente no rótulo: o leitor aceita também o núcleo do papel
// dele, tirado da canônica ("Rosa, a pirate captain, …" → "captain"). Só quando o papel é ÚNICO entre os falantes e não é o nome de outro (ambíguo = não
// casa = narrado). Sem o aposto na canônica (só o nome), nada muda. Os nomes que vão ao motor e às frases da referência NÃO mudam (só a leitura das falas).
const escapaPapel = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** O núcleo do papel na canônica: a 1ª oração depois do nome, "a/an/the … X" (sem o "named …"), X = a última palavra. Sem isso, null. */
/** KINEO-FALA-PARA-CLIENTE-2611 — a lista de preposições do escritor (lib/cinematic/escritorDeDialogo2511.ts, nucleoDoPapel2511), copiada: o leitor e o escritor cortam igual. */
const PREPOSICAO_DO_PAPEL_2611 = /^(?:in|on|of|at|for|de|du|da|del|from|with|without|to|by|under|over|about|after|before|behind|near|inside|outside|on-call)$/i
export function papelDaFicha2511(f: { nome?: unknown; nucleo?: unknown; canonica?: unknown } | null | undefined): string | null {
  let t = typeof f?.canonica === 'string' ? f.canonica.trim() : ''
  for (const n of [f?.nome, f?.nucleo]) if (typeof n === 'string' && n.trim()) t = t.replace(new RegExp('^' + escapaPapel(n.trim()) + '(?:\\s*[,:—–-]\\s*|\\s+(?:is|was)\\s+)', 'iu'), '')
  const inteira = (t.split(/[,;.\n]/u)[0] ?? '').replace(/\s+(?:named|called|who|that|which|whose)\s+.*$/iu, '').trim()
  // [revisora 52b12696, boca errada] "the wife of the captain" é a ESPOSA, não o capitão: corta antes de of/by/with/beside/… (o corte da régua). Com "'s"
  // ("the captain's wife") o substantivo antes é de OUTRA pessoa: sem papel. Sem isso, "Captain:" saía da boca da Mara.
  const corte = ANTES_DE_OUTRA_PESSOA_2511.exec(inteira)
  if (corte && /^['’]s$/iu.test(corte[0])) return null
  const antesDoOutro = corte ? inteira.slice(0, corte.index).trim() : inteira
  // [KINEO-FALA-PARA-CLIENTE-2611 · CEO 26/11, o autor do escritor] o papel com preposição tem o núcleo ANTES dela, como o escritor grava o rótulo
  // (nucleoDoPapel2511): "a nurse in training" = nurse, "a doctor on call" = doctor, "a chef de cuisine" = chef. A mesma lista de preposições do escritor;
  // sem isso "Nurse:" (o rótulo do escritor) não casava com "training" e a fala caía para o narrado (ou ia à boca de outro).
  const ws2611 = antesDoOutro.split(/\s+/u), ip2611 = ws2611.findIndex((w, k) => k > 1 && PREPOSICAO_DO_PAPEL_2611.test(w))
  const oracao = ip2611 > 0 ? ws2611.slice(0, ip2611).join(' ') : antesDoOutro
  // [2611] a idade escrita ("a 30-year-old nurse") é palavra do aposto: com a régua única (adulto só por idade) toda ficha de adulto a tem, e sem isto o papel
  // nunca saía de ficha de adulto (o rótulo do escritor caía para o narrado). O núcleo continua só letras (abaixo).
  const m = /^(?:a|an|the)\s+((?:[\p{L}\p{N}'’-]+\s+){0,3}[\p{L}'’-]+)$/iu.exec(oracao)
  if (!m) return null
  const nucleo = (m[1].split(/\s+/u).pop() ?? '').toLowerCase()
  return nucleo.length >= 3 && nucleo.length <= 20 && /^\p{L}+$/u.test(nucleo) ? nucleo : null
}
/** Os nomes que o leitor das falas aceita para cada referência: os de sempre + o núcleo do papel, quando ele é único e não é o nome de outro. */
export function nomesDaFala2511(nomes: ReadonlyArray<ReadonlyArray<string>>, fichas: ReadonlyArray<{ nome?: unknown; nucleo?: unknown; canonica?: unknown } | null>): string[][] {
  const papeis = nomes.map((_, k) => papelDaFicha2511(fichas[k] ?? null))
  return nomes.map((lista, k) => {
    const p = papeis[k]
    const outro = (q: string) => nomes.some((l, j) => j !== k && l.some((n) => String(n).trim().toLowerCase() === q))
    if (!p || papeis.filter((x) => x === p).length > 1 || outro(p) || lista.some((n) => String(n).trim().toLowerCase() === p)) return [...lista]
    return [...lista, p]
  })
}

/** A voz do personagem, pela ficha (idade, gênero, tipo): nunca sotaque, nunca nome de pessoa real. */
export function vozDaFicha2511(f: { nome?: unknown; genero?: unknown; tipo?: unknown; canonica?: unknown } | null | undefined, estilizado: boolean, bicho = false): string {
  if (bicho && (f?.tipo === 'animal' || f?.tipo === 'criatura')) return vozDoBicho2412(f) // KINEO-BICHO-FALA-2412
  const c = typeof f?.canonica === 'string' ? f.canonica : ''
  const faixa = /(?<![\p{L}\p{N}])([1-9][0-9])\s*(?:-|–|to)\s*([1-9][0-9])(?![\p{N}])/u.exec(c) ?? /(?<![\p{L}\p{N}])([1-9][0-9])[\s-]*(?:years?|yrs?)[\s-]*old/iu.exec(c)
  const idade = faixa ? (Number(faixa[1]) + Number(faixa[2] ?? faixa[1])) / 2 : null
  const crianca = /(?<![\p{L}\p{N}])(?:child|kid|boy|girl|baby|toddler|teen\p{L}*|criança|menin\p{L}*|garot\p{L}*)(?![\p{L}\p{N}])/iu.test(c)
  const faixaEtaria = crianca ? 'child' : idade === null ? '' : idade >= 50 ? 'older' : idade <= 25 ? 'young' : 'adult'
  const genero = f?.genero === 'man' ? (crianca ? "boy's" : "man's") : f?.genero === 'woman' ? (crianca ? "girl's" : "woman's") : ''
  const desenho = estilizado || (f?.tipo !== undefined && f?.tipo !== 'humano') ? 'cartoon' : ''
  const partes = [faixaEtaria === 'child' && genero ? '' : faixaEtaria, desenho, genero].filter(Boolean)
  return `speaks in a clear, natural ${partes.length ? partes.join(' ') + ' ' : ''}voice`.replace(/\s+/g, ' ')
}

/** O registro acompanha a ficha, independentemente da ordem das falas. */
export function vozesDaDupla2812(fichas: readonly FichaNoQuadro2512[]): string[] {
  const vozes = fichas.map((f) => vozDaFicha2511(f, true, true))
  if (vozes.length !== 2) return vozes
  const altura = (s: string) => /\bhigh\b/i.test(s) ? 1 : /\b(?:deep|low)\b/i.test(s) ? -1 : 0
  // A altura escrita na ficha prevalece sobre a que viria da espécie.
  const tons = vozes.map((v, i) => {
    const dada = String(fichas[i]?.canonica ?? '').match(/\b(?:high|low|deep)(?:[- ]pitched)? voice\b/i)
    if (dada) return 3 * altura(dada[0])
    const ficha = String(fichas[i]?.canonica ?? '').split(/\s+(?:with|in|wearing|holding|carrying)\s+/i, 1)[0]
      .replace(/\b\d+[\s-]+years?[\s-]+old\b/gi, '')
    if (/\b(?:panicking|nervous|scared|bossy|excited)\b/i.test(ficha)) return 2
    if (/\b(?:calm|sleepy|wise|old|gentle|lazy)\b/i.test(ficha)) return -2
    return altura(v)
  })
  const timbre = (voz: string) => voz.split(/ (?:older |adult |young )?cartoon/)[0]
  if (!tons[0] && !tons[1] && fichas[0]?.genero !== fichas[1]?.genero && timbre(vozes[0]) !== timbre(vozes[1])) return vozes
  const aguda = tons[0] !== tons[1] ? (tons[0] > tons[1] ? 0 : 1) : String(fichas[0]?.nome).toLowerCase() < String(fichas[1]?.nome).toLowerCase() ? 0 : 1
  return vozes.map((v, i) => {
    if (Math.abs(tons[i]) < 2 && Math.sign(tons[0]) !== Math.sign(tons[1]) && tons[i] && Math.sign(tons[i]) === altura(v)) return v
    const [cor, voz, jeito = ''] = v.slice('speaks in a '.length).split(/ ((?:older |adult |young )?cartoon(?: (?:man|woman)'s)? voice)/)
    const tracos = (cor + jeito).split(/, | and /).filter((t) => !/^(?:high|light|quick|fast|low|deep|slow|unhurried|lively)$/.test(t))
    return 'speaks in a ' + (i === aguda ? 'high, light, quick ' : 'low, deep, slow ') + [voz, ...tracos].join(', ')
  })
}

const BICOS_2812 = new Set(('owl bird parrot crow raven eagle hawk falcon pigeon dove duck goose swan chicken hen rooster penguin flamingo peacock pelican seagull gull toucan ostrich emu vulture ' +
  'woodpecker hummingbird robin sparrow canary turkey cockatoo cockatiel macaw parakeet budgie magpie heron stork crane pheasant partridge quail cassowary kiwi puffin albatross griffin gryphon phoenix platypus').split(' '))
function bocaDaDupla2812(f: FichaNoQuadro2512 | undefined, fala: boolean): string {
  const e = especieDaFicha2412(String(f?.canonica ?? ''))
  if (e && ['maquina', 'comida', 'natureza'].includes(e.grupo)) return fala ? 'mouth or face moving' : 'face still'
  return (e && BICOS_2812.has(e.palavra) ? 'beak' : 'mouth') + (fala ? ' moving' : ' closed')
}
const REF_RE = /@Image([12])\b/g
/** FIM-COM-FOLGA-2512 — no último plano com fala, o motor sabe que a voz acaba antes do corte final. */
export const FIM_COM_FOLGA_2512 = 'This last line is fully spoken half a second before the film ends.'
/** A cauda que todo plano do Kling 4 grátis leva (lib/cinematic/filmQuality.ts). No modo falado ela sai do texto do GEMINI (o do Kling 4 fica igual). */
const ORDINAL_DA_REFERENCIA_0112 = ['first', 'second'] as const // KINEO-FILTROS-2-3-0112 (a)
export const CAUDA_DA_BOCA_2511 = ' Mouth closed, no speaking.'
export type EntradaFaladaDoGemini = { prompt: string; image_urls: string[]; duration: number; resolution: '720p'; aspect_ratio: '9:16' }

// As referências fixam os lados. O texto de cena pode trazer duas ações da mesma tomada em cortes consecutivos.
function planoDaDupla2812(corpo: string, r: number, nomes: string[], fichas: readonly FichaNoQuadro2512[], cenas: string[], k: number, originais?: readonly string[], reacao?: Reacao3112, direcao?: { camera?: string; ambiente: string; poses: string[]; reverso: boolean; alvo: string }): string {
  const semTexto = NO_READABLE_TEXT_SUFFIX.replace(/^, no /, 'No ')
  const curta = escapa(semTexto.replace(' anywhere in the frame', ''))
  const protecao = new RegExp(',?\\s*' + curta + '(?: anywhere in the frame)?((?:, (?:no subtitles|no watermarks?|phone screen off or blurred|writing out of focus and unreadable))*)\\.?', 'giu')
  let acao = semFichaDoPlano(corpo, fichas.map((f) => String(f?.canonica ?? ''))) // KINEO-FICHA-INTEIRA-2912 — com as fichas, sai cada uma inteira
    .replace(protecao, (_, extra) => extra ? ' ' + extra[2].toUpperCase() + extra.slice(3) + '.' : '')
    .replace(/Setting: where this shot names no place, the same place as the (?:previous|next) shot\.\s*/giu, '')
    .replace(/\b(?:an? )?(?:(?:wide|medium|aerial|low-angle tracking|tracking) shot|close-up|(?:slow )?aerial pull-back|aerial view|macro detail|slow push-in|high-angle overhead view)\b(?: (?:of|on|over)\b)?[.,:]?\s*/giu, '')
    .replace(/(?:Main subject of this shot|Shot focus): (.+?)(?:\.(?:\s+|$)|$)/gu, (todo, foco, i, texto) =>
      texto.slice(i + todo.length).includes(foco) ? '' : `${foco}. `)
  const cartoes = nomes.map((nome, i) => {
    const f = fichas[i], ficha = String(f?.canonica ?? '').split(';')[0].trim().replace(/[.,]+$/u, '')
    if (!ficha) return nome
    const descricao = ficha.replace(new RegExp('^' + escapa(String(f?.nome ?? nome)) + '\\s*,\\s*', 'iu'), '')
    const cartao = `${nome}, ${descricao}`
    // Só o aposto antes de outro sujeito sai por inteiro. Em "Lila, …, lifts a lamp" o nome é o sujeito da ação.
    const antesDoSujeito = new RegExp(escapa(cartao) + ',\\s*(?=(?:' + nomes.map(escapa).join('|') + ')(?![\\p{L}\\p{N}]))', 'giu')
    acao = acao.replace(antesDoSujeito, '').replace(new RegExp(escapa(cartao) + ',?', 'giu'), () => nome)
    return cartao
  })
  const nomesRe = '(?:' + nomes.map(escapa).join('|') + ')'
  const juntas = new RegExp('(?<![\\p{L}])(' + nomesRe + '\\s+[^.!?]+?)(?:[,.;]\\s*(?:(?:and|then|while)\\s+)?|\\s+(?:and|while|then)\\s+)(' + nomesRe + '\\s+[^.!?]+?)(?=, preserve the |[.!?]|$)', 'giu')
  acao = acao.replace(juntas, (t, primeira, segunda) => {
    if (!cenas.some((s, i) => i !== k && (originais?.[i] ?? s).includes(t))) return t
    const doFalante = [primeira, segunda].filter((a) => a.startsWith(nomes[r] + ' '))
    return doFalante.length === 1 ? doFalante[0] : t
  })
  const aponta = new RegExp('(?<![\\p{L}])' + escapa(nomes[r]) + '\\s+(?:points?|is pointing)\\b[^,.;!?]*', 'giu')
  if (direcao?.alvo && !aponta.test(acao)) acao = nomes[r] + ' points at ' + direcao.alvo + '. ' + acao
  acao = acao.replace(aponta, (t) => (direcao?.alvo ? nomes[r] + ' points at ' + direcao.alvo : t) +
    (direcao?.reverso ? '' : ' without turning away from the camera'))
  const dianteDe = /\bface (the (?!camera\b)[\p{L} -]+?)(?=[,.;!?])/iu
  const lugar = dianteDe.exec(cenas[0])?.[1] ?? dianteDe.exec(originais?.[0] ?? '')?.[1]
  if (!/Setting:/i.test(acao)) acao = acao.replace(/\bPlace: /i, 'Setting: ')
  const local = /\bPlace: ((?:St\. |[^.!?])+)(?=[.!?])/i.exec(cenas[0])?.[1]
  const ambiente = direcao ? direcao.ambiente : /Setting:/i.test(acao) ? '' : 'Setting: ' + (local || (lugar ? 'by ' + lugar : 'keep the location consistent unless the action specifies a change')) + '. '
  const inicio = direcao?.poses.map((pose, i) => pose ? `${nomes[i]} starts this shot ${pose}. ` : '').join('') ?? ''
  const altura = /\b(?:sofa|couch)\b/i.test(ambiente) ? 'sofa' : 'table'
  const camera = lugar && acao.includes('face ' + lugar) ? 'Place the camera between the characters and ' + lugar + '. ' : ''
  const quadro = reacao ? quadroEmMovimento3112(k, nomes[r], nomes[1 - r], reacao, bocaDaDupla2812(fichas[1 - r], false), fichas[1 - r]?.tipo === 'humano', direcao?.reverso, direcao?.alvo, altura, direcao?.poses[1 - r], direcao?.camera) + (direcao?.reverso ? '' : camera)
    : `Medium shot with both characters in frame throughout. ${camera}${nomes[r]} faces the camera while speaking. `
  return `On the left, ${cartoes[0]}; on the right, ${cartoes[1]}. In this shot ${nomes[r]} speaks and ${nomes[1 - r]} listens. Main subject of this shot: ${nomes[r]}. ` +
    `${inicio}${quadro}${ambiente}${acao.trim().replace(/([^.!?])$/u, '$1.')} ${semTexto}.`
}

/** O pedido FALADO ao Gemini a partir da entrada do Kling 4 reference já montada (a mesma que geminiDoKling4 lê): o cabeçalho com o diálogo sincronizado e as
 *  vozes, e em cada plano a cauda "Mouth closed" trocada pela fala de quem fala ("X says: …") e por "Y listens with the mouth closed." para quem está no
 *  plano sem falar. Fora do formato = o motivo (o filme sai narrado, pelo pedido de hoje). */
// KINEO-FALA-SEM-ASPAS-3011 [CEO semana 3, 30/11: guia oficial por motor] — o guia do Google (Veo/Omni, docs/semana-3/GUIA-PROMPT-POR-MOTOR-3011.md §3.7, [G5]):
// para a fala não virar legenda queimada na tela, dois-pontos depois de quem fala e SEM aspas. Com a opção: 'X says: texto'. Sem ela: o de hoje, byte a byte.
export type ModoFalaSemAspas3011 = 'off' | 'internal' | 'all'
export const FALA_SEM_ASPAS_3011: ModoFalaSemAspas3011 = 'all' // KINEO-FILTROS-2-3-0112 (a) [dono 01/12 22:47]: todo cliente (era 'internal' desde 30/11); a função abaixo já não põe aspas em nenhum caso
export const falaSemAspasLigada = (modo: ModoFalaSemAspas3011, contaDoEnsaio: boolean): boolean => modo === 'all' || (modo === 'internal' && contaDoEnsaio)
export const GEMINI_FALADO_REF_BICHO_0412: boolean = true // KINEO-GEMINI-REF-BICHO-0412 — desligar = false (origin/main byte a byte)
export function geminiFaladoDoKling4(input: unknown, nomesNoMotor: ReadonlyArray<string | null | undefined>, falas: ReadonlyArray<ReadonlyArray<LinhaDeFala2511>>,
  vozes: ReadonlyArray<string>, opcoes: { umaTomada?: boolean; ambiente?: boolean; realista?: boolean; contraplano?: boolean; movimento?: boolean; dupla?: boolean; cenasDaDupla?: readonly string[]; semAspas?: boolean; tipos?: ReadonlyArray<'humano' | 'animal' | 'criatura' | null | undefined>; fichas?: ReadonlyArray<FichaNoQuadro2512> /* KINEO-QUADRO-FALADO-2512: sem as fichas, o texto de antes */; tempos?: ReadonlyArray<number> /* KINEO-FALA-LONGA-30-2412: os segundos já repartidos por quem chama (soma 15) */ } = {}): { entrada: EntradaFaladaDoGemini; cortes?: Corte3112[] } | { motivo: MotivoNarrado2511 } {
  const tipos = opcoes.tipos ?? [] // KINEO-GEMINI-REF-BICHO-0412
  const subRef = (idx: number) => (!GEMINI_FALADO_REF_BICHO_0412 ? 'person' : tipos[idx] === 'animal' ? 'animal' : tipos[idx] === 'criatura' ? 'character' : 'person')
  const i = input && typeof input === 'object' ? (input as Record<string, unknown>) : null
  if (!i || i.duration !== 15 || i.resolution !== '720p' || i.aspect_ratio !== '9:16') return { motivo: 'sem_gemini' }
  const fotos = i.image_urls, tiros = i.multi_prompt
  if (!Array.isArray(fotos) || fotos.length < 1 || fotos.length > 2 || !fotos.every((u) => typeof u === 'string' && /^https:\/\/\S+$/.test(u))) return { motivo: 'sem_referencia' }
  if (!Array.isArray(tiros) || tiros.length < 1 || tiros.length > 6) return { motivo: 'sem_gemini' }
  if (tiros.length !== falas.length) return { motivo: 'planos_desencontrados' }
  const nomes2512 = fotos.map((_, k) => String(nomesNoMotor[k] ?? '').replace(/\s+/g, ' ').trim())
  const famoso2512 = nomes2512.map((n) => !!opcoes.fichas && nomeFamoso2512(n)) // KINEO-QUADRO-FALADO-2512: "Alice" vestia a Alice do livro
  const quem = nomes2512.map((n, k) => (famoso2512[k] ? semONome2512(k as 0 | 1, opcoes.fichas?.[k] ?? null) : n))
  const comecaFrase = (s: string) => (famoso2512.some(Boolean) ? s.replace(/^\p{Ll}/u, (c) => c.toUpperCase()) : s)
  if (quem.some((n) => !n || n.length > 80 || /[<>"]/.test(n))) return { motivo: 'sem_referencia' }
  if (vozes.length < quem.length || vozes.slice(0, quem.length).some((v) => typeof v !== 'string' || !v.trim() || /[<>"]/.test(v))) return { motivo: 'sem_referencia' }
  if (opcoes.dupla && (fotos.length !== 2 || new Set(falas.flat().map((l) => l.ref)).size !== 2
    || falas.some((l) => new Set(l.map((f) => f.ref)).size !== 1))) return { motivo: 'fala_fora_do_formato' }
  // [T4] o tempo de cada plano no pedido falado vem das palavras (o do Kling 4 era o da narração medida); o pedido do Kling 4 da queda fica com o de hoje
  if (tiros.reduce((s: number, x) => s + (x && typeof x === 'object' && Number.isInteger((x as { duration?: unknown }).duration) ? Number((x as { duration: number }).duration) : NaN), 0) !== 15) return { motivo: 'sem_gemini' }
  const movimento = opcoes.dupla && opcoes.movimento && tiros.length === 4
  const textos = falas.map(p => p.map(l => l.texto).join(' '))
  const tempos = movimento ? temposDaConversa3112(falas) : opcoes.tempos && opcoes.tempos.length === falas.length ? opcoes.tempos : duracoesDaFala2511(falas) // KINEO-FALA-LONGA-30-2412
  if (!tempos) return { motivo: movimento ? 'fala_longa' : 'planos_desencontrados' }
  let t = 0
  const linhas: string[] = []
  const emAmbiente = movimento && opcoes.ambiente === true
  const marcas = movimento ? tiros.map((_, k) => separarReacao3112(opcoes.cenasDaDupla?.[k]?.trim() ?? '', emAmbiente)) : undefined
  if (marcas) {
    if (marcas.some(m => m.cena.length >= 5000)) return { motivo: 'sem_gemini' }
    const contexto = [...textos, ...marcas.flatMap(m => m.stays)].join(' ')
    const gente = opcoes.realista || (opcoes.fichas?.some(f => f?.tipo === 'humano') && !opcoes.fichas.some(f => f?.tipo === 'animal' || f?.tipo === 'criatura'))
    const barra = (s: string) => !!gente && apoioAnimal3112(s)
    marcas.forEach((m, k) => {
      const r = falas[k][0].ref
      m.cena = cenaSegura3112(m.cena, nomes2512[r], nomes2512[1 - r], barra, contexto)
      if (barra(m.place)) m.place = ''
      m.stays = m.stays.filter(t => !barra(t))
    })
  }
  const fixos = marcas && fixosDoFilme3112(marcas, emAmbiente)
  const ambiente = fixos ? descreverFixos3112(fixos) : ''
  const detalhes = emAmbiente && marcas && fixos ? ambienteDoFilme3112(marcas, fixos, textos) : undefined
  const tomada = movimento && opcoes.umaTomada && !opcoes.realista && tempos3112(textos)
  const cortes = !tomada && detalhes ? cortes3112(tempos, detalhes) : undefined
  const poses = ['', '']
  const reacoes = marcas && reacoes3112(marcas.map(m => m.reacao), true)
  const originais = marcas?.map(m => m.cena) ?? opcoes.cenasDaDupla
  const cenas = opcoes.dupla ? tiros.map((s) => typeof s?.prompt === 'string' ? s.prompt : '') : []
  for (let k = 0; k < tiros.length; k++) {
    const s = tiros[k] && typeof tiros[k] === 'object' ? (tiros[k] as Record<string, unknown>) : null
    const d = tempos[k], p = s?.prompt
    if (typeof p !== 'string' || !p.trim()) return { motivo: 'sem_gemini' }
    if (!movimento && (falas[k] ?? []).reduce((n, l) => n + palavras(l.texto).length, 0) > Math.floor(PALAVRAS_POR_SEGUNDO_2511 * d)) return { motivo: 'fala_longa' }
    if (!p.endsWith(CAUDA_DA_BOCA_2511) || p.slice(0, -CAUDA_DA_BOCA_2511.length).includes('Mouth closed')) return { motivo: 'plano_sem_cauda' }
    const refs = new Set([...p.matchAll(REF_RE)].map((m) => Number(m[1]) - 1))
    if ([...refs].some((r) => r >= fotos.length) || /<IMAGE_REF_\d+>/.test(p)) return { motivo: 'sem_gemini' }
    const doPlano = falas[k] ?? []
    if (doPlano.some((l) => l.ref >= fotos.length || !refs.has(l.ref))) return { motivo: 'falante_fora_do_plano' }
    // KINEO-FILTROS-2-3-0112 (a) [dono 01/12 22:47, Mesa do Gemini] — a fala vai SEMPRE sem aspas (o guia do Google, [G5]: aspas viram legenda queimada na
    // imagem); `opcoes.semAspas` fica só para quem chama (o resultado é o mesmo com ou sem ela).
    void opcoes
    const ditas = doPlano.map((l) => `${quem[l.ref]} says: ${l.texto.replace(/["“”«»]/gu, '').trim()}`) // KINEO-FALA-SEM-ASPAS-3011 → KINEO-FILTROS-2-3-0112 (a)
    const caladas = opcoes.dupla ? [] : [...refs].sort().filter((r) => !doPlano.some((l) => l.ref === r)).map((r) => `${quem[r]} listens with the mouth closed.`)
    if (opcoes.dupla) {
      const r = doPlano[0].ref
      const boca = (i: number) => bocaDaDupla2812(opcoes.fichas?.[i], i === r)
      ditas.unshift(`${quem[r]} ${vozes[r]}. Only ${quem[r]} speaks, with the ${boca(r)} in sync with the words; ${quem[1 - r]} stays silent with the ${boca(1 - r)}.`)
    }
    // KINEO-FILTROS-2-3-0112 (a) — a referência em LINGUAGEM NATURAL, como o pedido narrado (geminiNaEsteira2511 KINEO-GEMINI-REF-NATURAL-3011, 'all' desde 30/11):
    // a doc oficial do Omni descontinuou <IMAGE_REF_0>/<IMAGE_REF_1>; @Image1/@Image2 viram "the person in the first/second reference image".
    const quadro2512 = opcoes.fichas && !opcoes.dupla ? [famoso2512.reduce((x, f, r) => (f ? trocarNome2512(x, nomes2512[r], quem[r]) : x), quadroDoPlano2512([...refs].sort().map((r) => ({ nome: quem[r], roupa: roupaDaFicha2512(opcoes.fichas?.[r]?.canonica, opcoes.fichas?.[r]?.tipo) }))))].filter(Boolean) : [] // KINEO-QUADRO-FALADO-2512
    // A montagem pode agrupar as duas últimas ações. Use a marca do próprio plano, como no ensaio.
    const gesto = marcas?.[k]
    const marca = opcoes.dupla && originais?.[k]?.trim()
    const visual = gesto?.cena && opcoes.realista
      ? ['Photorealistic live action.', gesto.cena + '.', FRASE_REFERENCIA_PESSOA, FRASE_SEGUNDA_PESSOA].join(' ')
      : marca && /, (?:[23]D )?animated film$/i.test(marca)
      ? [marca + '.', FRASE_REFERENCIA_DESENHO, FRASE_SEGUNDA_DESENHO].join(' ') : gesto?.cena || p.slice(0, -CAUDA_DA_BOCA_2511.length)
    const corpo = visual.replace(REF_RE, (_m, n) => `the ${subRef(Number(n) - 1)} in the ${ORDINAL_DA_REFERENCIA_0112[Number(n) - 1]} reference image`)
    const ref = doPlano[0]?.ref
    const camera = detalhes ? enquadrarAmbiente3112(detalhes, k, quem[ref], quem[1 - ref]) : ''
    const direcao = movimento ? { camera, ambiente, poses, reverso: !!camera || opcoes.contraplano === true, alvo: alvo3112(textos[k]) } : undefined
    const plano = opcoes.dupla ? planoDaDupla2812(corpo, doPlano[0].ref, nomes2512, opcoes.fichas ?? [], cenas, k, originais, reacoes?.[k], direcao) : corpo
    if (direcao) {
      const pose = pose3112(gesto?.cena || corpo)
      if (pose) poses[doPlano[0].ref] = pose
    }
    const visto2512 = famoso2512.reduce((x, f, r) => (f ? trocarNome2512(x, nomes2512[r], quem[r]) : x), opcoes.fichas ? semCameraQueAnda2512(plano) : plano) // KINEO-QUADRO-FALADO-2512
    linhas.push((cortes ? '' : `${t}-${t + d} s (shot ${k + 1}, hard cut): `) + `${[visto2512, ...quadro2512, ...ditas.map(comecaFrase), ...caladas.map(comecaFrase)].join(' ')}`)
    t += d
  }
  if (t !== 15) return { motivo: 'sem_gemini' }
  if (movimento && tempos[3] === 5) linhas[3] += ' Begin speaking immediately at the cut, at a brisk pace.'
  if (opcoes.fichas && (falas[falas.length - 1] ?? []).length) linhas[linhas.length - 1] += movimento ? ' Finish the last line at least 0.9 seconds before the film ends.' : ` ${FIM_COM_FOLGA_2512}`
  const humano0 = subRef(0) === 'person'
  const referencias = opcoes.dupla
    ? `The first reference image shows ${quem[0]} on the left and the second reference image shows ${quem[1]} on the right. Keep these sides, looks and voices fixed ${cortes ? 'whenever the characters appear' : 'in every shot'}.`
    : quem.length === 2 // KINEO-FILTROS-2-3-0112 (a) — o cabeçalho diz qual imagem é quem, sem <IMAGE_REF_n>
    ? `The first reference image shows ${quem[0]} and the second reference image shows ${quem[1]}; each keeps the same look and the same voice in every shot where they appear.`
    : humano0
      ? `The first reference image shows ${quem[0]}, who keeps the same look and the same voice in every shot where they appear.`
      : `The first reference image shows ${quem[0]}, keeping the same look and the same voice in every shot where it appears.`
  const voz = quem.map((n, k) => `${n} ${vozes[k]}.`).join(' ')
  const cabeca = `15-second vertical 9:16 film, ${cortes ? 'exactly ' + cortes.length : tiros.length} shot${tiros.length === 1 ? '' : 's'} with hard cuts, with synchronized spoken dialogue in English. ` +
    `REFERENCES: ${referencias} VOICES: ${voz} Only the lines written below are spoken, exactly as written${opcoes.dupla ? '' : ', with the lips in sync'}; no narrator, no other speech, no singing.`
  const cabeca2512 = (famoso2512.some(Boolean) ? cabecaSemNome2512(cabeca) : cabeca) +
    (cortes ? ' Four uninterrupted dialogue lines. Each line is spoken once across all its shots. Keep the same location, screen sides, clothing, relative sizes and poses across cuts. Show the persistent details whenever the setting is visible. No on-screen text or subtitles. End with the reaction in the final shot, without another cut.'
      : movimento ? ' Same location throughout. Exactly four shots. Cut only between lines. Start each shot in the exact poses that ended the preceding shot. No cut after shot four. The final reaction happens within shot four. No on-screen text or subtitles.' : '')
  const visuais = cortes && detalhes ? linhasAmbiente3112(cortes, detalhes, linhas, falas.map(p => quem[p[0].ref])) : linhas
  const prompt = tomada && marcas && fixos && reacoes
    ? coreografia0101(quem, voz, fixos, detalhes, marcas.map(({ cena }, k) => {
      const ref = falas[k][0].ref, outro = opcoes.fichas?.[1 - ref]
      const gesto = gestoDoOuvinte0101(reacoes[k]!, bocaDaDupla2812(outro, false), outro?.tipo === 'humano')
      const acao = famoso2512.reduce((s, famoso, i) => famoso ? trocarNome2512(s, nomes2512[i], quem[i]) : s, cena)
      return { ref, gesto, acao, texto: textos[k].replace(/["“”«»]/gu, '').trim(), segundos: tomada[k] }
    })) : [cabeca2512, ...visuais].join('\n')
  // Teto do pedido completo ao Omni, antes dos complementos que também conferem o espaço.
  if (movimento && prompt.length >= 20_000) return { motivo: 'sem_gemini' }
  return { ...(cortes ? { cortes } : {}), entrada: { prompt, image_urls: [...(fotos as string[])], duration: 15, resolution: '720p', aspect_ratio: '9:16' } }
}

// ═══ A conferência (8): as palavras que o motor disse (Whisper do áudio do clipe) × as falas escritas. Grava no claim; NÃO bloqueia (1ª entrega). ═══
export const CONFERENCIA_DA_FALA_2511_VERSAO = 'conferencia_da_fala_2511_v1'
const norm = (w: string) => String(w ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}']+/gu, '').replace(/^'+|'+$/g, '')
const tokens = (t: string) => palavras(t).map(norm).filter(Boolean)
/** nota = palavras escritas achadas NA ORDEM / palavras escritas (a maior subsequência comum); certa = nota ≥ 0,9 e inventadas ≤ max(2, 10%). */
export function conferirFala2511(ditas: ReadonlyArray<string>, falas: ReadonlyArray<ReadonlyArray<LinhaDeFala2511>>):
  { versao: string; nota: number; escritas: number; ditas: number; faltando: number; inventadas: number; certa: boolean } {
  const e = falas.flat().flatMap((l) => tokens(l.texto)), d = ditas.flatMap((w) => tokens(w))
  const m = e.length, n = d.length
  let prev = new Array<number>(n + 1).fill(0)
  for (let a = 1; a <= m; a++) {
    const cur = new Array<number>(n + 1).fill(0)
    for (let b = 1; b <= n; b++) cur[b] = e[a - 1] === d[b - 1] ? prev[b - 1] + 1 : Math.max(prev[b], cur[b - 1])
    prev = cur
  }
  const lcs = prev[n] ?? 0
  const nota = m ? Math.round((lcs / m) * 1000) / 1000 : 0
  const inventadas = n - lcs
  return { versao: CONFERENCIA_DA_FALA_2511_VERSAO, nota, escritas: m, ditas: n, faltando: m - lcs, inventadas, certa: m > 0 && nota >= 0.9 && inventadas <= Math.max(2, Math.ceil(m * 0.1)) }
}

/** Só a legenda usa o alinhamento. A conferência continua medindo a transcrição integral. Palavra a mais some; palavra ouvida de outro jeito no lugar de uma do
 *  roteiro ("rocks" por "stones", "1" por "one") aparece como no roteiro: a legenda nunca fica com buraco. */
export function legendaDaDupla2812<T extends { word: string }>(ouvidas: T[], falas: LinhaDeFala2511[][], c: ReturnType<typeof conferirFala2511>): T[] {
  if (!c.certa || !c.inventadas || c.inventadas > 2) return ouvidas
  const escritas = falas.flat().flatMap((l) => palavras(l.texto).filter(norm))
  const ditas = ouvidas.map((w) => palavras(w.word).filter(norm)), soltas = ditas.flat()
  const mostra = new Map<number, string>()
  let i0 = 0, j0 = 0
  for (const [i, j] of [...maiorSequenciaComum(escritas.map(norm), soltas.map(norm)), [escritas.length, soltas.length]]) {
    const faltam = escritas.slice(i0, i), vagas = Math.min(faltam.length, j - j0)
    for (let k = 0; k < vagas; k++) mostra.set(j0 + k, faltam.slice(k, k === vagas - 1 ? undefined : k + 1).join(' '))
    if (j < soltas.length) mostra.set(j, soltas[j])
    i0 = i + 1; j0 = j + 1
  }
  let k = 0
  return ouvidas.flatMap((w, i) => {
    const texto = ditas[i].map(() => mostra.get(k++)).filter(Boolean).join(' ')
    return !texto ? [] : texto === ditas[i].join(' ') ? [w] : [{ ...w, word: texto }]
  })
}

/** O filme está FALADO de verdade na montagem: o claim pediu e montou falado E quem entregou foi o Gemini (sem queda). */
export function montagemFalada2511(marker: unknown, falModel: unknown): boolean {
  const m = marker && typeof marker === 'object' ? (marker as Record<string, unknown>) : null
  const f = m?.fala_2511 as Partial<MarcadorDaFala2511> | undefined
  return !!m && !!f && f.versao === FALA_DOS_PERSONAGENS_2511_VERSAO && f.modo === 'falado' && Array.isArray(f.falas) && f.falas.some((l) => Array.isArray(l) && l.length > 0) &&
    m.motor_do_clipe === 'gemini_omni_flash' && !m.gemini_queda && falModel === 'google/gemini-omni-flash/v1.2/reference-to-video'
}

// KINEO-FALA-NO-ENSAIO-2611 [CEO 26/11] — o dry_run da casa devolvia só a régua do NARRADO (que conta os rótulos "Nome:") e não dizia se o filme sairia falado:
// o bloco da fala mora no envio, depois do dry_run. Esta PREVISÃO usa as MESMAS peças do envio (lerFalas2511, nomesDaFala2511, admitirFalantes2511,
// duracoesDaFala2511, a lista de pessoas reais), sobre o elenco que o dry_run já calculou. A folha, a referência e o pedido ao Gemini só existem no envio:
// PASS aqui = o que depende do texto e das fichas está certo; não prova a folha nem o Gemini. Nada gasta, nada muda no envio.
export const FALA_NO_ENSAIO_2611_VERSAO = 'fala_no_ensaio_2611_v1'
export type MotivoDoEnsaioDaFala2611 = MotivoNarrado2511 | 'nao_pedido' | 'chave_desligada' | 'sem_elenco' | 'palavras_fora' | 'duracao' | 'ficha_sem_descricao'
export type EnsaioDaFala2611 = {
  versao: string; veredito: 'PASS' | 'FAIL'; modo: 'falado' | 'narrado'; motivo: MotivoDoEnsaioDaFala2611 | null
  falantes: string[]; falas: LinhaDeFala2511[][] | null; segundos_dos_planos: number[] | null; palavras: number; faixa: [number, number]; aviso: string
  fichas?: FichaDoEnsaio2611[]; vozes?: string[]; planos?: string[]; segundos_por_fala?: number[]; cortes_3112?: Corte3112[]
}
type FichaDoEnsaio2611 = { nome?: unknown; nucleo?: unknown; canonica?: unknown; tipo?: unknown; protagonista?: unknown }
export function ensaioDaFala2611(a: {
  pedida: boolean; ligada: boolean; ingles: boolean; gemini: boolean; estilizado: boolean
  falasDosPlanos: ReadonlyArray<string>; elenco: ReadonlyArray<FichaDoEnsaio2611>; mencionaPessoaReal: (texto: string) => boolean
  bicho?: boolean /* KINEO-BICHO-FALA-2412: a conta tem a chave de quem não é gente falar */
  movimento?: boolean
  umaTomada?: boolean
  contraplano?: boolean
  ambiente?: boolean
  dupla?: readonly string[]
  descritos?: ReadonlyArray<string> /* (2) os falantes cuja ficha saiu da descrição do autor na marca (descricoesDasMarcas2611) */
}): EnsaioDaFala2611 {
  const faixa: [number, number] = [PALAVRAS_MIN_NO_FILME_FALADO_2511, PALAVRAS_NO_FILME_2511]
  const aviso = 'previsão pelo texto e pelas fichas: a folha, a referência e o pedido ao Gemini só existem no envio'
  const humanos = [...a.elenco].filter((f) => f && (f.tipo === 'humano' || (a.bicho === true && (f.tipo === 'animal' || f.tipo === 'criatura'))) && typeof f.nome === 'string' && f.nome.trim())
    .sort((x, y) => Number(y.protagonista === true) - Number(x.protagonista === true)).slice(0, 2)
  const falantes = humanos.map((f) => String(f.nome))
  const base = { versao: FALA_NO_ENSAIO_2611_VERSAO, falantes, falas: null, segundos_dos_planos: null, palavras: 0, faixa, aviso }
  const nao = (motivo: MotivoDoEnsaioDaFala2611, extra: Partial<EnsaioDaFala2611> = {}): EnsaioDaFala2611 => ({ ...base, ...extra, veredito: 'FAIL', modo: 'narrado', motivo })
  if (!a.pedida) return nao('nao_pedido')
  if (!a.ligada) return nao('chave_desligada')
  if (!a.ingles) return nao('lingua')
  if (!a.gemini) return nao('sem_gemini')
  if (!humanos.length) return nao('sem_elenco')
  const nomes = humanos.map((f) => [...new Set([f.nome, f.nucleo].filter((n): n is string => typeof n === 'string' && !!n.trim()).map((n) => n.trim()))])
  const lidas = lerFalas2511(a.falasDosPlanos, nomesDaFala2511(nomes, humanos), a.falasDosPlanos.length)
  if ('motivo' in lidas) return nao(lidas.motivo)
  const falas = lidas.falas
  const n = falas.flat().reduce((s, l) => s + palavras(l.texto).length, 0)
  if (a.mencionaPessoaReal(falas.flat().map((l) => l.texto).join(' '))) return nao('fala_com_pessoa_real', { falas, palavras: n })
  // (2) o PASS exige a ficha de cada falante com a descrição do autor (a da marca): sem ela o rosto sai sorteado e a idade some
  if ([...new Set(falas.flat().map((l) => l.nome))].some((nm) => !(a.descritos ?? []).includes(nm))) return nao('ficha_sem_descricao', { falas, palavras: n })
  const quem = admitirFalantes2511(falas, humanos, nomes, a.estilizado, a.bicho === true)
  if (quem) return nao(quem, { falas, palavras: n })
  if (n < faixa[0] || n > faixa[1]) return nao('palavras_fora', { falas, palavras: n })
  const segundos = a.movimento && a.dupla && falas.length === 4
    ? temposDaConversa3112(falas) : duracoesDaFala2511(falas, 15)
  if (!segundos) return nao(a.movimento ? 'fala_longa' : 'duracao', { falas, palavras: n, segundos_dos_planos: segundos })
  let segundosDosPlanos = segundos
  if (a.dupla) {
    const vozes = a.movimento && !a.estilizado ? humanos.map(f => vozDaFicha2511(f, false, a.bicho === true)) : vozesDaDupla2812(humanos)
    const multi_prompt = falas.map((_, i) => ({ duration: segundos[i],
      prompt: [(a.movimento ? separarReacao3112(a.dupla?.[i] ?? '', a.ambiente).cena : a.dupla?.[i])?.trim().replace(/([^.!?])$/u, '$1.'), FRASE_REFERENCIA_DESENHO, FRASE_SEGUNDA_DESENHO].filter(Boolean).join(' ') + CAUDA_DA_BOCA_2511 }))
    const image_urls = falantes.map((_, i) => `https://folha.invalid/prevista-${i}.png`)
    const g = geminiFaladoDoKling4({ multi_prompt, image_urls, duration: 15, resolution: '720p', aspect_ratio: '9:16' },
      falantes, falas, vozes, { dupla: true, ...(a.movimento ? { movimento: true, umaTomada: a.umaTomada, ambiente: a.ambiente, contraplano: a.contraplano, realista: !a.estilizado, cenasDaDupla: a.dupla } : {}), fichas: humanos, tipos: humanos.map((f) => f.tipo as 'humano' | 'animal' | 'criatura') })
    if ('motivo' in g) return nao(g.motivo)
    Object.assign(base, { fichas: humanos, vozes, planos: g.entrada.prompt.split('\n').slice(1) })
    if (g.cortes) {
      segundosDosPlanos = g.cortes.map(c => c.segundos)
      Object.assign(base, { cortes_3112: g.cortes, segundos_por_fala: segundos })
    }
  }
  return { ...base, falas, palavras: n, segundos_dos_planos: segundosDosPlanos, veredito: 'PASS', modo: 'falado', motivo: null }
}

// KINEO-FALA-NO-ENSAIO-2611 (2) [CEO 26/11] — no roteiro FALADO a seção só tem `Nome: fala` fora das marcas; a leitura do elenco tomava a FALA como descrição
// ("Thomas, Then we give them light, exactly as the author wrote") e deixava o "]" e a fala vazarem ("…during a storm] Maria: There is a boat…"). No modo
// falado, a ficha de cada falante sai da descrição DENTRO da marca [Pexels: …] da 1ª seção que o descreve: o trecho "Nome, a/an/the/N…" da própria marca
// (nunca passa do "]": só a marca é lida), cortado na vírgula de lugar ou de ação (", at the lighthouse…", ", watching…"). A linha `Nome: fala` nunca é
// lida aqui, e o vocativo da fala não troca o dono (só conta o nome que ABRE o aposto dentro da marca). Sem descrição na marca = a ficha fica como está.
const CORTE_DE_LUGAR_2611 = /,\s*(?:at|in|on|inside|outside|near|by|under|beside|behind|during|while|from|with|on\s+top\s+of|\p{L}+ing)(?![\p{L}])/iu
export function descricoesDasMarcas2611(marcas: ReadonlyArray<string | null | undefined>, nomes: ReadonlyArray<string>): Map<string, string> {
  const fora = new Map<string, string>()
  for (const nome of nomes) {
    const n = String(nome ?? '').trim()
    if (!n || fora.has(n)) continue
    const re = new RegExp('(?<![\\p{L}\\p{N}])' + escapa(n) + ',\\s+((?:(?:a|an|the)\\s|\\d)[^\\]\\[]*)', 'iu') // o artigo inteiro ("Then we…" não é "the")
    for (const marca of marcas) {
      const m = re.exec(String(marca ?? ''))
      if (!m) continue
      const corte = CORTE_DE_LUGAR_2611.exec(m[1])
      const desc = (corte ? m[1].slice(0, corte.index) : m[1]).replace(/[\s,;.:]+$/u, '').trim()
      if (desc.split(/\s+/u).length >= 2) { fora.set(n, n + ', ' + desc); break }
    }
  }
  return fora
}

// KINEO-FALA-PARA-CLIENTE-2611 [CEO 26/11, a lista 'public' da revisora 52b12696] — o que o servidor precisa para abrir a fala ao cliente.
// (1) A QUEDA PARA O NARRADO: quando o filme pedido falado sai narrado (o Gemini cai ou recusa, a admissão manda narrar), a narração e a legenda não leem o
//     rótulo "Nome:" em voz alta. O rótulo só existe no texto do roteiro falado; a fala de cada um fica, sem o nome na frente.
const ROTULO_DA_FALA_2611 = /(^|[.!?…]["'”’)\]]*\s+|\n\s*)(\p{Lu}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*){0,2})\s*:\s+(?=\S)/gu
export function semRotulosDaFala2611(texto: string): string {
  const t = typeof texto === 'string' ? texto : ''
  return t.replace(ROTULO_DA_FALA_2611, (_m, antes: string) => antes)
}
/** O claim (resposta assinada) diz que a fala foi PEDIDA neste filme (o marcador fala_2511 do Kling 4 grátis existe, falado ou com o motivo da queda)? */
export function falaPedidaNoClaim2611(resposta: unknown): boolean {
  const r = resposta && typeof resposta === 'object' ? (resposta as Record<string, unknown>) : null
  const k = r?.kling4_trial && typeof r.kling4_trial === 'object' ? (r.kling4_trial as Record<string, unknown>) : null
  const f = k?.fala_2511 && typeof k.fala_2511 === 'object' ? (k.fala_2511 as Record<string, unknown>) : null
  return !!f && f.versao === FALA_DOS_PERSONAGENS_2511_VERSAO
}
/** O claim diz que o envio foi o pedido FALADO (antes do motor responder: 'falado'; a montagem ainda confere o motor e a queda). */
export function falaEnviadaNoClaim2611(resposta: unknown): boolean {
  if (!falaPedidaNoClaim2611(resposta)) return false
  const f = ((resposta as Record<string, unknown>).kling4_trial as Record<string, unknown>).fala_2511 as Record<string, unknown>
  return f.modo === 'falado'
}
