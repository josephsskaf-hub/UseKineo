#!/usr/bin/env node
// Guardião offline de KINEO-SUPERFICIE-FACHADA-FOLHA-0612 (Item 3 da Missão 10x · 06/12).
// Caso real: 0612-0559-a70e1fd3 (taça Jules Rimet, nota 4,5) — fachada CBF ("CONFERDSARÍON / ANONEFIPICÍAA") + folha amassada final com texto invertido.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MOD = 'lib/cinematic/superficieSemTexto.ts'

let ok = 0, fail = 0
const falhas = []
const checa = (nome, cond) => {
  if (cond) { ok++; console.log('  ok  ' + nome) }
  else { fail++; falhas.push(nome); console.log('  ✗   ' + nome) }
}

const carrega = (mut) => createOfflineLoader({
  root: ROOT,
  source: (rel, text) => (rel.replace(/\\/g, '/') === MOD && mut ? mut(text) : text),
})(MOD)

const ON = carrega()
const OFF = carrega((t) => t.replace('export const SUPERFICIE_FACHADA_FOLHA_0612: boolean = true', 'export const SUPERFICIE_FACHADA_FOLHA_0612: boolean = false'))
const BASE_SRC = execFileSync('git', ['-C', ROOT, 'show', '0982cde96:' + MOD], { encoding: 'utf8' })
const BASE = carrega(() => BASE_SRC)

const CBF = 'Exterior facade of the Brazilian Football Confederation CBF headquarters building in Rio de Janeiro at dusk'
const FOLHA = 'A crumpled brown paper sheet resting against a warm sunset sky'
const FOLHA_EPOCA = 'Period setting: 1983. Close-up of a weathered police report and case file on a wooden desk'
const FALSOS = [
  'A bedroom with floral wallpaper and white bed sheets under soft morning light',
  'Glaciers and a vast ice sheet stretching across Antarctica at sunrise',
  'A pianist playing soft musical notes on a grand piano in a dim hall',
  'A glowing paper lantern drifting over a quiet river at dusk',
  'A desert cliff with no headquarters and no papers nearby',
]

console.log('(A) Reprodução do defeito real 0612-0559 na base/OFF vs conserto ON')
checa('A1 OFF = 0982cde96 byte a byte em todos os casos', [CBF, FOLHA, FOLHA_EPOCA, ...FALSOS].every((p) => OFF.comSuperficieSemTexto(p) === BASE.comSuperficieSemTexto(p)))
checa('A2 base/OFF deixava fachada CBF e folha amassada com frasesDeSuperficie === [] (defeito reproduzido)', BASE.frasesDeSuperficie(CBF).length === 0 && BASE.frasesDeSuperficie(FOLHA).length === 0)
checa('A3 ON protege fachada CBF com FACHADA_LISA_0612', ON.frasesDeSuperficie(CBF).includes(ON.FACHADA_LISA_0612) && ON.comSuperficieSemTexto(CBF).includes('Every building facade and entrance is plain unmarked stone or glass with no lettering.'))
checa('A4 ON protege folha amassada moderna com PAGINA_LIMPA_0412 (não envelhece papel moderno)', ON.frasesDeSuperficie(FOLHA).includes(ON.PAGINA_LIMPA_0412) && !ON.comSuperficieSemTexto(FOLHA).includes('aged texture'))
checa('A5 ON protege relatório/case file de época (1983) com textura envelhecida', ON.frasesDeSuperficie(FOLHA_EPOCA).some((f) => f.includes('aged texture')))

console.log('(B) Controles anti-falso-positivo e limpeza em metades fundidas')
checa('B1 falsos amigos (wallpaper, bed sheets, ice sheet, musical notes, paper lantern, negado) devolvem []', FALSOS.every((p) => ON.frasesDeSuperficie(p).length === 0))
checa('B2 semSuperficieAlheia0412 remove FACHADA_LISA_0612 herdada quando a metade não cita fachada',
  !ON.semSuperficieAlheia0412('A boy running down a quiet path, no readable text. Every building facade and entrance is plain unmarked stone or glass with no lettering.').includes('building facade'))
checa('B3 semSuperficieAlheia0412 preserva FACHADA_LISA_0612 quando a metade cita headquarters',
  ON.semSuperficieAlheia0412('Exterior of the confederation headquarters at dusk, no readable text. Every building facade and entrance is plain unmarked stone or glass with no lettering.').includes('building facade'))

console.log('(M) Mutantes (7/7 devem morrer)')
const mutantes = [
  ['M7 apaga o desgaste explícito do relatório', t => t.replace('|weathered(?:', '|inexistente(?:'),
    m => m.frasesDeSuperficie(FOLHA_EPOCA).some(f => f.includes('aged texture'))],
  ['M1 desliga chave', (t) => t.replace('export const SUPERFICIE_FACHADA_FOLHA_0612: boolean = true', 'export const SUPERFICIE_FACHADA_FOLHA_0612: boolean = false'), (m) => m.frasesDeSuperficie(CBF).includes(m.FACHADA_LISA_0612)],
  ['M2 tira headquarters da regex de fachada', (t) => t.replace('headquarters|confederation|federation|', ''), (m) => m.frasesDeSuperficie('Exterior of the CBF headquarters in Rio').includes(m.FACHADA_LISA_0612)],
  ['M3 tira papers/sheets da regex de folha', (t) => t.replace('papers?|sheets?|', ''), (m) => m.frasesDeSuperficie(FOLHA).includes(m.PAGINA_LIMPA_0412)],
  ['M4 tira guarda FALSO_PAPEL_0612 (quebra bed sheets/ice sheet)', (t) => t.replace("p.replace(FALSO_PAPEL_0612, ' ')", 'p'), (m) => FALSOS.every((p) => m.frasesDeSuperficie(p).length === 0)],
  ['M5 esquece FACHADA_LISA_0612 em semSuperficieAlheia0412', (t) => t.replace('...(SUPERFICIE_FACHADA_FOLHA_0612 ? [FACHADA_LISA_0612] : [])', ''), (m) => !m.semSuperficieAlheia0412('A boy running down a path, no readable text. Every building facade and entrance is plain unmarked stone or glass with no lettering.').includes('building facade')],
  ['M6 envelhece papel moderno sem Period setting', (t) => t.replace('base.push(PAPEL_VELHO_0412.test(p) ? SUPERFICIES[2].frase : PAGINA_LIMPA_0412)', 'base.push(SUPERFICIES[2].frase)'), (m) => m.frasesDeSuperficie(FOLHA).includes(m.PAGINA_LIMPA_0412)],
]
const srcOrig = readFileSync(path.join(ROOT, MOD), 'utf8')
let mortos = 0
for (const [nome, fn, prova] of mutantes) {
  const mutado = fn(srcOrig)
  if (mutado === srcOrig) { fail++; falhas.push(nome + ' (não aplicou)'); continue }
  let vivo = false
  try { vivo = Boolean(prova(carrega(fn))) } catch { vivo = false }
  if (!vivo) { mortos++; ok++; console.log('  ok  ' + nome + ' (morto)') }
  else { fail++; falhas.push(nome + ' (VIVO!)'); console.log('  ✗   ' + nome + ' ficou VIVO') }
}

console.log(`\n${ok} ok · ${fail} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
process.exit(fail === 0 ? 0 : 1)
