import type { SupabaseClient } from '@supabase/supabase-js'
import { FILM_QUALITIES } from '@/lib/billing/loadCreditBalanceNotice'

/** O que é um filme pronto. Fica fora de libraryFilmShelf para a tela de criação ler sem levar o código do servidor. */
export function completedFilmRows<Columns extends string>(db: SupabaseClient, columns:Columns) {
  return db.from('videos').select(columns).eq('status','completed').in('quality_mode',FILM_QUALITIES)
    .or('platform.is.null,platform.neq.Studio Ads').or('video_url.not.is.null,final_video_url.not.is.null')
}
