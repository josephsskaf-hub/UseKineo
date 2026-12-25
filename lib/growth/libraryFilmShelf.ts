import type { SupabaseClient } from '@supabase/supabase-js'
import { completedFilmRows } from '@/lib/growth/completedFilmRows'
import { readAll } from '@/lib/supabase/readAll'

export { completedFilmRows }

export type LibraryFilm = {
  id: string; title: string; topic: string | null; duration: number | null; quality_mode: string | null
  video_url: string; thumbnail_url: string | null; created_at: string; status: string
  credits_used: number | null; hashtags: string[] | null; youtube_description: string | null
}
export async function libraryFilmShelf(db:SupabaseClient, owner:string): Promise<LibraryFilm[]> {
  type Row = LibraryFilm & {final_video_url:string | null}
  const {data} = await readAll<Row>(() => completedFilmRows(db,
    'id,title,topic,duration,quality_mode,video_url,final_video_url,thumbnail_url,created_at,status,credits_used,hashtags,youtube_description')
    .eq('user_id',owner).order('created_at',{ascending:true}),{route:'/library',table:'videos'})
  return (data ?? []).map(({final_video_url,...row}) => ({...row, video_url:row.video_url || final_video_url!,
    title:row.title?.trim() || row.topic?.split('\n')[0]?.trim().slice(0,120) || 'Untitled film'}))
}
