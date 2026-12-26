// O texto final que o gerador de vídeo recebe, montado com as funções reais da rota, sem rede: plano da cena → qualidade do filme → superfície →
// um plano por parte → câmera → blocos. Serve para ler a linha pronta como o motor lê. `load` = createOfflineLoader(...).
export function montadorDaLinhaFinal(load) {
  const P = load('lib/cinematic/visualPromptPolicy.ts'), Q = load('lib/cinematic/filmQuality.ts'), S = load('lib/cinematic/superficieSemTexto.ts')
  const K = load('lib/cinematic/cenaKling4.ts'), T = load('lib/cinematic/planoPorParte2412.ts'), B = load('lib/cinematic/omniMultiBloco0612.ts')
  const N = load('lib/cinematic/planoDoGemini2612.ts'), E = load('lib/cinematic/embalagemDoMaterial2612.ts'), style = load('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('x')
  /** h = { ideia, elenco: [{nome, aparencia}], partes: [[imagem, fala]], juntas: partes por cena } */
  return function linhas(h, { segundos = 30, gratis = false } = {}) {
    const junto = h.juntas ?? 2, segmentos = h.partes.map(([pexelsQuery, voiceover]) => ({ pexelsQuery, voiceover })), narracao = segmentos.map((x) => x.voiceover).join(' '), cenas = []
    for (let k = 0; k < segmentos.length; k += junto) cenas.push(segmentos.slice(k, k + junto))
    const falas = cenas.map((g) => g.map((x) => x.voiceover).join(' ')), visuais = cenas.map((g) => `${g[0].pexelsQuery}.`), contexto = `${h.ideia} ${narracao}`
    let planos = visuais.map((v, i) => P.buildClassicVisualPrompt(v, { mode: 'character_story', style, character: null, aspect: '9:16', eraSuffix: '', opening: i === 0 }))
    planos = Q.prepararQualidadeDoFilme({ prompts: planos, falas, contextoOriginal: contexto, contextoFiltro: contexto, modo: 'character_story', tagFaceless: false, style, aplicarContrato: false }).prompts
    planos = planos.map((p) => S.comSuperficieSemTexto(p))
    const material = E.filmeComMaterial2612?.([...planos, ...segmentos.map((x) => x.pexelsQuery), h.ideia]) === true, embala = (p, teto) => (material ? E.comEmbalagemDoFilme2612(p, true, teto) : p)
    planos = planos.map((p) => embala(p))
    if (gratis) planos = K.eixosDoFilmeGratis(planos, style)
    const fotos = planos.slice()
    const camera = (p, i) => ({ prompt: embala(K.promptDaCenaKling4(p, style, i, gratis), 512), inteiro: embala(K.promptDaCenaKling4(p, style, i, gratis, { gemini: true })) })
    if (gratis) return { fotos, linhas: planos.map((p, i) => camera(p, i).inteiro), curtas: planos.map((p, i) => camera(p, i).prompt) }
    const grupos = T.partesPorCena2412(segmentos, falas)
    const entrada = planos.map((p, i) => {
      const partes = grupos ? T.planosDasPartes2412({ partes: segmentos, grupo: grupos[i], visualDaCena: visuais[i], planoPronto: p }) : null
      return { ...camera(p, i), voiceover: falas[i], seconds: segundos / cenas.length, stillUrl: null, ...(partes ? { partes: partes.map((x) => ({ ...camera(x.prompt, i), voiceover: x.voiceover })) } : {}) }
    })
    const plano = B.montarBlocosOmni0612({ modo: 'public', casaExata: false, palavrasPorSegundo: 2.4, segundosAlvo: segundos, aspecto: '9:16', manualShots: true, guias0812: true, estiloVisual: style.lookPhrase + style.suffix, cenas: entrada, narracaoCompleta: narracao,
      referencias: h.elenco.slice(0, 2).map((e, i) => ({ url: `https://example.invalid/${i}.jpg`, tipo: 'humano', descricao: `${e.nome}, ${e.aparencia}` })) })
    const textos = (plano?.blocos ?? []).map((b) => N.comTextoDaCamera2612(b.input.prompt, b.trocas2612))
    return { fotos, linhas: textos.flatMap((t) => t.split('\n').filter((l) => /hard cut\)/.test(l))), curtas: entrada.flatMap((e) => (e.partes ?? [e]).map((x) => x.prompt)) }
  }
}

const PERTO = /(?:Extreme close-up on a telling detail|Close-up on a telling detail|Close-up on texture and light|Top-down close-up)/
const LONGE = /(?:Wide establishing shot|Wide aerial overview|Ground-level shot)/
const EIXO = /(?:Medium shot, subject centered|Wide establishing shot, subject|Extreme close-up on a telling|Low-angle shot looking up at the subject|Tracking shot gliding|High-angle shot looking down|Rear three-quarter view|Close-up on (?:texture|a telling)|Wide aerial overview|Medium-close profile|Ground-level shot|Top-down close-up|Clear well-lit shot of the final)/g
const junta = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
/** O que briga com a história, linha por linha. Cada parte traz o seu rótulo, escrito à mão: 'detalhe', 'acao', 'ambiente' ou 'plano' (o roteiro já diz o enquadramento). */
export function brigas(h, linhas) {
  const out = []
  linhas.forEach((l) => {
    const t = junta(l), k = h.partes.reduce((m, [v], j) => { const p = junta(v).split(' ').slice(0, 8).join(' '); return t.includes(p) && (m < 0 || p.length > junta(h.partes[m][0]).split(' ').slice(0, 8).join(' ').length) ? j : m }, -1)
    if (k < 0) return
    const rotulo = h.partes[k][2], eixos = l.match(EIXO) ?? [], nome = `${k + 1}:${rotulo}`
    if (PERTO.test(l) && rotulo !== 'detalhe') out.push(['perto', nome])
    if (LONGE.test(l) && (rotulo === 'detalhe' || (rotulo === 'acao' && !h.partes[k][3]))) out.push(['longe', nome]) // [3] = a pessoa atravessa o lugar
    if (eixos.length && rotulo === 'plano') out.push(['plano dito', nome])
    if (eixos.length > 1) out.push(['dois', nome])
    if (/a different place/.test(l) && !(h.muda && k === h.partes.length - 1)) out.push(['lugar', nome])
    if (/final moment of the story/.test(l) && k !== h.partes.length - 1) out.push(['fecho fora do fim', nome])
  })
  const lisa = linhas.some((l) => /one plain solid colou?r/i.test(l)), material = linhas.some((l) => /keeps its described material/i.test(l))
  if (lisa && material) out.push(['duas embalagens', ''])
  return out
}
