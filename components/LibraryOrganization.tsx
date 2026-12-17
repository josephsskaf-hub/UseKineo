'use client'

import { useMemo, useState } from 'react'
import { useLibraryFavorites } from './library/useLibraryFavorites'
import ControlIcon from './ControlIcon'
import { UiLabel, useUiCopy } from './InterfaceLanguage'

export type LibrarySort = 'newest' | 'oldest' | 'name'
export function libraryFormat(platform?: string | null): string {
  if (/(shorts|tiktok|reels|9:16)/i.test(platform ?? '')) return '9:16'
  if (/(youtube|landscape|16:9)/i.test(platform ?? '')) return '16:9'
  if (/(square|1:1)/i.test(platform ?? '')) return '1:1'
  if (/4:5/.test(platform ?? '')) return '4:5'
  return ''
}
export function organizeAssets<T extends { id: string }>(items: readonly T[], favorites: readonly string[], favoritesOnly: boolean, sort: LibrarySort, name: (item: T) => string): T[] {
  const result = items.filter(item => !favoritesOnly || favorites.includes(item.id))
  if (sort === 'oldest') result.reverse() // APIs supply newest first.
  if (sort === 'name') result.sort((a, b) => name(a).localeCompare(name(b)))
  return result
}
export function useLibraryOrganization(items: ReadonlyArray<{id:string}>, owner?: string) {
  const stars = useLibraryFavorites(items,owner)
  const favorites = useMemo(() => [...stars.favorites], [stars.favorites])
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [sort, setSort] = useState<LibrarySort>('newest')
  return { ...stars, favorites, favoritesOnly, setFavoritesOnly, sort, setSort }
}
export function LibraryOrganization({ state }: { state: ReturnType<typeof useLibraryOrganization> }) {
  const ui = useUiCopy()
  return <div className="library-organization">
    <button type="button" aria-pressed={state.favoritesOnly} onClick={() => state.setFavoritesOnly(!state.favoritesOnly)}><ControlIcon name="star" /><UiLabel>Favorites</UiLabel></button>
    <select aria-label={ui('Sort projects')} value={state.sort} onChange={e => state.setSort(e.target.value as LibrarySort)}>
      <option value="newest">{ui('Newest first')}</option><option value="oldest">{ui('Oldest first')}</option><option value="name">{ui('Name A–Z')}</option>
    </select>
    {state.failed
      ? <button type="button" onClick={state.retry}>{ui('Favorites not synced. Retry')}</button>
      : <small>{ui('Favorites sync across devices.')}</small>}
  </div>
}
export function FavoriteButton({ id, state }: { id: string; state: ReturnType<typeof useLibraryOrganization> }) {
  const ui = useUiCopy()
  return <button type="button" className="library-favorite" disabled={!state.enabled} aria-pressed={state.favorites.includes(id)} aria-label={ui(state.favorites.includes(id) ? 'Remove from favorites' : 'Add to favorites')} onClick={() => state.toggle(id)}><ControlIcon name="star" /></button>
}
