import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const languages = ['de', 'fr', 'es']
const localizedPath = /^\/(de|fr|es)(?:\/[a-z0-9-]+)*$/
const htmlTag = /<html\b[^>]*>/i
const languageAttribute = /\slang=(["'])([^"']*)\1/gi
const directory = resolve(process.argv[2] ?? '.next')
const manifest = JSON.parse(readFileSync(join(directory, 'prerender-manifest.json'), 'utf8'))
const routes = Object.entries(manifest.routes)
  .filter(([path, entry]) => localizedPath.test(path) && entry.initialRevalidateSeconds === false)

for (const language of languages) {
  if (!routes.some(([path]) => localizedPath.exec(path)[1] === language)) {
    throw new Error(`No immutable App Router pages were prerendered for ${language}`)
  }
}

// Compute and validate every edit before writing. Route names come from the
// build manifest and are restricted to lowercase URL segments.
const edits = routes.map(([path]) => {
  const language = localizedPath.exec(path)[1]
  const file = join(directory, 'server', 'app', path.slice(1) + '.html')
  const metadata = JSON.parse(readFileSync(file.replace(/\.html$/, '.meta'), 'utf8'))
  if (metadata.status !== undefined && metadata.status !== 200) return null
  const html = readFileSync(file, 'utf8')
  const root = html.match(htmlTag)?.[0]
  if (!root || [...root.matchAll(languageAttribute)].length !== 1) {
    throw new Error(`Expected one root language attribute in ${path}`)
  }
  const updated = html.replace(htmlTag, tag => tag.replace(languageAttribute, ` lang="${language}"`))
  return { file, html, updated }
}).filter(Boolean)

for (const { file, html, updated } of edits) {
  if (html !== updated) writeFileSync(file, updated, 'utf8')
}
console.log(`Root language verified in ${edits.length} immutable DE/FR/ES pages.`)
