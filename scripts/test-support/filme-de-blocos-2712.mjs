// HEROI-DE-BLOCOS-2712 — o filme inteiro fora do ar, com histórias inventadas: a rota de verdade, e a IA, as fotos e o motor falsos. Serve às provas do herói.
import { pedirFilme } from './rota-do-filme-2412.mjs'

const lf = (t) => t.replace(/\r\n/g, '\n')
export const CHAVE = "HEROI_DE_BLOCOS_2712: ModoHeroiDeBlocos2712 = 'public'"
/** Trocas de uma linha na fonte: [arquivo, de, para]. O alvo tem de ser único. */
export const comTrocas = (trocas) => (r, t) => trocas.filter(([f]) => f === r).reduce((s, [, de, para]) => { if (s.split(de).length !== 2) throw new Error('alvo único: ' + de.slice(0, 90)); return s.replace(de, () => para) }, lf(t))
export const DESLIGADA = [['lib/cinematic/estiloBlocos2412.ts', CHAVE, CHAVE.replace("'public'", "'off'")]]
/** Um ser, na forma em que o leitor do elenco responde. */
export const ser = (nome, papel, tipo, extra = {}) => ({ name: nome, role_text: papel, role_en: papel, kind: tipo, species: papel, species_en: papel, appearance_from_text: '', appearance_en: '', gender_if_stated: null, age_text: null, on_screen: true, ...extra })

/** O filme de uma história: { idea, script, falas, planos, buscas, elenco, lingua?, longo? }. */
export async function filmar(h, { source, look, email = 'a@example.org' } = {}) {
  const perguntas = []
  const r = await pedirFilme({
    email, source, idea: h.idea, script: h.script, folha: { medium: 'cartoon_3d', characters: 1, traits: [] }, ...(h.longo ? { perfil: { video_credits: 400, plan: 'creator', has_paid: true }, segundosDaVoz: 42 } : {}),
    corpo: { duration: h.longo ? 45 : 15, ...(h.longo ? { script_mode: 'verbatim' } : {}), language: h.lingua ?? 'en', voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, look_source: 'create_film', ...(look ? { look } : {}) },
    iaAntes: (t, c) => {
      if (/return its CAST/.test(t)) { perguntas.push(t); return JSON.stringify(h.elenco) }
      if (/You are the casting director/.test(t)) return JSON.stringify({ characters: [...new Set([...String(c.messages.at(-1).content).matchAll(/^- (.+?) \((human|animal|creature)\)/gmu)].map((m) => m[1]))].map((name) => ({ name, description: 'a sturdy figure with a round face and brown eyes' })) })
      if (/You are a cinematographer/.test(t)) return JSON.stringify({ descriptions: h.planos })
      if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
      if (/inspect ONE still/.test(t)) return JSON.stringify({ seen: 'x', medium: 'cartoon_3d', people_visible: 1, subject_kind_ok: true })
      if (/You describe a character reference image so that later shots/.test(t)) return JSON.stringify({ age_range: 'child', hair: 'short spiky dark', facial_hair: '', skin_tone: 'light skin', clothing: 'gray long-sleeve shirt', coat: '', size: '' })
      if (/these 9 fields/.test(t)) return JSON.stringify({ scenes: h.planos.map((d, i) => ({ description: d, searchKeywords: ['a', 'b'], stockSearchQuery: h.buscas[i] ?? 'scene', negativeVisualPrompt: 'text', scenePurpose: ['HOOK', 'ESCALATION', 'DISCOVERY', 'FINAL_LINE'][i] ?? 'ESCALATION', visualIntent: 'cinematic', visualCategory: 'people', voiceover: h.falas[i] ?? h.falas.at(-1), caption: String(h.falas[i] ?? '').slice(0, 30) })) })
      return null
    },
  })
  const corpos = (re) => r.envios.filter((x) => re.test(x)).map((x) => ({ url: x.slice(0, x.indexOf('{')).trim(), ...JSON.parse(x.slice(x.indexOf('{'))) }))
  const motor = corpos(/google\/gemini-omni/)
  return { status: r.status, json: r.json, envios: r.envios, perguntas, motor, planos: motor.flatMap((m) => String(m.prompt).split('\n').filter((l) => /\(shot \d/.test(l))), cabecalhos: motor.map((m) => String(m.prompt).split('\n').filter((l) => !/\(shot \d/.test(l)).join('\n')), fotos: corpos(/fal-ai\/(?:flux|nano)/).map((f) => String(f.prompt)), evento: r.evento('heroi_de_blocos_2712')[0] ?? null }
}

// ── as histórias ──
const partes = (falas, buscas) => falas.map((f, i) => `${i === 0 ? 'HOOK' : i === falas.length - 1 ? 'PAYOFF' : 'MICRO REWARD ' + i}: [Pexels: ${buscas[i]}] ${f}`).join('\n\n')
/** 15 s: o herói acha uma porta que não estava no mapa. `p` = a palavra que a pessoa usou; `nome` = o nome que ela deu. */
export const porta = (p, { nome = null, jogo = 'Roblox ', tipo = 'human' } = {}) => {
  const um = /^[aeiou]/.test(p) ? 'an' : 'a', quem = nome ?? `the ${p}`, Quem = quem[0].toUpperCase() + quem.slice(1), chama = nome ? ` named ${nome}` : '', Um = jogo ? `A ${jogo}` : um[0].toUpperCase() + um.slice(1) + ' '
  const falas = [`${Um}${p}${chama} finds a door that was never on the map.`, `${Quem} steps inside, and the floor turns to lava.`, 'A dragon drops from the ceiling. He runs.', `${Quem} trips, grabs a crown, and the dragon bows.`]
  return { idea: `A 15-second ${jogo}story: ${um} ${p}${chama} finds a door that was never on the map.`, falas, script: partes(falas, ['glowing door hallway', 'lava floor', 'dragon ceiling', 'golden crown']),
    planos: [`${Um}${p} stands in a long hallway, staring at a glowing door.`, `${Quem} steps through the door as the floor turns to lava, then he runs from a huge dragon that drops from the ceiling.`, `${Quem} lifts a golden crown while the dragon bows.`], buscas: ['glowing door hallway', 'lava floor', 'golden crown'],
    elenco: { protagonist: ser(nome, p, tipo), supporting: [ser(null, 'dragon', 'creature')], places_and_orgs: [] } }
}
/** 45 s, três pedidos ao motor: o herói acorda num elevador. Em duas cenas ele é só "He"; a da cozinha está vazia e só cita o boneco ("no players", o cartaz dele). */
export const elevador = (p) => {
  const P = `The ${p}`, buscas = ['elevator', 'blue door', 'warm kitchen', 'dark hall', 'flour trail', 'robot chef', 'hat gift', 'rooftop garden']
  const falas = [`A Roblox ${p} wakes up inside an elevator that has no buttons and no numbers.`, `${P} knocks on the wall, and a small blue door opens right behind him.`, 'Behind it there is a kitchen where every single plate is still warm.', 'He tastes the soup, and the lights go out one by one down the hall.',
    `${P} follows a trail of flour to a locked cupboard and slowly turns the handle.`, 'Inside, a tiny robot chef is hiding with a big wooden spoon.', 'He offers the robot his hat, and the elevator starts to move again.', `${P} and the robot step out onto a rooftop garden, where a warm dinner is waiting.`]
  return { longo: true, idea: `A 45-second Roblox story: a ${p} wakes up inside an elevator with no buttons and meets a tiny robot chef.`, falas, script: partes(falas, buscas), buscas,
    planos: [`A Roblox ${p} wakes up on the floor of a small elevator with no buttons.`, `${P} knocks on the wall as a small blue door opens behind him.`, `A kitchen table full of steaming plates, no players in sight, and a poster of the ${p} on the wall.`, 'He tastes the soup while the lights go out down the hall.', `${P} follows a trail of flour to a locked cupboard.`, 'A tiny robot chef hides inside the cupboard, holding a spoon.', 'He gives his hat to the tiny robot as the elevator starts to move.', `${P} and the tiny robot step out onto a rooftop garden full of tables.`],
    elenco: { protagonist: ser(null, p, 'human'), supporting: [ser(null, 'robot chef', 'creature')], places_and_orgs: [] } }
}
/** Alemão, e o mesmo herói com dois nomes: "Spieler" e "Noob". */
export const torre = () => {
  const falas = ['Ein Roblox-Spieler findet im Turm eine Tür ohne Griff.', 'Dieser Spieler ist ein schlimmer Noob, und der ganze Turm kichert.', 'Dann wackelt die Treppe, und die Köche lassen ihre Töpfe fallen.', 'Der Noob öffnet die Tür mit einem Löffel und findet eine goldene Suppe.'], buscas = ['tower door', 'cooks on stairs', 'golden soup']
  return { lingua: 'de', idea: 'Ein kurzer Roblox-Film: Ein Spieler findet im Turm eine Tür ohne Griff.', falas, buscas, script: partes(falas, ['tower door', 'giggling cooks', 'shaking stairs', 'golden soup']),
    planos: ['A Roblox player stands in a tall tower in front of a door without a handle.', 'The player lowers his head as the cooks giggle, then the stairs shake and pots fall everywhere.', 'The noob opens the door with a spoon and finds a bowl of golden soup.'],
    elenco: { protagonist: ser(null, 'Spieler', 'human', { role_en: 'player', species_en: 'player' }), supporting: [], places_and_orgs: [], protagonist_other_names: [{ text: 'Noob', english: 'noob', proof: falas[1], who: 'Spieler' }] } }
}
/** Fora de blocos: gente de verdade, com as mesmas palavras. */
export const cozinha = () => {
  const falas = ['A noob cook burns water on her first day.', 'The head chef hands her a new avatar for the staff page and walks away.', 'She stays late, counts every pan, and starts again.', 'In the morning the whole street smells of fresh bread.'], buscas = ['kitchen smoke', 'chef walking', 'fresh bread']
  return { idea: 'A short film about a noob cook on her first day in a real kitchen.', falas, buscas, script: partes(falas, ['kitchen smoke', 'chef walking', 'night kitchen', 'fresh bread']),
    planos: ['A young cook stares at a smoking pot in a busy kitchen.', 'The head chef walks away, then the young cook counts pans alone at night.', 'A tray of fresh bread steams by an open window at dawn.'],
    elenco: { protagonist: ser(null, 'cook', 'human', { gender_if_stated: 'woman' }), supporting: [ser(null, 'head chef', 'human')], places_and_orgs: [] } }
}
