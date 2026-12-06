import { dayRange, type CountryFunnelRow } from './fluxoPaisComprador'
import { diaDeBrasilia } from '@/lib/growth/checkoutSaida3011'

type DateValue = number | null
export const ADMIN_NUMEROS_0612 = true
export type GrowthDay = {
  day: string; newPayers: number; ends: number; starts: number; paid: number
  first: number; firstFromNew: number; accounts: number; buyers: number
  scored: number; score: DateValue; good: number; engines: Record<string, {n:number;sum:number}>
  traffic: DateValue; sources: Record<string, number>; visits: number; bots: number
  botFamilies: Record<string, number>; online: DateValue
}
export const brasilDay = (at: string | number) => diaDeBrasilia(new Date(at))

export function growthDays(cutoff: number, rows: CountryFunnelRow[]) {
  return dayRange(cutoff).slice(0,14).map(start => {
    const day = brasilDay(start)
    const row = rows.find(item => item.day === day)
    if (!row) throw Error('Dia ausente no fluxo por país')
    return { day, newPayers:0, ends:0, starts:0, paid:0, first:0, firstFromNew:0,
      accounts:row.accounts, buyers:row.cohort, scored:0, score:null, good:0, engines:{},
      traffic:row.listedVisits, sources:{}, visits:0, bots:0, botFamilies:{}, online:null } as GrowthDay
  })
}

export function precedingAverage(values: DateValue[]) {
  const previous = values.slice(1,8)
  return previous.length === 7 && previous.every((n): n is number => n !== null)
    ? previous.reduce((sum,n) => sum + n,0) / 7 : null
}
