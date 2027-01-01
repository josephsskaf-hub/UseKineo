// CASA-SEM-POLIMENTO-0101 — o filme pronto não passa sozinho pelo Enhance, nem o da casa; o botão da Library continua.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ler = f => fs.readFileSync(path.join(raiz, f), 'utf8').replace(/\r\n/g, '\n')
const entrega = ler('app/api/compose/status/[renderId]/route.ts')
const botao = ler('app/api/enhance/route.ts')
const SLUG = "'fal-ai/topaz/upscale/video'"

function confere(rota) {
  const erros = []
  const portas = rota.split(`fal.queue.submit(${SLUG}`).length - 1
  if (portas !== 1) erros.push(`esperava um envio ao Enhance na entrega, achei ${portas}`)
  const chave = rota.match(/const POLIR_A_CASA_0101: boolean = (true|false)\n\s*if \(\n\s*POLIR_A_CASA_0101 &&\n/)
  if (!chave) erros.push('o envio perdeu a chave')
  else if (chave[1] !== 'false') erros.push('o filme da casa voltou a passar pelo Enhance sozinho')
  else if (rota.indexOf(chave[0]) > rota.indexOf(`fal.queue.submit(${SLUG}`)) erros.push('a chave ficou depois do envio')
  return erros
}

const falhas = confere(entrega)
if (!/export async function POST/.test(botao) || !botao.includes(`const SLUG = ${SLUG}`)) falhas.push('o botão Enhance da Library sumiu')
// Contraprovas: o teste precisa enxergar a chave ligada e a chave arrancada.
if (!confere(entrega.replace('POLIR_A_CASA_0101: boolean = false', 'POLIR_A_CASA_0101: boolean = true')).length) falhas.push('contraprova: chave ligada passou')
if (!confere(entrega.replace('          POLIR_A_CASA_0101 &&\n', '')).length) falhas.push('contraprova: sem a chave passou')
if (falhas.length) { console.error('FALHOU\n' + falhas.join('\n')); process.exit(1) }
console.log('PASSOU casa-sem-polimento-0101')
