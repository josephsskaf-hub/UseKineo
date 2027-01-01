import { isDryRunAccount } from '@/lib/cinematic/classicDryRun'
import { InternoNaAba3112 } from '@/components/create/InternoNaAba3112'
import { Suspense } from 'react'
import { StudioNaMoldura, KidsCartoonNaCaixa, KidsVendaPanel, PessoaFalandoPainel, ClipNaMoldura, CreateShell } from './Editores'
import { postedFilm } from '@/lib/create/filmForm'
import { isKidsCharacterId, KIDS_IDEA_MAX_CHARS } from '@/lib/kidsCartoon/kidsCartoon'
import { esperaAtiva3112 } from '@/lib/espera3112'
import { casalLigado0101, estiloLigado0101 } from '@/lib/cinematic/estiloNoTexto0101'
import { contaDaCasaExata, isConfirmedFounder } from '@/lib/internalAccounts'
import { filmeNaFrente } from '@/lib/create/filmeProntoNaFrente3112'
import { Entrega3112 } from '@/components/video/Entrega3112'
// KINEO-TELA-NOVA-1011 [fundador 10/11: "Eu quero no ar os fluxos novos que a gente desenhou para o Recreate, para todos os outros fluxos"]
// /create/film · /create/cartoon · /create/ads — a moldura do Recreate como porta dos geradores que já existem.
// Porta: lib/create/access.ts createShellDecision (interruptor CREATE_SHELL_RELEASE em lib/create/release.ts). Nunca indexada.
import { cookies, headers } from 'next/headers'
import { publicEditor } from '@/lib/create/publicEditorServer'
import { motoresCandidatos } from '@/lib/create/motorOpcional'
import { HOME_FILM_CALLBACK_COOKIE } from '@/lib/create/homeFilmSignupReceipt'
import { filmEntry, validFilmDraftId, type FilmEntry } from '@/lib/create/publicEditor'
import { CHECKOUT_EDITOR_RETURN_1112 } from '@/lib/growth/cardEntryResumeDraft'
import { paisDaListaConfirmado, paisDeContaNovaConfirmado, paisDoRequest } from '@/lib/freeFilmPolicy'
import { watchExampleIdea, watchExampleText } from '@/lib/home/watchEntry'
import { exampleFilm } from '@/lib/create/exampleFilm'
import type { Metadata } from 'next'
import { retiredClipEffectDestination } from '@/lib/clips/clipEffects'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { filmLookAccount } from '@/lib/cinematic/filmLook2511Server'
import { caixaNovaVisivel, fluxoAVisivel, createShellDecision, filmNaMoldura } from '@/lib/create/access' // KINEO-CAIXA-NOVA-1511: caixaNovaVisivel
import { CREATE_FILM_CAMPAIGN, type CreateTab } from '@/lib/create/tabs'
import AdsV2Workspace from '@/app/(dashboard)/ads/v2/AdsV2Workspace'
import { KINEO_ADS_PESSOA_FALANDO, pessoaFalandoLigado } from '@/lib/ads/pessoaFalando/formatos' // KINEO-ADS-PESSOA-FALANDO-TELA-1211
import { isAdsInternalEmail } from '@/lib/ads/access' // KINEO-PF-COBRA-NAS-FOTOS-1211 [CEO 12/11 15:15] — a MESMA lista das rotas (isInternalEmail deixava ver a tela e levar 404)
import { campanhaDaCaixa, motorDaCaixa } from '@/lib/growth/studioSimples' // KINEO-STUDIO-NA-MOLDURA-1011 · KINEO-ENTRADAS-TELA-NOVA-1011: campanhaDaCaixa
import { ideiaDoLink } from '@/lib/growth/ideiaDaPagina' // KINEO-ENTRADAS-TELA-NOVA-1011
import { effectTemplateHref, cartoonArrivalSupported, destinoDaChegada, filmParamsSupported, queryDaChegada } from '@/lib/create/entry' // KINEO-ENTRADAS-TELA-NOVA-1011 · KINEO-ENTRADAS-CARTOES-1011: ads/cartoon
import { bichoFalaLigado2412, doisComBicho2412 } from '@/lib/cinematic/bichoFala2412' // KINEO-DESENHO-FALA-PUBLICO-2412
import { recordCreateEntryLegacyRedirect } from '@/lib/create/legacyRedirectEvent' // CREATE-ENTRY-REDIRECTED-LEGACY-1012
import { chegadaNaTelaNova } from '@/lib/create/chegadaNaTelaNova2412'
import AbaComChegada from './AbaComChegada' // KINEO-ENTRADAS-CARTOES-1011
import StudioIdeaArrival from '@/components/StudioIdeaArrival' // KINEO-ENTRADAS-TELA-NOVA-1011
import { clipNaMolduraVisivel } from '@/lib/create/clipNaMoldura' // KINEO-CLIP-NA-MOLDURA-1011
import { recreateVisible } from '@/lib/recreate/access' // KINEO-CLIP-NA-MOLDURA-1011
import { recreateFormat } from '@/lib/recreate/formats' // KINEO-CLIP-NA-MOLDURA-1011
import { abaRecreateVisivel, clipRecreateJuntosVisivel } from '@/lib/create/clipRecreateJuntos' // KINEO-CLIP-RECREATE-JUNTOS-1511
import { voiceModeFields } from '@/lib/cinematic/filmVoice2511' // KINEO-STUDIO-NOVO-3011
import type { ReactElement } from 'react'
import { isSiteNovoExposedForEmail } from '@/lib/siteNovoServer'
import { SiteNovoProvider } from '@/lib/siteNovoContext'
import { JaneiroNaPagina } from '@/components/growth/LinhaDeJaneiro'
import { janeiroParaVisitante } from '@/lib/growth/linhaDeJaneiro3012'
import { RegrasDoCredito } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { regrasNaTela } from '@/lib/credits/regraNaTelaServer2701' // KINEO-CREDITO-POR-SEGUNDO-2612

const wrapSiteNovo = async (email: string | null | undefined, node: ReactElement, actor?: string) => (
  <RegrasDoCredito valor={await regrasNaTela()}><SiteNovoProvider active={isSiteNovoExposedForEmail(email)}><JaneiroNaPagina valor={email ? null : janeiroParaVisitante(Date.now())}>{actor && filmeNaFrente(email) ? <Entrega3112 actor={actor}>{node}</Entrega3112> : node}</JaneiroNaPagina></SiteNovoProvider></RegrasDoCredito>
)

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: { absolute: 'Create | Kineo' }, robots: { index: false, follow: false } }

export default async function Page({ params, searchParams = {} }: { params: { tab: string }; searchParams?: Record<string, string | string[] | undefined> }) {
  // KINEO-ENTRADAS-TELA-NOVA-1011 [fundador 10/11: "1 sim, todas as telas vão pro modelo novo"] — a aba Film só fica com o que ela trata IGUAL
  // ao /studio (filmParamsSupported, a MESMA régua das entradas em lib/create/entry.ts). Qualquer outro dado (motor, prompt, série, retomada…)
  // vai ao /studio com a query intacta: nada se perde.
  const query = queryDaChegada(searchParams)
  // KINEO-CLIP-NA-MOLDURA-1011 [fundador 10/11: "quero a tela nova"] — /create/clip É o /clips de hoje na moldura (interruptor CREATE_CLIP_INPLACE).
  // Mesma porta do /clips: efeito que o Recreate faz vai ao Recreate; quem não tem a aba (ou visitante) volta ao /clips com a query intacta.
  if (params.tab === 'clip') {
    const destination = typeof searchParams.effect === 'string' && retiredClipEffectDestination(searchParams.effect.replaceAll('_', '-'))
    if (destination) redirect(destination)
    const { data: { user: u } } = await createClient().auth.getUser()
    if (!u && publicEditor('clip')) {
      if (typeof searchParams.effect === 'string') {
        const { publicRecreatePath } = await import('@/lib/recreate/entry')
        const path = publicRecreatePath('effect-' + searchParams.effect.replaceAll('_', '-'))
        if (path) redirect(effectTemplateHref(path, searchParams))
      }
      const { default: RecreateFlowPage } = await import('@/app/recreate/RecreateFlowPage')
      return RecreateFlowPage({ basePath: '/recreate', searchParams })
    }
    if (!clipNaMolduraVisivel(u?.email)) redirect('/clips' + (query ? '?' + query : ''))
    if (recreateVisible(u?.email) && typeof searchParams.effect === 'string') {
      const id = `effect-${searchParams.effect.replaceAll('_', '-')}`
      if (recreateFormat(id)) redirect(effectTemplateHref(`/recreate/${id}`, searchParams))
    }
    // KINEO-CLIP-RECREATE-JUNTOS-1511 [dono 15/11: "juntar a aba de Clips com a aba de Recreate"] — no interruptor (hoje só a casa): a tela única, montada
    // pela MESMA porta do /recreate (mesmas props do RecreateClient, mesmo catálogo filtrado por conta). Fora dele, a aba Clip de sempre (linha de baixo).
    if (clipRecreateJuntosVisivel(u?.email) && !(CHECKOUT_EDITOR_RETURN_1112 && u && searchParams.checkout_return === '1' && validFilmDraftId(searchParams.draft))) {
      const { default: RecreateFlowPage } = await import('@/app/recreate/RecreateFlowPage')
      return RecreateFlowPage({ basePath: '/recreate', searchParams })
    }
    return <ClipNaMoldura measurementActor={u?.id ?? null} showRecreate={recreateVisible(u?.email)} />
  }
  // TELA-ANTIGA-SAI-2412 — a mesma leitura do /studio: o que ele manda para cá é aceito aqui.
  const chegada = params.tab === 'film' && publicEditor('film') ? chegadaNaTelaNova(searchParams) : null
  const arrival = { ...(chegada?.limpos ?? searchParams) }
  if ((params.tab === 'cartoon' || params.tab === 'film') && arrival.resume === '1' && arrival.volta === undefined && validFilmDraftId(arrival.draft)) {
    delete arrival.resume
    delete arrival.draft
  }
  if (publicEditor(params.tab)) {
    if (arrival.volta === '1' && (params.tab !== 'film' || validFilmDraftId(arrival.draft))) {
      delete arrival.volta
      if (params.tab === 'film') delete arrival.draft
    }
    if (params.tab === 'film') {
      if (arrival.interno === '1' || arrival.interno === '0') {
        const { data, error } = await createClient().auth.getUser()
        if (!error && isDryRunAccount(data.user?.email)) delete arrival.interno
      }
      const entry = filmEntry(searchParams, false, false)
      if (CHECKOUT_EDITOR_RETURN_1112 && validFilmDraftId(arrival.checkout_return)) delete arrival.checkout_return
      if (typeof arrival.engine === 'string' && motoresCandidatos().includes(arrival.engine)) delete arrival.engine
      if (typeof arrival.prompt === 'string' && arrival.ideia === undefined && entry.text === arrival.prompt) delete arrival.prompt
      if (entry.duration) delete arrival.duration
      if (arrival.language === entry.language) delete arrival.language
      if (arrival.aspect === entry.aspect) delete arrival.aspect
      if (arrival.script_mode === 'ai' || entry.verbatim) delete arrival.script_mode
      if (entry.look) delete arrival.look
      if (entry.look && (arrival.look_changed === '1' || arrival.look_changed === '0')) delete arrival.look_changed
      if (voiceModeFields(arrival.voice_mode).voice_mode) delete arrival.voice_mode // KINEO-STUDIO-NOVO-3011 — a voz é lida abaixo
    }
    if (params.tab === 'cartoon' && searchParams.volta === '1' && validFilmDraftId(arrival.draft)) delete arrival.draft
    if (params.tab === 'cartoon' && typeof arrival.example === 'string') delete arrival.example
    if (params.tab === 'cartoon' && isKidsCharacterId(arrival.character, true)) delete arrival.character
  }
  if (params.tab === 'film' && !filmParamsSupported(arrival, { arrival: true })) {
    let reqHeaders: Headers | null = null
    try { reqHeaders = headers() } catch {}
    await recordCreateEntryLegacyRedirect({ tab: 'film', dest: '/studio', searchParams, headers: reqHeaders })
    redirect(`/studio?${query}`)
  }
  // KINEO-ENTRADAS-CARTOES-1011 [fundador 10/11: "Make my ad", "Make my UGC ad" e "Make my cartoon" abriram a tela ANTIGA] — Ads e Cartoon
  // guardam a chegada que sabem repassar (a MESMA régua da entrada: entry + atribuição); qualquer outro dado volta ao destino de hoje intacto.
  // KINEO-ADS-PESSOA-FALANDO-TELA-1211 [dono 12/11: "não adianta ter os vídeos e o cara não conseguir fazer"] — o anúncio com a pessoa FALANDO, na aba Ads
  // da moldura nova: /create/ads?formato=pessoa_falando. Só para quem o interruptor deixa (hoje 'internal' = conta da casa); os outros seguem o
  // caminho de sempre (o mesmo redirect de antes). A tela é o painel; o servidor é da Div. 5 (lib/ads/pessoaFalando/telaContrato.ts).
  if (params.tab === 'ads' && searchParams.formato === 'pessoa_falando') {
    const { data: { user: quem } } = await createClient().auth.getUser()
    if (quem && pessoaFalandoLigado(KINEO_ADS_PESSOA_FALANDO, isAdsInternalEmail(quem.email))) return wrapSiteNovo(quem.email, <CreateShell tab="ads" signedIn showRecreate={abaRecreateVisivel(quem.email) /* KINEO-CLIP-RECREATE-JUNTOS-1511 — era recreateVisible */} showClip={clipNaMolduraVisivel(quem.email)} painel={<PessoaFalandoPainel />} />)
  }

  if (query && params.tab === 'cartoon' && !cartoonArrivalSupported(arrival, true)) {
    let reqHeaders: Headers | null = null
    try { reqHeaders = headers() } catch {}
    await recordCreateEntryLegacyRedirect({ tab: 'cartoon', dest: '/kids-cartoon', searchParams, headers: reqHeaders })
    redirect(`/kids-cartoon?${query}`)
  }
  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  const chegadaDoStudio = user && !authError && isDryRunAccount(user.email)
    ? <><Suspense fallback={null}><InternoNaAba3112 dono={user.id} /></Suspense><StudioIdeaArrival /></> : <StudioIdeaArrival />
  const decision = createShellDecision(params.tab, user, undefined, query) // KINEO-ENTRADAS-TELA-NOVA-1011 — o visitante volta para a aba COM a query
  if (publicEditor(params.tab)) {
    const loggedIn = Boolean(user && !authError)
    if (params.tab === 'film') {
      const trusted = !authError || authError.name === 'AuthSessionMissingError'
      const posted = !query ? postedFilm(headers()) : null
      const entry: FilmEntry = filmEntry(posted ?? searchParams, !loggedIn, trusted && (loggedIn ? paisDaListaConfirmado : paisDeContaNovaConfirmado)(paisDoRequest(headers())) !== null) // KINEO-PAISES-FECHO-0101 — o visitante só lê a promessa que a conta nova recebe
      if (loggedIn && user && contaDaCasaExata(user.email)) entry.episodioCasa = user.id
      if (bichoFalaLigado2412(user?.email)) entry.cartoonTalk = true // KINEO-DESENHO-FALA-PUBLICO-2412
      entry.pairTalk = doisComBicho2412(user?.email, true, 15)
      const initialText = watchExampleText(entry.text, searchParams.example, 'film')
      if (initialText && initialText !== entry.text && !entry.draftId) entry.initialSample = true
      entry.text = initialText
      if (!entry.draftId && !entry.verbatim && (entry.initialSample || !entry.text)) {
        const film = exampleFilm(searchParams.example, initialText)
        if (film) {
          entry.exampleFilm = film
          entry.initialSample = true
          entry.text = film.title
        }
      }
      if (chegada?.origem) entry.origem = chegada.origem
      // O episódio nasce no estilo do filme de onde continua, mesmo quando o link é antigo e não diz qual.
      let initialVoiceMode = voiceModeFields(searchParams.voice_mode).voice_mode
      if (user && loggedIn && entry.origem?.episodioDe && (!entry.look || !initialVoiceMode)) {
        const { settingsForEpisode } = await import('@/lib/library/episodeLookServer')
        const original = await settingsForEpisode(supabase, user.id, entry.origem.episodioDe)
        entry.look ??= original?.look
        initialVoiceMode ??= original?.voiceMode
      }
      if (user && loggedIn && entry.draftId && cookies().get(HOME_FILM_CALLBACK_COOKIE)?.value === entry.draftId + '.' + user.id) {
        entry.homeDraftCallbackOwner = user.id
      }
      const source = posted?.intent_campaign ?? searchParams.intent_campaign
      const campaign = source === undefined ? CREATE_FILM_CAMPAIGN : campanhaDaCaixa(source)
      return wrapSiteNovo(user?.email, <>{chegadaDoStudio}<StudioNaMoldura {...(estiloLigado0101(contaDaCasaExata(user?.email)) && { estiloTexto0101: true, estiloCasal0101: casalLigado0101(contaDaCasaExata(user?.email)) })} caixaNova fluxoA={fluxoAVisivel(user?.email)} entry={entry} proximoNaCaixa={/* EPISODIO-NA-CAIXA-2612 — conta sem ideia, roteiro do ChatGPT ou diálogo no endereço */ loggedIn && !entry.text && !entry.draftId && searchParams.ideia === undefined && searchParams.prompt === undefined && !entry.origem?.chatgpt && voiceModeFields(searchParams.voice_mode).voice_mode !== 'characters'} showFilmStyle={trusted} showRecreate={abaRecreateVisivel(user?.email)} showClip={publicEditor('clip') || clipNaMolduraVisivel(user?.email)} motor={motorDaCaixa(posted?.engine ?? searchParams.engine)} campanha={campaign} ideiaInicial={entry.text} initialVoiceMode={initialVoiceMode} /></>, loggedIn ? user?.id : undefined)
    }
    // KINEO-CARTOON-IGUAL-FILM-0812 [dono 08/12 23:41: "eu quero o fluxo dos cartoons igual ao fluxo dos vídeos normais"] — o MESMO editor (mesmas props,
    // mesmo pedido, mesma regra da Cora, visitante → cadastro, painel de venda para logado) na caixa nova do Film; o cabeçalho com a aba Cartoon vem dentro dela.
    const cartoonPrompt = typeof searchParams.prompt === 'string' && searchParams.prompt.trim() && searchParams.prompt.length <= KIDS_IDEA_MAX_CHARS ? searchParams.prompt : undefined
    if (params.tab === 'cartoon') return wrapSiteNovo(user?.email, <><StudioIdeaArrival /><KidsCartoonNaCaixa espera3112={!!user && esperaAtiva3112(contaDaCasaExata(user.email))} fluxoA={fluxoAVisivel(user?.email)} showRecreate={abaRecreateVisivel(user?.email)} showClip={publicEditor('clip') || clipNaMolduraVisivel(user?.email)} planSeries coraAllowed={loggedIn && isConfirmedFounder(user)} internalWait3112={!!user && contaDaCasaExata(user.email)} falaNoDesenho={bichoFalaLigado2412(user?.email) /* VOZ-NO-DESENHO-2512 */} personagemInicial={typeof searchParams.character === 'string' ? searchParams.character : undefined} key={JSON.stringify([user?.id, searchParams.draft, searchParams.example, searchParams.character, cartoonPrompt])} prompt={cartoonPrompt} accountId={loggedIn ? user?.id : null} visitante={!loggedIn} gratisNoPais={!loggedIn && (!authError || authError.name === 'AuthSessionMissingError') && paisDeContaNovaConfirmado(paisDoRequest(headers())) !== null} ideiaInicial={watchExampleIdea(searchParams.example, 'cartoon')} episodios={loggedIn ? <KidsVendaPanel /> : null} /></>, loggedIn ? user?.id : undefined)
    if (params.tab === 'ads' && !user && !searchParams.formato) return wrapSiteNovo(null, <><StudioIdeaArrival /><AdsV2Workspace searchParams={searchParams} moldura /></>)
  }
  if (decision.kind === 'signup') redirect(decision.href)
  if (decision.kind !== 'show') notFound()
  if (params.tab === 'ads') return wrapSiteNovo(user?.email, <><StudioIdeaArrival /><AdsV2Workspace searchParams={searchParams} moldura /></>)
  const campanha = searchParams.intent_campaign === undefined ? CREATE_FILM_CAMPAIGN : campanhaDaCaixa(searchParams.intent_campaign)
  const showClip = clipNaMolduraVisivel(user?.email) // KINEO-CLIP-NA-MOLDURA-1011 — a aba Clip só para quem a abre
  const showFilmStyle = !authError && filmLookAccount(user?.email)
  if (filmNaMoldura(params.tab, user?.email) && caixaNovaVisivel(user?.email)) return wrapSiteNovo(user?.email, <>{chegadaDoStudio}<StudioNaMoldura {...(estiloLigado0101(contaDaCasaExata(user?.email)) && { estiloTexto0101: true, estiloCasal0101: casalLigado0101(contaDaCasaExata(user?.email)) })} caixaNova fluxoA={fluxoAVisivel(user?.email)} showFilmStyle={showFilmStyle} showRecreate={decision.showRecreate} showClip={showClip} motor={motorDaCaixa(undefined)} campanha={campanha} ideiaInicial={ideiaDoLink(searchParams.ideia)} /></>)
  if (filmNaMoldura(params.tab, user?.email)) return wrapSiteNovo(user?.email, <>{chegadaDoStudio}<StudioNaMoldura {...(estiloLigado0101(contaDaCasaExata(user?.email)) && { estiloTexto0101: true, estiloCasal0101: casalLigado0101(contaDaCasaExata(user?.email)) })} showFilmStyle={showFilmStyle} showRecreate={decision.showRecreate} showClip={showClip} motor={motorDaCaixa(undefined)} campanha={campanha} ideiaInicial={ideiaDoLink(searchParams.ideia)} /></>)
  const destino = params.tab === 'ads' || params.tab === 'cartoon' ? destinoDaChegada(params.tab, query) : null // KINEO-ENTRADAS-CARTOES-1011
  if (destino && (params.tab === 'ads' || params.tab === 'cartoon')) return wrapSiteNovo(user?.email, <><StudioIdeaArrival /><AbaComChegada tab={params.tab} actor={user?.id} showRecreate={decision.showRecreate} showClip={showClip} destino={destino} /></>) // KINEO-ENTRADAS-VISITANTE-1111 — a conta nova chega com ?signup=1 (callback): a conversão e a origem do cadastro contam aqui, como no Film
  return wrapSiteNovo(user?.email, <CreateShell tab={params.tab as CreateTab} actor={user?.id} signedIn showRecreate={decision.showRecreate} showClip={showClip} />)
}
