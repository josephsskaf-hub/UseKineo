// KINEO-FICHA-INTEIRA-2912 e QUEM-NO-PLANO-CURTO-2912 — o filme em planos, sem a rota e sem rede: as peças de verdade, na ordem em que a rota as chama, do roteiro com marcas até o pedido de cada bloco.
// Histórias inventadas. `load` = o carregador (com ou sem contraprova); `h` = { ideia, look, partes: [[fala, imagem]], juntas: [[índices das partes de cada cena]], elenco, origem? (de onde é a gente do filme, como a leitura da origem a diz) }.
export function cenasDoFilme(load, h) {
  const S = load('lib/cinematic/sceneStyle.ts'), F = load('lib/cinematic/folhaDePersonagem.ts'), J = load('lib/cinematic/juizFicha.ts'), T = load('lib/cinematic/elencoTrava.ts')
  const style = S.deriveStyleAnchor(h.ideia, undefined, h.look, h.ideia), segs = h.partes.map(([voiceover, pexelsQuery]) => ({ voiceover, pexelsQuery }))
  const falas = h.juntas.map((g) => g.map((k) => segs[k].voiceover).join(' ')), visuais = h.juntas.map((g) => `${segs[g[0]].pexelsQuery}.`), contexto = `${h.ideia} ${falas.join(' ')}`
  let elenco = h.elenco.map((f) => ({ ...f }))
  let planos = visuais.map((v, i) => load('lib/cinematic/visualPromptPolicy.ts').buildClassicVisualPrompt(v, { mode: 'character_story', style, character: F.fichaDoProtagonista(elenco), elenco: F.elencoSecundario(elenco), aspect: '9:16', eraSuffix: '', opening: i === 0 }))
  planos = load('lib/cinematic/personagemAjuste.ts').ajustarPromptsDoElenco({ prompts: planos, visuals: visuais, falas, elenco }).prompts
  planos = load('lib/cinematic/filmQuality.ts').prepararQualidadeDoFilme({ prompts: planos, falas, contextoOriginal: contexto, contextoFiltro: contexto, modo: 'character_story', tagFaceless: false, style, elenco, aplicarContrato: false,
    ...(h.origem ? { origemDoElenco: load('lib/cinematic/origemDoElenco.ts').origemParaCenas({ usarGeral: true, texto: contexto, leitura: { geral: { origem: h.origem }, personagens: [] } }) } : {}) }).prompts
  planos = planos.map((p) => load('lib/cinematic/superficieSemTexto.ts').comSuperficieSemTexto(p))
  const trava = T.travarEstiloDoElenco(elenco, style, contexto), pares = T.trocasDaFicha(trava.trocas, style)
  elenco = trava.elenco; planos = planos.map((p) => J.trocarFichaNoPrompt(p, pares))
  const roteiro = h.partes.map(([v, q], i) => `PART ${i + 1}: [Pexels: ${q}] ${v}`).join('\n\n'), textos = falas.map((fala, i) => ({ fala, marcador: segs[h.juntas[i][0]].pexelsQuery }))
  const passe = load('lib/cinematic/fichaSoOndeCita3011.ts').fichaSoOndeCita({ planos, textos, elenco, roteiro, umRosto: true })
  return { style, segs, falas, visuais, elenco, roteiro, textos, planos: passe.planos, relato: passe.relato }
}
const partesDaCena = (load, h, c, i) => load('lib/cinematic/planoPorParte2412.ts').planosDasPartes2412({ partes: c.segs, grupo: h.juntas[i], visualDaCena: c.visuais[i], planoPronto: c.planos[i] })
/** A leitura do filme e a decisão de cada plano, como a rota as faz. `ler(plano curto)` = { camera, nomes }; null = a leitura não veio. Devolve o filme com as cenas decididas e o que cada plano curto perde. */
export function decidirQuemAparece(load, h, c, ler, modo = 'vale') {
  const N = load('lib/cinematic/quemNoPlanoCurto2912.ts'), F = load('lib/cinematic/fichaSoOndeCita3011.ts')
  // como na rota: o plano curto chega já com o texto da câmera, em que "No people…" vem antes do fecho; a imagem escrita vai ao lado (`semImagem` = o caso em que ela não chega)
  const K = load('lib/cinematic/cenaKling4.ts'), pronto = (x, i) => ({ ...x, inteiro: K.promptDaCenaKling4(x.prompt, c.style, i, false, { gemini: true }), ...(h.semImagem ? { imagem: null } : {}) }), imagem = (i) => (h.semImagem ? null : c.visuais[i])
  const curtos = N.curtosDoFilme2912(c.falas.map((fala, i) => ({ fala, plano: c.planos[i], imagem: imagem(i) })), (i) => partesDaCena(load, h, c, i)?.map((x) => pronto(x, i)) ?? null, (k) => c.segs[k].pexelsQuery)
  const l = { modo, status: ler ? 'ok' : 'prazo', total: curtos.length, ms: 1, usd: null, elenco: c.elenco.flatMap((p, i) => (p.tipo === 'humano' ? [{ indice: i + 1, nome: p.nome, papel: p.nucleo }] : [])), cenas: ler ? curtos.map((x, k) => ({ cena: k + 1, ...ler(x, k) })) : null }
  const lida = N.leituraDasCenas2912(l, curtos), r = F.vetoDaFicha2812(lida, c.planos, c.textos.map((t, i) => ({ ...t, imagem: imagem(i) })), c.elenco, c.relato), fora = F.foraDosCurtos2912(l, curtos, c.elenco)
  const vetos = new Map(), perdeu = new Map(), noCurto = new Map(), foraDaCena = new Map()
  for (const { plano, nomes } of r.vetos) { vetos.set(plano - 1, [...(vetos.get(plano - 1) ?? []), ...nomes]); perdeu.set(plano - 1, [...(perdeu.get(plano - 1) ?? []), ...nomes.map((nome) => ({ nome, fichas: N.fichasSoDele2912(c.planos[plano - 1], nome, c.elenco) }))]) }
  if (modo === 'vale') curtos.forEach((x, k) => { if (x.parte === null) { if (fora[k]) foraDaCena.set(x.cena, fora[k].fora) } else noCurto.set(N.chaveDoCurto2912(x.cena, x), { fora: fora[k]?.fora ?? [], gente: fora[k]?.gente ?? true, volta: (perdeu.get(x.cena) ?? []).flatMap((y) => (fora[k]?.fora.includes(y.nome) ? [] : y.fichas)) }) })
  const gente = (i) => !!lida.cenas && F.temGenteNaCamera2912(lida.cenas[i].camera)
  return { ...c, planos: r.planos, curtos, fora, vetos, evento: load('lib/cinematic/quemAparece2812.ts').eventoQuemAparece2812(lida, r.sem_ficha, { curtos, fora }),
    daCena: (i) => { const sem = [...new Set([...(vetos.get(i) ?? []), ...(foraDaCena.get(i) ?? [])])]; return sem.length ? { semFoto2812: sem, gente2912: gente(i) } : {} },
    semFolha: modo === 'vale' && fora.length ? c.elenco.filter((e) => fora.every((f) => f?.fora.includes(e.nome))).map((e) => e.nome) : [],
    daParte: (x, i) => { const q = noCurto.get(N.chaveDoCurto2912(i, x)); return q ? { ...x, prompt: N.planoDoCurto2912(x.prompt, q, c.elenco), semFoto2812: q.fora, gente2912: q.gente } : x } }
}
/** O pedido de cada bloco, como o motor recebe: `marcado` = o roteiro tem uma imagem por parte; `doEnsaio` = o ensaio monta com o texto longo da cena, o envio com o curto. */
export function blocosDoFilme(load, h, c, { segundos = 45, marcado = true, doEnsaio = false, fotos = false, /** como a rota: a foto chega só com o nome, e o filme 3D passa pelo caminho do desenho */ comoARota = false } = {}) {
  const K = load('lib/cinematic/cenaKling4.ts'), camera = (p, i) => ({ prompt: K.promptDaCenaKling4(p, c.style, i), inteiro: K.promptDaCenaKling4(p, c.style, i, false, { gemini: true }) })
  const cenas = c.planos.map((p, i) => {
    const partes = marcado ? partesDaCena(load, h, c, i) : null
    return { ...camera(p, i), ...(doEnsaio ? { prompt: p } : {}), voiceover: c.falas[i], seconds: 9, ...(c.daCena?.(i) ?? {}), ...(partes ? { partes: partes.map((x) => { const y = c.daParte?.(x, i) ?? x; return { ...y, ...camera(y.prompt, i) } }) } : {}) }
  })
  const plano = load('lib/cinematic/omniMultiBloco0612.ts').montarBlocosOmni0612({ modo: 'public', casaExata: false, palavrasPorSegundo: 2.4, segundosAlvo: segundos, aspecto: '9:16', manualShots: marcado, estiloVisual: c.style.lookPhrase + c.style.suffix, cenas, narracaoCompleta: c.falas.join(' '),
    ...(comoARota ? { ...(c.style.look === 'animated3d' ? { cartoon: {} } : {}), referencias: c.elenco.filter((e) => !(c.semFolha ?? []).includes(e.nome)).slice(0, 2).map((e) => ({ url: `https://example.invalid/${e.nome.split(' ')[0]}.jpg`, descricao: e.nome })) } : {}),
    ...(fotos ? { referencias: c.elenco.slice(0, 2).map((e) => ({ url: `https://example.invalid/${e.nucleo}.jpg`, tipo: e.tipo, descricao: e.nome })) } : {}) })
  return (plano?.blocos ?? []).map((b) => {
    const texto = load('lib/cinematic/planoFiel2612.ts').blocoFiel2612(load('lib/cinematic/planoDoGemini2612.ts').comTextoDaCamera2612(b.input.prompt, b.trocas2612), c.elenco, undefined, false, false, b.planosCurtos.map((p) => p.leitura2912 ?? null)), [cabecalho, ...linhas] = texto.split('\n')
    return { cabecalho, linhas, texto, fotos: b.input.image_urls ?? [], cenas: b.planosCurtos.map((p) => p.cenaIndice), continua: /CONTINUING IMMEDIATELY AFTER: (.*?)(?=$| REFERENCES:| WARDROBE| No dialogue| Same characters| Final shot of the whole)/.exec(cabecalho)?.[1] ?? null }
  })
}
