// A origem continua nos três arquivos de tradução. Rode com --write ao atualizar uma frase.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const load = require('../docs/recreate-0911/test-recreate.cjs').loader()
const { CENAS_ZERO, PERGUNTAS_ZERO } = load('lib/home/homeZeroCenas')
const { IDEIAS_DE_FILME, HISTORIAS_PRONTAS } = load('components/fluxoA/ideiasProntas')
const fluxo = require('../lib/ui/fluxoACopy.json')
const temporada = require('../lib/ui/temporadaCopy.json')
const roteiro = require('../lib/ui/roteiroLongoCopy.json')
const pasta = 'lib/ui/criacao/'
function confere(nome, dados) {
  const destino = pasta + nome + '.json'
  if (process.argv.includes('--write')) {
    fs.mkdirSync(pasta, { recursive: true })
    fs.writeFileSync(destino, JSON.stringify(dados, null, 2) + '\n')
  }
  assert.deepEqual(JSON.parse(fs.readFileSync(destino, 'utf8')), dados, destino)
}
const fontes = fs.readFileSync('lib/ui/useTextosCriacao.ts', 'utf8')
for (const idioma of Object.keys(roteiro)) {
  assert.ok(idioma === 'en' || fontes.includes(idioma + ": () => import('./criacao/" + idioma + ".json')"))
  confere(idioma, { fluxo: fluxo[idioma] ?? {}, temporada: temporada[idioma] ?? {}, roteiro: roteiro[idioma] })
}
// Uma ideia salva precisa ser reconhecida mesmo depois de a pessoa trocar de língua.
const frases = [...CENAS_ZERO, ...PERGUNTAS_ZERO, ...IDEIAS_DE_FILME].map(x => x.frase).concat(HISTORIAS_PRONTAS.map(h => h.ideia))
confere('ideias', Object.fromEntries(frases.filter(Boolean).map(f => [f, [...new Set(Object.values(fluxo).map(d => d[f]).filter(Boolean))]])))
console.log('ok · textos de criação por idioma e reconhecimento dos exemplos')
