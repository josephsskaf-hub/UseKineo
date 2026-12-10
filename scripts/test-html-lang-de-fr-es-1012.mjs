import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const require = createRequire(import.meta.url)
const { AlternatesMetadata } = require('next/dist/lib/metadata/generate/alternate')
const origin = 'https://www.usekineo.com'
const catalogs = [
  'loteComprador0612', 'loteCompradorTrio20612',
  'loteCompradorDeFrEs60712', 'loteCompradorFinal60712',
]
const groups = [
  ['/script-to-vertical-short-film', '/de/ki-kurzfilm-aus-skript', '/fr/generateur-court-metrage-ia-script', '/es/generador-cortometrajes-ia-guion'],
  ['/ai-explainer-shorts-generator', '/de/ki-erklaervideo-shorts-erstellen', '/fr/generateur-video-explicative-ia-shorts'],
  ['/ai-faceless-reels-generator', '/de/ki-instagram-reels-ohne-gesicht', '/fr/generateur-reels-instagram-ia-faceless', '/es/generador-reels-instagram-ia-faceless'],
  ['/de/ki-youtube-shorts-ohne-kamera', '/fr/generateur-youtube-shorts-ia-voix-francaise', '/es/generador-youtube-shorts-ia-sin-camara'],
  ['/de/ki-story-videos-erstellen', '/fr/video-histoire-ia-faceless', '/es/generador-videos-historia-ia'],
]
const standalone = '/ai-narrated-documentary-shorts'
const all = [...groups.flat(), standalone]

function run(hidden = new Set()) {
  const modules = new Map()
  function load(rel) {
    if (modules.has(rel)) return modules.get(rel).exports
    const file = path.resolve(rel)
    const mod = { exports: {} }
    modules.set(rel, mod)
    const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      fileName: file,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
    })
    const localRequire = name => {
      if (name.startsWith('@/components/seo/PaginaComprador')) return load(name.replace('@/', '') + '.tsx')
      if (name === '@/lib/seo/compradorAlternates1012') return load('lib/seo/compradorAlternates1012.ts')
      if (name.startsWith('@/lib/seo/loteComprador')) return load(name.replace('@/', '') + '.ts')
      if (name.startsWith('./loteComprador')) return load('lib/seo/' + name.slice(2) + '.ts')
      if (name === '@/lib/growth/citationAnswers') return { CITATION_BASE: origin }
      if (name.startsWith('@/')) return {}
      return require(name)
    }
    new Function('exports', 'require', 'module', outputText)(mod.exports, localRequire, mod)
    if (catalogs.some(catalog => rel === 'lib/seo/' + catalog + '.ts')) {
      const pathsKey = Object.keys(mod.exports).find(key => key.endsWith('SitemapPaths'))
      const robotsKey = Object.keys(mod.exports).find(key => key.endsWith('Robots'))
      const pages = Object.entries(mod.exports).find(([key]) => key.endsWith('_PAGES'))[1]
      const flags = { ...Object.entries(mod.exports).find(([key]) => key.endsWith('_FLAGS'))[1] }
      for (const [id, page] of Object.entries(pages)) {
        if (hidden.has(page.path)) flags[id] = false
      }
      const sitemap = mod.exports[pathsKey]
      const robots = mod.exports[robotsKey]
      mod.exports[pathsKey] = () => sitemap(flags)
      mod.exports[robotsKey] = id => robots(id, flags)
    }
    return mod.exports
  }

  for (const route of all) {
    const metadata = load('app' + route + '/page.tsx').metadata
    const group = groups.find(peers => peers.includes(route))?.filter(peer => !hidden.has(peer))
    const languages = {}
    if (!hidden.has(route) && group?.length >= 2) {
      for (const peer of group) {
        const lang = /^\/(de|fr|es)\//.exec(peer)?.[1] ?? 'en'
        languages[lang] = origin + peer
      }
    }
    assert.equal(metadata.alternates.canonical, origin + route, route)
    assert.deepEqual(metadata.alternates.languages ?? {}, languages, route)
    assert.equal(metadata.robots?.index === false, hidden.has(route), route)

    const html = renderToStaticMarkup(React.createElement(AlternatesMetadata, {
      alternates: {
        canonical: { url: metadata.alternates.canonical },
        languages: Object.fromEntries(
          Object.entries(metadata.alternates.languages ?? {}).map(([lang, url]) => [lang, [{ url }]]),
        ),
      },
    }))
    assert.ok(html.includes('rel="canonical" href="' + origin + route + '"'), route)
    const links = Array.from(html.matchAll(/hrefLang="([^"]+)" href="([^"]+)"/gi))
    assert.deepEqual(Object.fromEntries(links.map(([, lang, url]) => [lang, url])), languages, route)
  }
}

run()
run(new Set(['/de/ki-kurzfilm-aus-skript', '/es/generador-videos-historia-ia']))
run(new Set(groups[0].slice(1)))
run(new Set(all))

assert.doesNotMatch(fs.readFileSync('app/layout.tsx', 'utf8'), /next\/headers/)

console.log('72 metadata geradas e renderizadas pelo Next, incluindo 18 com todos ON, desligamentos individuais, grupo com 1 variante e todos OFF')
