import { saveGuestFilmDraft } from '@/lib/create/publicEditor'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { saveCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'
import { viewerIdea, type Story } from '@/lib/originals/story'

// The new creator gets just the chosen public direction. No parent identifiers,
// private cast, source title or token enter the new draft, URL or analytics.
export function guestDraft(story:Story,index:number,actor:string|null|undefined) {
  const text = viewerIdea(story,index)
  let query:URLSearchParams
  if (story.kind==='film') {
    query = saveGuestFilmDraft({ text, duration:TRIAL_FREE_FILM_SECONDS,aspect:'9:16',language:'auto',engine:'seedance',verbatim:false,dialogue:null },sessionStorage)
  } else {
    const id=crypto.randomUUID()
    if (!saveCartoonReturn(id,actor,{idea:text,ideaId:null,character:story.hero ?? 'lumi',duration:TRIAL_FREE_FILM_SECONDS,language:'en',captions:true,stage:'idle',script:'',caption:''})) throw new Error('Storage unavailable')
    query=new URLSearchParams({resume:'1',draft:id})
  }
  // A choice with its own picture is another character: originals_tico_lumi, originals_otto_fynn.
  const {art,title} = story.paths[index]
  query.set('intent_campaign',story.hero && art ? 'originals_'+story.hero+'_'+title.toLowerCase() : 'originals_'+story.kind)
  return '/create/'+story.kind+'?'+query
}
