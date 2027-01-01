// ASPAS-DA-FICHA-2612 — a foto de referência nasce da descrição que o cliente escreveu, e a coisa que age na história nasce coisa.
// 1. A limpeza que tira fala entre aspas do filme narrado apagava também `exactly as the author wrote: "pequeño zorro…"`: a folha ia ao desenhista só com o nome.
// 2. "the star, a star … facing the camera" saía uma pessoa: a folha agora diz que a coisa é o corpo inteiro.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const lf = (t) => t.replace(/\r\n/g, '\n')
const IDEIA = 'lib/cinematic/elencoDaIdeia2612.ts', FOLHA = 'lib/cinematic/folhaDePersonagem.ts'
const LOOK = { lookPhrase: 'stylized 3D animated film look' }
const ficha = (nome, tipo, nucleo, canonica) => ({ nome, tipo, nucleo, canonica, origem: 'deterministica', protagonista: true, genero: null })

function regras(source) {
  const L = createOfflineLoader(source ? { source } : undefined), I = L('@/' + IDEIA), F = L('@/' + FOLHA)
  // a descrição fica, letra por letra, no começo, no meio e no fim do texto; a fala do mesmo texto sai
  for (const d of ['"pequeño zorro llamado Nilo"', '"a tiny girl in a red coat, with one blue boot."', '"menino: olhos verdes"', '"قطة صغيرة بيضاء"']) {
    for (const [antes, depois, certoDepois] of [["; drawn in the film's own look, the same design in every scene.", null, null], [' walks on the pier and says "Come with me".', ' walks on the pier.', true], [', the same design in every scene. He turns and shouts "Run!" The door opens.', ', the same design in every scene. He turns. The door opens.', true]]) {
      const t = 'Nilo, exactly as the author wrote: ' + d + antes, certo = certoDepois ? 'Nilo, exactly as the author wrote: ' + d + depois : t
      assert.equal(I.semFalaNaCena2612(t), certo, t)
    }
  }
  const duas = 'Nilo, exactly as the author wrote: "pequeño zorro". Bia, exactly as the author wrote: "menina de tranças". She smiles, whispers "Wait!" and grabs his hand.'
  assert.equal(I.semFalaNaCena2612(duas), 'Nilo, exactly as the author wrote: "pequeño zorro". Bia, exactly as the author wrote: "menina de tranças". She smiles and grabs his hand.')
  // sem descrição nossa, a limpeza é a de sempre
  for (const [de, para] of [['She smiles, whispers "Wait!" and grabs his hand.', 'She smiles and grabs his hand.'], ['He turns and shouts, "Run!" as the wall collapses.', 'He turns as the wall collapses.'], ['The author wrote: "a letter".', 'The author wrote.']]) assert.equal(I.semFalaNaCena2612(de), para, de)

  // a coisa que age: o corpo inteiro é a coisa
  for (const n of ['star', 'moon', 'cloud', 'raindrop']) {
    const p = F.promptDaFolha(ficha('the ' + n, 'criatura', n, `the ${n}, a ${n}`), LOOK)
    assert.ok(p.includes(`the ${n} itself is the whole body, no human body, no person.`), p)
    assert.ok(p.startsWith(`Character reference sheet, exactly one character, nobody else: the ${n}, a ${n}. The character is a `), p)
  }
  assert.ok(F.promptDaFolha(ficha('Estrella', 'criatura', 'star', 'Estrella, a star'), LOOK).includes('star shape with five points'))
  // gente, bicho, criatura de corpo próprio e coisa que já tem rosto escrito: nada muda
  for (const f of [ficha('Star', 'humano', 'star', 'Star, a woman in her thirties'), ficha('Nilo', 'animal', 'fox', 'Nilo, a small fox'), ficha('Uri', 'criatura', 'dragon', 'Uri, a green dragon'), ficha('Rob', 'criatura', 'robot', 'Rob, a small robot'),
    ficha('the star', 'criatura', 'star', 'the star, an anthropomorphic star character: a star with big expressive cartoon eyes'), ficha('Lumi', 'criatura', 'star', 'Lumi, a silver star with a sleepy face')]) assert.equal(F.coisaNaFolha2612(f), '', f.canonica)
}

// a rota inteira, sem rede: o pedido que chega ao desenhista
const FALAS = ['Había una vez un pequeño zorro llamado Nilo, que vivía junto a un lago de plata.', 'Una noche, Nilo vio que la luna no salía.', '"¡Ayuda! Tengo mucho sueño", susurró la luna.', 'Nilo abrazó a la luna con mucho cuidado.', 'Nilo subió una colina muy alta con la luna.', 'De pronto, la luna comenzó a brillar.', 'Desde aquella noche, Nilo siempre miraba al cielo y sonreía.']
const VISTAS = ['Nilo plays with glowing fireflies beside a silver lake at night.', 'Nilo looks up at the dark sky above the trees.', 'the moon rests on a soft cloud, sleepy.', 'Nilo hugs the moon gently.', 'Nilo climbs a steep hill, the moon beside him.', 'the moon glows brighter in front of Nilo.', 'Nilo sits on the hill top and smiles at the sky.']
const NILO = { name: 'Nilo', role_text: null, role_en: null, kind: 'animal', species: 'zorro', species_en: 'fox', appearance_from_text: '', appearance_en: '', gender_if_stated: 'male', age_text: null, on_screen: true }
const LUA = { ...NILO, name: null, role_text: 'la luna', role_en: 'moon', kind: 'creature', species: 'luna', species_en: 'moon', gender_if_stated: null }
async function folhas(source) {
  const r = await pedirFilme({ ...(source ? { source } : {}), email: 'a@example.org', perfil: { video_credits: 400, plan: 'creator', has_paid: true, trial_status: null }, script: FALAS.join(' '), idea: 'Un cuento animado en 3D sobre un pequeño zorro llamado Nilo y la luna.',
    corpo: { duration: 30, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: 'ai', engine: 'seedance', language: 'es' },
    iaAntes: (t) => /EXACTLY \d+ items/.test(t) ? JSON.stringify({ descriptions: VISTAS }) : /return its CAST/.test(t) ? JSON.stringify({ protagonist: NILO, supporting: [LUA], places_and_orgs: [] })
      : /these 9 fields/.test(t) ? JSON.stringify({ scenes: FALAS.map((f, i) => ({ description: VISTAS[i], searchKeywords: ['fox', 'lake'], stockSearchQuery: 'fox lake', voiceover: f, caption: 'x', mood: 'tender', camera: 'medium shot', transition: 'cut', duration: 4 })) }) : null })
  return r.mundo.registro.filter((x) => x.tipo === 'rede' && x.metodo === 'POST').map((x) => { try { return (typeof x.corpo === 'string' ? JSON.parse(x.corpo) : x.corpo)?.prompt } catch { return null } }).filter((p) => typeof p === 'string' && p.startsWith('Character reference sheet'))
}
const defeitos = (ps) => {
  const zorro = ps.filter(p => /nobody else: Nilo,/.test(p)), lua = ps.filter(p => /nobody else: the moon,/.test(p))
  return [zorro.length && zorro.every(p => /nobody else: Nilo, exactly as the author wrote: "[^"]*pequeño zorro/u.test(p)) ? null : 'a descrição do zorro não chegou',
    lua.length && lua.every(p => /the moon itself is the whole body/.test(p)) ? null : 'a lua pode sair gente'].filter(Boolean)
}

regras()
const certas = await folhas()
assert.ok(certas.length >= 2, 'as duas folhas saem: ' + certas.length)
assert.deepEqual(defeitos(certas), [], certas.map((p) => p.slice(0, 200)).join('\n'))

// contraprovas: sem cada conserto, a prova reprova
const muda = (rel, de, para) => (r, x) => { const t = lf(x); if (r !== rel) return t; assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 60)); return t.replace(de, () => para) }
const M = [muda(IDEIA, 'cena = cenaInteira.replace(DESCRICAO_ENTRE_ASPAS_2612, (m) => `\\u0002${descricoes.push(m) - 1}\\u0002`)', 'cena = cenaInteira'), muda(FOLHA, '    coisaNaFolha2612(ficha, casa, lookPhrase) +\n', ''), muda(FOLHA, "  if (!casa) {\n    if (ficha.tipo !== 'criatura' || ", '  if (!casa) {\n    if ('), muda(FOLHA, "|| /anthropomorphic|(?<![\\p{L}])face(?![\\p{L}])/iu.test(ficha.canonica)", '')]
const vivos = []
for (const [i, m] of M.entries()) { let caiu = false; try { regras(m) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
assert.deepEqual(defeitos(await folhas(M[0])), ['a descrição do zorro não chegou'], 'na rota, sem o conserto, a descrição some')
console.log(`ok: aspas da ficha (${certas.length} folhas na rota, ${M.length + 1} contraprovas reprovadas)`)
