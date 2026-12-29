// Separate the failed render snapshot from the real per-film idea and tab return.
import { randomUUID } from 'node:crypto'
import { createOfflineLoader } from './offline-ts-loader.mjs'

function memory() {
  const data = new Map()
  return {
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: k => data.delete(k),
  }
}

export function qualityEditor(owner = 'owner') {
  const destinations = [], location = { search: '', hash: '', replace: href => destinations.push(href) }
  const window = { location, sessionStorage: memory() }
  const load = createOfflineLoader({ globals: { window, localStorage: memory(), crypto: { randomUUID } } })
  const { editorForDraft, peekFilmDraft } = load('lib/create/libraryFilmDraft.ts')
  const { guardarIdeiaDoFilme, lerIdeiaDoFilme } = load('lib/create/ideiaPorFilme2912.ts')
  return {
    destinations, save: guardarIdeiaDoFilme, peek: peekFilmDraft,
    scope: { initialUserId: owner, lerIdeiaDoFilme, editorForDraft, window },
  }
}
