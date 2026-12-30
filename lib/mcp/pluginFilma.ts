import { AsyncLocalStorage } from 'node:async_hooks'
import type { StudioCtx } from '@/lib/mcp/studioTools'

// Only the dedicated Next routes enter this context. Never override process.env
// or derive the mode from user input. Concurrent public requests see no store.
// One store per process. A second copy of this module (another bundle, a test
// loader) would otherwise never see the request that opened the review.
export const PLUGIN_FILME_ABERTO_3012: 'demo' | 'all' | 'off' = 'demo'
const PLUGIN_REVIEW_3012 = false

type Review = AsyncLocalStorage<{ film?: boolean; account?: StudioCtx }>
const shared = globalThis as typeof globalThis & { __kineoPluginReview?: Review }
export const pluginReview: Review = (shared.__kineoPluginReview ??= new AsyncLocalStorage())
export function inPluginReview(): boolean {
  return pluginReview.getStore() !== undefined && !inPluginFilm()
}

export function inPluginFilm(): boolean {
  return pluginReview.getStore()?.film === true
}

export function pluginPath(): string {
  if (inPluginFilm()) return '/api/mcp/chatgpt/film'
  return inPluginReview() ? '/api/mcp/chatgpt/review' : '/api/mcp/chatgpt'
}

/** Fail closed, including spelling, casing and old Studio flag values. */
export type PluginFilmaMode = 'off' | 'internal' | 'public'

export function pluginFilmaMode(): PluginFilmaMode {
  // Everyone may connect in demo. Only creation requires the extra grant.
  if (inPluginFilm()) return PLUGIN_FILME_ABERTO_3012 === 'demo' || PLUGIN_FILME_ABERTO_3012 === 'all' ? 'public' : 'off'
  if (inPluginReview()) return PLUGIN_REVIEW_3012 ? 'internal' : 'off'
  const mode = process.env.PLUGIN_FILMA_2912
  return mode === 'internal' || mode === 'public' ? mode : 'off'
}

export function pluginFilmaEnabled(): boolean {
  return pluginFilmaMode() !== 'off'
}
