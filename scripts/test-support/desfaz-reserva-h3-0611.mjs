// KINEO-RESERVA-H3-0611 — [TRAVA 8.2 — fundador 06/11: "quero sim o H3... pode trocar"]
// Recibo exato: desfaz só os trechos desta entrega, para os guardiões históricos lerem o arquivo como era. Trecho ausente ou repetido reprova. Nunca usar em lib/app.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { semH3Letreiro0611 } from './desfaz-h3-letreiro-0611.mjs' // KINEO-H3-LETREIRO-0611
const ESCOPO = JSON.parse(readFileSync(new URL('./desfaz-reserva-h3-0611-fontes.json', import.meta.url), 'utf8'))
const rel = (f) => String(f ?? '').replace(/\\/g, '/')
export function semReservaH30611(source, file) {
  source = semH3Letreiro0611(source, file) // KINEO-H3-LETREIRO-0611 — a camada de cima sai antes
  const hunks = ESCOPO[rel(file)]
  if (typeof source !== 'string' || !hunks) return source
  const crlf = source.includes('\r\n')
  let t = source.replace(/\r\n/g, '\n')
  if (!t.includes('KINEO-RESERVA-H3-0611')) return source
  if (rel(file) === 'app/api/generate-video-cinematic/route.ts' && !hunks.every(h => t.includes(h.depois))) {
    // A linha i2v de 06/11 foi substituída em 11/11. Nunca ressuscitar o modelo antigo.
    // Validar inclusive essa linha e os dois lados da atribuição que hoje usa promptsDaReserva.
    const lines = t.split('\n')
    const marca = 'KINEO-RESERVA-H3-0611'
    const marks = lines.flatMap((line, i) => line.includes(marca) ? [i] : [])
    const [engine, fallback] = marks
    const sha = (a, b) => createHash('sha256').update(lines.slice(a, b).join('\n')).digest('hex')
    if (marks.length !== 2 || t.split(marca).length !== 3 || t.split('const i2vDoFilmePadrao =').length !== 2 ||
        t.split('fallback_scenes =').length !== 2 ||
        sha(engine - 1, engine + 3) !== 'be509c71493099c2de8883e1affbbd82a030471abdea3abeeb6c1dc1a46587a1' ||
        sha(fallback - 1, fallback + 2) !== '54956e1e52f69bb82974be5b53e203264ba916fb1e55717a1c8f93ae2ed594fb') {
      throw new Error('desfaz-reserva-h3-0611: variante 27/12 divergente em ' + file)
    }
    lines[engine] = hunks[0].antes.split('\n')[1]
    lines.splice(fallback, 1)
    t = lines.join('\n')
  } else for (const h of hunks) {
    if (t.split(h.depois).length !== 2) throw new Error('desfaz-reserva-h3-0611: trecho ausente ou repetido em ' + file)
    t = t.replace(h.depois, () => h.antes)
  }
  if (t.includes('KINEO-RESERVA-H3-0611')) throw new Error('desfaz-reserva-h3-0611: sobrou edição desta entrega em ' + file)
  return crlf ? t.replace(/\n/g, '\r\n') : t
}

/** O arquivo é exatamente origin/main + esta entrega? */
export function deltaReservaH30611Exato(source, upstream, file) {
  if (typeof source !== 'string' || typeof upstream !== 'string' || !ESCOPO[rel(file)]) return false
  const lf = (x) => String(x).replace(/\r\n/g, '\n')
  if (rel(file) === 'app/api/generate-video-cinematic/route.ts' && !ESCOPO[rel(file)].every(h => lf(source).includes(h.depois))) return false
  return lf(semReservaH30611(source, file)) === lf(upstream)
}
