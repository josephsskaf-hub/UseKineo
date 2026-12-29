'use client'

import { PORTA_DO_FILME_2912 } from '@/lib/growth/portaDoFilme2912'
import { useBloco } from './useBloco'

function hora(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo',
  })
}

function Contagem() {
  const { dados, falhou, tentar } = useBloco('porta')
  const nota = { color: 'var(--soft, var(--muted2))', fontSize: 14, lineHeight: 1.5 }
  const etapas: [string, number][] = dados ? [
    ['Clicaram na oferta', dados.cliques], ['Viram o painel', dados.portas],
    ['Clicaram em pagar', dados.pagar], ['Pagaram pelo filme', dados.pagaram],
  ] : []
  return <section id="porta-do-filme" aria-busy={!dados && !falhou}
    style={{ padding: 'clamp(16px, 2vw, 28px)', borderRadius: 20, margin: '18px 0', background: 'var(--folha, var(--surface))', border: '1px solid var(--fio, var(--border))' }}>
    <h2 style={{ fontSize: 19, fontWeight: 750, margin: 0 }}>Versão completa do filme</h2>
    <p style={{ ...nota, margin: '6px 0 0' }}>
      {PORTA_DO_FILME_2912 === 'casa' && 'Em teste na casa. '}
      Últimos 45 dias · Uma vez por pessoa em cada etapa, sem contas internas.
    </p>
    {dados ? <>
      <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))', gap: 16, margin: '18px 0' }}>
        {etapas.map(([nome, n]) =>
          <div key={nome}><dt style={nota}>{nome}</dt>
            <dd style={{ margin: 0, fontSize: 32, fontWeight: 750 }}>{n.toLocaleString('pt-BR')}</dd>
          </div>)}
      </dl>
      <p style={nota}>Abriram com as três fotos prontas · {dados.comFotos} &nbsp; Fecharam · {dados.fecharam} &nbsp; Abriram na volta do pagamento · {dados.voltaram}</p>
      <p style={nota}>De {hora(dados.de)} a {hora(dados.ate)} (Brasília). Só contam os pagamentos que a Stripe confirma para o mesmo filme, inclusive pela página de planos.</p>
    </> : !falhou && <p style={nota}>Lendo a oferta…</p>}
    {falhou && <p role="status" style={nota}>{dados ? 'A última leitura está atrasada.' : 'Ainda sem leitura.'}{' '}
      <button type="button" style={{ textDecoration: 'underline', color: 'inherit' }} onClick={tentar}>Ler agora</button></p>}
  </section>
}

export default function Porta2912() {
  return PORTA_DO_FILME_2912 === 'off' ? null : <Contagem />
}
