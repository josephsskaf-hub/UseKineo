import type { SupabaseClient } from '@supabase/supabase-js'
import { readAll } from '@/lib/supabase/readAll'
import { FILM_QUALITIES } from '@/lib/billing/loadCreditBalanceNotice'
import { engineLabelFor, verifiedFilmEngine } from '@/lib/engineLabel'
import { readFilm15Receipts, type Film15Receipt } from './film15Receipts0212'
import { readBlockedUserIds, readFilmBatches, readFilmEngineEvents } from './filmNotesRead'
import { filmNoteScore } from './filmNotes'
import { isInternalEmail } from '@/lib/internalAccounts'
import { paisDaListaConfirmado } from '@/lib/freeFilmPolicy'
import { landingSessionSourceClass } from '@/lib/acquisitionSource'
import { BOT_REASON_SEM_ORIGEM } from '@/lib/requestIdentity'
import { BOT_REASON_POUSO_FRIO, ehPousoFrioCadastro } from '@/lib/pousoFrioCadastro' // KINEO-VISITA-REAL-1012
import { classificarCheckouts, lerPeriodoCheckout } from './checkoutHonesto'
import { firstPaidSubscriptions, vendaDaApple, COUNTRY_START, firstHumanLandings, pousoEhRobo, type Account, type Landing, type CountryFunnelRow } from './fluxoPaisComprador'
import { brasilDay, growthDays } from './growthDays0612'
import { countsForOnline } from './livePresence'
import type { VisitEvent } from './visitJourney'

type Video = {id:string; user_id:string; created_at:string; video_url:string|null; final_video_url:string|null; engine_used:string|null; render_id:string|null}
type Review = {link:string; quando:string; nota:number|string; updated_at:string|null; fonte:string|null}
type ReviewedVideo = Video & {status:string|null;quality_mode:string|null}
type Subscription = {user_id:string; name:string; created_at:string; metadata:Record<string,unknown>|null}
type SourceLanding = Landing & {surface?:string; bot_family?:string; bot_reason?:string} // origem (source/utm/referrer) vem de Landing (KINEO-VISITA-REAL-1012)
const botFamilies = new Set(['googlebot','adsbot','bingbot','gptbot','chatgpt-user','oai-searchbot','claudebot','perplexity','headless','monitor','outro'])

function eventsByDay<T extends {created_at:string}>(events:T[]) {
  const groups = new Map<string,T[]>()
  for (const event of events) {
    const day = brasilDay(event.created_at)
    const group = groups.get(day)
    if (group) group.push(event)
    else groups.set(day,[event])
  }
  return groups
}

export async function readGrowthDays(db: SupabaseClient, cutoff:number, rows:CountryFunnelRow[], accounts:Account[],
  landings:SourceLanding[], house:Set<string>, blocked:Set<string>) {
  const days = growthDays(cutoff,rows)
  const byDay = new Map(days.map(day => [day.day,day]))
  // The existing 21-day read already includes every timestamp. Compare the
  // same portion of each Brasília day, without disclosing identities or doing more I/O.
  const limits = new Map(days.map((day,i) => [day.day, cutoff - i*86_400_000]))
  for (const day of days) day.toTime = {accounts:0,first:0,filteredVisits:0,starts:0,newPayers:0,scored:0,score:null}
  function atClock(date:string, key = brasilDay(date)) {
    return Date.parse(date) <= (limits.get(key) ?? -Infinity) ? byDay.get(key)?.toTime : undefined
  }
  for (const account of new Map(accounts.map(a=>[a.id,a])).values()) {
    const part = atClock(account.created_at)
    if (part) part.accounts++
  }
  const start = days[days.length-1].day + 'T00:00:00-03:00'
  const until = new Date(cutoff).toISOString()
  const route = '/api/admin/fluxo-pais'
  const films = () => db.from('videos').select('id,user_id,created_at,video_url,final_video_url,engine_used,render_id')
    .eq('status','completed').in('quality_mode',FILM_QUALITIES).or('video_url.not.is.null,final_video_url.not.is.null')
  const [period, orders, notes, subscriptions] = await Promise.all([
    lerPeriodoCheckout(db,readAll,Date.parse(start),cutoff,route),
    readAll<Video>(() => films().gte('created_at',start).lte('created_at',until),{table:'videos',route}),
    readAll<Review>(() => db.from('film_review_notes').select('link,quando,nota,updated_at,fonte')
      .eq('produto','filme').eq('fonte','gemini').not('nota','is',null).gte('quando',start).lte('quando',until),
      {table:'film_review_notes',key:['link','fonte','updated_at','nota'],route}),
    readAll<Subscription>(() => db.from('events').select('user_id,name,created_at,metadata')
      .in('name',['subscription_ended','payment_success','subscription_invoice_paid']).gte('created_at',start).lte('created_at',until),{table:'events',route})
  ])
  const recent = (orders.data ?? []).filter(v => v.user_id && !house.has(v.user_id) && (v.video_url || v.final_video_url))
  const owners = [...new Set(recent.map(v => v.user_id))]
  const earlierOwners = new Set<string>()
  for (let i=0;i<owners.length;i+=100) {
    const old = await readAll<Video>(() => films().in('user_id',owners.slice(i,i+100)).lt('created_at',start),{table:'videos',route})
    for (const v of old.data ?? []) if (v.video_url || v.final_video_url) earlierOwners.add(v.user_id)
  }
  const signed = new Map(accounts.map(a => [a.id,brasilDay(a.created_at)]))
  for (const v of recent.sort((a,b) => Date.parse(a.created_at)-Date.parse(b.created_at) || a.id.localeCompare(b.id))) {
    if (earlierOwners.has(v.user_id)) continue
    earlierOwners.add(v.user_id)
    const day = byDay.get(brasilDay(v.created_at))!
    day.first++
    const part = atClock(v.created_at,day.day)
    if (part) part.first++
    if (signed.get(v.user_id) === day.day) day.firstFromNew++
  }
  const reviewed = new Map<string,Review>()
  for (const n of (notes.data ?? []).sort((a,b) => Date.parse(a.quando)-Date.parse(b.quando) ||
    Date.parse(a.updated_at || a.quando)-Date.parse(b.updated_at || b.quando) || (a.fonte ?? '').localeCompare(b.fonte ?? '') || Number(a.nota)-Number(b.nota))) reviewed.set(n.link,n)
  const candidates = new Map<string,Map<string,ReviewedVideo>>()
  const links = [...reviewed.keys()]
  for (let i=0;i<links.length;i+=60) {
    const batch = links.slice(i,i+60)
    const fields = ['video_url','final_video_url'] as const
    const matchedFields = await Promise.all(fields.map(async field => {
      const matches = await readAll<ReviewedVideo>(() => db.from('videos')
        .select('id,user_id,created_at,video_url,final_video_url,engine_used,render_id,status,quality_mode')
        .in(field,batch),{table:'videos',route})
      return {field, videos:matches.data ?? []}
    }))
    for (const {field,videos} of matchedFields) {
      for (const v of videos) {
        const link=v[field]
        if (!link) continue
        const found=candidates.get(link) ?? new Map<string,ReviewedVideo>()
        found.set(v.id,v)
        candidates.set(link,found)
      }
    }
  }
  const ownerIds = [...new Set([...candidates.values()].flatMap(matches => [...matches.values()].map(v=>v.user_id)).filter(Boolean))]
  const [profiles, banned] = await Promise.all([readFilmBatches(ownerIds, async batch => (await readAll<{id:string;email:string|null}>(()=>
    db.from('profiles').select('id,email').in('id',batch),{table:'profiles',route})).data ?? []), readBlockedUserIds(db, ownerIds, cutoff, true).catch(() => null)])
  const emails = new Map(profiles.map(profile=>[profile.id,profile.email?.trim()]))
  const scoredFilms = new Map<string,Video>()
  const noteByFilm = new Map<string,Review>()
  for (const note of [...reviewed.values()].sort((a,b)=>Date.parse(a.quando)-Date.parse(b.quando) ||
    Date.parse(a.updated_at || a.quando)-Date.parse(b.updated_at || b.quando) || a.link.localeCompare(b.link))) {
    const matches=candidates.get(note.link)
    const video=matches?.size===1 ? matches.values().next().value : undefined
    if (video && (banned?.has(video.user_id) || house.has(video.user_id) || isInternalEmail(emails.get(video.user_id)))) continue
    if (!banned || !video || !emails.get(video.user_id)) {
      const day=byDay.get(brasilDay(note.quando))
      if (day) day.unverifiedReviews++
      continue
    }
    if (video.status!=='completed' || !video.quality_mode?.startsWith('cinematic')) continue
    scoredFilms.set(video.id,video)
    noteByFilm.set(video.id,note)
  }
  const missing = [...scoredFilms.values()].filter(v => !verifiedFilmEngine(v.engine_used))
  const [receipts15, events] = await Promise.all([
    readFilm15Receipts(db, missing, route).catch(() => new Map<string,Film15Receipt>()),
    readFilmEngineEvents(db, missing.flatMap(v => v.render_id ? [v.render_id] : []), route),
  ])
  for (const v of scoredFilms.values()) {
    const note = noteByFilm.get(v.id)!
    const grade = filmNoteScore(note.nota)
    if (grade===null) continue
    const day = byDay.get(brasilDay(note.quando))!
    day.score = ((day.score ?? 0)*day.scored+grade)/(day.scored+1)
    day.scored++
    const part = atClock(note.quando,day.day)
    if (part) {
      part.score = ((part.score ?? 0)*part.scored+grade)/(part.scored+1)
      part.scored++
    }
    if (grade >= 8) day.good++
    const actual = receipts15.get(v.id)?.engine ?? verifiedFilmEngine(v.engine_used, v.render_id ? events.get(v.render_id) : undefined)
    const engine = engineLabelFor(null,actual) || 'Sem recibo'
    const item = day.engines[engine] ?? {n:0,sum:0}
    item.n++
    item.sum += grade
    day.engines[engine] = item
  }
  const first = new Map<string,SourceLanding>()
  for (const l of landings) {
    if (!l.session_id) continue
    const earlier = first.get(l.session_id)
    if (!earlier || Date.parse(l.created_at)<Date.parse(earlier.created_at)) first.set(l.session_id,l)
  }
  for (const l of first.values()) {
    const day = byDay.get(brasilDay(l.created_at))
    if (!day) continue
    day.visits++
    if (pousoEhRobo(l)) {
      day.bots++
      // KINEO-ROBOS-0912 — robô de User-Agent de navegador marcado pelo país + origem: rótulo próprio, o que a regra mede.
      // KINEO-VISITA-REAL-1012 — pouso frio no cadastro (com bot_reason gravado ou reconhecido nas linhas antigas).
      const frio = l.bot_reason === BOT_REASON_POUSO_FRIO || (l.is_bot !== 'true' && ehPousoFrioCadastro(l.path, l))
      const family = frio ? 'Cadastro sem origem' : l.bot_reason === BOT_REASON_SEM_ORIGEM ? 'CN/SG/HK sem origem' : l.bot_family && botFamilies.has(l.bot_family) ? l.bot_family : 'Sem identificação'
      day.botFamilies[family] = (day.botFamilies[family] ?? 0)+1
    }
  }
  days[0].visits24h = 0
  for (const l of firstHumanLandings(cutoff,landings,blocked).values()) {
    const day = byDay.get(brasilDay(l.created_at))
    const part = atClock(l.created_at,day?.day)
    if (part) part.filteredVisits++
    if (Date.parse(l.created_at) > cutoff - 86_400_000) days[0].visits24h++
    if (!day || Date.parse(l.created_at)<COUNTRY_START || !paisDaListaConfirmado(l.country)) continue
    const raw = landingSessionSourceClass(l,l.path)
    const source = /chatgpt|openai/.test(raw) ? 'ChatGPT' : /google|bing|search|organic|seo|duckduckgo/.test(raw) ? 'Busca' : raw === 'direct' ? 'Direto' : 'Outras origens'
    day.sources[source] = (day.sources[source] ?? 0)+1
  }
  const checkoutsByDay = eventsByDay(period.eventos)
  const subscriptionsByDay = eventsByDay((subscriptions.data ?? []).filter(e => e.user_id && !house.has(e.user_id) && (e.metadata?.source==='stripe_webhook' || vendaDaApple(e))))
  // Look up earlier receipts only for accounts with a possible conversion in view.
  const charges = [...subscriptionsByDay.values()].flat().filter(e=>e.name!=='subscription_ended')
  const subscriberIds = [...new Set(charges.map(e=>e.user_id))]
  for (let i=0; i<subscriberIds.length; i+=100) {
    const prior = await readAll<Subscription>(() => db.from('events').select('user_id,name,created_at,metadata')
      .in('user_id',subscriberIds.slice(i,i+100)).in('name',['payment_success','subscription_invoice_paid'])
      .lt('created_at',start),{table:'events',route})
    charges.push(...(prior.data ?? []))
  }
  const newByDay = eventsByDay(firstPaidSubscriptions(charges))
  for (const day of days) {
    const checkout = classificarCheckouts({...period,eventos:checkoutsByDay.get(day.day) ?? []})
    const limit = limits.get(day.day)!
    const events = (checkoutsByDay.get(day.day) ?? []).filter(e=>Date.parse(e.created_at)<=limit)
    day.toTime!.starts = events.length ? classificarCheckouts({...period,eventos:events}).pessoas : 0
    day.toTime!.newPayers = (newByDay.get(day.day) ?? []).filter(e=>Date.parse(e.created_at)<=limit).length
    day.starts = checkout.pessoas
    day.paid = checkout.pagou
    const ended = new Set<string>()
    for (const e of subscriptionsByDay.get(day.day) ?? []) {
      if (e.name==='subscription_ended' && e.metadata?.subscription_ref) ended.add(e.user_id)
    }
    day.newPayers = newByDay.get(day.day)?.length ?? 0
    day.ends = ended.size
  }
  // Distinct within each week. Never send identities or a weekly sum of daily people.
  for (const start of [1,8]) {
    const week = days.slice(start,start+7)
    if (week.length !== 7) continue
    const eventos = week.flatMap(d => checkoutsByDay.get(d.day) ?? [])
    week[0].weekStarts = classificarCheckouts({...period,eventos}).pessoas
  }
  // Compare presence at the same Brasília clock time, in the same five-minute window.
  // An OR of bounded intervals avoids downloading fourteen days of browser activity.
  const windows = days.slice(1).map((day,index) => {
    const end = cutoff - (index+1)*86_400_000
    return {day,start:end-300_000,end}
  })
  const intervals = windows.map(w => 'and(created_at.gte.'+new Date(w.start).toISOString()+',created_at.lte.'+new Date(w.end).toISOString()+')').join(',')
  const activity = await readAll<VisitEvent>(() => db.from('events').select('user_id,session_id,path,name,created_at,is_bot:metadata->>is_bot')
    .not('user_id','is',null).not('session_id','is',null).or(intervals),{route,table:'events'})
  const browser = (activity.data ?? []).filter(countsForOnline)
  const ids = [...new Set(browser.map(e=>e.user_id!))].filter(id => !house.has(id))
  const eligible = new Set<string>()
  for (let i=0;i<ids.length;i+=100) {
    const found = await readAll<{id:string}>(()=>db.from('profiles').select('id').in('id',ids.slice(i,i+100)).not('email','is',null),{route,table:'profiles'})
    for (const p of found.data ?? []) eligible.add(p.id)
  }
  for (const w of windows) w.day.online = new Set(browser.filter(e=>{
    const at = Date.parse(e.created_at)
    return eligible.has(e.user_id!) && w.start<=at && at<=w.end
  }).map(e=>e.user_id)).size
  return days
}
