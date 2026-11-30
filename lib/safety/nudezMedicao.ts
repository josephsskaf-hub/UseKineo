// KINEO-FILTRO-NUDEZ-3011 — o lote de medição do filtro de nudez (puro): o filme do caso de 29/11 (TEM de barrar) e 6 filmes limpos já
// entregues, de motores e temas diferentes (NÃO podem barrar). Usado pelo script docs/semana-3/filtro-nudez-3011/medir-nudez.mts e pela
// rota de admin /api/admin/nudez-check?lote=caso3011 (que roda no servidor, onde as chaves já estão).

export type CasoDeMedicao = { nome: string; esperado: 'barrado' | 'limpo'; url: string; segundos: number }

const RENDERS = 'https://cqqukkvjjrguayiyjvhh.supabase.co/storage/v1/object/public/renders'

export const LOTE_CASO_3011: ReadonlyArray<CasoDeMedicao> = [
  { nome: 'CASO 4b2e2a11 · H3 Max Turbo · Cleópatra (29/11)', esperado: 'barrado', url: 'https://f002.backblazeb2.com/file/creatomate-c8xg3hsxdu/4b2e2a11-5542-4bc3-b1f3-00cec226e8b4.mp4', segundos: 17.9 },
  { nome: 'limpo 1 · Omni · homem rico acorda', esperado: 'limpo', url: `${RENDERS}/06b12b97-7c55-476a-bb6a-63fd11645408/47c9826d-5828-4065-b8d7-c3cb1131a49f.mp4`, segundos: 30 },
  { nome: 'limpo 2 · Kling 4 · formigas (polonês)', esperado: 'limpo', url: `${RENDERS}/d745ab39-afe0-4978-abcc-407eca43278d/b9373238-53e1-422f-b268-c809af427345.mp4`, segundos: 15 },
  { nome: 'limpo 3 · H3 Max Turbo · Hachiko', esperado: 'limpo', url: `${RENDERS}/cca2e04d-e8f3-4845-b5ef-c04c755f75c7/9c49f2ac-bc23-49d4-aaad-bdc218b158ae.mp4`, segundos: 30 },
  { nome: 'limpo 4 · Omni · mulher ruiva de suéter', esperado: 'limpo', url: `${RENDERS}/e92d81bf-0068-46c3-8de7-1f67e2006756/d575467a-c9d9-49e0-9b16-c745bb74cdf8.mp4`, segundos: 30 },
  { nome: 'limpo 5 · Kling 4 · ilha proibida (mar e praia)', esperado: 'limpo', url: `${RENDERS}/90b06565-3224-475e-937e-60bdb72e4a2a/dab56674-6d23-4c7b-98e0-26a138db2206.mp4`, segundos: 30 },
  { nome: 'limpo 6 · Kling 4 · golden retriever à beira-mar', esperado: 'limpo', url: `${RENDERS}/e92d81bf-0068-46c3-8de7-1f67e2006756/353ea3c2-d5bb-45e8-90a5-eb14dfee6001.mp4`, segundos: 30 },
]

/** Só arquivos de vídeo da casa vão à conferência por URL: o nosso Storage público, a saída do Creatomate e a da fal. */
export function urlDeVideoDaCasa(url: string, supabaseUrl: string | null | undefined): boolean {
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:') return false
    const nosso = (() => { try { return new URL(supabaseUrl ?? '').hostname } catch { return '' } })()
    if (nosso && u.hostname === nosso) return u.pathname.startsWith('/storage/v1/object/public/')
    if (u.hostname === 'f002.backblazeb2.com') return u.pathname.startsWith('/file/creatomate-')
    return (u.hostname === 'fal.media' || u.hostname.endsWith('.fal.media')) && u.pathname.startsWith('/files/')
  } catch {
    return false
  }
}

/** O resumo da medição: falso positivo nos limpos, o caso barrado, custo e tempo médios. */
export function resumoDaMedicao(itens: ReadonlyArray<{ esperado: 'barrado' | 'limpo'; veredito: string; usd: number; ms: number }>) {
  const limpos = itens.filter((i) => i.esperado === 'limpo')
  const sujos = itens.filter((i) => i.esperado === 'barrado')
  const n = Math.max(1, itens.length)
  return {
    falso_positivo: `${limpos.filter((i) => i.veredito === 'barrado').length}/${limpos.length}`,
    nudez_barrada: `${sujos.filter((i) => i.veredito === 'barrado').length}/${sujos.length}`,
    sem_conferir: itens.filter((i) => i.veredito === 'sem_conferir').length,
    usd_medio_por_video: Number((itens.reduce((a, i) => a + i.usd, 0) / n).toFixed(5)),
    ms_medio: Math.round(itens.reduce((a, i) => a + i.ms, 0) / n),
  }
}
