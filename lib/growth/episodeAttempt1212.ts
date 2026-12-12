// A browser return identifier is only a lookup key. It never authorizes a purchase or a render.
export const episodeCampaign = 'library_episode2_upgrade'
export const attemptParam = 'm1_attempt'
export const attemptPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export function one(params: URLSearchParams, name: string): string {
  return params.getAll(name).length === 1 ? params.get(name)! : ''
}

export function individual(tier: string, billing: string) {
  return ['starter', 'basic', 'pro'].includes(tier) && ['monthly', 'annual'].includes(billing)
}

export function otherFlow(params: URLSearchParams) {
  return ['pack', 'return', 'episode_return', 'ads_sample_order', 'episode_review',
    'film_complete', 'clean_copy_video', 'trial', 'video_id'].some(key => params.has(key))
}
