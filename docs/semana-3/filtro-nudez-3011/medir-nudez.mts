// KINEO-FILTRO-NUDEZ-3011 — medição REAL do portão de nudez: o filme do caso (deve barrar) e 6 filmes limpos entregues (não podem barrar).
// Só lê: extrai quadros pela fal e lê no omni-moderation (gratuito). Nada é gravado no banco, nada é renderizado.
// Chaves SÓ do ambiente do processo (FAL_KEY e OPENAI_API_KEY); este script nunca lê arquivo .env. Decisão da CEO (30/11): a medição
// roda NO SERVIDOR, pela rota de admin /api/admin/nudez-check?lote=caso3011 (o mesmo lote, lib/safety/nudezMedicao), logo depois de publicar.
// Uso local, só onde as chaves já estiverem no ambiente: npx tsx docs/semana-3/filtro-nudez-3011/medir-nudez.mts
import { conferirNudezDoVideo } from '../../../lib/safety/videoNudity'
import { LOTE_CASO_3011, resumoDaMedicao } from '../../../lib/safety/nudezMedicao'

if (!process.env.FAL_KEY || !process.env.OPENAI_API_KEY) { console.error('faltam FAL_KEY e OPENAI_API_KEY no ambiente do processo (nunca de arquivo .env); use /api/admin/nudez-check?lote=caso3011'); process.exit(2) }
const itens = []
for (const c of LOTE_CASO_3011) {
  const r = await conferirNudezDoVideo(c.url, c.segundos)
  itens.push({ nome: c.nome, esperado: c.esperado, veredito: r.veredito, acertou: r.veredito === c.esperado, max_sexual: Number(r.maxSexual.toFixed(4)), quadros_barrados: r.quadros, quadros_observados: r.observados, lidos: r.lidos, pedidos: r.pedidos, notas: r.leituras.map((l) => (l.sexual === null ? null : Number(l.sexual.toFixed(4)))), ms: r.ms, usd: r.usd, erro: r.erro })
}
console.log(JSON.stringify({ data: new Date().toISOString(), resumo: resumoDaMedicao(itens), itens }, null, 2))
