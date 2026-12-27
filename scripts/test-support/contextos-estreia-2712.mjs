// Recibos históricos. Vizinhos literais de 434a5c443, sempre em LF.
// Não há procura aproximada ou recorte até uma chave arbitrária.
const editor = 'app/(dashboard)/generate/GenerateClient.tsx'
const admin = 'app/admin/coerencia/page.tsx'
const [imports, clips, stage] = [
  [
    "  type IdeiaNaFila,",
    "} from '@/lib/proximoEpisodioFila'",
    "import useReadyBeacon from '@/components/video/useReadyBeacon'",
    "import { FilmReadyNotice, useFilmReadyPermission, useFilmReadyReveal } from '@/components/video/FilmReadyNotice1112'",
    "import OutrosFilmesEmVoo, { useOutrosFilmesEmVoo } from '@/components/video/OutrosFilmesEmVoo' // KINEO-FILME-PRONTO-0912",
    "import { progressoDaEspera, tituloDaEspera } from '@/lib/growth/filmeProntoAviso0912' // KINEO-FILME-PRONTO-0912",
    "import { FOTOS_DA_ESPERA_2712, SEM_FOTOS_2712, fotosNitidas2712, juntaFotos2712, vigiaDasFotos2712, type FotosDoPedido } from '@/lib/growth/fotosDaEspera2712' // FOTO-NA-ESPERA-2712",
    "import { PremiereStage, type PremiereItem } from '@/components/premiere/Premiere' // KINEO-ESTREIA-3110",
    "import FirstFilmWaitOffer, { firstFilmWaitOfferVisible } from '@/components/premiere/FirstFilmWaitOffer'",
    "import PublishEarnCta from '@/components/PublishEarnCta' // KINEO-PUBLICAR-GANHAR-3110 — \"Publish your film — get 10 credits each time someone makes their own version\"",
    "import useWaitAbandon from '@/components/video/useWaitAbandon'",
    "// KINEO-COMPLETAR-ROTEIRO-2026-08-22 — a mesma constante que o servidor usa",
    "// para recusar. A tela precisa dela para encaixar a sugestao de duracao nas"
  ],
  [
    "  }",
    "",
    "",
    "  // KINEO-ESTREIA-3110 — a sala ao vivo do Filme: um cartão por cena, que vira o clipe real no poll em que a cena fica pronta.",
    "  // Antes da montagem: falRequestIds + o status de cada cena (premiereClips). Depois (clips_ready/composing): os clipes que sobreviveram.",
    "  const premiereMontando = phase === 'clips_ready' || phase === 'composing'",
    "  const premiereItems: PremiereItem[] = premiereMontando",
    "    ? clipUrls.map((url, i) => ({ key: `c${i}`, label: `Scene ${i + 1}`, status: 'ready' as const, url, posterUrl: clipUrls.length === sceneAnchorsRef.current.length ? sceneAnchorsRef.current[i] ?? null : null, posterLimpo: clipUrls.length === sceneAnchorsRef.current.length && capasConferidas[sceneAnchorsRef.current[i] ?? ''] === true })) // KINEO-CAPA-CONFERIDA-3011 — com cena caída a capa trocaria de cena: sem capa, desfocado",
    "    : falRequestIds.map((_, i) => {",
    "        const c = premiereClips.length === falRequestIds.length ? premiereClips[i] : undefined",
    "        const pronta = c?.status === 'done' && Boolean(c.url)",
    "        return {",
    "          key: `s${i}`,",
    "          label: `Scene ${i + 1}`,",
    "          status: pronta ? 'ready' as const : c?.status === 'failed' ? 'failed' as const : phase === 'fal_polling' ? 'working' as const : 'waiting' as const,",
    "          url: pronta ? c!.url : null,",
    "          posterUrl: sceneAnchorsRef.current[i] ?? null,",
    "          posterLimpo: capasConferidas[sceneAnchorsRef.current[i] ?? ''] === true, // KINEO-CAPA-CONFERIDA-3011",
    "        }",
    "      })",
    "  const premiereProxima = premiereItems.findIndex((it) => it.status !== 'ready')",
    "  const premiereFala = premiereProxima >= 0 ? (sceneNarrationsRef.current[premiereProxima] ?? fastCaptions?.[premiereProxima] ?? '').trim() : ''",
    "  const pendingFilm = mode === 'cinematic_ai' && phase === 'generating' && !avatarImageUrl",
    "    ? filmSubmissionNotice(capacityLocale, brollPlanLoading) : null",
    "  // O Kling leva cerca do dobro do tempo medido: fica com a faixa larga de sempre. Antes do aceite só o motor pago é conhecido.",
    "  const filmagemLenta = aiEngine === 'hollywood' || (!pendingFilm && [falModelRef.current, ...falModelsRef.current].some((m) => /kling/i.test(m)))",
    "  const premiereNow = phase === 'fal_polling' && premiereFala",
    "    ? { label: `Scene ${premiereProxima + 1} · the narrator says`, text: `“${premiereFala.length > 180 ? `${premiereFala.slice(0, 177)}…` : premiereFala}”` }",
    "    : premiereMontando",
    "      ? { label: 'Now', text: 'All scenes are filmed. Recording the voice, adding captions and music — your premiere is next.' }",
    "      : statusMessage ? { label: 'Now', text: statusMessage.replace(/^\\p{Extended_Pictographic}\\s*/u, '') } : null",
    "",
    "",
    "  // KINEO-UM-QUADRO-3011 [dono 30/11] — reconexão não é erro: a faixa vermelha \"Reconnecting to the same submission\" assustava. No meio do",
    "  // filme ela vira a frase de estado (tom neutro); fora dele, o aviso sai em tom neutro, nunca vermelho."
  ],
  [
    "            >",
    "              {/* PUSH #71 — show the real API phase instead of rotating",
    "                  cosmetic steps after that work has already finished. */}",
    "              {/* KINEO-ESTREIA-3110 — a espera vira a estreia: a mesma sala de todas as telas de geração (components/premiere). */}",
    "              {embrulharEspera(<PremiereStage",
    "                surface=\"film\"",
    "                notify={Boolean(initialUserId && generationAttemptRef.current && !pendingFilm)}",
    "                layout={fluxoA ? 'fluxo' : 'palco'}",
    "                wait={pendingFilm ? renderWaitTimeOnly(renderWaitStageFootnoteForDuration(filmagemLenta ? null : duration, 'Usually ready in 5–10 minutes.')) : null}",
    "                canLeave={mode === 'cinematic_ai' && !avatarImageUrl && !pendingFilm && phase !== 'generating' && Boolean(initialUserId)}",
    "                desfocarPrevia /* KINEO-UM-QUADRO-3011 [CEO 30/11, segurança] — o filtro de nudez (lib/safety/videoNudity) confere o FILME montado; as cenas soltas não passam por ele, então a prévia vem desfocada até o filme pronto */",
    "                status={fluxoA || premiereItems.length > 0 || (reconectando && isProcessingPhase(phase)) ? fraseDoEstado({ fase: phase, prontas: premiereItems.filter((it) => it.status === 'ready').length, total: premiereItems.length, reconectando: reconectando && isProcessingPhase(phase) }) : null}",
    "                title={(analysis?.title || prompt || 'Your film').slice(0, 120)}",
    "                items={premiereItems}",
    "                fotos={fotosNaSala} /* FOTO-NA-ESPERA-2712 */",
    "                now={pendingFilm ?? premiereNow}",
    "                progress={displayProgress}",
    "                afterTitle={!umQuadro && firstFilmWaitOfferVisible({ /* KINEO-UM-QUADRO-3011 [CEO 30/11] — na espera do 1º filme a prévia é o centro: a oferta vem no pronto (clímax), não aqui */",
    "                  mode,",
    "                  filmsDelivered,",
    "                  confirmedFree: activationAccountStatus === 'free' && notPaidProven,",
    "                  activePlan: hasPaid || isStarter || isCreator || isStudio || (planTier !== null && planTier !== 'free'),",
    "                }) && <FirstFilmWaitOffer currency={postVideoCurrency} region={postVideoRegion} />}",
    "                footnote={(mode === 'fast' || mode === 'creator')",
    "                  ? \"Typically ready in ~3 min. Keeping this tab open is fastest — if you close it, we finish the film and email you the link.\"",
    "                  : pendingFilm ? pendingFilm.note",
    "                  : renderWaitStageFootnoteForDuration(",
    "                    mode === 'cinematic_ai' && !filmagemLenta ? duration : null,",
    "                    \"Usually ready in 5–10 minutes. Stay on this page and your film plays right here the moment it's done — if you need to leave, we'll email you the link.\",",
    "                  )}",
    "              >",
    "                {outrosEmVoo.length > 0 ? <OutrosFilmesEmVoo filmes={outrosEmVoo} /> /* KINEO-FILME-PRONTO-0912 — os outros filmes da pessoa ainda renderizando */ : null}",
    "              </PremiereStage>)}",
    "",
    "",
    "              {/* KINEO-UM-QUADRO-3011 [dono 30/11] — a lista de 5 linhas (Creating visuals / Generating voiceover / Adding captions /"
  ]
]
const join = ls => ls.join('\n')

export function estreia2712(input, file, hunks) {
  if (file !== editor || !input.includes('FOTO-NA-ESPERA-2712')) return hunks
  const fail = () => { throw new Error('semEstreia3110: bloco novo incompleto ou repetido em ' + editor) }
  // Publicar & ganhar sai antes na cadeia completa. O leitor unitário recebe o import ainda presente.
  const active = input.includes(imports[9]) ? imports : imports.filter((_, i) => i !== 9)
  const variant = [...hunks]
  variant[0] = { now: join(active), before: join(active.filter(line => line !== imports[7])) }
  // A duração da filmagem e a mensagem da submissão vivem entre os dois pedaços da estreia.
  variant[4] = { now: join(clips), before: join([...clips.slice(0, 3), ...clips.slice(22, 26), ...clips.slice(32)]) }
  // Guardar o invólucro de espera, a oferta e os outros filmes. A única
  // substituição funcional é a volta do RenderHeader original no lugar do palco.
  const header = hunks[5].before.split('\n').slice(3, 7)
  const offer = stage.slice(17, 23)
  if (!offer[0].includes('afterTitle=') || !offer.at(-1).includes('<FirstFilmWaitOffer')) fail()
  variant[5] = { now: join(stage), before: join([
    ...stage.slice(0, 3), '              {embrulharEspera(<>', ...header,
    offer[0].replace('afterTitle=', ''), ...offer.slice(1), stage[31], '              </>)}', ...stage.slice(33),
  ]) }
  for (const i of [0, 4, 5]) {
    const marker = hunks[i].now.split('\n')[3]
    if (input.split(marker).length !== 2 || input.includes('\n' + hunks[i].now + '\n')) fail()
  }
  return variant
}

const imagem = "  const imagemEm2612 = await ultimaImagemDosFilmes2612(admin).catch(() => null) // KINEO-ADMIN-NOTA-GEMINI-2612"
const aviso = "          <p data-kineo=\"imagem-ultima-leitura\" style={{ color: '#CBD5E1', fontSize: 12, margin: '4px 0' }}>Quadros dos filmes · {imagemEm2612 ? `última leitura em ${new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).format(new Date(imagemEm2612))}, horário de Brasília` : 'data da última leitura indisponível'}. A nota que vale para os filmes é a do Gemini, na página CEO.</p>"
const language = [
  "    if (antes !== '' && antes !== motor && duration < 35 && !supportedDurationsFor(motor).includes(duration)) setDuration(35) // KINEO-DURACOES-CURTAS-2026-09-29",
  "  }, [mode, aiEngine]) // eslint-disable-line react-hooks/exhaustive-deps",
  "  // Push #316 — output language selector (en | pt | es). PUSH #36 preserves",
  "  // the language promised by localized acquisition pages through auth.",
  "  const [language, setLanguage] = useState<NarrationLanguage>(initialLanguage)",
  "  const naLingua = useNaLingua(), linguaDoPedido = useInterfaceLanguage() // os pedidos ao servidor seguem com a língua de sempre; os avisos usam a do menu",
  "  const capacityLocale = useInterfaceLanguage('avisos') // PEDIDO-FIEL-2610 — the notice follows the interface, not the narration language.",
  "  const pedidoMudoVistoRef = useRef(false) // KINEO-PEDIDO-MUDO-3010 — o aviso do vídeo mudo conta uma vez por tela",
  "  const [filmPlanEdit, setFilmPlanEdit] = useState<EdicaoDeCena[] | null>(null)",
  "  const [cenaAberta, setCenaAberta] = useState<number | null>(null) // KINEO-UM-QUADRO-3011 — a cena que a pessoa tocou para editar (as outras ficam em 1 linha)",
  "  const [capasVersao, setCapasVersao] = useState(0) // KINEO-CAPA-DA-CENA-0112 [Gemini 01/12] — sobe a cada leitura de capas: o efeito da conferência roda de novo",
  "  const [capasConferidas, setCapasConferidas] = useState<Record<string, boolean>>({}) // KINEO-CAPA-CONFERIDA-3011 — capa da cena → nítida (true) só depois do moderador"
]

// Sempre transformar os dois lados da mesma janela. Preservar leituras de
// dezembro e a regra de compra da conta, ausentes no manifesto de outubro.
function sides(h, update) {
  const out = { ...h, before: update(h.before), after: update(h.after) }
  if (h.before === out.before || h.after === out.after) throw new Error('VIDEO-FIEL-2610: contexto não reconhecido')
  return out
}
export function videoFiel2712(text, file, hunks) {
  const out = [...hunks]
  if (file === admin && text.includes('KINEO-ADMIN-NOTA-GEMINI-2612')) {
    out[0] = sides(hunks[0], s => s.replace('placarRegua, type LinhaRegua95', 'placarRegua, ultimaImagemDosFilmes2612, type LinhaRegua95'))
    out[6] = sides(hunks[6], s => s.replace('\n  const reguaPorProduto =', () => '\n' + imagem + '\n  const reguaPorProduto ='))
    out[8] = sides(hunks[8], s => s.replace('          </div>\n', () => '          </div>\n' + aviso + '\n'))
  } else if (file === editor && text.includes("const capacityLocale = useInterfaceLanguage('avisos')")) {
    if (text.split("const capacityLocale = useInterfaceLanguage('avisos')").length !== 2) throw new Error('VIDEO-FIEL-2610: locale repetido')
    out[0] = { ...hunks[0], after: join(language), before: join(language.filter((_, i) => i !== 6)) }
    out[2] = sides(hunks[2], s => s.replace('kineo1Allowed: kineo1Shown })', 'kineo1Allowed: kineo1Shown, regra: regraDaCompra })'))
    out[2].before = out[2].before.replace('const capacityLocale = useInterfaceLanguage()', "const capacityLocale = useInterfaceLanguage('avisos')")
  } else return hunks
  const edited = out.filter((h, i) => h !== hunks[i])
  const complete = key => edited.every(h => text.split(h[key]).length === 2)
  if (complete('before') === complete('after') ||
      hunks.some((h, i) => out[i] !== h && text.includes(h.after))) {
    throw new Error('VIDEO-FIEL-2610: variante parcial, antiga misturada ou duplicada ' + file)
  }
  return out
}
