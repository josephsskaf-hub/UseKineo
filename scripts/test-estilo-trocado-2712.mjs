// ESTILO-TROCADO-2712 — (a) "animated subtitles" é da legenda, não do filme; (b) a tela acende o estilo que o servidor vai dar, pela mesma função dele, e só o toque vai no pedido. Textos escritos por nós.
import { pedidoLocal, comSessaoDoEditor } from './test-support/pedido-local-2912.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const require = createRequire(import.meta.url), { aba, React } = require('../docs/studio-na-moldura-1011/runtime.cjs')
const EST = 'lib/cinematic/estiloBlocos2412.ts', CENA = 'lib/cinematic/sceneStyle.ts', SIMPLES = 'components/studio/StudioSimples.tsx', PICK = 'components/studio/FilmStylePicker.tsx'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const troca = (f, a, b) => { const t = lf(f); assert.equal(t.split(a).length, 2, 'alvo da contraprova: ' + a); return { [f]: t.replace(a, () => b) } }

// ── (a) as frases, em cinco línguas ──
const BASE = { en: 'Ultra-realistic video of a man walking through a market at dawn', es: 'Video ultrarrealista de un hombre que camina por el mercado al amanecer', pt: 'Vídeo ultrarrealista de um homem andando pela feira ao amanhecer', fr: "Vidéo ultra réaliste d'un homme qui traverse le marché à l'aube", de: 'Ultrarealistisches Video von einem Mann, der im Morgengrauen über den Markt geht' }
const DA_LEGENDA = {
  en: ['with animated subtitles', 'with synchronized animated subtitles', 'with large animated English subtitles', 'with animated captions', 'with bold animated captions', 'with animated yellow captions', 'with animated and synchronized subtitles', 'with animated closed captions', 'with animated Hormozi-style captions', 'with animated word-by-word captions', 'with animated text', 'with animated on-screen text', 'with animated text overlays', 'with animated titles', 'with animated typography', 'with animated lower thirds', 'with animated transitions', 'with text animation', 'with tasteful text animations', 'with subtitle animation', 'with animation on the captions', 'subtitles animated word by word', 'captions are fully animated', 'then a follow button animation', 'with an animated logo at the end', 'with a clean animated logo', 'and logo animation at the end'],
  es: ['con animación de texto', 'con subtítulos con animación', 'con subtítulos blancos y grandes con animación', 'con animación en los subtítulos', 'con animación de los títulos', 'con animación del logo', 'con subtítulos animados', 'con texto animado'],
  pt: ['com animação de texto', 'com legendas com animação', 'com legendas brancas e grandes com animação', 'com animação nas legendas', 'com animação de legenda', 'com animação do logo', 'com legendas animadas', 'com texto animado'],
  fr: ['avec animation de texte', 'avec animation des sous-titres', 'avec des sous-titres avec animation', "avec l'animation des titres", 'avec une animation du logo', 'avec des sous-titres animés', 'avec du texte animé'],
  de: ['mit Text-Animation', 'mit Animation der Untertitel', 'Untertitel animiert', 'Untertitel sind animiert', 'mit großen Untertiteln mit Animation', 'mit Logo-Animation', 'mit animierten Untertiteln', 'mit animiertem Text'],
}
const EM_FICHA = ['Real footage of a storm. Subtitles: Bold, animated, perfectly synchronized with the narration.', 'Real footage of a storm. Animated captions: yes, yellow.', 'Real footage of a storm. Caption style: large, animated and yellow', 'Echte Aufnahmen eines Sturms. Untertitel: groß, animiert, gelb', 'HOOK: [Pexels: colorful text animation] The city wakes up.']
const DESENHO = {
  en: ['An animated story about a brave fox', 'An animated fox walks through the snow', '3D animation of a fox in the snow', 'Animated short with animated captions', 'Cartoon with animated subtitles', 'An animated fox reads the subtitles', 'Animated video, subtitles in English', 'Animated fox with captions', 'Animation with subtitles', 'Animated captions and an animated fox', 'Animated characters, text and captions', 'Pixar style with animated captions'],
  es: ['Una historia animada de un zorro', 'Animación 3D de un zorro en la nieve', 'Dibujos animados con animación de texto', 'Animación con subtítulos', 'Animación de un zorro que lee un texto'],
  pt: ['Uma história animada de uma raposa', 'Animação 3D de uma raposa na neve', 'Desenho animado com animação de texto', 'Animação com legendas', 'Animação de uma raposa que lê um texto'],
  fr: ["Une histoire animée d'un renard", "Animation 3D d'un renard dans la neige", 'Dessin animé avec animation de texte', 'Animation avec sous-titres', "Animation d'un renard qui lit un texte"],
  de: ['Eine animierte Geschichte über einen Fuchs', '3D-Animation eines Fuchses im Schnee', 'Zeichentrickfilm mit Text-Animation', 'Animation mit Untertiteln', 'Animation eines Fuchses, der einen Text liest'],
}
// na dúvida nada muda: o campo ao lado, o texto que é a história, o logo e o mapa que são o assunto, as letras do alfabeto
const NA_DUVIDA = ['Subtitles: English, make the whole film animated.', 'Captions: English, Style 3D animated, a fox in a forest', 'Captions: English, make it animated', 'Subtitles: yes, the film is animated', 'Captions: English, cinematic, animated', 'Captions: yellow, a fox, animated', 'Untertitel: Deutsch, der ganze Film animiert', /* GPT, 27/12 06:45: depois da vírgula o texto fala do filme */ 'Style: 3D animated\nSubtitles: English', 'Style: 3D animated Subtitles: English', 'Visual style: animated\nTitle: The Lost Fox', 'Visual style: animated Title: The Lost Fox', 'Style: animated, English subtitles', 'Fully animated text story about a fox', 'Animated\nText: Once upon a time a fox got lost', '3D animated Title: The brave fox', 'With subtitles\nAnimated\nA fox in the snow', 'Subtitles: English Style: animated', 'Title: The brave fox, animated, for kids', 'Captions: yes, animated fox, funny voice', 'It needs subtitles animated story no watermark', 'Make this text animated: a fox gets lost', 'Make my text animated', 'Turn this text into an animation', 'Animation of the text below: a fox gets lost', 'Animación del texto siguiente: un zorro se pierde', 'Animação do texto abaixo: uma raposa se perde', 'Animation du texte suivant : un renard se perd', 'Este texto con animación 3D', 'Animated letters A, B and C dance', 'Animated logo for my bakery, a bread roll that waves', 'Create an animated logo of a fox', 'Animated map of Europe', 'Animation de légendes africaines', 'Animated text message story between two friends', 'Animated title character Rosie the fox', 'with captions, animated and bold', 'Cute, colorful, animated Title: The Lost Fox', 'An animated textured forest', 'Funny animated text story about a fox']

function leituras(source) {
  const L = createOfflineLoader({ source }), S = L('@/' + CENA), F = L('@/lib/cinematic/filmLook2511'), E = L('@/lib/cinematic/elencoTrava')
  return { M: L('@/' + EST), le: (t) => [S.deriveStyleAnchor(t).look, F.suggestedFilmLook(t, { comoEsta: true }), S.deriveStyleAnchor(E.textoDoLook('A man walks.', t, t)).look] } // o roteiro colado, a tela com ele, e a ideia
}
const SEM = leituras((r, t) => (r.replace(/\\/g, '/') === EST ? t.replace("ANIMADO_DE_LEGENDA_2712: ModoAnimadoDeLegenda2712 = 'public'", "ANIMADO_DE_LEGENDA_2712: ModoAnimadoDeLegenda2712 = 'off'") : t))
function frases(source) {
  const { M, le } = leituras(source), REAL = ['photoreal', 'photoreal', 'photoreal']
  assert.equal(M.ANIMADO_DE_LEGENDA_2712, 'public')
  for (const [l, fs] of Object.entries(DA_LEGENDA)) for (const f of fs) for (const t of [`${BASE[l]}, ${f}.`, `${BASE[l]}. ${f[0].toUpperCase()}${f.slice(1)}`]) assert.deepEqual([...le(t)], REAL, t)
  for (const t of EM_FICHA) assert.deepEqual([...le(t)], REAL, t)
  for (const fs of Object.values(DESENHO)) for (const t of fs) { assert.ok(le(t).slice(0, 2).every((x) => x !== 'photoreal'), 'continua desenho: ' + t); assert.deepEqual([...le(t)], [...SEM.le(t)], t) }
  for (const t of NA_DUVIDA) assert.deepEqual([...le(t)], [...SEM.le(t)], 'na dúvida, como antes: ' + t)
  // "off" = byte a byte, e sem a palavra nada se mexe
  for (const t of [...Object.values(DA_LEGENDA).flat(), ...NA_DUVIDA]) assert.equal(M.semAnimadoDeLegenda2712(t, 'off'), t)
  for (const t of ['A fox with captions and a logo.', '', 'Text on screen: hello']) assert.equal(M.semAnimadoDeLegenda2712(t), t)
  assert.equal(M.semAnimadoDeLegenda2712('A film with animated captions and a fox').replace(/\s+/g, ' '), 'A film with and a fox')
}
assert.ok(Object.entries(DA_LEGENDA).flatMap(([l, fs]) => fs.map((f) => `${BASE[l]}, ${f}.`)).filter((t) => SEM.le(t).some((x) => x !== 'photoreal')).length >= 40, 'antes, estas frases trocavam o estilo do filme')

// ── a montagem do site minifica o arquivo: a peça tem de sair inteira e ler igual (27/12: um "\\t" entre crases virava expressão inválida, e o site não montava) ──
async function montagem(fonte = lf(EST)) {
  const swc = require('next/dist/build/swc'); await swc.loadBindings()
  const { code } = await swc.transform(fonte, { filename: 'peca.ts', jsc: { parser: { syntax: 'typescript' }, target: 'es2022' }, module: { type: 'commonjs' } }), menor = (await swc.minify(code, { compress: true, mangle: { toplevel: true } })).code
  const roda = (c) => { const m = { exports: {} }; new Function('module', 'exports', c)(m, m.exports); return m.exports.semAnimadoDeLegenda2712 }
  let montada; assert.doesNotThrow(() => { montada = roda(menor) }, 'a peça não sobrevive à montagem do site'); const lida = roda(code)
  for (const t of [...Object.entries(DA_LEGENDA).flatMap(([l, fs]) => fs.map((f) => `${BASE[l]}, ${f}.`)), ...EM_FICHA, ...Object.values(DESENHO).flat(), ...NA_DUVIDA]) assert.equal(montada(t), lida(t), 'a montagem muda a leitura: ' + t)
}

// ── a rota inteira: o roteiro colado que cita a legenda animada sai em foto real; o que cita o personagem animado sai desenho ──
const PARTES = [['baker kneading dough', 'At four in the morning a baker folds the dough by hand.', 'A baker kneads dough on a wooden table, flour rising in the morning light'], ['golden bread', 'The first bread comes out golden while the street sleeps.', 'A golden loaf slides out of an old brick oven, steam curling from the crust'], ['bakery door', 'A neighbor waits at the door with a warm smile.', 'A neighbor in a grey coat stands at the bakery door, breath fogging the glass'], ['baker sharing bread', 'He breaks the bread and hands over the bigger half.', 'The baker breaks the loaf in half and hands the bigger piece across the counter']]
async function pelaRota(source = (r, t) => t) {
  for (const [extra, comeco] of [[', animated subtitles', 'Photoreal film.'], [' text animation', 'Photoreal film.'], [', animated character', '3D animated film.']]) {
    const script = PARTES.map(([p, f], i) => `${['HOOK', 'MICRO REWARD 1', 'MICRO REWARD 2', 'PAYOFF'][i]}: [Pexels: ${p}${i === 1 ? extra : ''}] ${f}`).join('\n\n')
    const r = await pedirFilme({ email: 'a@example.org', source, idea: 'A baker shares the first bread of the day.', script, folha: { medium: 'photo_or_realistic_render', characters: 1, traits: [] }, corpo: { duration: 15, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: 'verbatim' },
      iaAntes: (t, c) => { const u = String(c.messages?.at(-1)?.content ?? '')
        if (/return its CAST/.test(t)) return JSON.stringify({ protagonist: null, supporting: [], places_and_orgs: [] })
        if (/You are a cinematographer/.test(t)) { const itens = u.split(/\n\n(?=Scene \d+:)|Scenes:\n/).filter((x) => /^Scene \d+:/.test(x)); return JSON.stringify({ descriptions: itens.map((x) => PARTES.filter(([, f]) => x.includes(f.slice(0, 24))).map(([, , a]) => a).join(', while ') || PARTES[0][2]) }) }
        if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
        return null } })
    assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300))
    const planos = (r.envios.filter((x) => /google\/gemini-omni/.test(x)).map((x) => JSON.parse(x.slice(x.indexOf('{'))).prompt)[0] ?? '').split('\n').filter((l) => /\(shot \d+/.test(l))
    assert.ok(planos.length >= 3 && planos.every((l) => l.includes(comeco)), `${extra} → ${comeco} · ${planos.map((l) => l.slice(0, 90)).join(' | ')}`)
  }
}

// ── (b) a tela acende o estilo que o servidor vai dar, pela mesma função ──
const NOMES = ['Realistic', 'Cartoon', 'Anime'], VAI = { Realistic: 'photoreal', Cartoon: 'animated3d', Anime: 'anime' }
const MISTURA = ['A cartoon fox walks through a real city, live action', 'Un dibujo animado de un zorro cruza una ciudad real, con gente real', 'Um desenho animado de uma raposa anda por uma cidade real, com gente real', 'Un dessin animé de renard traverse une vraie ville, avec de vraies personnes', 'Ein Zeichentrick-Fuchs läuft durch eine echte Stadt mit echten Menschen', 'A real dancer performs next to a 3D animated robot', 'An animated ghost follows a real detective through a real city']
const CARTAO = { photoreal: 'photoreal', noir: 'photoreal', animated3d: 'animated3d', illustration: 'animated3d', anime: 'anime' }
/** As linhas da rota que decidem o estilo: se alguém mudar a chamada lá, esta prova tem de mudar junto. */
const NA_ROTA = /const styleAnchor = deriveStyleAnchor\(\s*textoDoLook\(prompt, body\.original_idea, typeof pedidoTodo2512 === 'undefined' \? null : pedidoTodo2512\),/u
function iguais(source) {
  const L = createOfflineLoader({ source }), S = L('@/' + CENA), TELA = L('@/lib/cinematic/filmLook2511'), ROTA = L('@/lib/cinematic/elencoTrava'), PEQUENO = L('@/lib/cinematic/textoDoLook2712')
  assert.ok(NA_ROTA.test(lf('app/api/generate-video-cinematic/route.ts')), 'a rota decide por deriveStyleAnchor(textoDoLook(…))'); assert.equal(ROTA.textoDoLook, PEQUENO.textoDoLook, 'é a mesma função, não uma cópia')
  let comparadas = 0
  const todas = [...Object.entries(DA_LEGENDA).flatMap(([l, fs]) => fs.flatMap((f) => [`${BASE[l]}, ${f}.`, f])), ...EM_FICHA, ...Object.values(DESENHO).flat(), ...NA_DUVIDA, ...MISTURA, 'A watercolor storybook fox finds a lantern', 'Black and white story of a lonely sailor', 'An illustrated fairy tale about a brave mouse', 'A lighthouse keeper on a cold night', '', 'x'.repeat(700) + '. Style: 3D animated film.']
  for (const t of todas) {
    // a ideia na caixa: o servidor recebe os 600 primeiros caracteres e, quando ela passa disso, o pedido inteiro
    const daIdeia = S.deriveStyleAnchor(ROTA.textoDoLook('A man walks home.', t.slice(0, 600), t.length > 600 ? t : null)).look, doRoteiro = S.deriveStyleAnchor(ROTA.textoDoLook(t, undefined, null)).look
    assert.equal(TELA.suggestedFilmLook(t), CARTAO[daIdeia], 'a ideia, na tela e no servidor: ' + t); assert.equal(TELA.suggestedFilmLook(t, { comoEsta: true }), CARTAO[doRoteiro], 'o roteiro colado, na tela e no servidor: ' + t); comparadas += 2
  }
  const marcado = 'HOOK: [Pexels: animated fox running] The fox leaves home. PAYOFF: [Pexels: fox at the river] It finds the river.'
  assert.equal(TELA.suggestedFilmLook(marcado), 'animated3d', 'roteiro com marcadores é roteiro, mesmo sem escolher "as is"'); assert.equal(TELA.suggestedFilmLook('An animated fox walks through the snow'), 'photoreal', 'solto na ideia, o servidor não lê como pedido'); assert.equal(TELA.suggestedFilmLook('An animated fox walks through the snow', { comoEsta: true }), 'animated3d')
  // o traço 2D dos 15 s no Standard sai de outra linha da rota (lineArtBrief15)
  const traco = 'A cat learns to paint a mountain. 2D line animation.'; assert.ok(S.lineArtBrief15('A cat paints.', traco, false)); assert.deepEqual([TELA.suggestedFilmLook(traco, { traco15: true }), TELA.suggestedFilmLook(traco)], ['animated3d', 'photoreal'])
  // romance entre adultos sai realista na rota, peça o que pedir
  assert.deepEqual({ ...TELA.leituraDoEstilo2712('An anime romance between two adults on their first date.') }, { pede: 'anime', vai: 'photoreal' })
  return comparadas
}
function tela(fontes = {}) {
  for (const caixaNova of [true, false]) {
    const abre = (ideia, entry) => { const t = comSessaoDoEditor(aba(fontes)); t.mount(React.createElement(t.m('components/create/StudioNaMoldura').default, { filmes: [], campanha: 'studio_simple', motor: 'seedance', ideiaInicial: ideia, showFilmStyle: true, caixaNova, ...(entry ? { entry } : {}) })); return t }
    const botao = (n) => (p, tag) => tag === 'button' && p.children === n, acesos = (t) => NOMES.filter((n) => t.all(botao(n)).some((b) => b.props['aria-pressed'] === true))
    const envia = (t) => { const n = t.log.pushes.length; t.click((p, tag) => tag === 'button' && /^studio-(simple|moldura)-generate$/.test(p['data-testid'] ?? ''), 'Generate'); assert.equal(t.log.pushes.length, n + 1); return pedidoLocal(t, n).query.get('look') }
    const evento = (t) => JSON.parse(JSON.stringify(t.log.events.filter(([n]) => n === 'studio_film_style_submitted').map(([, p]) => p)))[0]
    for (const [texto, aceso] of [['', 'Realistic'], ['A baker finds a note at dawn', 'Realistic'], ['A real chef cooks, with animated subtitles', 'Realistic'], ['Black and white story of a lonely sailor', 'Realistic'], ['A 3D cartoon about a fox', 'Cartoon'], ['Dibujos animados de un zorro con subtítulos animados', 'Cartoon'], [MISTURA[0], 'Cartoon'], ['An anime samurai in the rain', 'Anime']]) {
      const t = abre(texto); assert.deepEqual(NOMES.map((n) => t.all(botao(n)).length), [1, 1, 1], 'as três opções aparecem'); assert.deepEqual(acesos(t), [aceso], 'aceso sem toque: ' + texto)
      if (!texto) continue
      assert.equal(envia(t), null, 'sem toque nada vai no pedido: ' + texto); assert.deepEqual([evento(t).initial_look, evento(t).chosen_look], [VAI[aceso], null], 'o evento diz o que a tela mostrou')
      for (const n of NOMES) { const e = abre(texto); e.click(botao(n), n); assert.deepEqual(acesos(e), [n], 'vale o toque'); assert.equal(envia(e), VAI[n], 'e é ele que vai, mesmo no que já estava aceso: ' + texto); assert.equal(evento(e).chosen_look, VAI[n]) }
    }
    // o que se escreve muda a luz; o toque não volta atrás
    const e = abre('A baker finds a note at dawn'), campo = (p, tag) => tag === 'textarea' && (p['aria-label'] === 'Your idea' || p.id === 'sm-idea' || p.id === 'cx-ideia'); e.type(campo, 'A 3D cartoon about a baker', 'ideia'); assert.deepEqual(acesos(e), ['Cartoon'], 'a luz passa sozinha'); e.click(botao('Realistic'), 'Realistic'); e.type(campo, 'An anime baker, anime style', 'ideia'); assert.deepEqual(acesos(e), ['Realistic'], 'o toque fica')
    // os avisos seguem o que o texto pede
    const aviso = (t, re) => t.all((p) => p.role === 'status' && re.test(String(p.children))).length, romance = abre('An anime romance between two adults on their first date.')
    assert.deepEqual([acesos(romance), aviso(romance, /^Romance films use Realistic\.$/)], [['Realistic'], 1], 'o romance acende o que vai sair e diz por quê'); assert.equal(aviso(abre('A 2D cartoon about a fox'), /Cartoon uses 3D/), 1, 'o aviso do 2D'); assert.equal(aviso(abre('A baker finds a note at dawn'), /Romance films|Cartoon uses 3D|asks for live action/), 0)
  }
}
/** O navegador não ganha o arquivo grande do servidor por causa disto. */
function leve() {
  const vistos = new Set(), acha = (de, alvo) => { const b = alvo.startsWith('@/') ? alvo.slice(2) : alvo.startsWith('.') ? path.posix.join(path.posix.dirname(de), alvo) : null; return b && [b, b + '.ts', b + '.tsx', b + '/index.ts', b + '/index.tsx'].find((f) => /\.tsx?$/.test(f) && existsSync(f)) }
  const anda = (f) => { if (!f || vistos.has(f)) return; vistos.add(f); for (const m of lf(f).matchAll(/^(?:import|export)\s+(?!type\b)(?:[^'"\n;]|\n(?!import|export))*?from\s+['"]([^'"]+)['"]/gm)) anda(acha(f, m[1])) }
  anda(SIMPLES); assert.ok(vistos.has('lib/cinematic/textoDoLook2712.ts') && vistos.size > 40); for (const f of ['lib/cinematic/elencoTrava.ts', 'lib/cinematic/folhaDePersonagem.ts', 'lib/internalAccounts.ts']) assert.ok(!vistos.has(f), 'fora do navegador: ' + f)
}

frases(); await montagem(); await pelaRota(); const COMPARADAS = iguais(); tela(); leve()
if (process.env.SO_A_SUITE) process.exit(0)
const vivos = []
const usa = (m) => (r, t) => m[r.replace(/\\/g, '/')] ?? t.replace(/\r\n/g, '\n')
const DAS_FRASES = [
  troca(CENA, 'semListaNegada2412(semAnimadoDeLegenda2712(src), ', 'semListaNegada2412(src, '),
  troca(EST, "ANIMADO_DE_LEGENDA_2712: ModoAnimadoDeLegenda2712 = 'public'", "ANIMADO_DE_LEGENDA_2712: ModoAnimadoDeLegenda2712 = 'off'"),
  troca(EST, 're(`${ESTILO_ANTES}animated', 're(`animated'),
  troca(EST, '${TEXTO})${FIM}${CAMPO}|(?!titles?${FIM})', '${TEXTO})${FIM}|(?!titles?${FIM})'),
  troca(EST, '(?:${E}(?:and${E})?${JEITO}){0,4}', ''),
  troca(EST, '(?:of|for|de|von|f[üu]r|pour|para)${E}${TEXTO}|${DE}', '${DE}'),
  troca(EST, '(?:of|for|de|von|f[üu]r|pour|para)${E}${TEXTO}|', '${DE}${E}${ARTIGO}?${TEXTO}|'),
  troca(EST, "'(?!\\\\p{L})'\n", "''\n"),
  troca(EST, '(?:stor(?:y|ies)|tales?|', '(?:tales?|'),
  troca(EST, 'messages?|chats?|', 'chats?|'),
  troca(EST, '(?:this|these|my|our|', '(?:these|our|'),
  troca(EST, '[ \\\\t]*(?:${DA_LEGENDA}${FIM}(?:${SEPARA}${DA_LEGENDA}${FIM}){0,7}${SEPARA})?(?:animated', '[^.:;!?\\\\n*•|]{0,60}?(?<!\\\\p{L})(?:animated'), troca(EST, '|karaoke|readable|english|spanish|', '|karaoke|readable|english|spanish|make|the|whole|film|style|3d|'),
  troca(EST, 'return logo && !ACOMPANHA_2712.test(', 'return false && !ACOMPANHA_2712.test('),
  troca(EST, 'return logo && !ACOMPANHA_2712.test(', 'return logo && ACOMPANHA_2712.test('),
  troca(EST, "const E = '[ \\\\t]+'", "const E = '\\\\s+'"),
  troca(EST, '{0,3}(?:animated|animiert)${ACABA}`)', '{0,3}(?:animated|animiert)`)'),
]
for (const [i, m] of DAS_FRASES.entries()) { let caiu = false; try { frases(usa(m)) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push('frase ' + i) }
{ let caiu = false; try { await montagem(troca(EST, "const CAMPO = '(?![ \\\\t]*:)'", 'const CAMPO = `(?![ \\\\t]*:)`')[EST]) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push('montagem') }
{ let caiu = false; try { await pelaRota(usa(DAS_FRASES[0])) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push('rota') }
const LOOK = 'lib/cinematic/filmLook2511.ts', DO_LOOK = 'lib/cinematic/textoDoLook2712.ts'
const DA_IGUALDADE = [
  troca(LOOK, "textoDoLook('', text, text)", 'text'), // a leitura antiga: a ideia inteira pela régua do roteiro
  troca(LOOK, 'modo.comoEsta === true || parseUserScript(text).hasMarkers', 'parseUserScript(text).hasMarkers'), troca(LOOK, 'modo.comoEsta === true || parseUserScript(text).hasMarkers', 'modo.comoEsta === true'),
  troca(LOOK, "illustration: 'animated3d'", "illustration: 'photoreal'"), troca(LOOK, "if (modo.traco15 && lineArtBrief15(text, text, true)) return 'illustration'", ''), troca(LOOK, "decidirRomanceAdulto(text).ativo ? 'photoreal' : pede", "false ? 'photoreal' : pede"),
]
for (const [i, m] of DA_IGUALDADE.entries()) { let caiu = false; try { iguais(usa(m)) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push('igualdade ' + i) }
const DA_TELA = [
  troca(SIMPLES, 'const look = selectedLook ?? lido?.vai ?? null', 'const look = lido?.vai ?? null'),
  troca(SIMPLES, 'const look = selectedLook ?? lido?.vai ?? null', 'const look = selectedLook ?? lido?.pede ?? null'),
  troca(SIMPLES, 'asks={selectedLook ?? lido?.pede}', 'asks={look}'),
  troca(SIMPLES, '...(selectedLook ? { look: selectedLook } : {}), ...(filmVoiceEnabled()', '...(look ? { look } : {}), ...(filmVoiceEnabled()'),
  troca(PICK, 'onClick={() => onSelect(option.look)}', 'onClick={() => { if (look !== option.look) onSelect(option.look) }}'),
]
for (const [i, m] of DA_TELA.entries()) { let caiu = false; try { tela(m) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push('tela ' + i) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: estilo trocado (${Object.values(DA_LEGENDA).flat().length + EM_FICHA.length} frases de legenda, ${Object.values(DESENHO).flat().length} pedidos de desenho, ${NA_DUVIDA.length} dúvidas, ${COMPARADAS} comparações da tela com o servidor, ${DAS_FRASES.length + DA_IGUALDADE.length + DA_TELA.length + 2} contraprovas reprovadas)`)
