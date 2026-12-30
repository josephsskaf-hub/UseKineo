import { serviceClient } from '@/app/api/admin/_shared/db'
import type { Resultado } from '@/lib/clienteFantasma/executar'

const etiqueta: Record<string, string> = {
  duracao: 'duração', dialogo: 'diálogo indisponível', tempo: 'tempo esgotado', teto: 'limite de custo',
  sem_medicao: 'custo sem confirmação', palavras: 'texto alterado', opcoes: 'opções de duração',
  preco: 'preço divergente', ensaio: 'simulação não confirmada', plano: 'plano ou saldo',
}

export default async function ClienteFantasma() {
  const db = serviceClient()
  const r = await db?.from('events').select('metadata,name,created_at')
    .in('name', ['cliente_fantasma_rodada','cliente_fantasma_inicio'])
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  const m = r?.data?.metadata
  const aberta = r?.data?.name === 'cliente_fantasma_inicio'
  const quando = new Date(m?.inicio ?? r?.data?.created_at)
  const atrasada = Date.now() - quando.getTime() > (aberta ? 15/60 : 25) * 3600000
  const hora = m && quando.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo',
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '')
  const estado = !r || r.error ? 'leitura indisponível' : !m ? 'sem rodada' :
    aberta ? (atrasada ? 'rodada interrompida' : 'rodando') : m.passaram + ' de ' + m.total
  return <aside aria-label="Cliente fantasma" style={{ order: 0, fontSize: 14, padding: '10px 0', lineHeight: 1.6 }}>
    <strong>Cliente fantasma: {estado}</strong>{hora && ' · ' + hora}
    {m && !m.diaria && ' · manual'}
    <div style={{ color: 'var(--ruim)' }}>
      {atrasada && !aberta && 'Leitura atrasada. '}
      {m?.gravou === false && 'Registro incompleto. '}
      {m?.paradas?.map((p: Resultado) => <div key={p.caso}>Caso {p.caso} · {etiqueta[p.parou_em ?? ''] ?? p.parou_em} · {etiqueta[p.motivo ?? ''] ?? p.motivo}</div>)}
    </div>
  </aside>
}
