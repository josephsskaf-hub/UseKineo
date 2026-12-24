import type { ReactNode } from 'react'

/** Uma pergunta da página, fechada: o título fica à vista e o texto inteiro continua no HTML do servidor.
 *  O título vem pronto (h2 ou h3) de quem usa, para a página manter a hierarquia dela. */
export default function Dobra({ titulo, children, aberta }: { titulo: ReactNode; children: ReactNode; aberta?: boolean }) {
  return <details className="cena-dobra" open={aberta || undefined}>
    <summary>{titulo}</summary>
    <div>{children}</div>
  </details>
}
