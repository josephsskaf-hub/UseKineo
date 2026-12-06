import { dayRange, type CountryFunnelRow } from './fluxoPaisComprador'
import { diaDeBrasilia } from '@/lib/growth/checkoutSaida3011'

type DateValue = number | null
export const ADMIN_NUMEROS_0612 = true
export type GrowthDay = {
  day: string; newPayers: number; ends: number; starts: number; paid: number
  first: number; firstFromNew: number; accounts: number; buyers: number
  scored: number; score: DateValue; good: number; unverifiedReviews: number; engines: Record<string, {n:number;sum:number}>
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
      traffic:row.listedVisits, sources:{}, visits:0, bots:0, botFamilies:{}, online:null } as GrowthDay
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
