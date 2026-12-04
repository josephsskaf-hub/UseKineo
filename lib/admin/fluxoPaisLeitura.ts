import type { SupabaseClient } from '@supabase/supabase-js'
import { FILM_QUALITIES } from '@/lib/billing/loadCreditBalanceNotice'
import { isInternalEmail, INTERNAL_EXACT_EMAILS, INTERNAL_LIKE_PATTERNS } from '@/lib/internalAccounts'
import { paisDaListaConfirmado } from '@/lib/freeFilmPolicy'
import { readAll } from '@/lib/supabase/readAll'
import { BASELINE_DAY, BASELINE_END, buyerTrafficGoal, countryFunnel, dayRange, type Account, type Action, type Film, type Landing } from './fluxoPaisComprador'

const route = '/api/admin/fluxo-pais'
export async function readCountryFunnel(db: SupabaseClient, cutoff = Date.now()) {
  const since = new Date(dayRange(cutoff)[20]).toISOString(), until = new Date(cutoff).toISOString()
  const profiles = await readAll<Account & {email:string | null}>(() => db.from('profiles').select('id,email,created_at,signup_country').gte('created_at',since).lte('created_at',until), {route,table:'profiles'})
  const accounts = (profiles.data ?? []).filter(p => !!p.email && !isInternalEmail(p.email))
  const knownHouse = [...INTERNAL_EXACT_EMAILS,...INTERNAL_LIKE_PATTERNS].map(p => 'email.ilike.'+p).join(',')
  const house = await readAll<{id:string;email:string}>(() => db.from('profiles').select('id,email').or(knownHouse), {route,table:'profiles'})
  const internals = (house.data ?? []).filter(p => isInternalEmail(p.email)).map(p => p.id)
  async function visits(start:string,end:string) {
    const landing = await readAll<Landing>(() => db.from('events').select('session_id,user_id,created_at,path,country:metadata->>country,is_bot:metadata->>is_bot').eq('name','landing_session_started').gte('created_at',start).lte('created_at',end), {route,table:'events'})
    const blocked = new Set<string>()
    for (let i=0; i<internals.length; i+=100) {
      const {data} = await readAll<{session_id:string}>(() => db.from('events').select('session_id').in('user_id',internals.slice(i,i+100)).not('session_id','is',null).gte('created_at',start).lte('created_at',end),{route,table:'events'})
      for (const e of data ?? []) blocked.add(e.session_id)
    }
    return {landings:landing.data ?? [],blocked}
  }
  const current = await visits(since,until)
  const ids = accounts.filter(p => paisDaListaConfirmado(p.signup_country)).map(p => p.id)
  const films: Film[] = [], events: Action[] = []
  for (let i=0; i<ids.length; i+=100) {
    const batch = ids.slice(i,i+100)
    const [f,e] = await Promise.all([
      readAll<Film>(() => db.from('videos').select('id,user_id,created_at').in('user_id',batch).eq('status','completed').in('quality_mode',FILM_QUALITIES).or('video_url.not.is.null,final_video_url.not.is.null').gte('created_at',since).lte('created_at',until),{route,table:'videos'}),
      readAll<Action>(() => db.from('events').select('name,user_id,created_at,metadata').in('user_id',batch).in('name',['video_downloaded','checkout_started','payment_success','subscription_invoice_paid']).gte('created_at',since).lte('created_at',until),{route,table:'events'}),
    ])
    films.push(...(f.data ?? [])); events.push(...(e.data ?? []))
  }
  const rows = countryFunnel(cutoff,accounts,current.landings,current.blocked,films,events)
  let historicalBase: number | null = null
  if (cutoff >= BASELINE_END && !rows.some(r => r.day === BASELINE_DAY)) {
    const fixed = await visits(new Date(BASELINE_END - 86400000).toISOString(),new Date(BASELINE_END - 1).toISOString())
    historicalBase = countryFunnel(BASELINE_END - 1,[],fixed.landings,fixed.blocked,[],[])[0].listedVisits
  }
  return {cutoff, rows, goal:buyerTrafficGoal(rows,cutoff,historicalBase)}
}
