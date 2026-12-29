// KINEO-CORTINA-SAIDA-0112 — guardião: a cortina "Writing your script" do Studio tem saída depois de 15 s na mesma fase.
// Roda: node scripts/test-cortina-saida-0112.mjs  (sai 1 se algum caso falhar; os mutantes têm de ser pegos)
import { readFileSync } from 'node:fs'

const COMP = 'components/create/CortinaSaida.tsx'
const GEN = 'app/(dashboard)/generate/GenerateClient.tsx'
const comp = readFileSync(COMP, 'utf8')
const gen = readFileSync(GEN, 'utf8')

function cortinaDe(src) {
  const i = src.indexOf('<div className="ff-cortina" role="status" aria-live=')
  if (i < 0) return ''
  const f = src.indexOf('</main>', i)
  return f < 0 ? '' : src.slice(i, f)
}

function confere(c, g) {
  const erros = []
  if (!/CORTINA_SAIDA_MS\s*=\s*15_?000\b/.test(c)) erros.push('o tempo da saída não é 15 s')
  if (!/setTimeout\(\s*\(\)\s*=>\s*setVisivel\(true\),\s*CORTINA_SAIDA_MS\s*\)/.test(c)) erros.push('a saída não espera CORTINA_SAIDA_MS')
  if (!/clearTimeout\(/.test(c)) erros.push('o relógio não é limpo ao desmontar')
  if (!/href="\/create\/film"/.test(c)) erros.push('a saída não leva a /create/film')
  if (!/>\s*Back to Film\s*</.test(c)) erros.push('o texto "Back to Film" sumiu')
  if (!/if \(!visivel\) return null/.test(c)) erros.push('a saída aparece antes do tempo')
  if (!/import CortinaSaida from '@\/components\/create\/CortinaSaida'/.test(g)) erros.push('o Studio não importa a saída')
  const cortina = cortinaDe(g)
  if (!cortina) erros.push('a cortina ff-cortina sumiu do Studio')
  else if (!/<CortinaSaida key=\{phase\} \/>/.test(cortina)) erros.push('a cortina não mostra a saída reiniciada por fase (key={phase})')
  return erros
}

let falhas = 0
const real = confere(comp, gen)
if (real.length) { falhas++; console.error('FALHOU no código real:', real.join('; ')) } else console.log('ok  código real')

const mutantes = [
  ['tempo 5 s', comp.replace('15_000', '5_000'), gen],
  ['sem limpar o relógio', comp.replace('window.clearTimeout(t)', 'void t'), gen],
  ['destino errado', comp.replace('href="/create/film"', 'href="/pricing"'), gen],
  ['aparece já', comp.replace('if (!visivel) return null', 'if (false) return null'), gen],
  ['sem texto', comp.replace(/(\n\s*)Back to Film(\s*\n)/, '$1Back$2'), gen],
  ['sem key', comp, gen.replace('<CortinaSaida key={phase} />', '<CortinaSaida />')],
  ['fora da cortina', comp, gen.replace('<CortinaSaida key={phase} />', '')],
  ['sem import', comp, gen.replace("import CortinaSaida from '@/components/create/CortinaSaida'", "import CortinaSaida from './x'")],
]
for (const [nome, c, g] of mutantes) {
  if (c === comp && g === gen) { falhas++; console.error(`mutante sem alvo: ${nome}`); continue }
  const e = confere(c, g)
  if (e.length) console.log(`ok  mutante pego: ${nome}`)
  else { falhas++; console.error(`FALHOU: mutante passou: ${nome}`) }
}
if (falhas) { console.error(`${falhas} falha(s)`); process.exit(1) }
console.log(`PASS test-cortina-saida-0112 · ${mutantes.length} mutantes pegos`)
