import type { SupabaseClient } from '@supabase/supabase-js'
import { readAll } from '@/lib/supabase/readAll'
import { completedFilmRows } from '@/lib/growth/libraryFilmShelf'
import { NEXT_STEP_SHOWN, NEXT_STEP_CLICKED } from '@/lib/growth/filmNextSteps'

export type WindowFilm = {id:string;user_id:string;created_at:string}
type SavedFilm = WindowFilm & {render_id:string | null}
type Step = {name:string;user_id:string;created_at:string;video_id:string;surface:string;suggestion:string}
export type SecondFilmWindow = {all:{accounts:number;second:number}; shown:{accounts:number;second:number}; clicked:{accounts:number;second:number}; pending:number; unknown?:number}
const hours72 = 72 * 3600_000
export function secondFilmWindow(films:WindowFilm[], steps:Step[], since:number, cutoff:number):SecondFilmWindow {
  const result = {all:{accounts:0,second:0},shown:{accounts:0,second:0},clicked:{accounts:0,second:0},pending:0}
  const byOwner = new Map<string,WindowFilm[]>()
  const byFilm = new Map<string,Step[]>()
  for (const film of films) {
    if (!byOwner.has(film.user_id)) byOwner.set(film.user_id,[])
    byOwner.get(film.user_id)!.push(film)
  }
  for (const step of steps) {
    if (!byFilm.has(step.video_id)) byFilm.set(step.video_id,[])
    byFilm.get(step.video_id)!.push(step)
  }
  for (const [owner,items] of byOwner) {
    const distinct = [...new Map(items.map(f=>[f.id,f])).values()].sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at)||a.id.localeCompare(b.id))
    const first = distinct[0], start = Date.parse(first.created_at)
    if (!(start>=since && start<=cutoff)) continue
    const end = start + hours72
    if (end>cutoff) { result.pending++; continue }
    const second = distinct[1] ? Date.parse(distinct[1].created_at) : Infinity
    const reached = second <= end ? 1 : 0
    result.all.accounts++
    result.all.second += reached
    const touches = (byFilm.get(first.id) || []).filter(e=> e.user_id===owner && ['library','delivery'].includes(e.surface)
      && ['continue','related'].includes(e.suggestion) && Date.parse(e.created_at)>=start && Date.parse(e.created_at)<=Math.min(end,second))
    for (const [group,event] of [['shown',NEXT_STEP_SHOWN],['clicked',NEXT_STEP_CLICKED]] as const) {
      if (!touches.some(t=>t.name===event)) continue
      result[group].accounts++
      result[group].second += reached
    }
  }
  return result
}

// The canonical status route saves a NEW videos row with render_id after the MP4 is ready.
// A legacy row without a render id cannot establish when its status changed to completed.
export function deliveryTimes(films:SavedFilm[]) {
  const unknown = new Set(films.filter(f => !f.render_id).map(f => f.user_id))
  return {films:films.filter(f=>!unknown.has(f.user_id)),unknown:unknown.size}
}

export async function readSecondFilmWindow(db:SupabaseClient, since:string, until:string, house:Set<string>) {
  const route = '/api/admin/fluxo-pais'
  const recent = await readAll<{user_id:string}>(() => completedFilmRows(db,'user_id').gte('created_at',since).lte('created_at',until),{route,table:'videos'})
  const ids = [...new Set((recent.data ?? []).map(f=>f.user_id).filter(id=>id && !house.has(id)))]
  const films:SavedFilm[]=[], steps:Step[]=[]
  for (let i=0;i<ids.length;i+=100) {
    const batch=ids.slice(i,i+100)
    const [history,events]=await Promise.all([
      readAll<SavedFilm>(()=>completedFilmRows(db,'id,user_id,created_at,render_id').in('user_id',batch).lte('created_at',until),{route,table:'videos'}),
      readAll<Step>(()=>db.from('events').select('name,user_id,created_at,video_id:metadata->>video_id,surface:metadata->>surface,suggestion:metadata->>suggestion')
        .in('user_id',batch).in('name',[NEXT_STEP_SHOWN,NEXT_STEP_CLICKED]).gte('created_at',since).lte('created_at',until),{route,table:'events'})
    ])
    films.push(...(history.data ?? []))
    steps.push(...(events.data ?? []))
  }
  const timed=deliveryTimes(films)
  return {...secondFilmWindow(timed.films,steps,Date.parse(since),Date.parse(until)),unknown:timed.unknown}
}
