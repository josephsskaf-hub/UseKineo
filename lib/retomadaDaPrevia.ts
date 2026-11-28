import { PREVIA_RESUME_STORAGE_KEY } from '@/lib/scenePreview'
import { previaResumeValid, type PreviaResume } from '@/lib/previaDoEpisodio'

const prefix = PREVIA_RESUME_STORAGE_KEY + ':owner:'
const accountKey = (owner: string) => prefix + encodeURIComponent(owner)
const draftKey = (owner: string, preview: string) => accountKey(owner) + ':draft:' + encodeURIComponent(preview)

function readDraft(key: string, owner: string): PreviaResume | null {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    return owner && previaResumeValid(raw, Date.now()) && raw.ownerId === owner ? raw : null
  } catch { return null }
}

export function draftForPreview(owner: string, previewId: string): PreviaResume | null {
  try {
    const saved = readDraft(draftKey(owner, previewId), owner)
    if (saved?.previewId === previewId) return saved
    // The previous release stored a single draft. Only migrate a verified match.
    const old = readDraft(PREVIA_RESUME_STORAGE_KEY, owner)
    return old?.previewId === previewId ? old : null
  } catch { return null }
}

export function savePreviewDraft(draft: PreviaResume) {
  if (!draft.ownerId || !previaResumeValid(draft, Date.now())) return
  const account = accountKey(draft.ownerId)
  const key = draftKey(draft.ownerId, draft.previewId ?? 'current')
  try {
    // Remove expired scripts for this account when it saves another preview.
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const item = localStorage.key(i)
      if (item?.startsWith(account + ':draft:') && !readDraft(item, draft.ownerId)) localStorage.removeItem(item)
    }
    localStorage.setItem(key, JSON.stringify(draft))
    localStorage.setItem(account, key)
    sessionStorage.setItem(account, key)
  } catch { /* Storage can be unavailable during private browsing. */ }
}

export function selectedPreviewDraft(owner: string): PreviaResume | null {
  if (!owner) return null
  try {
    const account = accountKey(owner)
    const key = sessionStorage.getItem(account) ?? localStorage.getItem(account)
    if (!key) return readDraft(PREVIA_RESUME_STORAGE_KEY, owner)
    return key.startsWith(account + ':draft:') ? readDraft(key, owner) : null
  } catch { return null }
}

export function dismissPreviewDraft(draft: PreviaResume) {
  if (!draft.ownerId) return
  try {
    const account = accountKey(draft.ownerId)
    const key = draftKey(draft.ownerId, draft.previewId ?? 'current')
    localStorage.removeItem(key)
    if (localStorage.getItem(account) === key) localStorage.removeItem(account)
    if (sessionStorage.getItem(account) === key) sessionStorage.removeItem(account)
    const old = readDraft(PREVIA_RESUME_STORAGE_KEY, draft.ownerId)
    if (old && old.previewId === draft.previewId) localStorage.removeItem(PREVIA_RESUME_STORAGE_KEY)
  } catch { /* Nothing else to dismiss. */ }
}
