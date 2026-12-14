import { dayRange, type CountryFunnelRow } from './fluxoPaisComprador'
import { diaDeBrasilia } from '@/lib/growth/checkoutSaida3011'

type DateValue = number | null
export const ADMIN_NUMEROS_0612 = true
export type DayToTime = {
  accounts:number; first:number; filteredVisits:number; starts:number; newPayers:number; scored:number; score:number|null
}
export type GrowthDay = {
  toTime?:DayToTime
  day: string; newPayers: number; ends: number; starts: number; paid: number
  first: number; firstFromNew: number; accounts: number; buyers: number
  scored: number; score: DateValue; good: number; unverifiedReviews: number; engines: Record<string, {n:number;sum:number}>
  // Additive fields. A previous server snapshot may still lack these.
  filteredVisits?: number; visits24h?: number
  weekStarts?: number
  traffic: DateValue; sources: Record<string, number>; visits: number; bots: number
  botFamilies: Record<string, number>; online: DateValue
}
export const brasilDay = (at: string | number) => diaDeBrasilia(new Date(at))

export function growthDays(cutoff: number, rows: CountryFunnelRow[]) {
  return dayRange(cutoff).map(start => {
    const day = brasilDay(start)
    const row = rows.find(item => item.day === day)
    if (!row) throw Error('Dia ausente no fluxo por país')
    return { day, newPayers:0, ends:0, starts:0, paid:0, first:0, firstFromNew:0,
      accounts:row.accounts, buyers:row.cohort, scored:0, score:null, good:0, unverifiedReviews:0, engines:{},
      filteredVisits:row.visits, traffic:row.listedVisits, sources:{}, visits:0, bots:0, botFamilies:{}, online:null } as GrowthDay
  })
}

/** Zero is an observation. A missing day cannot stand in for zero in a weekly count. */
export function completedWeek(values: DateValue[], offset: number) {
  const week = values.slice(offset, offset + 7)
  if (week.length !== 7 || week.some(value => value === null)) return null
  return week.reduce<number>((sum, value) => sum + (value ?? 0), 0)
}

export function weeklyFilmScore(days: GrowthDay[]) {
  const week = days.slice(1, 8)
  if (week.length !== 7) return {mean:null, n:0}
  let sum = 0, n = 0
  for (const day of week) {
    if (day.score === null || !day.scored) continue
    sum += day.score * day.scored
    n += day.scored
  }
  return {mean:n ? sum/n : null, n}
}

export function precedingAverage(values: DateValue[]) {
  const previous = values.slice(1,8)
  return previous.length === 7 && previous.every((n): n is number => n !== null)
    ? previous.reduce((sum,n) => sum + n,0) / 7 : null
}

/** Same closed days as the trends, including on a cached reading across midnight. */
export function acquisitionTotals(days: GrowthDay[]) {
  const week = days.slice(1, 8)
  const total = (field: 'accounts' | 'filteredVisits') => week.length === 7 &&
    week.every(d => Number.isSafeInteger(d[field]) && d[field]! >= 0)
    ? week.reduce((sum, d) => sum + d[field]!, 0) : null
  const date = (d: GrowthDay) => d.day.slice(5).split('-').reverse().join('/')
  const last = days[0]?.visits24h
  return {
    range: week.length === 7 ? date(week[6]) + ' a ' + date(week[0]) : '7 dias fechados',
    accounts: total('accounts'), visits: total('filteredVisits'),
    last24: Number.isSafeInteger(last) && last! >= 0 ? last! : null,
  }
}

export const goalWeek = {start:'2026-12-14',end:'2026-12-20',newPayers:10,active:25,filteredVisits:1500,accounts:180,first:90}

export function weekProgress(days: GrowthDay[]) {
  const date = days[0]?.day
  if (!date || date < '2026-12-13' || date > '2026-12-27') return null
  const before = date < goalWeek.start
  const closed = date > goalWeek.end
  const dates = Array.from({length:7}, (_,i) => '2026-12-' + (14+i)).filter(day => day <= date)
  const rows = dates.map(day => days.find(d=>d.day===day))
  function count(key:'newPayers'|'filteredVisits'|'accounts'|'first') {
    return rows.every(d=>d && Number.isSafeInteger(d[key]) && d[key]!>=0)
      ? rows.reduce((n,d)=> n + d![key]!,0) : null
  }
  return {before,closed,newPayers:count('newPayers'),filteredVisits:count('filteredVisits'),accounts:count('accounts'),first:count('first')}
}
