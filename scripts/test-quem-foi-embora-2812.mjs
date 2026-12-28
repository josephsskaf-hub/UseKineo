#!/usr/bin/env node
// QUEM-FOI-EMBORA-2812 — "o banco vazio, só com o chapéu dele": a ficha de quem saiu não fica no plano, e a de quem está em cena não sai. Frases inventadas, sem rede e sem custo.
// Rodar: node scripts/test-quem-foi-embora-2812.mjs · só uma parte: SO=F · só algumas contraprovas: SO_MUT=0-4.
//   F · as frases.   P · o plano do motor muda, o da foto não.   R · a rota inteira.   M · contraprovas.
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const { createOfflineLoader } = await import('./test-support/offline-ts-loader.mjs'), LIB = 'lib/cinematic/planoFiel2612.ts', CHAVE = 'lib/cinematic/fichaFielChave2612.ts', lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), carrega = (f = {}) => createOfflineLoader({ source: (r, t) => f[r] ?? t.replace(/\r\n/g, '\n') })(LIB), puro = (x) => JSON.parse(JSON.stringify(x))
const ELE = { nome: 'the old keeper', nucleo: 'keeper', tipo: 'humano', canonica: 'the old keeper, a man in his 70s with a white beard; a real person filmed in photorealistic live action', genero: 'man', protagonista: true, origem: 'autor' }
/** A pessoa saiu, e ficou uma coisa dela. */
const SAIU = [
  "An empty rocking chair sways on the porch, only her shawl left on the armrest.",
  "Only his hat rests on the wooden bench as leaves fall around it.",
  "Her chair is empty at the long dinner table, candles still burning.",
  "His boots stand alone by the door of the quiet cabin.",
  "The bed is empty and her slippers are still on the floor.",
  "A deserted pier at dawn, his fishing rod leaning against the rail.",
  "Nobody sits at the piano anymore, just her sheet music on the stand.",
  "His bicycle lies abandoned in the tall grass beside the road.",
  "The old keeper is gone, and only his lantern still glows in the window.",
  "Her red umbrella is left behind on the wet bus seat.",
  "The workshop stands silent, his tools covered in dust.",
  "All that remains of her is a half-finished letter on the desk.",
]
/** O possessivo é de quem está em cena. */
const ESTA = [
  "He wipes his glasses by the window of an empty train.",
  "Her hands hold a cup of tea on a cold morning.",
  "She leaves her empty chair and walks to the door.",
  "His face is lit by the glow of an old radio.",
  "The old man picks up his hat from the empty bench.",
  "Her red dress swirls as she spins alone in the hall.",
  "He sits alone on the bench with only his hat beside him.",
  "Close-up of his eyes as the last train leaves the station.",
  "Her silhouette stands in the doorway of the abandoned house.",
  "He carries his suitcase down a deserted street at night.",
  "Her fingers trace the dust on the empty shelf.",
  "His coat flaps in the wind as he waits on the empty pier.",
]
/** Outras com alguém em cena, escritas por quem não viu a regra: muitas com "empty", "alone", "only", "abandoned" e "where he once sat". Nenhuma pode perder a pessoa. */
const ESTA_TAMBEM = [
  "The old keeper wipes salt from the window beside the bench where he once sat.",
  "The keeper scrubs the floorboards where his wife stood on their wedding day.",
  "He paints the gate of the house where he was born.",
  "The keeper lifts a loose stone from the wall his father built.",
  "The old keeper points to the reef where the schooner ran aground.",
  "He crouches beside the post where he used to tie his boat.",
  "The keeper traces the initials he carved into the door as a boy.",
  "The old keeper lights the lamp his wife left on the sill.",
  "He leans over the railing where the brass bell once hung.",
  "The keeper unfolds a chart he drew before the breakwater collapsed.",
  "The old keeper crosses the sand where the sea wall used to stand.",
  "He brushes dust from the photograph she took on their last morning together.",
  "The keeper scans the horizon through binoculars, but there is no sign of the boat.",
  "The absence of birds is striking as the old keeper scatters crumbs across the pier.",
  "Hours after she left, he sits on the steps mending a net.",
  "The ship is gone, but the keeper still waves his cap from the pier.",
  "The old keeper cups his hands and calls across the water, but nobody answers.",
  "He pulls an empty chair closer to the stove.",
  "The keeper laces his boots on the porch overlooking a deserted beach.",
  "The old keeper turns an empty flask upside down over his cup.",
  "He stands alone at the railing as the last lights disappear into the fog.",
  "The keeper shines his flashlight into the empty cabin.",
  "The old keeper peers through the fence, but no one comes down the road.",
  "He holds the broken radio to his ear, but no sound comes out.",
  "He wipes his glasses on his shirt in the empty courtroom.",
  "Her hands cradle the last unbroken bowl in the abandoned kitchen.",
  "Alone on the platform, he checks his watch beneath a flickering light.",
  "Only her eyes show above the rim of the empty bathtub.",
  "The boxer flexes his left hand in the deserted ring.",
  "She tips her empty purse upside down over the counter.",
  "A tight close-up catches his jaw trembling as the last train leaves.",
  "In the abandoned greenhouse, she brushes soil from her knees.",
  "His bare feet shuffle across the floor of the empty chapel.",
  "The pilot sits alone in her cockpit, one glove still on.",
  "He cups his hands around the flame of his last match.",
  "A gust lifts her veil as she stands beside an empty grave.",
  "Only his left ear and cheek are visible through the crack.",
  "She balances the last peach on her palm and smiles.",
  "Under the lone streetlight, his face emerges from the shadows.",
  "The skater laces her boots alone beside the empty rink.",
  "Crouched behind an abandoned truck, he presses a rag to his brow.",
  "A tear runs down her cheek as the last candle sputters.",
  "His shoulders sag at the sight of the empty safe.",
  "Left alone in the elevator, she loosens her collar.",
  "The camera follows his fingers along the dusty keys of an abandoned piano.",
  "From beneath her hard hat, she peers into the empty mine shaft.",
  "On the last step, he stops to rub his aching knee.",
  "An empty wineglass hides half her face as she tilts it toward the light.",
  "A baker shakes her empty flour sack over the mixing bowl.",
  "Alone in the abandoned mill, a watchman rubs sleep from his eyes.",
  "He turns out his pockets and displays two empty palms.",
  "Her fingers trace the rim of an empty sugar bowl.",
  "The cracked mirror catches his reflection as he checks an empty drawer.",
  "An empty tool belt hangs low on her hips as she climbs.",
  "With his last match, a sailor lights a lamp inside the abandoned boathouse.",
  "She kneels beside the suitcase left behind and tests the lock with her key.",
  "A grandfather shakes an empty gift box beside his ear.",
  "Only her bare feet show beneath the door of the last stall.",
  "The empty swimming pool dwarfs the teenager on his skateboard.",
  "Under her arm, a widow carries the only quilt left in the house.",
  "His left hand grips the railing above the empty orchestra pit.",
  "An apprentice wipes her goggles on her sleeve beside an abandoned kiln.",
  "Rain blurs his face as he bends over the empty stroller.",
  "Her yellow slicker billows around her shoulders on the abandoned pier.",
  "A boy cups his last marble in both hands.",
  "She stands alone at the sink, wringing out her only clean shirt.",
  "On the abandoned runway, a pilot crouches to lace his boots.",
  "An empty violin case lies open at her feet as she plays.",
  "His eyes fill the rearview mirror as he checks the empty road.",
  "A mother rests her chin on the rail of an empty crib.",
  "Bent over his workbench, an old man oils the last working clock.",
  "Only the tip of her nose peeks out from beneath the blanket.",
  "He steadies the empty birdcage against his chest with one arm.",
  "At the bottom of the empty well, her upturned face catches the light.",
  "The camera finds a groom alone in the chapel, straightening his tie.",
  "A florist tucks the last white rose behind her ear.",
  "His socked feet shuffle past the empty boots beside the stove.",
  "Alone onstage, she takes her last bow beneath a single spotlight.",
  "Grease streaks the mechanic's cheek as he raises his visor.",
  "A little girl drags her empty wagon across the gravel.",
  "In the dark shop window, his reflection slowly removes its hat.",
  "She props her chin on one hand, alone at the counter.",
  "From above, the fisherman looks tiny beside his empty nets.",
  "The last train pulls away, revealing a nurse alone with her suitcase.",
  "His red suspenders stretch across his back as he bends forward.",
  "Crouched behind an abandoned tractor, a photographer adjusts her lens.",
  "He presses his left shoulder against the door of the empty safe.",
  "A close-up catches her eyelashes fluttering as the last candle goes out.",
]
/** Sem nome e sem "he": só o gesto, ou só um pedaço do rosto. */
const ESTA_SEM_NOME = ['Slowly filling her empty glass at the bar.', 'Only his ear and cheek show through the crack in the door.']
/** Outros jeitos de dizer que ela saiu. */
const SAIU_TAMBEM = ["He's gone, and his overturned chair lies in the sand.", 'With her gone, a folded quilt covers the swing.', 'Snow falls on his empty wheelchair by the gate.', 'After his death, the lamp burns in the window.', 'No trace of her, just her suitcase by the track.', 'An empty stool where the keeper used to sit.', 'The docks are bare, and the absence of the old keeper is felt.', 'A bare patch of sand where the old keeper sat, and a hand picks up a shell.']

function F(f) {
  const { quemEstaNoPlano2612: quem } = carrega(f), esta = (x) => { const r = quem(x, [ELE], [ELE.nome]); return r.alguem && r.nomes.length === 1 }
  assert.deepEqual([SAIU, SAIU_TAMBEM].flat().filter(esta), [], 'quem saiu não fica'); assert.deepEqual([ESTA, ESTA_TAMBEM, ESTA_SEM_NOME].flat().filter((x) => !esta(x)), [], 'quem está não sai')
  // sem dizer que o lugar está vazio, o possessivo continua valendo, como antes; e o nome manda mais que a coisa
  for (const x of ['His workshop glows with warm light.', 'His old hat rests on the bench.', 'The old keeper stands beside an empty bench with only his hat.']) assert.equal(esta(x), true, x)
  assert.deepEqual(puro(quem('An empty bench in the rain.', [ELE], [ELE.nome])), { nomes: [], alguem: false })
  // a mão solta: de outra pessoa quando a frase disse que ele não está mais ali; sem isso, vale quem a casa já tinha posto, como antes
  assert.deepEqual(puro(quem('A bare patch of sand where the old keeper sat, and a hand picks up a shell.', [ELE], [ELE.nome])), { nomes: [], alguem: true }); assert.deepEqual(puro(quem('An empty glass slides toward a hand on the bar.', [ELE], [ELE.nome])), { nomes: [ELE.nome], alguem: true })
}
function P(f) {
  const { blocoFiel2612: motor, fotoFiel2612: foto } = carrega(f), I = ` Identity: ${ELE.canonica}.`, D = ` The same main character appears in this scene, consistent design: ${ELE.canonica}.`, L = (n, acao, x) => `${n * 5}-${n * 5 + 5} s (shot ${n + 1}, hard cut): Photoreal film. Medium shot.${x} ${acao} no readable text, letters, numbers, labels or signage anywhere in the frame Mouth closed, no speaking.`
  const pedido = (s) => `15-second vertical 9:16 film, 2 shots with hard cuts.\n${L(0, 'An old keeper feeds pigeons from a bench.', I)}\n${L(1, s, I)}`, saida = motor(pedido('An empty park bench holds only his old hat.'), [ELE], 'public').split('\n'), fica = motor(pedido('He holds only his old hat by an empty bench.'), [ELE], 'public').split('\n')
  assert.ok(saida[1].includes('white beard') && !saida[2].includes('white beard') && saida[2].includes('An empty park bench holds only his old hat.'), saida[2]); assert.ok(fica[2].includes('white beard'), fica[2])
  // a foto fica como antes, e o plano seguinte ainda diz "como na imagem de abertura", porque a foto mostra quem mostrava
  for (const s of ['An empty park bench holds only his old hat.', 'He holds only his old hat by an empty bench.']) assert.ok(foto(`${s}${D} 9:16 vertical framing`, [ELE], 'public').includes('white beard'), s)
  const abre = `15-second vertical 9:16 film, 2 shots with hard cuts.\n${L(0, 'An empty porch where the old keeper used to sit.', I)}\n${L(1, 'The old keeper walks along the beach.', I)}`, comFoto = motor(abre, [ELE], 'public', true).split('\n'); assert.ok(!comFoto[1].includes('Identity') && comFoto[2].includes('as in the opening image'), comFoto.join('\n'))
}
/** O filme do banco vazio, da ideia ao pedido do motor. */
async function R(f) {
  const { pedirFilme } = await import('./test-support/rota-do-filme-2412.mjs'), partes = [['pigeons gathering', 'An old man feeds pigeons every morning from the same park bench.', 'An old man sits on a park bench and feeds pigeons in the morning light.'], ['empty bench with hat', 'Today, the bench is empty, with just his hat left.', 'An empty park bench holds only his old hat, autumn leaves around it.'], ['pigeons around hat', 'The pigeons wait silently, gathered around the lonely hat.', 'Pigeons gather quietly around the lonely hat on the bench.']], fotos = []
  const r = await pedirFilme({ email: 'a@example.org', source: (a, t) => f[a] ?? t.replace(/\r\n/g, '\n'), idea: 'An old man feeds the pigeons on the same park bench every morning. One day the bench is empty, only his hat is left on it, and the pigeons are still waiting.', script: partes.map(([p, x], i) => `${['HOOK', 'MICRO REWARD 1', 'PAYOFF'][i]}: [Pexels: ${p}] ${x}`).join('\n\n'), folha: { medium: 'photo_or_realistic_render', characters: 1, traits: [] }, corpo: { duration: 15, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: 'verbatim', look: 'photoreal', look_source: 'create_film' },
    redeAntes: async (url, init) => { if (/flux\/dev$/.test(url.split('?')[0]) && init?.corpo?.prompt) fotos.push(init.corpo.prompt); return null },
    iaAntes: (t, c) => { const m = c.messages?.at(-1)?.content, u = String(Array.isArray(m) ? m.map((x) => x.text ?? '').join(' ') : m ?? '')
      if (/return its CAST/.test(t)) return JSON.stringify({ protagonist: { name: null, role: 'the old man', kind: 'human', species: null, age_text: null }, supporting: [], places_and_orgs: [] })
      if (/You are the casting director/.test(t)) return JSON.stringify({ characters: [{ name: 'the old man', description: 'a man in his 70s with a white beard, wearing a long dark coat and a brown hat' }] })
      if (/You check short video-generation prompts/.test(t)) return JSON.stringify({ achados: [] })
      if (/You are a cinematographer/.test(t)) return JSON.stringify({ descriptions: u.split(/\n\n(?=Scene \d+:)|Scenes:\n/).filter((x) => /^Scene \d+:/.test(x)).map((x) => partes.find(([, y]) => x.includes(y.slice(0, 24)))?.[2] ?? 'A quiet place.') })
      return /continuity supervisor/.test(t) ? '{"scenes":[]}' : null } })
  const motor = r.envios.filter((x) => /google\/gemini-omni/.test(x)).map((x) => JSON.parse(x.slice(x.indexOf('{'))))[0]?.prompt ?? '', planos = motor.split('\n').filter((l) => /\(shot \d/.test(l)), comFicha = (x) => /(?:Identity|Visible[^:]*|consistent design): the old man/.test(x)
  assert.deepEqual([r.status, planos.map(comFicha)], [200, [true, false, false]], planos.join('\n')); assert.ok(planos[1].includes('An empty park bench holds only his old hat')); return fotos
}
const SUITE = { F, P, R }, so = process.env.SO?.split(','), soMut = process.env.SO_MUT?.split('-').map(Number)
if (!soMut) for (const [n, p] of Object.entries(SUITE)) if (!so || so.includes(n)) { try { await p({}) } catch (e) { e.message = `[${n}] ${e.message}`; throw e } }
if (process.env.SO_A_SUITE || so) { console.log('suíte ok'); process.exit(0) }
const muda = (parte, arq, de, para) => { const t = lf(arq); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return [parte, { [arq]: t.replace(de, () => para) }, de] }
const MUTANTES = [
  muda(F, CHAVE, "QUEM_FOI_EMBORA_2812: ModoFichaFiel2612 = 'public'", "QUEM_FOI_EMBORA_2812: ModoFichaFiel2612 = 'off'"), muda(P, CHAVE, "QUEM_FOI_EMBORA_2812: ModoFichaFiel2612 = 'public'", "QUEM_FOI_EMBORA_2812: ModoFichaFiel2612 = 'off'"), muda(R, CHAVE, "QUEM_FOI_EMBORA_2812: ModoFichaFiel2612 = 'public'", "QUEM_FOI_EMBORA_2812: ModoFichaFiel2612 = 'off'"),
  muda(F, LIB, ' || E_ELE.test(acao)) return visto', ') return visto'), muda(F, LIB, 'if (semQuemFoi === acao && !SO_FICOU.some((re) => re.test(limpa(acao)))) return visto', ''), muda(F, LIB, 'if (!quemSeVe2612(resto, elenco, []).alguem) return', 'return'), muda(F, LIB, ".replace(COISA_DELE, 'the ')", ''), muda(F, LIB, "NAO_ESTA.reduce((x, re) => x.replace(re, ' '), semNome)", 'semNome'), muda(F, LIB, '(?<!\\\\p{L}(?:s|ing|ed)\\\\s)', ''), muda(F, LIB, "(?:[\\\\p{L}-]+['’]s|is|are", '(?:is|are'), muda(F, LIB, '|cheeks?|ears?|', '|'), muda(F, LIB, '(?:only|just|nothing but)', '(?:solo)'),
  muda(F, LIB, 'const semNome = semQuemFalta2812(acao, elenco)', 'const semNome = acao'), muda(F, LIB, 'return semNome !== acao && !quemSeVe2612(', 'return !quemSeVe2612('), muda(F, LIB, "{ nomes: [], alguem: true } : visto", 'visto : visto'),
  muda(P, LIB, '(a.foto ? quemSeVe2612 : quemEstaNoPlano2612)(acao', 'quemEstaNoPlano2612(acao'), muda(P, LIB, 'comAbertura ? quemSeVe2612(', 'comAbertura ? quemEstaNoPlano2612('),
]
const vivos = [], estas = soMut ? MUTANTES.slice(soMut[0], soMut[1] + 1) : MUTANTES
for (const [parte, f, de] of estas) { let caiu = false; try { await parte(f) } catch { caiu = true } if (!caiu) vivos.push(de.slice(0, 100)) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: quem foi embora (${[SAIU, ESTA, ESTA_TAMBEM, ESTA_SEM_NOME, SAIU_TAMBEM].flat().length} frases, ${estas.length} de ${MUTANTES.length} contraprovas reprovadas)`)
