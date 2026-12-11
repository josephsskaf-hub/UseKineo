import { readFileSync } from 'node:fs'

// GenerateClient hunks from git diff -U2 2b441adbb 54b175b7c. Only the
// historical readers opt in. The live scenarios still read the current code.
const patches = JSON.parse(readFileSync(new URL('./desfaz-sem-h3-telas-1112-fontes.json', import.meta.url), 'utf8'))

export function semRetiradaH3DasTelas1112(source, file) {
  if (!Object.hasOwn(patches, file)) return source
  let text = source.replaceAll('\r\n', '\n')

  for (const { previous, current } of patches[file]) {
    const exact = '\n' + current + '\n'
    const parts = ('\n' + text + '\n').split(exact)
    if (parts.length !== 2) {
      throw new Error('desfaz-sem-h3-telas-1112: trecho ausente ou repetido em ' + file + ': ' + current.split('\n')[0])
    }
    text = parts.join('\n' + previous + '\n').slice(1, -1)
  }

  return source.includes('\r\n') ? text.replaceAll('\n', '\r\n') : text
}
