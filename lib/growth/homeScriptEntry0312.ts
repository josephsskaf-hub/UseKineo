// One switch controls the optional shortcut on the signed-out home.
export const HOME_SCRIPT_ENTRY_0312 = false
export const HOME_SCRIPT_CAMPAIGN = 'home_script_entry_0312'
export const HOME_SCRIPT_EXPOSURE = 'home_film_entry_exposed'

export function homeScriptEditorHref(search: string) {
  const query = new URLSearchParams({ script_mode: 'verbatim', intent_campaign: HOME_SCRIPT_CAMPAIGN })
  for (const [key, value] of new URLSearchParams(search)) {
    if (/^utm_[a-z_]+$/.test(key) && !query.has(key)) query.set(key, value)
  }
  return '/create/film?' + query.toString()
}
