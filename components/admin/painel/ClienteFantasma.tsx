import { serviceClient } from '@/app/api/admin/_shared/db'
import type { Resultado } from '@/lib/clienteFantasma/executar'

const etiqueta: Record<string, string> = {
  duracao: 'duração', dialogo: 'diálogo indisponível', tempo: 'tempo esgotado', teto: 'limite da rodada',
  sem_sessao: 'sessão indisponível', palavras: 'texto alterado', opcoes: 'opções de duração',
  preco: 'preço divergente', ensaio: 'simulação não confirmada', plano: 'plano ou saldo',
  cenas: 'revisar descrição das cenas', curto: 'fala curta', longo: 'fala longa',
}

export default async function ClienteFantasma() {
  const db = serviceClient()
  // Uma busca por nome: com os dois juntos o banco lia a tabela inteira enquanto não havia nenhuma linha.
  const lidos = db ? await Promise.all(['cliente_fantasma_rodada','cliente_fantasma_inicio'].map(name =>
    db.from('events').select('metadata,name,created_at').eq('name', name)
      .order('created_at', { ascending: false }).limit(1).maybeSingle())) : []
  const r = lidos.find(x => x.error) ?? lidos.filter(x => x.data)
    .sort((x, y) => String(y.data?.created_at).localeCompare(String(x.data?.created_at)))[0] ?? lidos[0]
  const m = r?.data?.metadata
  const aberta = r?.data?.name === 'cliente_fantasma_inicio'
  const quando = new Date(m?.inicio ?? r?.data?.created_at)
  const atrasada = Date.now() - quando.getTime() > (aberta ? 15/60 : 25) * 3600000
  const hora = m && quando.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo',
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '')
  const estado = !r || r.error ? 'leitura indisponível' : !m ? 'sem rodada' :
    aberta ? (atrasada ? 'rodada interrompida' : 'rodando') : m.passaram + ' de ' + m.total
  // Muitos casos parados por crédito: quem ficou sem saldo foi a conta do robô, não o site.
  const semSaldo = (m?.paradas ?? []).filter((p: Resultado) => p.motivo === 'plano').length > 2
  const paradas: Resultado[] = (m?.paradas ?? []).filter((p: Resultado) => !semSaldo || p.motivo !== 'plano')
  return <aside aria-label="Cliente fantasma" style={{ order: 0, fontSize: 14, padding: '10px 0', lineHeight: 1.6 }}>
    <strong>Cliente fantasma: {estado}</strong>{hora && ' · ' + hora}
    {m && !m.diaria && ' · manual'}
    {!!m?.lentos?.length && ' · lentos: ' + m.lentos.map((p: { caso: string; ms: number }) =>
      `caso ${p.caso} (${p.ms / 1000} s)`).join(', ')}
    {semSaldo && <div>{m.paradas.length - paradas.length} testes não rodaram: a nossa conta estava sem crédito. Não é defeito do site.</div>}
    <div style={{ color: 'var(--ruim)' }}>
      {atrasada && !aberta && 'Leitura atrasada. '}
      {m?.gravou === false && 'Registro incompleto. '}
      {m?.motivo && etiqueta[m.motivo]}
      {paradas.map(p => <div key={p.caso}>Caso {p.caso} · {etiqueta[p.parou_em ?? ''] ?? p.parou_em} · {etiqueta[p.motivo ?? ''] ?? p.motivo}</div>)}
    </div>
  </aside>
}
