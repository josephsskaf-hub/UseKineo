// KINEO-ADMIN-NUMEROS-0311 — fundador 03/11: "coloca todos esses dados também no admin na 1ª página, lado esquerdo as pessoas que entram, lado direito os números da empresa".
// A conta inteira mora na RPC admin_numeros_empresa, que conta no banco. A lista de contas internas continua só em lib/internalAccounts.ts e viaja por parâmetro.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { INTERNAL_EXACT_EMAILS, INTERNAL_LIKE_PATTERNS } from '@/lib/internalAccounts'
import { createLiveCache } from '@/lib/admin/liveCache'
import { readAll } from '@/lib/supabase/readAll'
import { readBlockedUserIds, readFilmBatches, readFilmEngineEvents, readFilmNotes } from '@/lib/admin/filmNotesRead'
import { verifiedFilmEngine } from '@/lib/engineLabel'
import type { NumerosEmpresa } from '@/lib/admin/numerosEmpresa'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store' // rota só-GET no Next 14.2: sem isto, a leitura do banco fica guardada até a próxima publicação

const cache = createLiveCache<NumerosEmpresa>(5 * 60_000)
const noteCache = createLiveCache<NumerosEmpresa['cadastros']>(45_000)
const blockedCache = createLiveCache<string[]>(45_000)
const route = '/api/admin/numeros-empresa'
type Film = { id: string; user_id: string; video_url: string | null; created_at: string; engine_used: string | null; render_id: string | null }

export async function GET() {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !isAdminEmail(user.email)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const admin = serviceClient()
    if (!admin) return NextResponse.json({ error: 'Service unavailable' }, { status: 503 })
    const data = await cache.get(async () => {
      const { data: linhas, error } = await admin.rpc('admin_numeros_empresa', { p_exact_emails: INTERNAL_EXACT_EMAILS, p_like_patterns: INTERNAL_LIKE_PATTERNS })
      if (error) throw new Error(error.message)
      return linhas as NumerosEmpresa
    })
    const [enriched, blockedIds] = await Promise.all([
      noteCache.get(async () => {
        const links = data.cadastros.flatMap(c => c.filme ? [c.filme] : [])
        const films = await readFilmBatches(links, async batch => (await readAll<Film>(() => admin.from('videos')
          .select('id,user_id,video_url,created_at,engine_used,render_id')
          .eq('status', 'completed').in('video_url', batch).order('created_at', { ascending: false }) as never,
        { route, table: 'videos' })).data ?? [])
        const byAccountAndLink = new Map<string, Film>()
        for (const film of films) {
          const key = JSON.stringify([film.user_id, film.video_url])
          if (!byAccountAndLink.has(key)) byAccountAndLink.set(key, film)
        }
        const matched = data.cadastros.flatMap(c => {
          const film = byAccountAndLink.get(JSON.stringify([c.id, c.filme]))
          return film ? [film] : []
        })
        const [scores, receipts] = await Promise.all([
          readFilmNotes(admin, matched, route),
          readFilmEngineEvents(admin, matched.flatMap(film => film.render_id && !verifiedFilmEngine(film.engine_used) ? [film.render_id] : []), route),
        ])
        return data.cadastros.map(c => {
          const film = byAccountAndLink.get(JSON.stringify([c.id, c.filme]))
          return film ? {
            ...c,
            motor: verifiedFilmEngine(film.engine_used, film.render_id ? receipts.get(film.render_id) : undefined),
            filmNotes: scores.get(film.id),
            filmDeliveredAt: film.created_at,
          } : c
        })
      }).catch(() => data.cadastros),
      blockedCache.get(async () => [
        ...await readBlockedUserIds(admin, data.cadastros.flatMap(c => c.id ? [c.id] : [])),
      ]).catch(() => [] as string[]),
    ])
    const blockedUsers = new Set(blockedIds)
    const cadastros = blockedUsers.size > 0 ? enriched.filter(c => !blockedUsers.has(c.id)) : enriched
    return NextResponse.json({ ...data, cadastros }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (e) {
    console.error('[admin/numeros-empresa] failed:', e instanceof Error ? e.message : String(e))
    return NextResponse.json({ error: 'Failed to load company numbers.' }, { status: 500 })
  }
}
