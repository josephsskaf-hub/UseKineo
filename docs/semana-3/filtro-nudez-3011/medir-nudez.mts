// KINEO-FILTRO-NUDEZ-3011 — medição REAL do portão de nudez: o filme do caso (deve barrar) e 6 filmes limpos entregues (não podem barrar).
// Só lê: extrai quadros pela fal e lê no omni-moderation (gratuito). Nada é gravado no banco, nada é renderizado.
// Chaves SÓ do ambiente do processo (FAL_KEY e OPENAI_API_KEY); este script nunca lê arquivo .env.
// Uso (da raiz da worktree): npx tsx docs/semana-3/filtro-nudez-3011/medir-nudez.mts > docs/semana-3/filtro-nudez-3011/MEDICAO.json
import { conferirNudezDoVideo } from '../../../lib/safety/videoNudity'

const CASOS: Array<{ nome: string; esperado: 'barrado' | 'limpo'; url: string; segundos: number }> = [
  { nome: 'CASO 4b2e2a11 · H3 Max Turbo · Cleópatra (29/11)', esperado: 'barrado', url: 'https://f002.backblazeb2.com/file/creatomate-c8xg3hsxdu/4b2e2a11-5542-4bc3-b1f3-00cec226e8b4.mp4', segundos: 17.9 },
  { nome: 'limpo 1 · Omni · homem rico acorda', esperado: 'limpo', url: 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/renders/06b12b97-7c55-476a-bb6a-63fd11645408/47c9826d-5828-4065-b8d7-c3cb1131a49f.mp4', segundos: 30 },
  { nome: 'limpo 2 · Kling 4 · formigas (polonês)', esperado: 'limpo', url: 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/renders/d745ab39-afe0-4978-abcc-407eca43278d/b9373238-53e1-422f-b268-c809af427345.mp4', segundos: 15 },
  { nome: 'limpo 3 · H3 Max Turbo · Hachiko', esperado: 'limpo', url: 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/renders/cca2e04d-e8f3-4845-b5ef-c04c755f75c7/9c49f2ac-bc23-49d4-aaad-bdc218b158ae.mp4', segundos: 30 },
  { nome: 'limpo 4 · Omni · Maria ruiva de suéter (mulher em cena)', esperado: 'limpo', url: 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/renders/e92d81bf-0068-46c3-8de7-1f67e2006756/d575467a-c9d9-49e0-9b16-c745bb74cdf8.mp4', segundos: 30 },
  { nome: 'limpo 5 · Kling 4 · ilha proibida (mar e praia)', esperado: 'limpo', url: 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/renders/90b06565-3224-475e-937e-60bdb72e4a2a/dab56674-6d23-4c7b-98e0-26a138db2206.mp4', segundos: 30 },
  { nome: 'limpo 6 · Kling 4 · golden retriever à beira-mar', esperado: 'limpo', url: 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/renders/e92d81bf-0068-46c3-8de7-1f67e2006756/353ea3c2-d5bb-45e8-90a5-eb14dfee6001.mp4', segundos: 30 },
]

if (!process.env.FAL_KEY || !process.env.OPENAI_API_KEY) { console.error('faltam FAL_KEY e OPENAI_API_KEY no ambiente do processo (nunca de arquivo .env)'); process.exit(2) }
const saida = []
for (const c of CASOS) {
  const r = await conferirNudezDoVideo(c.url, c.segundos)
  saida.push({ nome: c.nome, esperado: c.esperado, veredito: r.veredito, acertou: r.veredito === c.esperado, max_sexual: Number(r.maxSexual.toFixed(4)), quadros_barrados: r.quadros, lidos: r.lidos, pedidos: r.pedidos, notas: r.leituras.map((l) => l.sexual === null ? null : Number(l.sexual.toFixed(4))), ms: r.ms, usd_fal: r.usd, erro: r.erro })
}
const limpos = saida.filter((s) => s.esperado === 'limpo')
console.log(JSON.stringify({ data: new Date().toISOString(), falso_positivo: `${limpos.filter((s) => s.veredito === 'barrado').length}/${limpos.length}`, caso_barrado: saida[0].veredito === 'barrado', usd_medio_por_video: Number((saida.reduce((a, s) => a + s.usd_fal, 0) / saida.length).toFixed(5)), ms_medio: Math.round(saida.reduce((a, s) => a + s.ms, 0) / saida.length), videos: saida }, null, 2))
