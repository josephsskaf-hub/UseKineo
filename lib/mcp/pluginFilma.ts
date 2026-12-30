import { AsyncLocalStorage } from 'node:async_hooks'
import type { StudioCtx } from '@/lib/mcp/studioTools'

// Only the dedicated Next routes enter this context. Never override process.env
// or derive the mode from user input. Concurrent public requests see no store.
export const pluginReview = new AsyncLocalStorage<{ account?: StudioCtx }>()
export function inPluginReview(): boolean {
  return pluginReview.getStore() !== undefined
}

export function pluginPath(): string {
  return inPluginReview() ? '/api/mcp/chatgpt/review' : '/api/mcp/chatgpt'
}

/** Fail closed, including spelling, casing and old Studio flag values. */
export type PluginFilmaMode = 'off' | 'internal' | 'public'

export function pluginFilmaMode(): PluginFilmaMode {
  if (inPluginReview()) return process.env.PLUGIN_REVIEW_3012 === 'internal' ? 'internal' : 'off'
  const mode = process.env.PLUGIN_FILMA_2912
  return mode === 'internal' || mode === 'public' ? mode : 'off'
}

export function pluginFilmaEnabled(): boolean {
  return pluginFilmaMode() !== 'off'
}
