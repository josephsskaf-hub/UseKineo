// node scripts/test-cartoon-elenco-1212.mjs
// Offline. Exercise the real writer prompt, local validation, credit quote and cinematic
// request builders. No model, HTTP handler, payment, account or provider is invoked.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const { loader, read } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const file = 'lib/kidsCartoon/kidsCartoon.ts'
const load = loader()
const K = load(file)
const doors = load('lib/cinematic/cartoonDuasPortas0612.ts')
const { creditCostForDuration } = load('lib/credits/engineCost.ts')
const legacy = ['leo', 'mia', 'dino', 'pip', 'bibi', 'ollie', 'preta', 'guilhermina', 'amora']
const leads = [
  ['lumi', 'Lumi', 'animal', 'fox', 'galeria/raposa-lanterna'],
  ['fynn', 'Fynn', 'criatura', 'dragon', 'galeria/dragaozinho'],
  ['nori', 'Nori', 'animal', 'wolf', 'home-card-novo-werewolf_pup'],
  ['tico', 'Tico', 'criatura', 'snowman', 'galeria/boneco-de-neve'],
  ['pipa', 'Pipa', 'criatura', 'pumpkin', 'home-card-novo-pumpkin'],
]
const originals = ['zuri','kiko','nina','orbit','yara','miso','bento','lila','theo','nimbo','otto','tilly']
const ids = [...legacy, ...leads.map(([id]) => id), ...originals]
assert.deepEqual(K.cartoonCharacters(false).map(c => c.id), ids)
assert.deepEqual(K.cartoonCharacters(true).map(c => c.id), [...ids, 'cora'])
assert.equal(K.kidsCharacter('cora', true)?.portrait, '/api/kids-cartoon/cora-portrait')
assert.deepEqual(K.KIDS_CARTOON_DURATIONS, [15, 30, 35, 45, 60])
assert.ok(K.kidsCartoonOn(K.KIDS_CARTOON_LIVE, false))

// Extract the exported price function and its real import only. The editor itself
// also imports browser-only code, which is unnecessary for a quote.
const tpl = 'components/kidsCartoon/KidsCartoonTemplate.tsx'
const ast = ts.createSourceFile(tpl, read(tpl), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
const quote = ast.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === 'kidsCartoonCost')
const prices = ast.statements.find(s => ts.isImportDeclaration(s) && s.moduleSpecifier.text === '@/lib/credits/engineCost')
assert.ok(quote && prices, 'Expected the editor cost function and canonical rate import')
const { kidsCartoonCost } = loader({}, { [tpl]: prices.getText(ast) + '\n' + quote.getText(ast) })(tpl)
const repo = fileURLToPath(new URL('../', import.meta.url))
function asset(relative) {
  const local = new URL('../' + relative, import.meta.url)
  if (existsSync(local)) return assert.ok(statSync(local).size > 0, relative)
  // Sparse worktrees omit public/. Check the actual blob instead of skipping.
  const size = execFileSync('git', ['cat-file', '-s', 'HEAD:' + relative], { cwd: repo, encoding: 'utf8' })
  assert.ok(Number(size.trim()) > 0, relative)
}

const samples = {
  en: 'helps a friend find a lost lantern in the garden. Together they take it home.',
  pt: 'ajuda uma amiga a encontrar uma lanterna perdida no jardim. As duas voltam para casa.',
  es: 'ayuda a un amigo a encontrar un farol perdido en el jardín. Juntos vuelven a casa.',
}
const renderCheck = (k, payload, founder = false) => k.desenhoInfantilDoPedido({
  raw: payload.kids_cartoon, engine: payload.engine, duration: payload.duration,
  aberto: k.kidsCartoonOn(k.KIDS_CARTOON_LIVE, false), texto: payload.prompt, coraAllowed: founder,
})
function checkGuest(k, character) {
  const body = { character, language: 'en', idea: samples.en, duration: 15 }
  assert.equal(k.validateKidsCartoonRequest(body, false).ok, false, 'writer allowed private or unknown character')
  assert.equal(renderCheck(k, { kids_cartoon: character, engine: k.KIDS_CARTOON_ENGINE, duration: 15, prompt: samples.en }).ativo, false)
}
checkGuest(K, 'cora')
checkGuest(K, 'unlisted')
assert.equal(K.validateKidsCartoonRequest({ character: 'cora', language: 'en', idea: samples.en, duration: 15 }, true).ok, true)
assert.equal(renderCheck(K, { kids_cartoon: 'cora', duration: 15, engine: K.KIDS_CARTOON_ENGINE, prompt: samples.en }, true).ativo, true)

let count = 0
for (const [character, name, type, species, key] of leads) {
  const c = K.kidsCharacter(character)
  assert.equal(c.name, name)
  assert.ok(c.sheet.startsWith(name + ', ') && c.sheet.includes(species))
  assert.equal(c.portrait, '/posters/' + key + '.webp')
  asset('public' + c.portrait)
  asset('public/previews/' + key + '.mp4')
  assert.equal(K.KIDS_CHARACTER_TIPO[character].tipo, type)
  assert.equal(doors.CARTOON_TIPO_POR_ID_0612[character], type)
  assert.ok(doors.CARTOON_NOMES_ELENCO_CASA_0612.includes(name))
  assert.ok(Object.hasOwn(doors.CARTOON_FICHAS_PRONTAS_0612, character))
  for (const [language, idea] of Object.entries(samples)) for (const duration of K.KIDS_CARTOON_DURATIONS) {
    assert.ok(c.kind[language]?.trim())
    const validated = K.validateKidsCartoonRequest({ character, language, duration, idea })
    assert.ok(validated.ok)
    const request = validated.value
    const script = name + ' ' + idea
    const words = K.kidsWordCount(script)
    const band = { minWords: words - 1, maxWords: words + 1 }
    const prompt = K.kidsStoryWriterPrompt({ request, ...band })
    assert.ok(prompt.system.includes(c.sheet) && prompt.system.includes(K.KIDS_CARTOON_LANGUAGE_NAMES[language]))
    assert.ok(prompt.user.includes(script))
    assert.equal(K.kidsStoryCheck(script, { character, ...band }).ok, true)
    assert.equal(K.kidsStoryCheck('Leo ' + idea, { character, ...band }).reason, 'no_character')
    const cost = kidsCartoonCost(duration)
    assert.ok(Number.isFinite(cost) && cost > 0)
    assert.equal(cost, creditCostForDuration('cinematic_ai', true, duration))
    for (const balance of [cost, cost - 1]) {
      assert.equal(K.kidsCostLine(language, { seconds: duration, cost, balance }).enough, balance === cost)
    }
    const payload = K.kidsCinematicPayload({ generationId: 'offline', request, script })
    assert.equal(payload.kids_cartoon, character)
    assert.equal(payload.prompt, script)
    assert.equal(payload.engine, K.KIDS_CARTOON_ENGINE)
    assert.equal(payload.duration, duration)
    assert.equal(payload.language, language)
    const admitted = renderCheck(K, payload)
    assert.equal(admitted.ativo, true)
    assert.equal(admitted.ficha, c.sheet)
    assert.equal(K.elencoDoDesenho(admitted.personagem, [])[0].canonica, c.sheet)
    const shot = K.travarDesenhoInfantil('The hero walks home.', { personagem: admitted.personagem, ancora: null })
    assert.ok(shot.includes(c.sheet))
    assert.equal(renderCheck(K, { ...payload, engine: 'unlisted' }).ativo, false)
    assert.equal(renderCheck(K, { ...payload, duration: 999 }).ativo, false)
    const claim = K.kidsClaimField({ character, captions: false })
    assert.deepEqual(K.desenhoDoClaim({ kids_cartoon: claim }), { character, captions: false })
    count++
  }
}
const source = read(file)
const exposed = source.replace("raw === 'cora' ? coraAllowed :", "raw === 'cora' ? true :")
assert.notEqual(exposed, source, 'Missing Cora eligibility check')
const mutant = loader({}, { [file]: exposed })(file)
assert.throws(() => checkGuest(mutant, 'cora'), /writer allowed private or unknown character/)
const swapped = source.replace(/kids_cartoon: i\.request\.character,/g, "kids_cartoon: 'leo',")
assert.notEqual(swapped, source, 'Missing render identity')
const substituted = loader({}, { [file]: swapped })(file)
const witness = { generationId: 'offline', script: 'Lumi ' + samples.en, request: { character: 'lumi', duration: 15, language: 'en' } }
const checkIdentity = k => assert.equal(k.kidsCinematicPayload(witness).kids_cartoon, witness.request.character, 'render changed the lead')
checkIdentity(K)
assert.throws(() => checkIdentity(substituted), /render changed the lead/)
console.log('PASS cartoon-elenco-1212 · 26 public characters, Cora reserved · ' + count + ' writer/quote/payload/claim cases · 2/2 mutants')
