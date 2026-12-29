// Immutable fixtures only. Never reuse the working tree across calls or processes.
import { execFileSync } from 'node:child_process'

export function historicalSources(keys, { allowMissing = new Set(), cwd } = {}) {
  const unique = [...new Set(keys)]
  for (const key of unique) {
    if (!/^[a-f\d]{7,40}(?::[\w./()[\] -]+)?$/.test(key) || /(?:^|[:/])\.env/.test(key))
      throw new Error('Invalid fixture name: ' + key)
  }
  const raw = execFileSync('git', ['cat-file', '--batch'], {
    cwd, input: unique.join('\n') + '\n', windowsHide: true, maxBuffer: 48 << 20,
  })
  let start = 0
  const sources = new Map()
  for (const key of unique) {
    const headerEnd = raw.indexOf(10, start)
    const header = raw.toString('ascii', start, headerEnd).trim()
    if (allowMissing.has(key) && header === key + ' missing') {
      sources.set(key, null)
      start = headerEnd + 1
      continue
    }
    const size = header.match(/^[a-f\d]+ blob (\d+)$/)?.[1]
    if (size === undefined) throw new Error('Missing fixture ' + key)
    start = headerEnd + 1
    const end = start + Number(size)
    if (raw[end] !== 10) throw new Error('Truncated fixture ' + key)
    sources.set(key, raw.toString('utf8', start, end).replace(/\r\n/g, '\n'))
    start = end + 1
  }
  if (start !== raw.length) throw new Error('Unexpected bytes in historical fixtures')
  return key => {
    if (!sources.has(key)) throw new Error('Fixture not requested: ' + key)
    return sources.get(key)
  }
}

// Keep the historic undo proof separate from the current connector. Files
// created by that delivery may be absent only from its parent snapshot.
export function deliveryBoundary(parent, revision, { changed, created, unchanged }) {
  const paths = [...new Set([...changed, ...created, ...unchanged])]
  const missing = new Set(created.map(file => parent + ':' + file))
  const keys = paths.flatMap(file => [parent + ':' + file, revision + ':' + file])
  const snapshot = historicalSources([...keys, ...unchanged.map(file => '44da6e581:' + file)], { allowMissing: missing })
  return {
    base: file => snapshot(parent + ':' + file),
    shipped: file => snapshot(revision + ':' + file),
    preserved: (file, text) => snapshot(parent + ':' + file) === snapshot(revision + ':' + file)
      && text.replace(/\r\n/g, '\n') === snapshot('44da6e581:' + file),
  }
}
