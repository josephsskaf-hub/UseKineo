import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'

type Field = HTMLTextAreaElement & { earlyIdea?: { text: string }; ideaMounted?: boolean }
const beforePaint = typeof document === 'undefined' || !document.createElement ? useEffect : useLayoutEffect

// SELECT_IDEA saves native input because React 18 can reset a nonempty
// textarea before attaching its ref. Repair only the DOM before paint.
export function useEarlyIdea(ref: RefObject<HTMLTextAreaElement>, sample: string | undefined, write: (text: string) => void) {
  const pending = useRef<string>()
  beforePaint(() => {
    const field = ref.current as Field | null
    if (!field || field.ideaMounted) return
    field.ideaMounted = true
    const text = field.earlyIdea?.text ?? field.value
    delete field.earlyIdea
    if (sample === undefined || text === sample) return
    if (field.value !== text) field.value = text
    pending.current = text
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- only the server sample
  useEffect(() => {
    const text = pending.current
    pending.current = undefined
    if (text !== undefined) write(text)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- leave state updates to passive effects
}
