import { isKidsCartoonDuration, isKidsCartoonLanguage, type KidsCartoonDuration, type KidsCartoonLanguage, isKidsCharacterId, KIDS_IDEA_MAX_CHARS, type KidsCharacterId, type KidsIdeaId } from './kidsCartoon'

export type Scenes = [string, string, string]
export type SeriesSettings = { duration: KidsCartoonDuration; language: KidsCartoonLanguage; captions: boolean }
export type SeriesPlan = { setup?: SeriesSettings; line?: EpisodeLine; id: string; name: string; character: KidsCharacterId; episodes: [Scenes, Scenes]; dates?: [string, string]; previousEnding?: string }
type Actor = string | null


export type EpisodeLine = { root: string; parent: string; part: number; character: KidsCharacterId }
const videoKey = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v)
function validLine(v: EpisodeLine | undefined, character: KidsCharacterId) {
  return v && v.character === character && videoKey(v.root) && videoKey(v.parent) &&
    Number.isSafeInteger(v.part) && v.part >= 2 && v.part < 10000 && (v.part === 2) === (v.root === v.parent)
}

// Navigation only. Never infer kinship by title or cast, or use this to grant access.
// Separate entries avoid overwriting another tab's delivery. No story text saved here.
const linkPrefix = (actor: string) => 'kineo:cartoon:episode:v1:' + JSON.stringify(actor) + ':'
export function episodeLinks(actor: Actor, character: KidsCharacterId) {
  const links = new Map<string, EpisodeLine>()
  if (!actor) return links
  try {
    const prefix = linkPrefix(actor)
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue
      const video = key.slice(prefix.length)
      if (!videoKey(video)) continue
      try {
        const v = JSON.parse(localStorage.getItem(key) ?? 'null')
        if (validLine(v, character) && video !== v.root && video !== v.parent) links.set(video, v)
      } catch { /* An unreadable link cannot hide other episodes. */ }
    }
  } catch { /* Private browsing may deny storage. */ }
  return links
}

export function nextEpisodeLine(video: unknown, character: KidsCharacterId, source?: EpisodeLine): EpisodeLine | undefined {
  if (!videoKey(video)) return
  if (source && !validLine(source, character)) return
  return { root: source?.root ?? video, parent: video, part: (source?.part ?? 1) + 1, character }
}

// Evidence for the existing ready event only. Confirm both deliveries independently
// on the server before counting a second episode. Never serialize the story or plan.
export function secondEpisodeLink(video: unknown, character: KidsCharacterId, line?: EpisodeLine) {
  if (!videoKey(video) || line?.part !== 2 || !validLine(line, character)
    || video.toLowerCase() === line.parent.toLowerCase()) return {}
  return { episode_number: 2, video_id: video.toLowerCase(), parent_video_id: line.parent.toLowerCase() }
}

export function rememberEpisode(actor: Actor, video: unknown, character: KidsCharacterId, line?: EpisodeLine) {
  if (!actor || !videoKey(video) || !line || !validLine(line, character) || video === line.root || video === line.parent) return
  try {
    const key = linkPrefix(actor) + video
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(line))
  } catch { /* Playback stays available if persistent storage is disabled. */ }
}

export function readSeries(value: string | undefined, coraAllowed = false): SeriesPlan | null {
  if (!value) return null
  try {
    const p = JSON.parse(value)
    if (!p || typeof p.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(p.id) ||
        typeof p.name !== 'string' || p.name.length > 80 || !isKidsCharacterId(p.character, coraAllowed) ||
        !Array.isArray(p.episodes) || p.episodes.length !== 2 ||
        !p.episodes.every((ep: unknown) => Array.isArray(ep) && ep.length === 3 &&
          ep.every(s => typeof s === 'string' && s.length <= KIDS_IDEA_MAX_CHARS))) return null
    if (p.dates !== undefined && (!Array.isArray(p.dates) || p.dates.length !== 2 ||
        !p.dates.every((v: unknown) => typeof v === 'string' && (v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v))))) return null
    if (p.previousEnding !== undefined && (typeof p.previousEnding !== 'string' || p.previousEnding.length > KIDS_IDEA_MAX_CHARS)) return null
    if (p.setup !== undefined && (!p.setup || !isKidsCartoonDuration(p.setup.duration) ||
      !isKidsCartoonLanguage(p.setup.language) || typeof p.setup.captions !== 'boolean')) return null
    if (p.line !== undefined && !validLine(p.line, p.character)) return null
    return p
  } catch { return null }
}

const beats = {
  share: [['Both friends reach for the same toy.', 'They invent a game that takes two.'], ['Os amigos pegam o mesmo brinquedo.', 'Inventam uma brincadeira para dois.'], ['Los amigos agarran el mismo juguete.', 'Inventan un juego para dos.']],
  dark: [['One star blinks out.', 'A second light appears by the window.'], ['Uma estrela se apaga.', 'Outra luz aparece junto à janela.'], ['Una estrella se apaga.', 'Otra luz aparece junto a la ventana.']],
  seed: [['Rain washes the marker away.', 'A green shoot breaks through the soil.'], ['A chuva leva a plaquinha.', 'Um broto verde rompe a terra.'], ['La lluvia se lleva el letrero.', 'Un brote verde asoma de la tierra.']],
  teeth: [['The toothpaste draws a crooked smile.', 'The mirror fogs up with a new message.'], ['A pasta desenha um sorriso torto.', 'Um recado aparece no espelho embaçado.'], ['La pasta dibuja una sonrisa torcida.', 'Aparece un mensaje en el espejo empañado.']],
  bird: [['A gust bends the branch.', 'Back in its nest, the bird drops a blue feather.'], ['O vento dobra o galho.', 'De volta ao ninho, o pássaro deixa cair uma pena azul.'], ['El viento dobla la rama.', 'De vuelta al nido, el ave deja caer una pluma azul.']],
  rain: [['A paper boat gets caught in a puddle.', 'It floats free with a tiny passenger.'], ['Um barquinho encalha na poça.', 'Ele volta a flutuar com um passageiro minúsculo.'], ['Un barquito encalla en un charco.', 'Vuelve a flotar con un pasajero diminuto.']]
} as const

export function startSeries(idea: string, character: KidsCharacterId, preset?: KidsIdeaId | null, lang: 'en' | 'pt' | 'es' = 'en'): SeriesPlan {
  const pieces = idea.trim().split(/\n+|(?<=[.!?。！？])\s+/u)
  const suggestion = preset && beats[preset][lang === 'pt' ? 1 : lang === 'es' ? 2 : 0]
  return { id: crypto.randomUUID(), character, name: '',
    episodes: [[pieces[0] || '', pieces[1] || suggestion?.[0] || '', pieces.slice(2).join(' ') || suggestion?.[1] || ''], ['', '', '']] }
}

const coraStory: Record<'en' | 'pt' | 'es', Pick<SeriesPlan, 'name' | 'episodes'>> = {
  en: { name: 'Cora and the Changing River', episodes: [
    ['Cora checks her torn map beside the river.', 'A paper boat brings the missing half of the map.', 'Cora joins the halves and sees that the river has changed.'],
    ['Cora spots footprints in the mud.', 'She follows them to a new branch of the river.', 'She mends the paper map and draws the new branch.'],
  ] },
  pt: { name: 'Cora e o rio que mudou', episodes: [
    ['Cora confere o mapa rasgado na beira do rio.', 'Um barquinho de papel traz a metade que faltava.', 'Cora junta as metades e percebe que o rio mudou.'],
    ['Cora vê pegadas no barro.', 'Ela segue as pegadas até o novo braço do rio.', 'Ela remenda o mapa de papel e desenha o novo braço.'],
  ] },
  es: { name: 'Cora y el río que cambió', episodes: [
    ['Cora revisa el mapa roto junto al río.', 'Un barquito de papel trae la mitad que faltaba.', 'Cora junta las mitades y ve que el río ha cambiado.'],
    ['Cora encuentra huellas en el barro.', 'Sigue las huellas hasta el nuevo brazo del río.', 'Repara el mapa de papel y dibuja el nuevo brazo.'],
  ] },
}

export function startCoraSeries(lang: keyof typeof coraStory): SeriesPlan {
  const { name, episodes } = coraStory[lang]
  return { id: crypto.randomUUID(), character: 'cora', name, episodes: structuredClone(episodes) }
}

export function episodeIdea(plan: SeriesPlan, index: 0 | 1) {
  const scenes = index === 1 ? [plan.previousEnding ?? plan.episodes[0][2], ...plan.episodes[1]] : plan.episodes[0]
  return scenes.map(s => s.trim()).filter(Boolean).join('\n')
}

// Guest drafts belong to the tab. Signed-in drafts stay on this browser under their owner's ID.
function shelf(actor: Actor) {
  return actor ? localStorage : sessionStorage
}
const prefix = (actor: Actor) => 'kineo:cartoon:series:v1:' + JSON.stringify(actor) + ':'
export function storedSeries(id: string, actor: Actor, coraAllowed = false) {
  return readSeries(shelf(actor).getItem(prefix(actor) + id) ?? undefined, coraAllowed)
}
export function storeSeries(plan: SeriesPlan, actor: Actor) {
  shelf(actor).setItem(prefix(actor) + plan.id, JSON.stringify(plan))
}
export function removeGuestSeries(id: string) {
  sessionStorage.removeItem(prefix(null) + id)
}
export function savedSeries(actor: Actor, coraAllowed = false): SeriesPlan[] {
  const storage = shelf(actor)
  const plans: SeriesPlan[] = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key?.startsWith(prefix(actor))) {
      const plan = readSeries(storage.getItem(key) ?? undefined, coraAllowed)
      if (plan) plans.push(plan)
    }
  }
  return plans
}
