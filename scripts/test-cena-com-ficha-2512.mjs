// KINEO-CENA-COM-FICHA-2512 — no filme grátis com personagem, a cena de uma parte só nasce da descrição forte, que já era pedida e jogada fora. Offline, história inventada.
// Executa o módulo real; cada contraprova troca uma linha e tem de reprovar.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/cenaComFicha2512.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const aplica = (troca, r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 70))
  return t.replace(troca[1], () => troca[2])
}
const FALAS = ["Tobi's radio crackles: the harbor is closed.", 'Lena reads the note and hides it.', 'At dawn the two of them open the gate.']
const SECOES = FALAS.map((voiceover, i) => ({ voiceover, pexelsQuery: ['old radio', 'paper note', 'harbor gate'][i] }))
const FRACAS = ['Close-up of an old radio on a wooden table.', 'Macro of a folded paper note on a desk.', 'Wide shot of a harbor gate at dawn.']
const FORTES = ['Tobi leans over the crackling radio in a harbor shed, eyes wide.', 'Lena reads a folded note under a lamp and slips it into her sleeve.', 'Tobi and Lena push the harbor gate open together at dawn.']
const iguais = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b)
async function prova(troca) {
  const M = createOfflineLoader({ source: (r, t) => aplica(troca, r, t), globals: { setTimeout, clearTimeout } })(MOD)
  const roda = (o = {}) => M.cenasComDescricaoForte2512({ fortes: Promise.resolve(FORTES), secoes: SECOES, falas: FALAS, atuais: FRACAS, recusa: (t) => /can't assist/i.test(t), esperaMs: 40, ...o })
  iguais(await roda(), { descricoes: FORTES, trocadas: [0, 1, 2] })
  // cena que juntou duas partes fica como estava; a de uma parte leva a sua, e não a da posição
  iguais(await roda({ falas: [`${FALAS[0]} ${FALAS[1]}`, FALAS[2]], atuais: FRACAS.slice(0, 2) }), { descricoes: [FRACAS[0], FORTES[2]], trocadas: [1] })
  // sem prova de que a fala é a da parte, nada muda
  iguais((await roda({ falas: [FALAS[1], FALAS[0], FALAS[2]] })).trocadas, [])
  // vazia, curta ou recusada: só aquela cena fica como estava
  iguais((await roda({ fortes: Promise.resolve([null, 'Lena.', FORTES[2]]) })).descricoes, [FRACAS[0], FRACAS[1], FORTES[2]])
  iguais((await roda({ fortes: Promise.resolve(["I'm sorry, I can't assist with that.", FORTES[1], FORTES[2]]) })).trocadas, [1, 2])
  // contagem errada, erro, sem pedido forte e demora: as cenas de antes
  iguais((await roda({ fortes: Promise.resolve(FORTES.slice(0, 2)) })).trocadas, [])
  iguais((await roda({ fortes: Promise.reject(new Error('rede')) })).descricoes, FRACAS)
  iguais((await roda({ fortes: null })).trocadas, [])
  const t0 = Date.now(); iguais((await roda({ fortes: new Promise(() => {}) })).descricoes, FRACAS); assert.ok(Date.now() - t0 < 2000)
  // só no filme com personagem do pedido
  const f = { fichas: 1, historia: true, herdada: false, estrela: false, desenhoDaCasa: false }
  assert.equal(M.cenaComFichaVale2512(f), true); assert.equal(M.cenaComFichaVale2512(f, 'off'), false)
  for (const o of [{ fichas: 0 }, { historia: false }, { herdada: true }, { estrela: true }, { desenhoDaCasa: true }]) assert.equal(M.cenaComFichaVale2512({ ...f, ...o }), false, JSON.stringify(o))
  // a rota: antes da revisão fala x imagem, da imagem-chave e do elenco das cenas, e a marca vai ao registro do filme
  const rota = aplica(troca, ROTA, fs.readFileSync(new URL('../' + ROTA, import.meta.url), 'utf8'))
  const pos = (x) => { const i = rota.indexOf(x); assert.ok(i > 0, x); return i }
  const uso = pos('await cenasComDescricaoForte2512({ fortes: descricoesDasSecoesK4')
  assert.ok(pos('const descricoesDasSecoesK4: Promise') < uso && uso < pos('await alignShotsToSpeech({') && uso < pos('const visuaisDoPlano15 = '))
  assert.ok(pos('aiPrompt: fortes2512.descricoes[i] as string') > uso)
  pos('rastro1911.versao = `${rastro1911.versao}+${CENA_COM_FICHA_2512_VERSAO}`')
}
await prova()
const contra = [
  [MOD, "ModoCenaComFicha2512 = 'public'", "ModoCenaComFicha2512 = 'off'"],
  [MOD, 'grupos[i].length === 1 ? String(fortes[grupos[i][0]]', 'grupos[i].length >= 1 ? String(fortes[grupos[i][0]]'],
  [MOD, 'String(fortes[grupos[i][0]] ??', 'String(fortes[i] ??'],
  [MOD, 'forte.length < 12 || ', ''],
  [MOD, ' || a.recusa(forte)', ''],
  [MOD, ' || fortes.length !== a.secoes.length', ''],
  [MOD, '} catch { return hoje }', '} catch (e) { throw e }'],
  [MOD, '&& !f.herdada', ''],
  [MOD, 'f.fichas > 0 && ', ''],
  [ROTA, '{ ...s, aiPrompt: fortes2512.descricoes[i] as string }', 's'],
]
for (const c of contra) { let passou = true; try { await prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80)) }
console.log(`ok: cena com ficha (${contra.length}/${contra.length} contraprovas reprovadas)`)
