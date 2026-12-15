import { normalizeInternalRedirect } from '@/lib/authRedirect'
import { validFilmDraftId } from '@/lib/create/homeFilmSignupReceipt'

// Only re-open the public editor, never replay the original action. The key is
// opaque and local. Drop account IDs, prompts, autostart, payment and tracking flags.
export function editorReturn(raw: string | null | undefined) {
  const path = normalizeInternalRedirect(raw)
  if (!path || path !== raw || path.length > 4096 || path.includes('#')) return null
  const [page, query] = path.split('?')
  if (page !== '/create/cartoon' && page !== '/create/film') return null
  const q = new URLSearchParams(query)
  const draft = q.get('draft')
  if (!validFilmDraftId(draft) || q.getAll('draft').length !== 1) return null
  const flags = [...q.getAll('volta'), ...q.getAll('resume')]
  if (flags.length !== 1 || flags[0] !== '1') return null
  const cartoon = page === '/create/cartoon'
  if (!cartoon && !q.has('volta')) return null
  return { draft, cartoon, href: page + '?draft=' + draft + (cartoon ? '&resume=1' : '&volta=1') }
}
