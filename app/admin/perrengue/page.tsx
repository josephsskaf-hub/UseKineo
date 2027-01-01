import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '@/app/api/admin/_shared/db'
import { BRAND_URL } from '@/lib/brandIdentity'
import { entries, score } from '@/lib/perrengue/entries'
import { day, SKU } from '@/lib/perrengue/offer'
import { token, rows, read, type Row } from '@/lib/perrengue/db'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Seleção · Kineo', robots: { index: false, follow: false } }

export default async function Selected() {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user?.email_confirmed_at || !isAdminEmail(user.email)) notFound()
  const db = serviceClient()
  if (!db) notFound()
  const receipts: Row[] = await read(db.from('events').select('metadata').eq('name','payment_success').eq('metadata->>sku',SKU))
  const paid: Row[] = await read(rows(db,'paid'))
  const refunds: Row[] = await read(rows(db,'refund'))
  const chosen = await entries(db,null)
  const cohort = await score(db,refunds)
  const review = receipts.map(r => r.metadata.dodo_payment_id).filter(id => !paid.some(p => p.metadata.payment === id))
  const link = BRAND_URL + '/perrengue/escolher#' + token('choose', day())
  return <main style={{ maxWidth: 760, margin: '3rem auto', padding: 20, overflowWrap: 'anywhere' }}>
    <h1>Perrengues escolhidos</h1>
    <p>{cohort.views} de 100 visitantes externos viram o preço · {cohort.buyers} contas pagaram, descontados estornos.</p>
    <p>Meta de 3 pagantes. Unimos navegadores ao abrir o Pix na mesma conta. Sem login, contamos navegadores.</p>
    {review.map(id => <p key={id}>Conferir concessão antes de repetir · {id}</p>)}
    {refunds.filter(r => paid.some(p => p.metadata.payment === r.metadata.payment)).map(r =>
      <p key={r.id}>Estorno {r.metadata.partial ? 'parcial' : ''} · {r.metadata.payment} · conferir saldo manualmente</p>)}
    <details><summary>Link privado do parceiro · válido até meia-noite de Brasília</summary>
      <input aria-label="Link de hoje" style={{ width: '100%' }} readOnly value={link} />
    </details>
    {!chosen.length && <p>Ainda não há histórias escolhidas.</p>}
    {chosen.map(s => <article key={s.id} style={{ marginTop: 28 }}>
      <strong>{s.day} · Crédito para {s.name}</strong>
      <textarea aria-label="História para filmar" readOnly rows={5} style={{ width: '100%', display: 'block' }} value={s.text} />
    </article>)}
  </main>
}
