import { day, rules } from './offer'
import { count, eid, event, Notice, read, rows, since, total, type DB, type Row } from './db'

export async function submit(db: DB, actor: string, text: string, name: string, today = day()) {
  const recent = await total(count(db,'sent').eq('session_id', actor).gt('created_at',since(3600000)))
  const wait = 'Você já enviou uma história na última hora. Tente de novo mais tarde.'
  if (recent) throw new Notice(wait)
  if (await total(count(db,'sent').eq('metadata->>day', today)) >= rules.daily)
    throw new Notice(today === rules.through ? 'Os envios desta edição terminaram.' : 'O limite de hoje acabou. Tente amanhã, a partir da meia-noite de Brasília.')
  const id = eid('sent:' + actor + ':' + Math.floor(Date.now() / 3600000))
  if (!await event(db,'sent',id,{ day: today, text, name, consent: true },actor)) throw new Notice(wait)
}
export async function entries(db: DB, today: string | null) {
  const selected = rows(db,'chosen')
  const picks: Row[] = await read(today ? selected.eq('metadata->>day',today) : selected)
  const ids = picks.map(p => p.metadata.entry)
  if (!today && !ids.length) return []
  const list = rows(db,'sent').eq('metadata->>consent','true').order('created_at',{ ascending: false })
  const stories: Row[] = await read(today ? list.eq('metadata->>day',today).limit(rules.daily) : list.in('id',ids))
  return stories.map(({ id,metadata: { text,name,day } }) => ({ id,text,name,day,chosen: ids.includes(id) }))
}
export async function choose(db: DB, id: string, today = day()) {
  const story = await read(rows(db,'sent').eq('id',id).eq('metadata->>day',today).maybeSingle())
  if (!story?.metadata.consent) throw new Notice('Este envio não é de hoje.')
  if (await total(count(db,'chosen').eq('metadata->>day',today)) >= rules.picks) throw new Notice('Você já escolheu o limite de hoje.')
  await event(db,'chosen',eid('pick:' + id),{ day: today,entry: id },story.session_id)
}

export async function score(db: DB, refunds: Row[]) {
  const views: Row[] = await read(rows(db,'price').eq('metadata->>internal','false').order('created_at').limit(1000))
  const actors = views.map(v => v.session_id)
  const users = new Map<string,string>()
  const buyers = new Set<string>()
  for (let i=0; i<actors.length; i+=100) {
    const cohort = actors.slice(i,i+100)
    for (const o of await read(rows(db,'open').in('session_id',cohort))) users.set(o.session_id,o.metadata.internal ? '' : o.user_id)
    for (const p of await read(rows(db,'paid').in('session_id',cohort)))
      if (!p.metadata.internal && !refunds.some(r => r.metadata.payment === p.metadata.payment)) buyers.add(p.user_id)
  }
  const first = [...new Set(actors.map(a => users.get(a) ?? a).filter(Boolean))].slice(0,100)
  return { views:first.length, buyers:first.filter(id => buyers.has(id)).length }
}
