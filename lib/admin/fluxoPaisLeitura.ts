import type { SupabaseClient } from '@supabase/supabase-js'
import { FILM_QUALITIES } from '@/lib/billing/loadCreditBalanceNotice'
import { isInternalEmail, INTERNAL_EXACT_EMAILS, INTERNAL_LIKE_PATTERNS } from '@/lib/internalAccounts'
import { paisDaListaConfirmado } from '@/lib/freeFilmPolicy'
import { POSTGREST_PAGE_SIZE, readAll } from '@/lib/supabase/readAll'
import { emLotes } from './emLotes'
import { pedeAoBanco } from './ligacoesNoBanco'
import { readGrowthDays } from './readGrowthDays0612'
import { BASELINE_DAY, BASELINE_END, buyerTrafficGoal, countryFunnel, dayRange, type Account, type Action, type Film, type Landing } from './fluxoPaisComprador'
import { purchaseDays, purchaseEventNames, type PurchaseEvent } from './compraPorDia'
import { LIBRARY_NEXT_STEPS_0412 } from '@/lib/growth/filmNextSteps'
import { readSecondFilmWindow } from './secondFilmWindow'

const route = '/api/admin/fluxo-pais'

// KINEO-PAINEL-LEITURA-2312 — uma página de 21 dias ordenada por id fazia o banco percorrer a tabela
// de eventos inteira e, com o banco ocupado, passar do limite de 8 s. Cada dia é uma leitura curta.
export function janelasPorDia(start:string, end:string) {
  const first = Date.parse(start), stop = Date.parse(end), dia = 86_400_000
  const pieces: {start:string; end:string; last:boolean}[] = []
  for (let at=first; at===first || at<stop; at+=dia) {
    const last = at+dia >= stop
    pieces.push({start:new Date(at).toISOString(), end:new Date(last ? stop : at+dia).toISOString(), last})
  }
  return pieces
}

export async function readCountryFunnel(db: SupabaseClient, cutoff = Date.now(), growthOnly = false,
  timing?: (stage:'entradas'|'sessoes'|'indicadores') => void) {
  const since = new Date(dayRange(cutoff)[20]).toISOString(), until = new Date(cutoff).toISOString()
  const knownHouse = [...INTERNAL_EXACT_EMAILS,...INTERNAL_LIKE_PATTERNS].map(p => 'email.ilike.'+p).join(',')
  const profilesRead = () => readAll<Account & {email:string | null}>(() => db.from('profiles').select('id,email,created_at,signup_country').gte('created_at',since).lte('created_at',until), {route,table:'profiles'})
  const houseRead = () => readAll<{id:string;email:string}>(() => db.from('profiles').select('id,email').or(knownHouse), {route,table:'profiles'})
  // KINEO-VISITA-REAL-1012 — a origem vem junto para o admin reconhecer o pouso frio no cadastro (pousoEhRobo).
  const landingColumns = 'session_id,user_id,created_at,path,country:metadata->>country,is_bot:metadata->>is_bot,source:metadata->>source,referrer_host:metadata->>referrer_host,utm_source:metadata->>utm_source'
  const projectionGrowth = 'session_id,user_id,created_at,path,country:metadata->>country,is_bot:metadata->>is_bot,source:metadata->>source,referrer_host:metadata->>referrer_host,utm_source:metadata->>utm_source,surface:metadata->>surface,bot_family:metadata->>bot_family,bot_reason:metadata->>bot_reason'
  const readLandings = async (start:string,end:string) => {
    const pieces = await emLotes(janelasPorDia(start,end), 4, piece => readAll<Landing>(() => {
      const events = db.from('events')
      const projected = growthOnly ? events.select(projectionGrowth) : events.select(landingColumns)
      const from = projected.eq('name','landing_session_started').gte('created_at',piece.start)
      return piece.last ? from.lte('created_at',piece.end) : from.lt('created_at',piece.end)
    }, {route,table:'events'}))
    return {data:pieces.flatMap(piece => piece.data ?? []), error:null}
  }
  // Exclude free-text replies, email, IP and full metadata from the new report.
  const projection = 'name,user_id,session_id,path,created_at,country:metadata->>country,is_bot:metadata->>is_bot,ua_class:metadata->>ua_class,prefetch:metadata->>prefetch,stripe:metadata->>stripe_session_id,surface:metadata->>checkout_entry_surface,taps:metadata->>taps_to_checkout,tap_origin:metadata->>taps_to_checkout_origin,variant:metadata->>variant,origin:metadata->>origin,question_surface:metadata->>surface,reason:metadata->>reason,receipt:metadata->>receipt_id'
  const internalsRead = houseRead().then(house => (house.data ?? []).filter(p => isInternalEmail(p.email)).map(p => p.id))
  // KINEO-PAINEL-RAPIDO-2312 — no painel, as sessões da casa só dependem das contas da casa: andam junto das visitas.
  // 'sessoes' passa a medir só a espera que sobra depois das entradas.
  const [[profiles, internals, landing, purchase], blockedGrowth] = await Promise.all([
    Promise.all([profilesRead(),internalsRead,readLandings(since,until),
      growthOnly ? Promise.resolve({data:[]}) : readAll<PurchaseEvent>(() => db.from('events').select(projection).in('name',purchaseEventNames).gte('created_at',since).lte('created_at',until),{route,table:'events'})])
      .then(entries => { if (growthOnly) timing?.('entradas'); return entries }),
    growthOnly ? blockedSessions(since,until) : null,
  ])
  const accounts = (profiles.data ?? []).filter(p => !!p.email && !isInternalEmail(p.email))
  async function blockedSessions(start:string,end:string) {
    const blocked = new Set<string>(), team = await internalsRead
    const prontas = team.length ? await pedeAoBanco(db,'admin_sessoes_de_contas',{p_contas:team,p_de:start,p_ate:end},
      (data): data is string[] => Array.isArray(data)) : []
    if (prontas) return new Set(prontas)
    for (let i=0; i<team.length; i+=100) {
      const query = () => db.from('events').select('session_id').in('user_id',team.slice(i,i+100))
        .not('session_id','is',null).gte('created_at',start).lte('created_at',end)
      if (!growthOnly) {
        const {data} = await readAll<{session_id:string}>(query,{route,table:'events'})
        for (const e of data ?? []) blocked.add(e.session_id)
        continue
      }
      // Only membership matters. After a full page, every remaining event with
      // the last session ID represents a session we have already excluded.
      let after: string | undefined
      for (;;) {
        const page = query().order('session_id',{ascending:true}).limit(POSTGREST_PAGE_SIZE)
        const {data,error} = await (after === undefined ? page : page.gt('session_id',after))
        if (error || !data) throw Error('Falha ao ler sessões internas do período')
        for (const event of data) blocked.add(event.session_id)
        if (data.length < POSTGREST_PAGE_SIZE) break
        const last = data[data.length-1].session_id
        if (last === after) throw Error('Cursor de sessões internas não avançou')
        after = last
      }
    }
    return blocked
  }
  const ids = accounts.filter(p => paisDaListaConfirmado(p.signup_country)).map(p => p.id)
  async function readCohort() {
    const films: Film[] = [], events: Action[] = []
    for (let i=0; i<ids.length; i+=100) {
      const batch = ids.slice(i,i+100)
      const [f,e] = await Promise.all([
        readAll<Film>(() => db.from('videos').select('id,user_id,created_at').in('user_id',batch).eq('status','completed').in('quality_mode',FILM_QUALITIES).or('video_url.not.is.null,final_video_url.not.is.null').gte('created_at',since).lte('created_at',until),{route,table:'videos'}),
        readAll<Action>(() => db.from('events').select('name,user_id,created_at,metadata').in('user_id',batch).in('name',['video_downloaded','checkout_started','payment_success','subscription_invoice_paid']).gte('created_at',since).lte('created_at',until),{route,table:'events'}),
      ])
      films.push(...(f.data ?? [])); events.push(...(e.data ?? []))
    }
    return { films, events }
  }
  if (blockedGrowth) {
    const blocked = blockedGrowth
    timing?.('sessoes')
    const landings = landing.data ?? []
    const rows = countryFunnel(cutoff,accounts,landings,blocked,[],[])
    const days = await readGrowthDays(db,cutoff,rows,accounts,landings,new Set(internals),blocked)
    timing?.('indicadores')
    return {cutoff, days}
  }
  const [blocked,{films,events}] = await Promise.all([blockedSessions(since,until),readCohort()])
  const landings = landing.data ?? []
  const rows = countryFunnel(cutoff,accounts,landings,blocked,films,events)
  let historicalBase: number | null = null
  if (cutoff >= BASELINE_END && !rows.some(r => r.day === BASELINE_DAY)) {
    const start = new Date(BASELINE_END - 86400000).toISOString(), end = new Date(BASELINE_END - 1).toISOString()
    const [fixed,excluded] = await Promise.all([readLandings(start,end),blockedSessions(start,end)])
    historicalBase = countryFunnel(BASELINE_END - 1,[],fixed.data ?? [],excluded,[],[])[0].listedVisits
  }
  return {cutoff, rows, goal:buyerTrafficGoal(rows,cutoff,historicalBase),
    ...(LIBRARY_NEXT_STEPS_0412 ? {secondFilm:await readSecondFilmWindow(db,since,until,new Set(internals))} : {}),
    purchaseDays:purchaseDays(cutoff,landings,new Set(internals),blocked,purchase.data ?? [])}
}
