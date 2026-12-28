import { publicEditorSignup } from '@/lib/analytics'
// Keep the file in this tab through signup. A return URL contains only its random reference.
type Surface = 'clip' | 'ads' | 'cartoon' | 'image'
const ttl = 2 * 60 * 60 * 1000
const cartoonTransferKey = (ref: string) => 'kineo:cartoon:signup:' + ref
type Stored = { surface: Surface | 'credit'; at: number; fields: Record<string, string>; photos: File[]; cartoonOwner?: string | null; checkoutOwner?: string }
async function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('kineo-visitor-editor', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('drafts')
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
}
async function persistMediaDraft(surface: Stored['surface'], fields: Stored['fields'], photos: File[], checkoutOwner?: string, ref: string = crypto.randomUUID()) {
  const db = await database()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('drafts', 'readwrite')
      const store = tx.objectStore('drafts')
      const old = store.openCursor()
      old.onsuccess = () => {
        const cursor = old.result
        if (!cursor) return
        if (Date.now() - cursor.value.at >= ttl) cursor.delete()
        cursor.continue()
      }
      store.put({ surface, at: Date.now(), fields, photos, checkoutOwner, ...(surface === 'cartoon' ? { cartoonOwner: null } : {}) } satisfies Stored, ref)
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
    return ref
  } finally { db.close() }
}
// The tab keeps the random handle. Credit returns are never signup transfers.
export function saveCreditPhotos(owner: string, ref: string, photos: File[]) {
  return persistMediaDraft('credit', {}, photos, owner, ref)
}

export async function takeCreditPhotos(owner: string, ref: string): Promise<File[]> {
  const db = await database()
  try {
    return await new Promise<File[]>((resolve, reject) => {
      const tx = db.transaction('drafts', 'readwrite')
      const store = tx.objectStore('drafts')
      const get = store.get(ref)
      let photos: File[] = []
      get.onsuccess = () => {
        const d: Stored | undefined = get.result
        if (d?.surface !== 'credit' || d.checkoutOwner !== owner) return
        store.delete(ref)
        const age = Date.now() - d.at
        if (age >= 0 && age < ttl) photos = d.photos
      }
      tx.oncomplete = () => resolve(photos)
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}

export async function saveMediaDraft(surface: Surface, fields: Stored['fields'], photos: File[]) {
  const ref = await persistMediaDraft(surface, fields, photos)
  // The signup URL names the transfer. Only the initiating tab can claim it.
  if (surface === 'cartoon') sessionStorage.setItem(cartoonTransferKey(ref), String(Date.now() + ttl))
  const query = new URLSearchParams({ draft: ref })
  query.set(surface === 'cartoon' ? 'resume' : 'volta', '1')
  for (const [key, value] of new URLSearchParams(window.location.search)) {
    if (['entry', 'style', 'bf_template', 'bf_lang'].includes(key)) query.set(key, value)
  }
  return publicEditorSignup('/create/' + surface, query)
}

export function saveClipCheckoutDraft(owner: string, fields: Stored['fields'], photos: File[]) {
  return persistMediaDraft('clip', fields, photos, owner)
}

export async function readMediaDraft(surface: Surface, cartoonOwner?: string, checkoutOwner?: string): Promise<Stored | null> {
  const ref = new URLSearchParams(window.location.search).get('draft')
  if (!ref || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(ref) || (surface === 'cartoon' && !cartoonOwner)) return null
  if (surface === 'cartoon' && !(Number(sessionStorage.getItem(cartoonTransferKey(ref))) > Date.now())) return null
  const db = await database()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('drafts', surface === 'cartoon' ? 'readwrite' : 'readonly')
      const store = tx.objectStore('drafts')
      const get = store.get(ref)
      let result: Stored | null = null
      tx.onabort = () => reject(tx.error)
      tx.oncomplete = () => resolve(result)
      get.onsuccess = () => {
        const d: Stored | undefined = get.result
        if (d?.surface !== surface || !(Date.now() - d.at < ttl)) return
        if (d.checkoutOwner && d.checkoutOwner !== checkoutOwner) return
        if (surface === 'cartoon' && d.cartoonOwner !== cartoonOwner) {
          // Claim the explicit signup transfer in the same transaction as the read.
          // An older record with unknown ownership cannot be claimed safely.
          if (d.cartoonOwner !== null) return
          store.put({ ...d, cartoonOwner }, ref)
        }
        result = d
      }
    })
  } finally { db.close() }
}
