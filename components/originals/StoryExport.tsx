'use client'

import { useEffect, useRef, useState } from 'react'
import type { Story } from '@/lib/originals/story'
import { Icon } from './Screening'
import { exportStory } from './exportStory'

export function StoryExport({title,story,src}:{title:string;story:Story;src:string}) {
  const [progress,setProgress]=useState<number>()
  const [output,setOutput]=useState<{url:string;type:string}>()
  const [error,setError]=useState(false)
  const work=useRef<AbortController>()
  useEffect(()=>()=>{work.current?.abort()},[])
  useEffect(()=>()=>{if (output) URL.revokeObjectURL(output.url)},[output])
  async function save() {
    if (work.current) return
    const controller=new AbortController()
    work.current=controller
    setProgress(0);setError(false)
    try {
      const blob=await exportStory(src,title,story,controller.signal,setProgress)
      if (!controller.signal.aborted) setOutput({url:URL.createObjectURL(blob),type:blob.type==='image/jpeg'?'JPG':'MP4'})
    } catch {
      if (!controller.signal.aborted) setError(true)
    } finally {
      work.current=undefined
      setProgress(undefined)
    }
  }
  return <>
    {output ?
      <a className="ko-link" href={output.url} download={'Kineo-Originals.'+output.type.toLowerCase()}><Icon name="download"/>Save {output.type}</a>
      : progress!==undefined ?
        <button type="button" className="ko-link" onClick={()=>work.current?.abort()}>Cancel · {progress}%</button> :
        <button type="button" className="ko-link" onClick={save}><Icon name="download"/>Story teaser</button>}
    {progress!==undefined && <p role="status" className="ko-line">Making a silent teaser on this device. Keep this tab open.</p>}
    {error && <p className="ko-line" role="alert">Couldn’t prepare the teaser. You can still share the invite.</p>}
    {output && <p className="ko-line" role="status">{output.type==='JPG'?'Video export unavailable. Your cover is ready.':'Your silent teaser is ready.'} Add the invite as a link sticker when sharing.</p>}
  </>
}
