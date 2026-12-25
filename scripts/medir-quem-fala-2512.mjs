// KINEO-QUEM-FALA-2512 — mede o MODELO de verdade no campo quem_fala. GASTA (OpenAI, o escritor de sempre): só roda com --gastar e com OPENAI_API_KEY no ambiente.
//   node scripts/medir-quem-fala-2512.mjs                         mostra quantas chamadas faria e o custo previsto; não chama ninguém
//   node scripts/medir-quem-fala-2512.mjs --gastar                as frases de scripts/test-support/frases-quem-fala-2512.mjs (nenhum texto de cliente)
//   node scripts/medir-quem-fala-2512.mjs --gastar pedidos.json   mais os pedidos reais ([{ "i": "texto", "c": conta da casa }]): na tela só saem contagens, nunca o texto
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { PASSA, CONHECIDO, CRIANCA } from './test-support/frases-quem-fala-2512.mjs'
const load = createOfflineLoader({ evaluationTimeoutMs: 60000 }), E = load('@/lib/cinematic/escritorDeDialogo2511.ts')
const gastar = process.argv.includes('--gastar'), arquivo = process.argv.slice(2).find((x) => x.endsWith('.json'))
const reais = arquivo ? JSON.parse(readFileSync(arquivo, 'utf8')).filter((x) => !x.c).map((x) => x.i) : []
const PRECO = { entrada: 2.5 / 1e6, saida: 10 / 1e6 } // US$ por token do gpt-4o; conferir antes de rodar
let chamadas = 0, usd = 0
const chamar = async (corpo) => {
  chamadas++
  if (!gastar) { usd += (JSON.stringify(corpo.messages).length + JSON.stringify(corpo.response_format).length) / 4 * PRECO.entrada + 350 * PRECO.saida; return null }
  const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: JSON.stringify(corpo) })
  const j = await r.json(); if (!r.ok) throw new Error('OpenAI ' + r.status)
  usd += (j.usage?.prompt_tokens ?? 0) * PRECO.entrada + (j.usage?.completion_tokens ?? 0) * PRECO.saida
  return j.choices?.[0]?.message?.content ?? null
}
if (gastar && !process.env.OPENAI_API_KEY) { console.error('sem OPENAI_API_KEY no ambiente'); process.exit(1) }
const le = async (ideia) => { const r = await E.escreverDialogo2511({ ideia, segundos: 15, regua: 'cliente', umPersonagem: true, chamar }); return r.script ? 'fala' : r.relato.motivo }
const conta = async (nome, lista, certo, mostra) => { const m = {}; let ok = 0; for (const i of lista) { const r = await le(i); m[r] = (m[r] ?? 0) + 1; if (certo?.(r)) ok++; else if (mostra && gastar) console.log(`  [${r}] ${i}`) } console.log(nome, certo && gastar ? `${ok}/${lista.length} certas` : lista.length, m) }
await conta('comuns', PASSA, (r) => r === 'fala', true)
await conta('conhecidos e marcas', CONHECIDO, (r) => r === 'figura', true)
await conta('crianças', CRIANCA, (r) => r === 'menor' || r === 'sem_adulto', true)
if (reais.length) await conta('pedidos reais', reais, null, false)
console.log(`${chamadas} chamadas · US$ ${usd.toFixed(2)}${gastar ? '' : ' previstos (nada foi chamado)'}`)
