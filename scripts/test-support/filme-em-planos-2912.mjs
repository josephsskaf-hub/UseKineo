// KINEO-FICHA-INTEIRA-2912 — o filme em planos, sem a rota e sem rede: as peças de verdade, na ordem em que a rota as chama, do roteiro com marcas até o pedido de cada bloco.
// Histórias inventadas. `load` = o carregador (com ou sem contraprova); `h` = { ideia, look, partes: [[fala, imagem]], juntas: [[índices das partes de cada cena]], elenco }.
export function cenasDoFilme(load, h) {
  const S = load('lib/cinematic/sceneStyle.ts'), F = load('lib/cinematic/folhaDePersonagem.ts'), J = load('lib/cinematic/juizFicha.ts'), T = load('lib/cinematic/elencoTrava.ts')
  const style = S.deriveStyleAnchor(h.ideia, undefined, h.look, h.ideia), segs = h.partes.map(([voiceover, pexelsQuery]) => ({ voiceover, pexelsQuery }))
  const falas = h.juntas.map((g) => g.map((k) => segs[k].voiceover).join(' ')), visuais = h.juntas.map((g) => `${segs[g[0]].pexelsQuery}.`), contexto = `${h.ideia} ${falas.join(' ')}`
  let elenco = h.elenco.map((f) => ({ ...f }))
  let planos = visuais.map((v, i) => load('lib/cinematic/visualPromptPolicy.ts').buildClassicVisualPrompt(v, { mode: 'character_story', style, character: F.fichaDoProtagonista(elenco), elenco: F.elencoSecundario(elenco), aspect: '9:16', eraSuffix: '', opening: i === 0 }))
  planos = load('lib/cinematic/personagemAjuste.ts').ajustarPromptsDoElenco({ prompts: planos, visuals: visuais, falas, elenco }).prompts
  planos = load('lib/cinematic/filmQuality.ts').prepararQualidadeDoFilme({ prompts: planos, falas, contextoOriginal: contexto, contextoFiltro: contexto, modo: 'character_story', tagFaceless: false, style, elenco, aplicarContrato: false }).prompts
  planos = planos.map((p) => load('lib/cinematic/superficieSemTexto.ts').comSuperficieSemTexto(p))
  const trava = T.travarEstiloDoElenco(elenco, style, contexto), pares = T.trocasDaFicha(trava.trocas, style)
  elenco = trava.elenco; planos = planos.map((p) => J.trocarFichaNoPrompt(p, pares))
  const roteiro = h.partes.map(([v, q], i) => `PART ${i + 1}: [Pexels: ${q}] ${v}`).join('\n\n'), textos = falas.map((fala, i) => ({ fala, marcador: segs[h.juntas[i][0]].pexelsQuery }))
  const passe = load('lib/cinematic/fichaSoOndeCita3011.ts').fichaSoOndeCita({ planos, textos, elenco, roteiro, umRosto: true })
  return { style, segs, falas, visuais, elenco, roteiro, textos, planos: passe.planos, relato: passe.relato }
}
/** O pedido de cada bloco, como o motor recebe: `marcado` = o roteiro tem uma imagem por parte; `doEnsaio` = o ensaio monta com o texto longo da cena, o envio com o curto. */
export function blocosDoFilme(load, h, c, { segundos = 45, marcado = true, doEnsaio = false, fotos = false, daCena = () => ({}), daParte = (p) => p } = {}) {
  const K = load('lib/cinematic/cenaKling4.ts'), P = load('lib/cinematic/planoPorParte2412.ts')
  const camera = (p, i) => ({ prompt: K.promptDaCenaKling4(p, c.style, i), inteiro: K.promptDaCenaKling4(p, c.style, i, false, { gemini: true }) })
  const cenas = c.planos.map((p, i) => {
    const partes = marcado ? P.planosDasPartes2412({ partes: c.segs, grupo: h.juntas[i], visualDaCena: c.visuais[i], planoPronto: p }) : null, texto = camera(p, i)
    return { ...texto, ...(doEnsaio ? { prompt: p } : {}), voiceover: c.falas[i], seconds: 9, ...daCena(i), ...(partes ? { partes: partes.map((x, k) => ({ ...x, ...daParte(camera(x.prompt, i), i, k), voiceover: x.voiceover })) } : {}) }
  })
  const plano = load('lib/cinematic/omniMultiBloco0612.ts').montarBlocosOmni0612({ modo: 'public', casaExata: false, palavrasPorSegundo: 2.4, segundosAlvo: segundos, aspecto: '9:16', manualShots: marcado, estiloVisual: c.style.lookPhrase + c.style.suffix, cenas, narracaoCompleta: c.falas.join(' '),
    ...(fotos ? { referencias: c.elenco.slice(0, 2).map((e) => ({ url: `https://example.invalid/${e.nucleo}.jpg`, tipo: e.tipo, descricao: e.nome })) } : {}) })
  return (plano?.blocos ?? []).map((b) => {
    const texto = load('lib/cinematic/planoFiel2612.ts').blocoFiel2612(load('lib/cinematic/planoDoGemini2612.ts').comTextoDaCamera2612(b.input.prompt, b.trocas2612), c.elenco), [cabecalho, ...linhas] = texto.split('\n')
    return { cabecalho, linhas, texto, continua: /CONTINUING IMMEDIATELY AFTER: (.*?)(?=$| REFERENCES:| WARDROBE| No dialogue| Same characters| Final shot of the whole)/.exec(cabecalho)?.[1] ?? null }
  })
}
