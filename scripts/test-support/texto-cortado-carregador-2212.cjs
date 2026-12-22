// KINEO-TEXTO-CORTADO-2212 — etapa TypeScript → JavaScript do scripts/test-texto-cortado-2212.mjs, com o SWC do próprio Next.
// Usa o texto já etiquetado que o teste deixou em globalThis.__etiquetados2212 (o arquivo em disco não muda).
const fs = require('node:fs')
const path = require('node:path')
module.exports = function carregador() {
  const pronto = this.async()
  const swc = require(path.join(this.getOptions().raiz, 'node_modules/next/dist/build/swc'))
  const fonte = globalThis.__etiquetados2212?.get(path.normalize(this.resourcePath)) ?? fs.readFileSync(this.resourcePath, 'utf8')
  swc.transform(fonte, {
    filename: this.resourcePath,
    jsc: { parser: { syntax: 'typescript', tsx: this.resourcePath.endsWith('x') }, target: 'es2022', transform: { react: { runtime: 'automatic' } } },
  }).then((r) => pronto(null, r.code), pronto)
}
