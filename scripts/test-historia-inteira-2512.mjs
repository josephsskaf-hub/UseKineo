// KINEO-HISTORIA-INTEIRA-2512 — o escritor recusou e o resgate vai mandar "só a história": se a limpeza levou a maior parte do texto, vai o texto inteiro. Offline, histórias inventadas.
// Executa os módulos reais; cada contraprova troca uma linha e tem de reprovar.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/storyFromDirectives.ts'
const aplica = (troca, r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 70))
  return t.replace(troca[1], () => troca[2])
}
const ORDEM = 'Condense this whole story into a 15-second film of at most 56 spoken words — keep its beginning, its key facts and its ending; never cut it off midway:'
const FAROL_BG = '# ФАРЪТ НА БАБА РАДА Направи филм от 15 секунди, вертикален формат 9:16, качество 4K. СЦЕНА 1: Старият фар стои тъмен над морето. СЦЕНА 2: Баба Рада качва стъпалата с фенер в ръка. СЦЕНА 3: Лампата светва и една лодка намира пристана. РАЗКАЗВАЧ: В бурната нощ фарът угасна, но Рада не заспа, качи се сама и върна светлината.'
const FAROL_EN = 'Vertical 9:16, 4K, cinematic. The lighthouse went dark on the worst night of the year, so old Rada climbed the stairs alone with a lantern and brought the light back, and one small boat found the harbor.'
async function prova(troca) {
  const carrega = createOfflineLoader({ source: (r, t) => aplica(troca, r, t) })
  const H = carrega(MOD), R = carrega('lib/growth/motor15s.ts')
  const resgate = (topic) => R.resgateDaRecusa(H.decidirNovaTentativaDoRoteiro(topic), topic)
  // o caso: história longa numa linha só, dentro da nossa ordem, com "9:16" no meio — em duas línguas
  for (const historia of [FAROL_BG, FAROL_EN]) {
    const topic = ORDEM + '\n[' + historia + ']', r = resgate(topic)
    assert.equal(r.tentar, true)
    assert.equal(r.story.includes(historia), true, 'a história inteira tem de ir ao escritor')
    assert.equal(r.modo, 'reframe')
  }
  // embrulhado, mas com linhas de verdade: a história limpa segue sozinha, sem a nossa ordem dentro dela
  const linhas = resgate(ORDEM + '\n[Style: cinematic, moody light\nOld Rada climbs the lighthouse stairs alone with a lantern.\nShe brings the light back and one small boat finds the harbor.]')
  assert.equal(linhas.modo, 'story_only'); assert.equal(/lantern/.test(linhas.story) && !/Condense|moody/.test(linhas.story), true)
  // o embrulho que o site escreve HOJE, pelas duas funções que o escrevem: se o texto da ordem mudar, este teste cai
  const longa = Array.from({ length: 6 }, (_, i) => FAROL_EN.replace('Rada', ['Rada', 'Mila', 'Ivo', 'Tara', 'Nino', 'Vera'][i])).join(' ')
  const doServidor = carrega('lib/meta95/ideiaNoEscritor.ts').temaParaOEscritor({ ideia: longa, seconds: 15, engine: 'seedance', language: 'en' })
  assert.equal(doServidor.condensada, true, 'a história longa tem de sair embrulhada')
  for (const topic of [doServidor.tema, carrega('lib/escritorCondensa.ts').temaCondensado({ topic: FAROL_EN, seconds: 15, engine: 'seedance', language: 'en' })]) {
    assert.match(topic, /^Condense this whole story/)
    const r = resgate(topic); assert.equal(r.modo, 'reframe'); assert.match(r.story, /lantern[\s\S]*harbor/)
  }
  // texto de sempre: as linhas de produção saem e a história vai sozinha
  const comum = 'Create a video, 9:16, 15 seconds\nStyle: cinematic, moody light\nOld Rada climbs the lighthouse stairs alone with a lantern.\nShe brings the light back and one small boat finds the harbor.'
  const c = resgate(comum)
  assert.equal(c.modo, 'story_only')
  assert.equal(/lantern/.test(c.story) && /harbor/.test(c.story) && !/9:16|moody/.test(c.story), true)
  // sobra pequena, mas ainda a história: segue como antes (a menor sobra que já deu certo foi 0,37)
  const meio = 'Create a video 9:16 in the style of an old storybook with warm light and slow camera and soft music\n' + 'Old Rada climbs the stairs with a lantern and brings the light back'
  assert.equal(resgate(meio).modo, 'story_only')
  // só ordem, sem história nenhuma: o texto inteiro, nunca uma linha solta
  const solta = 'Create a video 9:16 about the lighthouse keeper who saved a small boat during the worst storm of the year while the whole village slept through the night and nobody ever knew what happened\nplease use one deep calm voice'
  const s = resgate(solta)
  assert.equal(s.modo, 'reframe'); assert.equal(s.story, solta)
  // sem diretiva: como sempre
  assert.equal(resgate('Old Rada climbs the stairs with a lantern.').modo, 'reframe')
  assert.equal(resgate('   ').tentar, false)
}
await prova()
const contra = [
  [MOD, "h.words < contarPalavras(String(daPessoa ?? '')) * HISTORIA_MIN_PARTE_2512", 'false'],
  [MOD, "?.[1] ?? texto", "?.[9] ?? texto"],
  [MOD, 'HISTORIA_MIN_PARTE_2512 = 0.3', 'HISTORIA_MIN_PARTE_2512 = 0.05'],
  [MOD, 'HISTORIA_MIN_PARTE_2512 = 0.3', 'HISTORIA_MIN_PARTE_2512 = 0.6'],
]
for (const c of contra) { let passou = true; try { await prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[2].slice(0, 80)) }
console.log(`ok: história inteira (${contra.length}/${contra.length} contraprovas reprovadas)`)
