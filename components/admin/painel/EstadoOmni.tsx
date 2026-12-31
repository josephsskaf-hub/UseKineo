import { serviceClient } from '@/app/api/admin/_shared/db'
import { lerSinais3112 } from '@/lib/cinematic/ondaDoMotor3112'

export default async function EstadoOmni() {
  const db = serviceClient()
  const leitura = db && await lerSinais3112(db, Date.now(), undefined, true)
  const hora = leitura?.onda && leitura.desde !== null && new Date(leitura.desde).toLocaleTimeString('pt-BR',
    { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' })
  const estado = !leitura ? 'leitura indisponível' : hora ? 'fora desde ' + hora + ', sondando' : 'no ar'
  return <aside aria-label="Google (Omni)" style={{ order: 0, fontSize: 14, padding: '10px 0', lineHeight: 1.6 }}>
    <strong>Google (Omni): {estado}</strong>
  </aside>
}
