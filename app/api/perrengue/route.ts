import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { access } from '@/lib/perrengue/access'
import { submit, entries, choose } from '@/lib/perrengue/entries'
import { eid, event, count, total, since, rows, read, Notice, sign, token, verify, type Row } from '@/lib/perrengue/db'
import { serviceClient } from '@/app/api/admin/_shared/db'
import { DODO_PRODUCT_BR, day, rules, validate, PERRENGUE_OFERTA_0101 } from '@/lib/perrengue/offer'
import { openCheckout } from '@/lib/perrengue/checkout'
import { progress } from '@/lib/perrengue/fulfillment'
import { moderateTopic } from '@/lib/safety/topicModeration'
import { moderateContent } from '@/lib/safety/contentModeration'

export const dynamic = 'force-dynamic'
const json = (data: Row, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'private,no-store' } })
const denied = () => json({ error: 'Este acesso não está disponível.' }, 403)
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v)

async function moderate(text: string) {
  const topic = await moderateTopic({ entry: 'generate-script', userId: null, text, language: 'pt', meta: { text: undefined } })
  if (!topic.ok) throw new Notice(topic.message)
  const unavailable = 'Não conseguimos verificar o texto agora. Tente novamente em instantes.'
  if (topic.unavailable || topic.mode === 'off') throw new Notice(unavailable)
  const verdict = await moderateContent({ surface: 'script', stage: 'input', userId: null, text, omitEvidenceText: true })
  if (!verdict.ok) throw new Notice(verdict.reason === 'blocked' ? 'A moderação recusou o texto. Remova o conteúdo sensível e tente novamente.' : unavailable)
  if (topic.wouldBlock.length) throw new Notice('A moderação recusou o texto. Revise o conteúdo e tente novamente.')
}

// A assinatura do convite fica no fragmento do endereço e chega só no corpo do POST.
async function partner(b: Row) {
  if (String(PERRENGUE_OFERTA_0101) === 'off' || typeof b.invite !== 'string' || verify('choose', b.invite) !== day() || day() > rules.through) return denied()
  if (b.action === 'choose' && !uuid(b.id)) return denied()
  const db=database()
  if (b.action === 'choose') await choose(db,b.id)
  return json({ stories:await entries(db,day()) })
}
function database() {
  const db=serviceClient()
  if (!db) throw Error('unavailable')
  return db
}
async function status(b: Row, user?: string) {
  const unauthorized = () => json({ error: 'Entre com a conta usada para abrir este Pix.' }, 403)
  if (!user || !uuid(b.order)) return unauthorized()
  const db=database()
  const order = await read(rows(db,'open').eq('id',b.order).eq('user_id',user).maybeSingle())
  if (!order) return unauthorized()
  const payments = await read(rows(db,'paid').eq('user_id',user).eq('metadata->>order',b.order).order('created_at',{ascending:false}))
  const films: Row[] = []
  for (const p of payments) {
    const result = await progress(db,p,order.metadata.text,b.action === 'retry' ? b.generation : undefined)
    if (b.action === 'watched' && result.state === 'ready' && result.video === b.video)
      await event(db,'watched',eid('watched:'+p.id),{video:b.video},p.session_id,user)
    films.push(result)
  }
  return json({text:order.metadata.text,url:payments.length ? undefined : order.metadata.url,films})
}

async function attempt(actor: string, req: NextRequest, free: boolean) {
  const db=database()
  const network = req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip')
  const bucket = network && eid(sign('minute', Math.floor(Date.now() / 60000) + ':' + network))
  if (bucket && await total(count(db,'attempt').eq('metadata->>bucket',bucket)) >= 25)
    throw new Notice('Muitos pedidos agora. Tente de novo em um minuto.')
  if (free && await total(count(db,'sent').eq('session_id',actor).gt('created_at',since(3600000))))
    throw new Notice('Você já enviou uma história na última hora. Tente de novo mais tarde.')
  if (await total(count(db,'attempt').eq('session_id',actor).gt('created_at',since(60000))) >= 4)
    throw new Notice('Espere um minuto e tente de novo.')
  await event(db,'attempt',randomUUID(),{bucket},actor)
}

export async function POST(req: NextRequest) {
  try {
    if (req.headers.get('origin') !== req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json') ||
        Number(req.headers.get('content-length')) > 4096 || /bot\b|crawler|spider|preview/i.test(req.headers.get('user-agent') ?? '')) return denied()
    const raw = await req.text()
    if (raw.length > 4096) return denied()
    const b: Row = JSON.parse(raw)
    const country = req.headers.get('x-vercel-ip-country')
    if (country !== 'BR') return denied()
    if ((b.action === 'price' || b.action === 'pix') && !DODO_PRODUCT_BR.trim()) return denied()
    if (b.action === 'list' || b.action === 'choose') return partner(b).catch(failure)
    const checking = b.action === 'retry' || b.action === 'status' || b.action === 'watched'
    const context = await access(country, checking || b.action === 'start')
    if (!context) return denied()
    const { user, internal } = context
    if (checking) return await status(b, user?.id)
    const saved = verify('browser', req.cookies.get('prg_device')?.value || '')
    const actor = saved.split(':')[0] || randomUUID()
    if (b.action === 'start') {
      const result = json({ owner: user?.id ?? null, closed: day() > rules.through })
      if (!saved) result.cookies.set('prg_device', token('browser', actor + ':' + Date.now()), { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 30 * 86400, path: '/api/perrengue' })
      return result
    }
    if (!saved || b.website || !['price','send','pix'].includes(b.action)) return denied()
    if (b.action === 'price') {
      await event(database(),'price',eid('price:'+actor),{internal},actor)
      return json({ ok: true })
    }
    const free = b.action === 'send'
    if (free && Date.now() - Number(saved.split(':')[1]) < 1500) throw new Notice('Confira sua história e tente enviar novamente.')
    const error = validate(b.text, free ? b.name ?? '' : undefined, b.permission)
    if (error) throw new Notice(error)
    await attempt(actor, req, free)
    if (!free) {
      await event(database(), 'click', randomUUID(), { internal }, actor)
      if (!user?.email) return json({ login: true })
      if (b.owner !== user.id) throw new Notice('A conta mudou. Recarregue para confirmar a conta antes de pagar.')
    }
    await moderate(free ? b.text + '\n' + b.name : b.text)
    if (day() > rules.through) throw new Notice('A edição de Réveillon terminou.')
    if (free) {
      await submit(database(), actor, b.text.trim(), b.name.trim())
      return json({ sent: true })
    }
    if (!user?.email) return denied()
    const order = randomUUID()
    const url = await openCheckout(database(), order, b.text.trim(), actor, user.id, user.email, internal)
    return json({ order, url })
  } catch (error) { return failure(error) }
}

function failure(error: unknown) {
  return error instanceof Notice ? json({ error: error.message }, 400)
    : json({ error: 'Não conseguimos concluir agora. Tente outra vez. Seu texto continua aqui.' }, 503)
}
