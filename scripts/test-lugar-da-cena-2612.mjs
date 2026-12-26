// KINEO-LUGAR-DA-CENA-2612 — o lugar do filme só vale para todas as cenas quando a história não passa por outro. Com uma cena na praia e outras no farol (que a lista de lugares não
// conhecia), "Place: a gray beach" ia aos planos de dentro do farol. Módulo puro, sem rede; cada defeito plantado tem de ficar vermelho.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const ARQ = 'lib/cinematic/pessoaDoPedido.ts', lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
async function suite(f = {}) {
  const { lugarDasCenas: l } = createOfflineLoader({ source: (r, t) => f[r] ?? t.replace(/\r\n/g, '\n') })('@/' + ARQ)
  const PRAIA = 'A girl kneels on a gray beach at dawn.', NADA = 'She holds the bottle to the light.'
  // um lugar só, e uma cena sem lugar: vale para todas, como antes
  assert.equal(l([PRAIA, NADA, NADA]), 'a gray beach'); assert.equal(l([PRAIA, PRAIA]), null); assert.equal(l([NADA, NADA]), null)
  // a história passa por outro lugar: nenhum vale para todas
  for (const outro of ['She sits at a table in the lighthouse at night.', 'She runs down a long hallway.', 'She hides in a wooden cabin.', 'She waits at the gas station.', 'A menina sobe a escada do farol.', 'She climbs the old tower.', 'She walks along the pier.', 'They walk through dark tunnels.', 'They cross the old light house.', 'She sleeps on a submarine.', 'She stands at the tall lighthouse window.', 'She folds a paper airplane in the lighthouse.', 'Ela dorme na cabana.', 'Ela dorme no farol.']) assert.equal(l([PRAIA, outro, NADA]), null, outro)
  // palavra parecida não é lugar
  for (const perto of ['She lights a small lamp.', 'She towers over the boy.', 'She sheds a tear.', 'They shed a tear.', 'Her jailer smiles.', 'She folds a paper airplane.', 'She plays with a toy airplane.', 'She puts a doll in a toy barn.', 'She looks at the old tower.', 'She looks up at the distant lighthouse.', 'She looks back at the tower.', 'She stares quietly out at the lighthouse.', 'She points at the lighthouse.', 'She holds a drawing of a tall tower.', 'She writes on a lighthouse postcard.', 'The waves tower over her.', 'They dock at noon.', 'An airplane crosses the sky.', 'She builds a sand tower.', 'She waits for the airplane.', 'There is no lighthouse here.', 'She stands in a red coat by the lighthouse.']) assert.equal(l([PRAIA, perto, NADA]), 'a gray beach', perto)
}
await suite()
const muda = (de, para) => { const t = lf(ARQ); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 70)); return { [ARQ]: t.replace(de, () => para) } }
const MUTANTES = [muda("LUGAR_DA_CENA_2612: ModoLugarDaCena2612 = 'public'", "LUGAR_DA_CENA_2612: ModoLugarDaCena2612 = 'off'"), muda('(?:light\\s?house|', '(?:lighthouseX|'), muda('|farol|igreja', '|igreja'), muda('if (passaPorOutroLugar2612(textos, [...nomes][0])) return null', 'return null'), muda('!DE_BRINQUEDO_2612.test(m[1]) && ', ''), muda('(?<!(?:look|star|', '(?<!(?:xlook|xstar|xgaz|xpoint|'), muda('!OUTRA_COISA_2612.test(', '!/^$x/u.test('), muda('${DENTRO_2612}\\\\s+', '')]
const vivos = []
for (const [i, m] of MUTANTES.entries()) { let caiu = false; try { await suite(m) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: lugar da cena (${MUTANTES.length} contraprovas reprovadas)`)
