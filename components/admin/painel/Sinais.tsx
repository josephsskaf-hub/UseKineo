'use client'
// KINEO-SINAIS-2712 — "O que vem pela frente": o primeiro bloco do /admin, no computador e no celular. Só desenha; as contas moram em lib/admin/painel/sinais2712.ts.
import type { Sinal, Veredito } from '@/lib/admin/painel/sinais2712'
import { Comparacao } from './Comparacao'

const n = (v: number, casas = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })

export default function Sinais({ sinais, veredito, lendo }: { sinais: Sinal[]; veredito: Veredito | null; lendo: boolean }) {
  const semana = sinais[0]?.dias.at(-1)
  return <>
    {veredito && <p className={'pn-rumo pn-' + veredito.rumo}>{veredito.frase}</p>}
    <p className="pn-nota">{veredito && `${n(veredito.subiram)} dos ${n(veredito.lidos)} números subiram. `}{semana && `${semana}, contra os 7 dias anteriores. `}Só a nota dos filmes inclui todos os países. Os demais números são de países que compram. Atualiza sozinho a cada minuto; a nota chega cerca de 1 hora depois do filme.</p>
    <div className="pn-sinais pn-seis">{sinais.map(s => {
      const casas = s.tipo === 'nota' ? 1 : 0, cheios = s.serie.flatMap(v => (v === null ? [] : [v])), maior = Math.max(1, ...cheios)
      // A nota mora entre 6 e 10: com a barra começando no zero, a mudança sumiria.
      const altura = (v: number) => (s.tipo === 'nota' ? Math.max(4, 100 * (v - 6) / 4) : 100 * v / maior)
      return <div key={s.id} data-sinal={s.id}>
        <span>{s.forte && <em className="pn-forte" aria-label="sinal mais forte:">★</em>}{s.nome}</span>
        <p><b>{s.valor === null ? (lendo ? <span className="pn-esq" style={{ height: 40, width: 72 }} aria-hidden="true" /> : 'N/D') : n(s.valor, casas)}</b>
          <Comparacao agora={s.valor} antes={s.antes} formato={s.tipo} /></p>
        {s.semToque != null && <small>mais {n(s.semToque)} {s.semToque === 1 ? 'abertura' : 'aberturas'} sem toque (quase tudo robô)</small>}
        {s.id === 'visitas' && Date.now() < Date.parse('2027-01-09T00:00:00-03:00') && <small>Desde 01/01 este número conta só gente: 10 segundos ou mais, ou um toque.</small>}
        {s.frase && <small className="pn-porque">{s.frase}</small>}
        {s.ultimas24h && <small className={s.melhor ? 'pn-melhor' : undefined}>{s.ultimas24h}</small>}
        <div className="pn-mini" role="img" aria-label={`Semanas: ${s.serie.map(v => (v === null ? 'sem leitura' : n(v, casas))).join(', ')}`}>
          {s.serie.map((v, i) => <i key={s.dias[i]} title={`${s.dias[i]}: ${v === null ? 'sem leitura' : n(v, casas)}`}>{v !== null && <u style={{ height: `${altura(v)}%` }} />}</i>)}
        </div>
      </div>
    })}</div>
    <p className="pn-nota pn-legenda"><span className="pn-forte" aria-hidden="true">★</span>Os dois que mais anunciam venda. Quiseram continuar: com o primeiro filme sendo feito ou pronto, pediram outro, abriram os planos ou abriram o pagamento.</p>
  </>
}
