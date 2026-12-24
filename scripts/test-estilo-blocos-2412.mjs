// KINEO-ESTILO-BLOCOS-2412 — guardião offline: personagem de blocos é estilo do filme, e a negação em lista também nega. Módulos reais, zero rede.
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const prova = (nome, cond, extra = '') => { if (cond) ok++; else { falhas.push(nome); console.log('  FALHA ' + nome + (extra ? ' · ' + extra : '')) } }
const EST = 'lib/cinematic/estiloBlocos2412.ts'
const desliga = (rel, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (rel !== EST) return t
  const n = t.replace("ESTILO_BLOCOS_2412: ModoEstiloBlocos2412 = 'public'", "ESTILO_BLOCOS_2412: ModoEstiloBlocos2412 = 'off'")
  if (n === t) throw new Error('chave não encontrada')
  return n
}
const novo = createOfflineLoader({})
const antes = createOfflineLoader({ source: desliga })
const N = novo('lib/cinematic/sceneStyle.ts')
const A = antes('lib/cinematic/sceneStyle.ts')
const { textoDoLook } = novo('lib/cinematic/elencoTrava.ts')
const M = novo(EST)

const BLOCOS = ['A Roblox character walks through an empty city.', 'Two Roblox heroes unite against a monster.', 'A Roblox noob runs through the forest.', '[Pexels: blocky town square] In this town nobody can lie.', 'A blocky hero is trapped behind a wall.', 'Minecraft villagers defend the gate.', '[Pexels: bloque personajes en parque] Leo encuentra una llave.', 'personajes de bloques en un parque', 'Personagens de blocos numa cidade', 'Uma história no estilo Roblox', 'A Roblox-style short about friendship']
for (const t of BLOCOS) {
  const a = N.deriveStyleAnchor(t)
  prova('blocos: ' + t, a.look === 'animated3d' && a.lookPhrase === M.LOOK_BLOCOS_2412, a.look + ' | ' + a.lookPhrase)
}
prova('antes, o mesmo personagem nascia fotorreal', A.deriveStyleAnchor(BLOCOS[0]).look === 'photoreal' && A.deriveStyleAnchor(BLOCOS[3]).look === 'photoreal')
const escuro = N.deriveStyleAnchor('A Roblox noob enters a haunted place. Horror animation.')
prova('blocos no terror: blocos com luz baixa', escuro.lookPhrase === M.LOOK_BLOCOS_ESCURO_2412 && /suspenseful, moody/.test(escuro.suffix))
prova('a ideia de origem também conta', N.deriveStyleAnchor(textoDoLook('Sam finds a key.', 'A blocky avatar finds a key')).lookPhrase === M.LOOK_BLOCOS_2412)
prova('a pessoa que escolheu realista na tela manda', N.deriveStyleAnchor(BLOCOS[0], undefined, 'photoreal').look === 'photoreal')
prova('a pessoa que escolheu 3D recebe os blocos', N.deriveStyleAnchor(BLOCOS[0], undefined, 'animated3d').lookPhrase === M.LOOK_BLOCOS_2412)
for (const f of [M.LOOK_BLOCOS_2412, M.LOOK_BLOCOS_ESCURO_2412]) prova('a frase cabe no despacho (24 palavras, 160 letras)', f.length <= 160 && f.split(/\s+/).length <= 24 && !/[()]/.test(f))

// só fala do jogo, ou "blocky" de outra coisa: igual a antes
const IGUAIS = ['Nyla logs out of Roblox. A notification says she is still online.', 'My son was playing Roblox at school.', 'He has blocky shoulders and a grey coat.', 'A sign in blocky handwriting.', 'The boy builds a Lego house on the rug.', 'A Lego figure falls off the desk.', 'A lion walks at dawn.', 'A Pixar cartoon about a cat.', 'Realistic footage, not cartoon animations.', 'no cartoon, no anime. Photorealistic.', 'not photorealistic, cartoon or anime style', 'No text, 3D animated film.', 'Not scary, a cartoon for kids or toddlers.', 'She never lies, steals or cheats.', 'An anime girl and a robot.']
for (const t of IGUAIS) prova('igual a antes: ' + t, JSON.stringify(A.deriveStyleAnchor(t)) === JSON.stringify(N.deriveStyleAnchor(t)), N.deriveStyleAnchor(t).look)

const LISTAS = ['A serious thriller, NOT an AI slideshow, cartoon or animated illustration.', 'Real people only, no stickers, drawings or 3D animation.', 'Sem texto, desenho animado ou animação.', 'Película real, sin texto, dibujos animados o animación.']
for (const t of LISTAS) prova('lista negada: ' + t, N.deriveStyleAnchor(t).look === 'photoreal' && !N.looksLikeDrawnRequest(t), N.deriveStyleAnchor(t).look)
prova('antes, a lista negada virava desenho', A.deriveStyleAnchor(LISTAS[0]).look === 'animated3d')
prova('em português, "no estilo" pede o estilo', N.deriveStyleAnchor('Uma história no estilo anime').look === 'anime' && A.deriveStyleAnchor('Uma história no estilo anime').look === 'photoreal')
prova('blocos negados não pedem blocos', N.deriveStyleAnchor('Real actors, not Roblox characters.').look === 'photoreal')

console.log(`${falhas.length ? 'VERMELHO' : 'VERDE'} estilo-blocos-2412: ${ok} ok, ${falhas.length} falha(s)`)
process.exit(falhas.length ? 1 : 0)
