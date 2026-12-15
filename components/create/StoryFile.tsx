'use client'
import { useRef } from 'react'
import { useUiCopy } from '@/components/InterfaceLanguage'

export default function StoryFile({ kind, value, receive, error }: {
  kind: 'character' | 'series'; value: unknown; receive: (value: unknown) => boolean; error: () => void
}) {
  const t = useUiCopy()
  const pick = useRef<HTMLInputElement>(null)
  function download() {
    try {
      const href = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, kind, value })], { type:'application/json' }))
      const a = document.createElement('a')
      a.href = href
      a.download = 'kineo-' + kind + '.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(href), 2000)
    } catch { error() }
  }
  async function read(file: File) {
    try {
      if (file.size > 64000) return error()
      const data = JSON.parse(await file.text())
      if (data?.version !== 1 || data.kind !== kind || !receive(data.value)) error()
    } catch { error() }
  }
  return <div style={{ display:'flex', gap:12, flexWrap:'wrap', alignItems:'center', margin:'8px 0' }}>
    <button type="button" disabled={!value} onClick={download} data-story-export={kind}>{t('Save to device')}</button>
    <button type="button" onClick={()=>pick.current?.click()} data-story-import={kind}>{t('Open file')}</button>
    <input type="file" hidden style={{display:'none'}} accept=".json,application/json" ref={pick} onChange={e=>{
      const file = e.currentTarget.files?.[0]
      e.currentTarget.value = ''
      if (file) void read(file)
    }}/>
  </div>
}
