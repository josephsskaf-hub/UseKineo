import { variacao, type LinhaDaSemana } from '@/lib/admin/painel/contas'

type Props = {
  agora?: number | null
  antes?: number | null
  formato?: LinhaDaSemana['tipo']
  ateEstaHora?: boolean
  soSelo?: boolean
}

/** Na tabela, o valor anterior já está na coluna ao lado e as participações variam em pontos. */
export function Comparacao({ agora, antes, formato = 'conta', ateEstaHora, soSelo }: Props) {
  if (agora == null || antes == null || !Number.isFinite(agora) || !Number.isFinite(antes)) return null
  const pontos = formato === 'parte'
  const { novo, valor, sobe } = variacao(agora, antes, pontos)
  if (!Number.isFinite(valor)) return null
  const rumo = sobe ? 'pn-sobe' : valor ? 'pn-desce' : 'pn-igual'
  const numero = valor.toLocaleString('pt-BR')
  const unidade = pontos ? (valor === 1 ? ' ponto' : ' pontos') : '%'
  const texto = novo ? 'novo' : !valor ? 'igual' : `${sobe ? '▲' : '▼'} ${numero}${unidade}`
  const fala = valor ? `${sobe ? 'subiu' : 'caiu'} ${numero}${pontos ? unidade : ' por cento'}` : texto
  const casas = formato === 'nota' ? 1 : 0
  const anterior = antes.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
  return <span className={`pn-comparacao ${rumo}`}>
    <em className="pn-dif" role="img" aria-label={fala}>{texto}</em>
    {!soSelo && <small className="pn-antes">{`há 7 dias${ateEstaHora ? ' até esta hora' : ''}: ${formato === 'dinheiro' ? 'US$ ' : ''}${anterior}${pontos ? '%' : ''}`}</small>}
  </span>
}
