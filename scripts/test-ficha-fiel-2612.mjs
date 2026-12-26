// KINEO-FICHA-FIEL-2612 — o texto final que o motor e as fotos recebem não contradiz a história: a pessoa é a que o cliente escreveu, uma ficha só, no plano em que ela está.
// Onze histórias inventadas passam pela rota inteira (ensaio da casa e filme do cliente), sem rede e sem banco, e um conferente lê cada plano procurando: roupa ou cabelo que não é o
// escrito, palavra cortada, "No people" com gente, ficha sem gente, duas fichas. Cada defeito plantado no fim tem de ficar vermelho.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), J = (o) => JSON.parse(JSON.stringify(o))
const RETRATO = 'lib/cinematic/retratoFiel2612.ts', PLANO = 'lib/cinematic/planoFiel2612.ts', CHAVE = 'lib/cinematic/fichaFielChave2612.ts', FOLHA = 'lib/cinematic/folhaDePersonagem.ts', DESPACHO = 'lib/cinematic/omniMultiBlocoDespacho0612.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const CASA = createOfflineLoader()('@/lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0], PAGO = { video_credits: 400, plan: 'creator', has_paid: true, trial_status: null }
// uma narração de 83 palavras serve a todas; muda quem aparece e o que cada plano mostra
const FALAS = (n, ela, dela) => ['Nobody in town remembers who built the old house.', `${n} finds a brass key on the first cold morning.`, `The key has a number, and it is ${dela} own birthday.`, `${n} looks for the right door until the light is gone.`, 'Behind the last wall, something is ticking.', `${n} waits, and counts every slow second.`, `Then the ticking stops. ${ela} turns the key once. On the other side, a small voice says: you are late again, but the door is open.`]
const RUBRICAS = ['HOOK (0-4s)', 'MICRO REWARD 1', 'MICRO REWARD 2', 'MICRO REWARD 3', 'ESCALATION', 'RHYTHM', 'PAYOFF']
/** planos: [o que se vê, quem está nele]. escrito: o que a ficha tem de dizer. nunca: o que não pode aparecer nela. */
const HISTORIAS = [
  { id: 'ano, roupa e cabelo', nome: 'Ruth', g: 'woman', ideia: 'A mystery in 1962. Ruth is a tall woman with short silver hair and a small scar on her chin, 58 years old. She wears a mustard raincoat with torn pockets and heavy rubber boots. The house has no windows.', escrito: ['tall woman with short silver hair and a small scar on her chin', '58 years old', 'wearing a mustard raincoat with torn pockets and heavy rubber boots', 'true to 1962'], nunca: /shift dress|beehive|bouffant|horn-rimmed|hairstyle/i, cenas: [['a gray stone house on a hill at dawn', []], ['Ruth picks up a brass key from the frozen mud', ['Ruth']], ['close-up of a brass key with a worn number', []], ['Ruth walks along a dark hallway touching the wall', ['Ruth']], ['an old clock behind a broken wall', []], ['Ruth stands still with her eyes closed', ['Ruth']], ['Ruth turns a brass key in a small green door', ['Ruth']]] },
  { id: 'ano e só o cabelo', nome: 'Nadia', g: 'woman', ideia: 'It is 1986. Nadia is a young woman with long straight black hair and light brown skin. She has a secret.', escrito: ['young woman with long straight black hair and light brown skin', '1986'], nunca: /permed|big hair|hairstyle|has a secret/i, cenas: [['an empty street under one lamp at night', []], ['Nadia kneels and lifts a brass key', ['Nadia']], ['close-up of the key on a wooden table', []], ['Nadia opens one door after another', ['Nadia']], ['a wall clock covered in dust', []], ['Nadia holds her breath in the dark', ['Nadia']], ['Nadia pushes a heavy door and light falls on her face', ['Nadia']]] },
  { id: 'ano e só a roupa', nome: 'Harold', g: 'man', ideia: 'In 1931, Harold is 44. He wears a patched brown jacket and a green wool cap. He counts doors.', escrito: ['44 years old', 'wearing a patched brown jacket and a green wool cap', '1931'], nunca: /fedora|bias-cut|wide-lapel|dresses|counts doors/i, cenas: [['a wooden house in the fog', []], ['Harold bends down and picks up a key', ['Harold']], ['close-up of a key in the snow', []], ['Harold tries the key in an old lock', ['Harold']], ['a pendulum behind the boards', []], ['Harold listens at the wall', ['Harold']], ['Harold steps through a narrow door', ['Harold']]] },
  { id: 'sem ano', nome: 'Imani', g: 'woman', ideia: 'Imani, a 27-year-old dark-skinned woman with a shaved head and gold earrings, wearing a white linen jumpsuit with wide legs, inherits a house.', escrito: ['27-year-old dark-skinned woman with a shaved head and gold earrings', 'wearing a white linen jumpsuit with wide legs'], nunca: /period look|inherits/i, cenas: [['a white house by the sea', []], ['Imani finds a key under a stone', ['Imani']], ['close-up of the key in the sand', []], ['Imani runs up a spiral staircase', ['Imani']], ['a small metal clock on a shelf', []], ['Imani sits on the floor and waits', ['Imani']], ['Imani opens the last door and smiles', ['Imani']]] },
  { id: 'criança', nome: 'Theo', g: 'man', ideia: 'Theo is a 9-year-old boy with curly red hair and round glasses. He wears a striped green sweater and muddy yellow boots. His house is very old.', escrito: ['9-year-old boy with curly red hair and round glasses', 'wearing a striped green sweater and muddy yellow boots'], nunca: /in their|thirties|beard/i, cenas: [['an old house behind tall grass', []], ['Theo lifts a brass key out of a puddle', ['Theo']], ['close-up of the key dripping water', []], ['Theo crawls under a low table with a lamp', ['Theo']], ['a toy clock on a dusty shelf', []], ['Theo covers his ears and waits', ['Theo']], ['Theo pulls open a tiny blue door', ['Theo']]] },
  { id: 'idoso', nome: 'Anselm', g: 'man', ideia: 'Anselm is a stooped old man with a long white beard and pale blue eyes, 81 years old. He wears a black wool coat with silver buttons.', escrito: ['stooped old man with a long white beard and pale blue eyes', '81 years old', 'wearing a black wool coat with silver buttons'], nunca: /thirties|clean-shaven/i, cenas: [['a chapel on a cliff in the rain', []], ['Anselm takes a brass key from a nail', ['Anselm']], ['close-up of a rusted number on brass', []], ['Anselm climbs a narrow staircase', ['Anselm']], ['a tall clock without hands', []], ['Anselm leans on a wall and listens', ['Anselm']], ['Anselm opens a low iron door', ['Anselm']]] },
  { id: 'duas pessoas', nome: 'Clara', outro: 'Bruno', g: 'woman', ideia: 'It is 1962. Clara is a slim woman with a long blonde braid. She wears a red velvet dress with a white collar. Bruno is a heavyset man with a black moustache. He wears a gray suit and a purple tie.', escrito: ['slim woman with a long blonde braid', 'wearing a red velvet dress with a white collar'], escritoDoOutro: ['heavyset man with a black moustache', 'wearing a gray suit and a purple tie'], nunca: /thirties/i, nuncaNela: /moustache/i, cenas: [['a hotel lobby with nobody inside', []], ['Clara finds a brass key on the counter', ['Clara']], ['close-up of the key on dark marble', []], ['Bruno looks for a door along the hallway', ['Bruno']], ['a round clock above an empty desk', []], ['Clara and Bruno wait in front of a wall', ['Clara', 'Bruno']], ['Bruno turns the key and opens the door', ['Bruno']]] },
  { id: 'nada descrito', nome: 'Irene', g: 'woman', ideia: 'In 1955 a woman called Irene inherits a silent house and a brass key.', escrito: ['1955'], nunca: /\bcalled\b|inherits/i, cenas: [['a silent house at noon', []], ['Irene picks up a brass key', ['Irene']], ['close-up of the brass key', []], ['Irene walks through an empty kitchen', ['Irene']], ['a clock on a cracked wall', []], ['Irene stands by a window', ['Irene']], ['Irene opens a small door', ['Irene']]] },
  { id: 'mão e sombra', nome: 'Lena', g: 'woman', ideia: 'Lena is a pale woman with cropped white hair, 35 years old. She wears a long denim shirt with rolled cuffs.', escrito: ['pale woman with cropped white hair', '35 years old', 'wearing a long denim shirt with rolled cuffs'], nunca: /thirties|with rolled\./i, cenas: [['the shadow of a tree on a white wall', []], ['close-up of Lena holding a key to the light', ['Lena']], ['a key turning slowly on a string', []], ['Lena touches the wall with her palm', ['Lena']], ['the shadow of two feet under a door', []], ['Lena sits against the door', ['Lena']], ['an open door with snow outside', []]] },
  { id: 'quarto vazio', nome: 'Vera', g: 'woman', ideia: 'It is 1955. Vera is a woman with a grey bun and freckles, 47 years old. She wears a brown tweed coat over a green blouse.', escrito: ['woman with a grey bun and freckles', '47 years old', 'wearing a brown tweed coat over a green blouse', 'true to 1955'], nunca: /petticoat|poodle|hairstyle|thirties/i, cenas: [['a bedroom with a made bed, nobody there', []], ['Vera lifts a key from a white pillow', ['Vera']], ['a kitchen with a warm stove, nobody there', []], ['Vera follows a wire along the ceiling', ['Vera']], ['a cellar full of clocks, nobody there', []], ['Vera sits down on the last step', ['Vera']], ['Vera opens a hidden door behind the clocks', ['Vera']]] },
  { id: 'outra língua no pedido', nome: 'Marina', g: 'woman', ideia: 'Marina é uma mulher negra de cabelos curtos e olhos calmos, 31 anos. Ela veste um casaco azul comprido com botões dourados.', escrito: ['mulher negra de cabelos curtos e olhos calmos', '31 anos', 'um casaco azul comprido com botões dourados'], nunca: /thirties/i, cenas: [['a yellow house near a river', []], ['Marina picks up a key from the grass', ['Marina']], ['close-up of the key on a stone', []], ['Marina looks behind an old curtain', ['Marina']], ['a clock on a wooden box', []], ['Marina waits near a lamp', ['Marina']], ['Marina opens the door slowly', ['Marina']]] },
]
const FICHA = /(?:Identity|consistent design): ([\s\S]*?)\.(?=\s|$)/g, SEM = 'No people, no human figures', PRESO = /(?:\b(?:with|and|a|an|of|in|the|wearing|rolled|her|his|com|de|um|uma)|[,;:])$/iu
/** Lê um plano (ou foto) pronto e diz o que contradiz a história. */
function contradicoes(h, texto, quem, foto) {
  const e = [], fichas = [...texto.matchAll(FICHA)].map((m) => m[1]), de = (n) => fichas.filter((x) => x.startsWith(n + ','))
  for (const n of [h.nome, h.outro].filter(Boolean)) {
    const minhas = de(n), dentro = quem.includes(n)
    if (dentro && minhas.length !== 1) e.push(`${n} está no plano com ${minhas.length} ficha(s)`)
    if (!dentro && minhas.length) e.push(`${n} não está no plano e leva ficha`)
    for (const x of minhas) { for (const p of n === h.nome ? h.escrito : h.escritoDoOutro) if (!x.includes(p)) e.push(`falta "${p}" em ${x.slice(0, 160)}`); if (h.nunca.test(x)) e.push(`diz "${h.nunca.exec(x)[0]}"`); if (n === h.nome && h.nuncaNela?.test(x)) e.push('a ficha dela diz o que é do outro') }
  }
  if (fichas.some((x) => ![h.nome, h.outro].some((n) => n && x.startsWith(n + ',')))) e.push('ficha sem dono: ' + fichas.map((x) => x.slice(0, 50)).join(' | '))
  if (fichas.some((x) => x.split('; ').some((p) => PRESO.test(p.trim())))) e.push('ficha cortada no meio')
  if (quem.length && texto.includes(SEM)) e.push('"No people" com gente')
  if (quem.length && foto && /nobody|no one/i.test(texto)) e.push('"nobody" com gente na foto')
  if (!quem.length && /Mouth closed/.test(texto)) e.push('boca fechada sem gente')
  if (!quem.length && /People in the shot wear/.test(texto)) e.push('roupa de gente sem gente')
  if (/[.,]\s*[.,]\s/.test(texto.replace(/\.\.\s/g, '. ')) && /\. ,|, \./.test(texto)) e.push('pontuação solta')
  return e
}
async function filmar(h, casa, source) {
  const roteiro = FALAS(h.nome, h.g === 'woman' ? 'She' : 'He', h.g === 'woman' ? 'her' : 'his').map((f, i) => `${RUBRICAS[i]}: [Pexels: ${h.cenas[i][0]}] ${f}`).join('\n\n')
  const gente = (n, g) => ({ name: n, role_text: null, role_en: null, kind: 'human', species: 'human', species_en: 'human', appearance_from_text: '', appearance_en: '', gender_if_stated: g === 'woman' ? 'female' : 'male', age_text: null, on_screen: true })
  const r = await pedirFilme({ email: casa ? CASA : 'a@example.org', perfil: PAGO, script: roteiro, idea: h.ideia, source, folha: { medium: 'photo_or_realistic_render', characters: 1, traits: [] }, corpo: { duration: 30, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: 'verbatim', engine: 'seedance', ...(casa ? { dry_run: true, como_cliente: true } : {}) },
    iaAntes: (t) => (/return its CAST/.test(t) ? JSON.stringify({ protagonist: gente(h.nome, h.g), supporting: h.outro ? [gente(h.outro, 'man')] : [], places_and_orgs: [] }) : /continuity supervisor/.test(t) ? '{"scenes":[]}' : /inspect ONE still/.test(t) ? JSON.stringify({ seen: 'x', medium: 'photo', people_visible: 1, subject_kind_ok: true }) : null) })
  assert.equal(r.status, 200, h.id + ' ' + JSON.stringify(r.json).slice(0, 260))
  const blocos = casa ? (r.json.omni_multibloco_0612?.blocos ?? []).map((b) => b.prompt_completo) : r.envios.filter((x) => /google\/gemini/.test(x)).map((x) => JSON.parse(x.slice(x.indexOf('{'))).prompt)
  // o que se registra é o que se mandou, letra por letra
  if (!casa) { const registrado = JSON.stringify(r.json.scene_fal_inputs ?? null); for (const b of blocos) assert.ok(registrado.includes(JSON.stringify(b).slice(1, -1)), h.id + ': o registro não guarda o pedido enviado') }
  const planos = blocos.flatMap((b) => b.split('\n').filter((l) => /\(shot \d+, hard cut\)/.test(l))), fotos = r.envios.filter((x) => /fal-ai\/(?:flux|nano)/.test(x)).map((x) => JSON.parse(x.slice(x.indexOf('{'))).prompt)
  return { planos, fotos }
}
/** As cenas da história que este texto mostra, pela rubrica escrita. */
const cenasDe = (h, t) => h.cenas.filter(([v]) => t.toLowerCase().includes(v.toLowerCase().replace(/\s*,?\s*(?:with )?nobody inside$/, '')) || t.toLowerCase().includes(v.toLowerCase().replace(/^an?\s+/, '')))
async function historia(h, source) {
  const e = []
  for (const casa of [true, false]) {
    const { planos, fotos } = await filmar(h, casa, source); let lidos = 0
    for (const p of planos) { const c = cenasDe(h, p); if (c.length !== 1) continue; lidos++; e.push(...contradicoes(h, p, c[0][1], false).map((x) => `${h.id} · ${casa ? 'ensaio' : 'cliente'} · "${c[0][0]}": ${x}`)) }
    assert.ok(lidos >= 5, `${h.id}: só ${lidos} planos reconhecidos de ${planos.length}`)
    for (const f of fotos) {
      if (/reference sheet/i.test(f)) { const n = f.includes(`else: ${h.nome},`) ? h.nome : h.outro; for (const p of n === h.nome ? h.escrito : h.escritoDoOutro ?? []) if (!f.includes(p)) e.push(`${h.id} · folha de ${n}: falta "${p}"`); if (h.nunca.test(f.split('Full body')[0])) e.push(`${h.id} · folha diz "${h.nunca.exec(f)[0]}"`); continue }
      const c = cenasDe(h, f); if (!c.length) continue
      e.push(...contradicoes(h, f, [...new Set(c.flatMap((x) => x[1]))], true).map((x) => `${h.id} · foto "${c.map((y) => y[0]).join(' + ')}": ${x}`))
    }
  }
  return [...new Set(e)]
}
if (process.env.SO_LISTA) { let n = 0; for (const h of HISTORIAS) { const e = await historia(h).catch((x) => [x.message]); n += e.length; console.log(`${e.length ? 'XX' : 'ok'} ${h.id}`); for (const x of e) console.log('    ' + x) } console.log(n, 'contradições'); process.exit(0) }
// o filme grátis de 15 s: o plano nasce num texto curto (512 letras). A ficha inteira não pode comer a ação, e a foto de abertura e as cenas têm de dizer a MESMA pessoa.
const CURTAS = [
  { id: '15 s, só o pedido nomeia', nome: 'Ruth', falas: ['Every night, Ruth leaves a loaf of bread outside her door.', 'One morning, she finds an old iron key inside the empty basket.', 'The key opens a hidden pantry full of rare spices behind the oven.'], ideia: 'A mystery in 1962. Ruth is a tall woman with short silver hair and a small scar on her chin, 58 years old. She wears a mustard raincoat with torn pockets and heavy rubber boots.', escrito: ['a tall woman with short silver hair and a small scar on her chin', '58 years old', 'a mustard raincoat with torn pockets and heavy rubber boots', 'true to 1962'],
    planos: [['Wide shot. Ruth crouches at her doorstep and sets a loaf into a basket under moonlight.', true], ['Close-up. An old iron key lies in an empty wicker basket at sunrise.', false], ['Medium shot. Ruth turns the key and a hidden pantry full of spice jars opens behind the oven.', true]] },
  { id: '15 s, o leitor também leu', nome: 'Omar', papel: 'baker', falas: ['Omar, a baker, hears a knock at three in the morning.', 'He opens the door, and the street is covered in fresh flour.', 'One line of footprints leads back to his own oven, still warm.'], ideia: 'Omar is a heavyset man with a black beard and tired green eyes, 41 years old. He wears a striped blue apron with two deep pockets over a gray wool sweater.', escrito: ['a heavyset man with a black beard and tired green eyes', '41 years old', 'a striped blue apron with two deep pockets over a gray wool sweater'],
    planos: [['Medium shot. Omar lifts his head from a wooden table and looks at the bakery door in the dark.', true], ['Wide shot. Omar stands in the open doorway while white flour covers the whole empty street.', true], ['Low angle. A line of white footprints crosses the floor and stops at a glowing brick oven.', false]] },
]
async function curta(h, source) {
  const e = [], r = await pedirFilme({ email: 'a@example.org', source, script: h.falas.map((f, i) => ['HOOK', 'MICRO REWARD 1', 'PAYOFF'][i] + ': [Pexels: ' + h.planos[i][0].replace(/^[^.]*\. /, '').replace(/\.$/, '').slice(0, 70) + '] ' + f).join('\n\n'), idea: h.ideia, folha: { medium: 'photo_or_realistic_render', characters: 1, traits: [] }, corpo: { duration: 15, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined },
    iaAntes: (t) => (/return its CAST/.test(t) ? JSON.stringify({ protagonist: { name: h.nome, role_text: h.papel ?? null, role_en: h.papel ?? null, kind: 'human', species: h.papel ?? 'human', species_en: h.papel ?? 'human', appearance_from_text: '', appearance_en: '', gender_if_stated: null, age_text: null, on_screen: true }, supporting: [], places_and_orgs: [] }) : /You are a cinematographer/.test(t) ? JSON.stringify({ descriptions: h.planos.map((p) => p[0]) }) : /continuity supervisor/.test(t) ? '{"scenes":[]}' : /inspect ONE still/.test(t) ? JSON.stringify({ seen: 'x', medium: 'photo', people_visible: 1, subject_kind_ok: true }) : null) })
  assert.equal(r.status, 200, h.id)
  const video = r.envios.filter((x) => /google\/gemini-omni/.test(x)).map((x) => JSON.parse(x.slice(x.indexOf('{'))).prompt), linhas = video.join('\n').split('\n').filter((l) => /\(shot \d+, hard cut\)/.test(l))
  assert.equal(linhas.length, 3, h.id + ': três planos')
  linhas.forEach((l, i) => { const [acao, dentro] = h.planos[i], f = [...l.matchAll(FICHA)].map((m) => m[1]); if (!l.includes(acao.replace(/\.$/, '').replace(/^[^.]*\. /, ''))) e.push(h.id + ' · plano ' + (i + 1) + ' perdeu a ação: ' + l.slice(0, 260)); if (f.length !== (dentro ? 1 : 0)) e.push(h.id + ' · plano ' + (i + 1) + ': ' + f.length + ' ficha(s)'); if (dentro) for (const p of h.escrito) if (!l.includes(p)) e.push(h.id + ' · plano ' + (i + 1) + ': falta "' + p + '"'); if (!dentro && /Mouth closed|Keep the face/.test(l)) e.push(h.id + ' · plano ' + (i + 1) + ' sem gente pede uma pessoa') })
  for (const x of r.envios.filter((y) => /fal-ai\/(?:flux|nano)/.test(y))) { const f = JSON.parse(x.slice(x.indexOf('{'))).prompt, i = h.planos.findIndex((p) => f.includes(p[0].replace(/\.$/, ''))); if (/reference sheet/i.test(f) || (i >= 0 && h.planos[i][1])) for (const p of h.escrito) if (!f.includes(p)) e.push(h.id + ' · a foto não diz "' + p + '"') }
  return [...new Set(e)]
}
if (process.env.SO_CURTA) { for (const h of CURTAS) console.log(h.id, await curta(h)); process.exit(0) }
// as frases que o leitor tem de ler inteiras, e as que não são da pessoa
async function leitura(f = {}) {
  const L = createOfflineLoader({ source: (r, t) => f[r] ?? t }), { retratosEscritos2612: ler, fraseDoRetrato2612: frase, fichaFiel2612: fiel, RETRATO_MAX_LETRAS_2612: teto } = L('@/' + RETRATO), P = L('@/' + PLANO)
  const de = (texto, ...nomes) => Object.fromEntries(ler(texto, nomes).map((r) => [r.nome, frase(r)]))
  assert.deepEqual(J(de('Elias, a 72-year-old fisherman with a white beard and a yellow raincoat, rows out at dawn. His granddaughter Mia is 8 years old. She has curly red hair and wears a blue dress.', 'Elias', 'Mia')), { Elias: 'a 72-year-old fisherman with a white beard and a yellow raincoat', Mia: 'with curly red hair, 8 years old, wearing a blue dress' })
  assert.deepEqual(J(de('Clara is a baker. An old man opens the door. He wears a black coat. She has a secret. She has green eyes.', 'Clara')), { Clara: 'a baker with green eyes' }, 'a roupa do velho não é dela; segredo não é corpo')
  // o pronome só vale quando não pode ser de outro
  for (const [texto, certo] of [['Clara takes her twins to school. They wear blue uniforms.', {}], ['Clara visits her mother. She wears a black dress.', {}], ['Clara meets Dora at noon. She has long red hair.', {}], ['Clara paints a wall. He wears a black hat.', {}], ['Clara takes her son to school. She wears a green coat.', { Clara: 'wearing a green coat' }], ['Clara is a tall woman. Two girls arrive. They wear white hats.', { Clara: 'a tall woman' }], ['Clara is a woman with grey eyes. She wears a green coat.', { Clara: 'a woman with grey eyes, wearing a green coat' }]]) assert.deepEqual(J(de(texto, 'Clara')), certo, texto)
  assert.deepEqual(J(de('Robin is a young person with short hair. They wear a yellow vest.', 'Robin')), { Robin: 'a young person with short hair, wearing a yellow vest' })
  assert.deepEqual(J(de('Ana wears a red scarf and holds a suitcase. Her hair is short and dark.', 'Ana')), { Ana: 'with short and dark hair, wearing a red scarf' })
  assert.deepEqual(J(de('Sofia is a young woman who works at a bank. She is wearing a white blouse because it is summer.', 'Sofia')), { Sofia: 'a young woman, wearing a white blouse' })
  assert.deepEqual(J(de('Ruth is sad. The key belongs to Ruth. Jack has a dog.', 'Ruth', 'Jack')), {}, 'nada descrito = nada')
  assert.deepEqual(J(de('A boy named Leo with messy black hair and a green hoodie finds a map.', 'Leo')), { Leo: 'boy with messy black hair and a green hoodie' })
  const longo = frase({ nome: 'X', idade: '30 years old', corpo: 'a woman with ' + Array.from({ length: 20 }, (_, i) => 'a small mark number ' + i).join(', '), roupa: 'a red coat with brass buttons' }); assert.ok(longo.length <= teto && /mark number \d+, 30 years old/.test(longo) || /number \d+/.test(longo.split(',').at(-1)), 'passou do teto: sai item inteiro: ' + longo.slice(-80))
  // sem retrato, a ficha não muda; com retrato, o que o cliente não disse fica
  const F = { nome: 'Tom', nucleo: 'Tom', tipo: 'humano', origem: 'modelo', protagonista: true, genero: 'man', canonica: 'Tom, a man in his forties with a grey beard, wearing a green parka; a real person filmed in photorealistic live action; period look: a person of 1986 with period-accurate 1980s hairstyle and clothing (1980s dress: shoulder pads, big permed hair)' }, ep = { ano: 1986, decada: 1980, rotulo: '1980s', origem: 'ano' }
  assert.equal(fiel(F, null, ep), F)
  assert.equal(fiel(F, { nome: 'Tom', idade: '71 years old', corpo: null, roupa: null }, ep).canonica.split('; ')[0], 'Tom, as the request describes: a man with a grey beard, 71 years old, wearing a green parka', 'a idade corrigida, o resto fica')
  assert.match(fiel(F, { nome: 'Tom', idade: null, corpo: 'a bald man', roupa: null }, ep).canonica, /^Tom, as the request describes: a bald man, wearing a green parka;.*true to 1986$/)
  assert.match(fiel({ ...F, canonica: F.canonica.replace(', wearing a green parka', '') }, { nome: 'Tom', idade: null, corpo: 'a man with long gray hair', roupa: null }, ep).canonica, /clothing \(1980s dress: shoulder pads, acid-wash denim, windbreakers\)$/, 'cabelo escrito: da década só a roupa')
  assert.match(fiel(F, { nome: 'Tom', idade: null, corpo: null, roupa: 'a red robe' }, ep).canonica, /wearing a red robe;.*true to 1986, with a period-accurate 1980s hairstyle$/)
  // a foto junta duas cenas: quem age na segunda desmente o "nobody there" da primeira e o "No people" que veio dela
  { const V = { ...F, nome: 'Vera', nucleo: 'Vera', genero: 'woman', canonica: 'Vera, as the request describes: a woman with a grey bun' }, junto = P.fotoFiel2612('Low-angle shot of a bedroom, nobody there, Vera lifts a key from a pillow. No people, no human figures and no faces anywhere in this shot. 9:16 vertical framing.', [V])
    assert.equal(junto, 'Low-angle shot of a bedroom, Vera lifts a key from a pillow. The same main character appears in this scene, consistent design: Vera, as the request describes: a woman with a grey bun. 9:16 vertical framing.')
    assert.equal(P.fotoFiel2612('Character reference sheet: Vera. No people', [V]), 'Character reference sheet: Vera. No people')
    const l = (x) => P.blocoFiel2612('Film.\n0-5 s (shot 1, hard cut): ' + x, [V]).split('): ')[1]
    assert.equal(l('Vera reads. , No people, no human figures and no faces anywhere in this shot. Identity: Vera, old text; and more. no readable text. Mouth closed, no speaking.'), 'Vera reads. Identity: Vera, as the request describes: a woman with a grey bun. no readable text. Mouth closed, no speaking.')
    assert.equal(l('Characters in this shot: Vera, a woman in a coat — clearly visible in frame. Vera reads. no readable text.'), 'Characters in this shot: Vera, a woman in a coat — clearly visible in frame. Vera reads. no readable text.', 'uma ficha só')
    assert.equal(l("Bruno walks alone carrying Vera's red coat. Identity: Vera, old text. no readable text."), "Bruno walks alone carrying Vera's red coat. no readable text.", 'o casaco dela não é ela')
    assert.ok(l("Close-up of Vera's trembling hands. no readable text.").includes('Identity: Vera, as the request'), 'a mão dela é ela')
    assert.equal(l('A steel door, the shadow of two feet outside. Identity: Vera, old text. no readable text. Mouth closed, no speaking.'), 'A steel door, the shadow of two feet outside. no readable text.')
    assert.equal(l('Her hands turn a key. Identity: Vera, old text. no readable text.'), 'Her hands turn a key. Identity: Vera, as the request describes: a woman with a grey bun. no readable text.') }
  // o pedido da foto passou do teto: sai a ficha que ele repete embaixo; a época fica, e o corte nunca cai no meio da palavra
  { const X = L('@/lib/cinematic/folhaDePersonagem.ts'), longa = { ...F, nome: 'Vera', canonica: 'Vera, as the request describes: a woman ' + 'with a very long description '.repeat(30).trim() }, cena = (meio) => 'A room. The same main character appears in this scene, consistent design: ' + longa.canonica + '. ' + meio + ' Period setting: 1962 (1960s).'
    const curta = X.promptDoStillComFolha(cena('Soft light. '.repeat(70).trim()), [longa]).split('\n\n')[0]; assert.ok(curta.startsWith('A room. Soft light.') && curta.endsWith('Period setting: 1962 (1960s).'), curta.slice(-80))
    const muito = X.promptDoStillComFolha(cena('Soft window light. '.repeat(150).trim()), [longa]).split('\n\n')[0]; assert.ok(muito.length <= 1700 && muito.endsWith('Soft window light.'), muito.slice(-60)) }
  // o plano sem elenco nosso não se mexe; figura de outro fica
  const linha = '15-second film.\n0-5 s (shot 1, hard cut): Photoreal film. A door. Identity: Zed, a man. no readable text. Mouth closed, no speaking.'
  assert.equal(P.blocoFiel2612(linha, []), linha); assert.equal(P.blocoFiel2612('texto sem planos', [F]), 'texto sem planos')
}
await leitura()
for (const h of HISTORIAS) assert.deepEqual(await historia(h), [], h.id)
for (const h of CURTAS) assert.deepEqual(await curta(h), [], h.id)
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
// [defeito, histórias que o pegam] — sem história, é o leitor que pega
const MUTANTES = [
  [muda(CHAVE, "FICHA_FIEL_2612: ModoFichaFiel2612 = 'public'", "FICHA_FIEL_2612: ModoFichaFiel2612 = 'off'"), ['ano, roupa e cabelo']], [muda(RETRATO, 'if (tem.roupa && tem.cabelo) return', 'if (false) return'), ['ano, roupa e cabelo']],
  [muda(RETRATO, "if (p.startsWith(MARCA_EPOCA)) return []", ''), ['ano, roupa e cabelo']], [muda(RETRATO, "(r.corpo || (f.genero ?? generoEscrito(antes)) === 'woman' || sozinho === false)", 'false'), ['duas pessoas']],
  [muda(RETRATO, 'if (g && gp && g !== gp) continue', ''), null],
  [muda(PLANO, "t = t.replace(SEM_GENTE, '')", 't = t'), null], [muda(PLANO, "t.replace(COM_A_FOTO, '').replace(BOCA, '')", 't'), ['criança']], [muda(PLANO, "fala.replace(POSSESSIVO, 'the ')", 'fala'), ['criança']],
  [muda(ROTA, 'b.prompt_completo = planoNoMotor2612({ prompt: b.prompt_completo }).prompt', 'void 0'), ['criança']], [muda(ROTA, "const limpo2612 = papelVisual2411?.(texto, Infinity) ?? texto, limpo = typeof fotoFiel2612 === 'function' ? fotoFiel2612(limpo2612, elencoDoPlano2612()) : limpo2612", 'const limpo = papelVisual2411?.(texto, Infinity) ?? texto'), ['quarto vazio', 'nada descrito', 'idoso', 'ano e só o cabelo']], [muda('lib/cinematic/folhaDePersonagem.ts', 'const cena = doPedido2612 ? cenaQueCabe2612(limpa(scenePrompt), fichas, PROMPT_MAX - 700) : limpa(scenePrompt).slice(0, PROMPT_MAX - 700)', 'const cena = limpa(scenePrompt).slice(0, PROMPT_MAX - 700)'), null], [muda(PLANO, "if (a.foto) t = t.replace(NINGUEM_ALI, '')", ''), null],
  [muda(ROTA, 'planoCurtoDaCena2612(comFichaCurta2612(cena, fichasDoPlanoCurto2612.ler()), ...resto)', 'planoCurtoDaCena2612(cena, ...resto)'), ['15 s, só o pedido nomeia', '15 s, o leitor também leu']], [muda(ROTA, 'simples0212.entrada = planoNoMotor2612(simples0212.entrada)', 'void 0'), ['15 s, só o pedido nomeia']],
  [muda(ROTA, 'entrada2511 = planoNoMotor2612(entrada2511)', 'void 0'), ['15 s, o leitor também leu']], [muda(ROTA, 'soNoTexto2612.push(...elencoFiel2612(', '[].push(...elencoFiel2612('), ['15 s, só o pedido nomeia', 'duas pessoas']],
  [muda(DESPACHO, 'fiel = conferido2612(comCamera.prompt)', 'fiel = comCamera.prompt'), ['criança']], [muda(RETRATO, 'if (gp ? !vale[gp] : !vale.plural) continue', ''), null], [muda(PLANO, 'semCoisaDela(acao, elenco).replace(', 'acao.replace('), null],
]
const parte = Number(process.env.PARTE ?? 0), partes = Number(process.env.PARTES ?? 1), vivos = []
for (const [i, [m, quais]] of MUTANTES.entries()) {
  if (i % partes !== parte) continue
  const source = (r, t) => (m[r] ? m[r] : t.replace(/\r\n/g, '\n')); let caiu = false
  if (quais) { for (const id of quais) { const c = CURTAS.find((h) => h.id === id); if ((c ? await curta(c, source) : await historia(HISTORIAS.find((h) => h.id === id), source)).length) { caiu = true; break } } } else try { await leitura(m) } catch (e) { caiu = e.code === 'ERR_ASSERTION' }
  if (!caiu) vivos.push(i + 1)
}
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: ficha fiel (${HISTORIAS.length} histórias sem contradição, ${MUTANTES.length} contraprovas reprovadas)`)
