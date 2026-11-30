// KINEO-UM-QUADRO-3011 [dono 30/11 16:53: "a pessoa... não sabe onde ela tá... tem que ser tudo uma coisa só, um quadro só"] — a régua
// do topo do cartão do filme, sempre visível do roteiro ao download: 1 Idea · 2 Script · 3 Filming · 4 Ready. Anteriores com ✓, o atual
// em destaque; no celular (fluxo-filme.css) ficam os pontos e só o nome do passo atual. Sem estado, sem rede: só desenho.
import { reguaDoFilme } from '@/lib/create/fluxoDoFilme'

export default function ReguaDoFilme({ passo }: { passo: 0 | 1 | 2 | 3 }) {
  return (
    <ol className="ff-regua" aria-label="Your film, step by step" data-fluxo-filme-regua={passo}>
      {reguaDoFilme(passo).map((p, i) => (
        <li key={p.nome} className="ff-regua-passo" data-estado={p.estado} aria-current={p.estado === 'agora' ? 'step' : undefined}>
          <span className="ff-regua-n" aria-hidden="true">{p.estado === 'feito' ? '✓' : i + 1}</span>
          <span className="ff-regua-nome">{p.nome}</span>
        </li>
      ))}
    </ol>
  )
}
