const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '../../..')
const { loader, React, renderToStaticMarkup } = require(path.join(root, 'docs/studio-na-moldura-1011/runtime.cjs'))
const OUT = process.argv[2]
if (!OUT) throw Error('Informe um diretório para a prévia.')
const add = file => fs.readFileSync(path.join(root, file), 'utf8')
const data = (file, type) => 'data:' + type + ';base64,' + fs.readFileSync(path.join(root, 'public', file)).toString('base64')
const video = '/previews/site-novo-0812/navio-tempestade-ff52f3d4.mp4'
const poster = '/posters/site-novo-0812/navio-tempestade-ff52f3d4.webp'
const pass = ({ children }) => children
const load = loader({
  '@/components/InterfaceLanguage': { UiLabel: pass, useInterfaceLanguage: () => 'en', useUiCopy: () => value => value },
  '@/components/LiveStatsBadge': { __esModule: true, default: () => null },
  '@/components/home/HomeIdeaBox': { __esModule: true, default: () => null },
  '@/lib/siteNovoContext': { useSiteNovoActive: () => true },
  '@/lib/analytics': { trackEvent: () => Promise.resolve(true) },
})
const SalviaOpening = load('components/siteNovo/SalviaOpening.tsx').default
const HomeTwoFormatShowcase = load('components/home/HomeTwoFormatShowcase.tsx').default
const opening = renderToStaticMarkup(React.createElement(SalviaOpening, { idea: '', changeIdea() {}, submit() {}, controls: null, error: '', box: React.createRef() }))
  .replace(' autoplay=""', '')
  .replace(video, data(video, 'video/mp4'))
  .replace(poster, data(poster, 'image/webp'))
  .replace('</section>', '<span class="edition-detail-marker" data-marker aria-hidden="true"></span><aside class="edition-detail" data-detail aria-label="Magnified film detail"><canvas width="640" height="360"></canvas><p>Detail · 2.25×</p></aside></section>')
const showcase = renderToStaticMarkup(React.createElement(HomeTwoFormatShowcase, { signedIn: false }))
  .replace(/<a([^>]*)href="[^"]+"([^>]*)>/g, '<a$1href="#exemplos"$2>')
const css = [
  add('app/globals.css').replace(/^@tailwind .*?;$/gm, ''),
  add('app/appearance.css').replace(/^@tailwind .*?;$/gm, ''),
  load('components/siteNovo/palette.ts').STUDIO_PALETTE,
  load('components/siteNovo/homeStyle.ts').EDITION_HOME_CSS,
  add('components/home/home-two-format-showcase.css'),
  add('docs/semana-3/home-lupa-1012/lupa.css'),
].join('\n')
fs.mkdirSync(OUT, { recursive: true })
const renderHtml = (includeAssets, includeShowcase) => '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kineo · Home film detail</title><style>' + css + '</style></head><body><header class="review-bar"><strong>Kineo · Home preview</strong><nav aria-label="Choose preview"><button data-variant="A">A · Side detail</button><button data-variant="B">B · On-film detail</button><button data-variant="C">C · Film only</button></nav><button id="theme" type="button">Change theme</button></header><main class="klp edition-home edition-palette">' + opening + '<div id="exemplos">' + (includeShowcase ? showcase : '') + '</div><p class="audit-foot">Home preview using the current approved film.</p></main><script>document.documentElement.dataset.theme=new URLSearchParams(location.search).get("theme")==="light"?"light":"dark";document.getElementById("theme").addEventListener("click",()=>document.documentElement.dataset.theme=document.documentElement.dataset.theme==="light"?"dark":"light");</script><script>' + add('docs/semana-3/home-lupa-1012/lupa.js') + '</script></body></html>'
fs.writeFileSync(path.join(OUT, 'home.html'), renderHtml(true, true))
fs.writeFileSync(path.join(OUT, 'index.html'), renderHtml(true, false))
