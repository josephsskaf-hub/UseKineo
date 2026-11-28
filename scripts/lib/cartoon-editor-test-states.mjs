// Resolve the state slots used by the SSR fixtures against the editor under test.
export function cartoonEditorTestStates(source, names) {
  const start = source.indexOf('function CartoonEditor(')
  if (start < 0) throw new Error('CartoonEditor missing')
  const states = [...source.slice(start).matchAll(/const\s+\[(\w+),\s*\w+\]\s*=\s*useState\b/g)].map(match => match[1])
  return names.map(name => {
    const index = states.indexOf(name)
    if (index < 0 || index !== states.lastIndexOf(name)) throw new Error('Unresolved editor state: ' + name)
    return index
  })
}
