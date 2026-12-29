/** Fail closed, including spelling, casing and old Studio flag values. */
export type PluginFilmaMode = 'off' | 'internal' | 'public'

export function pluginFilmaMode(): PluginFilmaMode {
  const mode = process.env.PLUGIN_FILMA_2912
  return mode === 'internal' || mode === 'public' ? mode : 'off'
}

export function pluginFilmaEnabled(): boolean {
  return pluginFilmaMode() !== 'off'
}
