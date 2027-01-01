// KINEO-STUDIO-V4-2026-08-16 — a tela única de geração estilo Higgsfield (motor + duração + resolução + aspecto +
// presets de câmera, tudo visível sem rolar). Rota pública do Studio.
//
// KINEO-STUDIO-HEROI-2026-09-30 — fundador: "quando você escolhe algum motor, ter um vídeo herói, o melhor vídeo
// daquele motor… não deixar uma tela em branco". Os filmes saem daqui (servidor): os da CASA de cada motor
// (getHouseEngineExamples: o líder escolhido pelo fundador primeiro, posse confirmada, selo do motor real), até 4 por
// motor. O cliente só troca entre eles; nenhum vídeo de cliente aparece aqui.
import { getHouseEngineExamples } from '@/lib/engineWall'
import { ENGINE_PAGE_LEAD, FOUNDER_SHOWCASE } from '@/lib/publicExamples'
import StudioClient, { type StudioBestFilm, type StudioHeroVideo } from './StudioClient'
import { casalLigado0101, estiloLigado0101 } from '@/lib/cinematic/estiloNoTexto0101'
import StudioSimples from '@/components/studio/StudioSimples' // KINEO-CAIXA-UNICA-0411
import { redirect } from 'next/navigation' // KINEO-STUDIO-NOVO-3011
import { filmParamsSupported, semMotorForaDaOferta } from '@/lib/create/entry' // KINEO-STUDIO-NOVO-3011
import { assuntoComoIdeia, rotaDoFilmeNovo } from '@/lib/create/fluxoDoFilme' // KINEO-STUDIO-NOVO-3011
import { chegadaNaTelaNova } from '@/lib/create/chegadaNaTelaNova2412'
import { ideiaDoLink } from '@/lib/growth/ideiaDaPagina' // KINEO-CAIXA-COM-IDEIA-0611
import { watchExampleText } from '@/lib/home/watchEntry'
import { filmesDaPorta0511 } from '@/lib/growth/filmesDaPorta0511' // KINEO-HOME-TOPO-0511
import { campanhaDaCaixa, motorDaCaixa, usarCaixaUnica } from '@/lib/growth/studioSimples' // KINEO-CAIXA-UNICA-0411
import StudioIdeaArrival from '@/components/StudioIdeaArrival'
import { SEEDANCE_15S_PUBLIC } from '@/lib/engineLaunch' // KINEO-STUDIO-CLS-2026-10-13 — o motor que a tela abre (o mesmo useState do StudioClient)

import { isChatGptQuickstartChoice } from '@/lib/growth/chatgptQuickstart'
import { publicFilmEditor } from '@/lib/create/publicFilmEditorServer'
import { signedInFounder } from '@/lib/auth/signedInFounder'
import { createClient } from '@/lib/supabase/server'
import { origemDoEpisodioNaPagina } from '@/lib/proximoEpisodioLink'
import { voiceModeFields } from '@/lib/cinematic/filmVoice2511'
import { filmLookEnabled, type FilmLook } from '@/lib/cinematic/filmLook2511'
import { filmLookAccount, selectedFilmLook } from '@/lib/cinematic/filmLook2511Server'

export const metadata = { title: 'Studio — Kineo' }

/** Chave do seletor do Studio → motor dos filmes da casa (mesmo mapa que ENGINE_QUALITY do StudioClient). */
const HERO_ENGINE: Record<string, string> = {
  fast: 'fast',
  seedance: 'cinematic_ai',
  hollywood: 'cinematic_hollywood',
  h3: 'cinematic_h3',
  omni: 'cinematic_omni',
}

// KINEO-STUDIO-MELHORES-2026-09-30 — fundador: "na parte de baixo sempre tem que ser os melhores vídeos… uns oito, duas
// fileiras… os que eu já achei melhor". Escolha a partir do que ELE já aprovou (filmes da casa, posse confirmada):
//   castelo (Seedance, "100%" — ENGINE_PAGE_LEAD) · Maracaibo (Kling 3, slot 1 da curadoria dele) · Dyatlov (Kling 2.5) ·
//   navio que evaporou (Kling 3) · o homem que pulou (Veo 3.1) · o Golfo (H3) · o lago que petrifica (Seedance, Natron —
//   "desse jeito ficou perfeito") · o jantar ainda quente (Kling 2.5). Omni fica fora enquanto está em manutenção.
const BEST_FILM_IDS = [
  '90bd8367-60c6-4811-8fdd-3a5b0200eec6',
  '4b12925e-16e6-4b56-af5a-7047f9ae7a28',
  'f3de57b0-3486-4400-ba72-c9390774d426',
  '16742e11-a2fc-4e0a-a49a-2862e0ee36b0',
  '7efd12b8-925b-46d2-b68e-c6095cd3e92e',
  'ad6cb185-a0a2-46cf-a148-ea7503dfe6d3',
  '692a6e98-6ed5-4c8d-8fa5-89ab21fbbcff',
  'fbc5d391-316f-4757-aa54-0565f698cb9f',
] as const

/** Motor dos filmes da casa → chave do seletor do Studio (inverso de HERO_ENGINE). */
const STUDIO_KEY: Record<string, string> = Object.fromEntries(Object.entries(HERO_ENGINE).map(([k, v]) => [v, k]))

async function founderFilmEntry(entry: JSX.Element) {
  if (await signedInFounder()) return <>{entry}<span data-founder-film-projection="" hidden /></>
  return entry
}

async function filmStyleEmail() {
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    return error ? null : user?.email ?? null
  } catch {
    return null
  }
}

export default function StudioPage({ searchParams = {} }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const engineHeroes: Record<string, StudioHeroVideo[]> = {}
  for (const [key, engine] of Object.entries(HERO_ENGINE)) {
    engineHeroes[key] = getHouseEngineExamples(engine, 4)
      .map((v) => ({ src: v.previewUrl ?? v.videoUrl, poster: v.posterUrl, title: v.title }))
      .filter((v) => typeof v.src === 'string' && v.src.length > 0)
  }
  const pool = [...ENGINE_PAGE_LEAD, ...FOUNDER_SHOWCASE]
  const bestFilms: StudioBestFilm[] = BEST_FILM_IDS.flatMap((id) => {
    const f = pool.find((x) => x.id === id)
    const engine = f ? STUDIO_KEY[f.engine] : undefined
    return f && engine ? [{ id: f.id, title: f.title, engine, src: f.previewPath, poster: f.posterPath }] : []
  })
  // KINEO-IDEIA-POUSA-NO-STUDIO-2026-10-03 — o cadastro com ideia agora pousa aqui: a conversão do Ads (?signup=1), o
  // catch-all de origem e a prova de chegada moram em StudioIdeaArrival (fora do StudioClient, de propósito).
  // KINEO-STUDIO-CLS-2026-10-13 — o LCP do /studio é o pôster do vídeo do motor (VIDEO.seh-main, medido com o Edge sem
  // cabeça). <video poster> não aceita fetchpriority e mora no fim de um HTML grande; o preload põe o pôster do motor de
  // entrada na fila alta já no começo do documento. Só o 1º filme do motor de abertura (o que a tela mostra sem clique).
  const lcpPoster = engineHeroes[SEEDANCE_15S_PUBLIC ? 'seedance' : 'fast']?.[0]?.poster
  // KINEO-CAIXA-UNICA-0411 [fundador 04/11: "1a"] — quem só chegou vê a caixa única; quem traz trabalho (texto, retomada, episódio) ou pede "More options" segue no Studio completo.
  const { voice_mode: initialVoiceMode } = voiceModeFields(searchParams.voice_mode)
  const { voice_mode: _voiceModeParam, ...entryWithoutVoiceMode } = searchParams
  const entryParams = initialVoiceMode ? entryWithoutVoiceMode : searchParams
  const simpleEntry = (showFilmStyle: boolean, initialFilmLook?: FilmLook, casa = showFilmStyle) => {
    const content = (
      <>
        <StudioIdeaArrival />
        <StudioSimples key={initialFilmLook} initialLookChanged={searchParams.look_changed === '1'} {...(estiloLigado0101(casa) && { estiloTexto0101: true, estiloCasal0101: casalLigado0101(casa) })} {...(initialVoiceMode ? { initialVoiceMode } : {})} showFilmStyle={showFilmStyle} initialFilmLook={initialFilmLook} publicLookEntry={searchParams.look_source === 'create_film'} filmes={filmesDaPorta0511()} motor={motorDaCaixa(searchParams.engine)} campanha={campanhaDaCaixa(searchParams.intent_campaign)} ideiaInicial={watchExampleText(ideiaDoLink(searchParams.ideia), searchParams.example, 'film')} />
      </>
    )
    return process.env.NEXT_PUBLIC_KINEO_STUDIO_FILM_3D === 'true' ? founderFilmEntry(content) : content
  }
  // KINEO-STUDIO-NOVO-3011 [dono 30/11: "a partir do momento que tiver nas telas novas, a gente já tira essas telas antigas, porque essas telas
  // antigas fazem as pessoas não comprarem"] — a caixa antiga do /studio sai do caminho: quem chega nela vai ao /create/film com a MESMA
  // query (ideia/prompt, duração, estilo, voz, motor, intent_campaign, gclid, utm…). Só quando o /create/film aceita todos os parâmetros
  // (filmParamsSupported, a mesma régua que lá devolve para cá o que não entende): assim nunca há laço, e o que só o Studio avançado faz
  // (texto, retomada, episódio, ?avancado=1) continua aqui, já na moldura nova.
  // TELA-ANTIGA-SAI-2412 — o episódio, a série, o texto do ChatGPT e o Next film também são da tela nova.
  // Link antigo: o assunto vira ideia e o motor que saiu da oferta sai do link. A mesma tela nova, com o motor padrão.
  const pedido = semMotorForaDaOferta(publicFilmEditor() ? assuntoComoIdeia(searchParams) : searchParams)
  const paraATelaNova = publicFilmEditor() ? chegadaNaTelaNova(pedido).limpos : pedido
  if (searchParams.avancado === undefined && filmParamsSupported(paraATelaNova, { arrival: true })) redirect(rotaDoFilmeNovo(pedido))
  if (usarCaixaUnica(entryParams)) {
    return filmLookEnabled(true) ? filmStyleEmail().then(email => simpleEntry(filmLookAccount(email))) : simpleEntry(false)
  }
  const quickstartChoice = searchParams.chatgpt_quickstart
  const publicQuickstartLook = typeof quickstartChoice === 'string' && isChatGptQuickstartChoice(quickstartChoice) && publicFilmEditor()
  const advancedEntry = (initialFilmLook?: FilmLook, inherited = false) => (
    <>
      {lcpPoster ? <link rel="preload" as="image" href={lcpPoster} fetchPriority="high" /> : null}
      <StudioIdeaArrival />
      <StudioClient key={initialFilmLook} {...(initialVoiceMode ? { initialVoiceMode } : {})} engineHeroes={engineHeroes} bestFilms={bestFilms} initialFilmLook={initialFilmLook} publicQuickstartLook={publicQuickstartLook || inherited} />
    </>
  )
  const { look, look_source, look_changed: _changed, ...entryWithoutLook } = entryParams
  // Direct Library and checkout return links can predate style-aware episode links.
  const parent = origemDoEpisodioNaPagina(searchParams)
  if (!look && parent && publicFilmEditor()) {
    return (async () => {
      try {
        const db = createClient()
        const { data: { user } } = await db.auth.getUser()
        if (!user) return advancedEntry()
        const { data } = await db.from('videos').select('render_id').eq('id', parent)
          .eq('user_id', user.id).eq('status', 'completed').maybeSingle()
        if (!data?.render_id) return advancedEntry()
        const { lookForRender } = await import('@/lib/library/episodeLookServer')
        const recovered = await lookForRender(user.id, data.render_id)
        return advancedEntry(recovered, !!recovered)
      } catch { return advancedEntry() }
    })()
  }
  if ((!filmLookEnabled(true) && look_source !== 'create_film' && !publicQuickstartLook) || typeof look !== 'string') return advancedEntry()
  return filmStyleEmail().then(email => {
    const lookRequest = publicQuickstartLook ? { ...searchParams, look_source: 'create_film' } : searchParams
    const initialFilmLook = selectedFilmLook(look, email, lookRequest)
    return initialFilmLook && usarCaixaUnica(entryWithoutLook) ? simpleEntry(true, initialFilmLook, filmLookAccount(email)) : advancedEntry(initialFilmLook)
  })
}
