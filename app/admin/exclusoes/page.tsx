// KINEO-APAGAR-CONTA-2312 — os pedidos de apagar conta feitos no app, do mais antigo para o mais novo. Só leitura: quem
// apaga é a equipe, à mão; o botão (/api/admin/exclusoes) só conclui o pedido cuja conta já não existe.
// Portão igual ao de toda tela /admin (sessão + isAdminEmail no servidor ANTES do service role).
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '@/app/api/admin/_shared/db'
import ConcluirExclusao from './ConcluirExclusao'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

const PRAZO_DIAS = 30
const cell = { padding: '10px 8px', borderBottom: '1px solid var(--border)', verticalAlign: 'top', fontSize: 13, textAlign: 'left' } as const

interface Pedido { id: string; user_id: string | null; email: string | null; created_at: string }
interface Conta {
  id: string
  billing_provider: string | null
  stripe_subscription_id: string | null
  paypal_subscription_id: string | null
  paddle_subscription_id: string | null
}

function cobranca(conta: Conta | undefined): string {
  if (!conta) return '—'
  const onde = conta.billing_provider
    ?? (conta.stripe_subscription_id ? 'stripe' : conta.paypal_subscription_id ? 'paypal' : conta.paddle_subscription_id ? 'paddle' : null)
  return onde ? `conferir em: ${onde}` : 'nenhuma anotada'
}

export default async function AdminExclusoesPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || !isAdminEmail(user.email)) return <div style={{ padding: 40, color: 'var(--text2)' }}>403</div>
  const admin = serviceClient()
  if (!admin) return <div style={{ padding: 40, color: 'var(--text2)' }}>service unavailable</div>

  const { data, count, error } = await admin
    .from('account_deletion_requests')
    .select('id, user_id, email, created_at', { count: 'exact' })
    .eq('status', 'requested')
    .order('created_at', { ascending: true })
    .limit(100)
  const pedidos = (data ?? []) as Pedido[]
  const donos = pedidos.flatMap((p) => (p.user_id ? [p.user_id] : []))
  const contas = donos.length
    ? await admin.from('profiles').select('id, billing_provider, stripe_subscription_id, paypal_subscription_id, paddle_subscription_id').in('id', donos)
    : { data: [], error: null }
  const porId = new Map(((contas.data ?? []) as Conta[]).map((c) => [c.id, c]))
  const agora = Date.now()

  return (
    <div style={{ padding: '20px clamp(16px, 3vw, 28px)' }} data-kineo="admin-exclusoes">
      <h1 style={{ fontSize: 20, fontWeight: 800, margin: '0 0 6px' }}>Pedidos para apagar a conta</h1>
      <p style={{ color: 'var(--muted)', fontSize: 13, margin: '0 0 8px' }}>
        {error ? `Lista indisponível (${error.code ?? 'erro'}).` : `${count ?? pedidos.length} em aberto · prazo de ${PRAZO_DIAS} dias`}
      </p>
      <ol style={{ color: 'var(--muted)', fontSize: 13, margin: '0 0 16px', paddingLeft: 18 }}>
        <li>Cobrança é à parte: apagar a conta não cancela assinatura. Stripe se cancela no painel da Stripe; Apple, só a própria pessoa, no iPhone.</li>
        <li>Apague os arquivos da pessoa e depois o login dela. Esta tela não apaga nada.</li>
        <li>Mande o e-mail avisando que terminou e só então conclua: o endereço sai da lista.</li>
      </ol>
      {pedidos.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 720 }}>
            <thead>
              <tr>{['Pedido em', 'Prazo', 'E-mail', 'Recibo', 'Cobrança', 'Ação'].map((h) => <th key={h} style={{ ...cell, fontWeight: 800 }}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {pedidos.map((p) => {
                const restam = Math.ceil((Date.parse(p.created_at) + PRAZO_DIAS * 86_400_000 - agora) / 86_400_000)
                return (
                  <tr key={p.id}>
                    <td style={cell}>{p.created_at.slice(0, 10)}</td>
                    <td style={{ ...cell, color: restam <= 5 ? 'var(--danger, #d43b3b)' : undefined }}>{restam < 0 ? `atrasado ${-restam} d` : `${restam} d`}</td>
                    <td style={cell}>{p.email ?? '—'}</td>
                    <td style={{ ...cell, fontFamily: 'monospace', fontSize: 12 }}>{p.id}</td>
                    <td style={cell}>{contas.error ? 'não deu para ler' : cobranca(p.user_id ? porId.get(p.user_id) : undefined)}</td>
                    <td style={cell}>{p.user_id ? <span style={{ color: 'var(--muted)' }}>conta ainda existe</span> : <ConcluirExclusao receipt={p.id} />}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
