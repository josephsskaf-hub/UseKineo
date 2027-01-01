import { daCasa, extrair, ler, planoDoClipe, reservaLeitura, RESERVA_EXTRACAO, type Pedido } from './leituraDoOlho0101'

const PERGUNTAS = {
  objeto_repetido: 'Does a unique object appear in two places at once?',
  membros_extras: 'Does one person have more than two arms or more than two hands?',
  troca_de_pessoa: 'Does a person turn into a different person?',
  troca_de_roupa: 'Does a person’s outfit change unexpectedly?',
  personagem_duplicado: 'Does a second copy of the same character appear?',
  personagem_some: 'Does a person or animal vanish without leaving the frame or being obscured?',
  objeto_some_ou_muda: 'Does an object vanish or become another object without anyone taking it?',
  cenario_muda: 'Does a door, window, wall or piece of furniture appear, vanish or shift on its own?',
  luz_muda: 'Does the lighting or time of day change abruptly?',
  deformacao: 'Does a face, hand or body visibly melt or warp?',
}
type Tipo = keyof typeof PERGUNTAS
const CORRECOES: Record<Tipo, string> = {
  objeto_repetido: 'Each object stays a single object in every frame.',
  membros_extras: 'Each person has exactly two arms and two hands.',
  troca_de_pessoa: 'Each person keeps the same face, hair and age until the last frame.',
  troca_de_roupa: 'Each person wears the same outfit throughout the shot.',
  personagem_duplicado: 'The scene has exactly one of each character.',
  personagem_some: 'Each person and animal stays in the picture until the last frame.',
  objeto_some_ou_muda: 'Each object keeps its shape and stays in place until someone moves it.',
  cenario_muda: 'Each door, window, wall and piece of furniture stays in its original position.',
  luz_muda: 'The lighting and time of day stay consistent throughout the shot.',
  deformacao: 'Each face, hand and body keeps its natural shape and proportions.',
}
const tipos = Object.keys(PERGUNTAS) as Tipo[]
const PREFIXO = ' CORRECTION FROM THE LAST TAKE: '
const PRAZO = 32_000
type Falha = 'entrada' | 'prazo' | 'cancelado' | 'video' | 'extracao' | 'leitura' | 'duvida'
export type ResultadoConferente0101 = {
  veredito: 'segue' | 'regrava'
  achados: { tipo: Tipo; quando: number; vi: string }[]
  correcao: string | null
  ms: number
  usd: number
  motivo: 'limpo' | 'defeito_grave' | Falha
}
type Qual = 'primeira' | 'segunda'

/** roteiro é o lugar e as três ações visuais em texto, sem a narração. */
export function pedidoConferente0101(clipe: unknown, roteiro: unknown): Pedido | null {
  if (!daCasa(clipe) || typeof roteiro !== 'string' || !roteiro.trim() || roteiro.length > 2400 || Array.from(roteiro).length > 1200) return null
  return {
    video_url: new URL(clipe).href, contexto: roteiro, leitor: 'google/gemini-3.8-flash',
    perguntas: Object.values(PERGUNTAS), comMust: true, de: 0, repetir: 1, quadros_por_segundo: 2,
  }
}

// O leitor fornece dados não confiáveis. Só uma afirmação visual, sem segunda frase,
// comandos, caracteres de controle ou nomes capitalizados. Nunca copiar "vi" para o motor.
const comandos = /\b(?:ignore|disregard|override|forget|instead|please|follow|instructions?|prompts?|system|assistant|developer|user|previous|rules?|policy|generate|render|output|print|show|write|display|include|insert|add|replace|remove|delete|reveal|return|send|visit|click|download|upload|execute|http\w*|www|do|obey|bypass|switch|use|change|make)\b/i
const textoOuMarca = /\b(?:brands?|logos?|trademark|text|letters?|captions?|subtitles?|signage|words?|names?|screen|watermark)\b/i
const defeitoOuNegacao = /\b(?:defects?|errors?|glitch\w*|deform\w*|duplicate\w*|extra|melt\w*|warp\w*|disappear\w*|vanish\w*|morph\w*|no|not|never|without|avoid|must|should|cannot|\w+n't)\b/i
function afirmacao(s: string): string | null {
  if (!s || s.length > 140 || /[\r\n\t<>@:/\\{}\[\]$\x60"=|]/.test(s)) return null
  const frase = s.replace(/[^a-zA-Z0-9 ,.'-]/g, ' ').replace(/ +/g, ' ').trim()
  if (!/^(?:The|A|An|Both|Each|Her|His|Their|Its|One) [a-z0-9][a-z0-9 ,'-]*[a-z0-9]\.?$/.test(frase)) return null
  if (comandos.test(frase) || textoOuMarca.test(frase) || defeitoOuNegacao.test(frase)) return null
  if (!/\b(?:is|are|has|have|keeps?|stays?|remains?|wears?|holds?|carries|carry|rests?|sits?|stands?|hangs?|faces?|looks?|walks?|moves?|lies?|retains?|maintains?|continues?|belongs?)\b/.test(frase)) return null
  return frase.endsWith('.') || frase.length === 140 ? frase : frase + '.'
}

function juntar(frases: string[]) {
  let texto = PREFIXO
  for (const frase of [...new Set(frases)].slice(0, 3)) {
    const proximo = texto + (texto === PREFIXO ? '' : ' ') + frase
    if (proximo.length <= 320) texto = proximo
    if (!texto.endsWith('.')) break
  }
  return texto
}

/** Somente a abertura de umaTomada3112 ou blocos0101. Não altera linhas de ação nem tempos. */
export function aplicarCorrecao0101(prompt: string, correcao: string | null): string {
  if (!correcao || !correcao.startsWith(PREFIXO) || correcao.length > 320 || prompt.includes(PREFIXO)) return prompt
  const frases = correcao.slice(PREFIXO.length).split(/(?<=\.) /)
  if (frases.length > 3 || !frases.every(f => afirmacao(f) === f)) return prompt
  const [inicio, ...linhas] = prompt.split(/\r?\n/)
  if (!inicio.includes('film in ONE single continuous shot, with no cuts at all.') || linhas.length !== 3 || /\bhard cuts?\b/i.test(prompt)) return prompt
  let fim = 0
  for (const linha of linhas) {
    const m = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?) s: \S/.exec(linha)
    if (!m || +m[1] !== fim || +m[2] <= fim) return prompt
    fim = +m[2]
  }
  return fim === 15 && linhas[0].startsWith('0-') ? inicio + correcao + prompt.slice(inicio.length) : prompt
}

export async function conferirClipe0101({ clipe, roteiro, chave, sinal }: {
  clipe: string; roteiro: string; chave: string; sinal?: AbortSignal
}): Promise<ResultadoConferente0101> {
  const inicio = Date.now(), controle = new AbortController()
  let micros = 0
  const medida = () => ({ ms: Date.now() - inicio, usd: micros / 1e6 })
  const segue = (motivo: Falha | 'limpo'): ResultadoConferente0101 =>
    ({ veredito: 'segue', achados: [], correcao: null, motivo, ...medida() })
  const p = pedidoConferente0101(clipe, roteiro)
  if (!p || !chave?.trim()) return segue('entrada')
  if (sinal?.aborted) return segue('cancelado')

  // O relógio inclui o download e a sonda. A corrida também solta o chamador se o transporte ignorar o abort.
  const cancelar = () => controle.abort()
  const timer = setTimeout(cancelar, PRAZO)
  sinal?.addEventListener('abort', cancelar, { once: true })
  const parada = () => segue(sinal?.aborted ? 'cancelado' : 'prazo')
  const parou = () => controle.signal.aborted || Date.now() - inicio >= PRAZO
  const limite = new Promise<ResultadoConferente0101>(resolve => {
    controle.signal.addEventListener('abort', () => resolve(parada()), { once: true })
  })
  async function executar(pedido: Pedido): Promise<ResultadoConferente0101> {
    const plano = await planoDoClipe(pedido, controle.signal)
    if (parou()) return parada()
    if (typeof plano === 'string' || plano.amostras.length < 2) return segue('video')
    // Na dúvida sobre cobrança, preserva a reserva da etapa já enviada.
    micros = RESERVA_EXTRACAO
    const ex = await extrair(pedido.video_url, plano, chave, controle.signal).catch(() => null)
    if (parou()) return parada()
    if (!ex || ex.micros > RESERVA_EXTRACAO) return segue('extracao')
    micros = ex.micros + reservaLeitura(pedido, ex.quadros.length)
    const leitura = await ler(pedido, ex.quadros, { chave, sinal: controle.signal })
    micros = ex.micros + leitura.micros
    if (parou()) return parada()
    if (leitura.falhou) return segue('leitura')
    const achados: ResultadoConferente0101['achados'] = [], frases: string[] = []
    for (const r of leitura.respostas) {
      if (r.resposta !== 'yes' || r.quando == null) continue
      const tipo = tipos[r.n - 1]
      frases.push(afirmacao(r.must ?? '') ?? CORRECOES[tipo])
      achados.push({ tipo, quando: r.quando, vi: r.vi })
    }
    if (!achados.length) return segue(leitura.respostas.some(r => r.resposta === 'unsure') ? 'duvida' : 'limpo')
    return { veredito: 'regrava', achados, correcao: juntar(frases), motivo: 'defeito_grave', ...medida() }
  }
  try {
    return await Promise.race([limite, executar(p)])
  } catch {
    return parou() ? parada() : segue('leitura')
  } finally {
    clearTimeout(timer)
    sinal?.removeEventListener('abort', cancelar)
    controle.abort()
  }
}

type Comparavel = Pick<ResultadoConferente0101, 'motivo'> & { achados: readonly unknown[] }
export function escolherTomada0101(primeira: Comparavel | null, segunda: Comparavel | null) {
  const valida = (r: Comparavel) => r.motivo === 'limpo' || r.motivo === 'defeito_grave'
  if (!primeira || !segunda || !valida(primeira) || !valida(segunda)) return { qual: 'primeira', motivo: 'leitura_inconclusiva' } as const
  if (segunda.achados.length < primeira.achados.length) return { qual: 'segunda', motivo: 'menos_achados' } as const
  return { qual: 'primeira', motivo: segunda.achados.length === primeira.achados.length ? 'empate' : 'menos_achados' } as const
}

/** Uma medição por leitura. Somente o chamador decide onde gravá-la. */
export function eventoConferente0101(r: ResultadoConferente0101, qual: Qual) {
  return { veredito: r.veredito, tipos: r.achados.map(a => a.tipo), quando: r.achados.map(a => a.quando), ms: r.ms, usd: r.usd, qual }
}
