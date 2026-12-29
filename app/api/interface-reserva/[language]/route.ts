import seriesCopy from '@/lib/ui/seriesCopy.json'
import refinementCopy from '@/lib/ui/refinementCopy.json'

// Uma resposta pública por tradução existente, gerada junto com o site. O inglês
// já está na tela e o hebraico só tem o dicionário próprio da interface.
export const dynamic = 'force-static'
export const dynamicParams = false
// A regra de scripts/test-data-cache-no-store.mjs protege apenas fetches internos.
// Não há fetch neste GET. O arquivo de resposta continua estático como em /api/facts.
export const fetchCache = 'force-no-store'

const series: Record<string, Record<string, string>> = seriesCopy
const refino: Record<string, Record<string, string>> = refinementCopy
const idiomas = new Set([...Object.keys(series), ...Object.keys(refino)])
idiomas.delete('en')

export function generateStaticParams() {
  return Array.from(idiomas, language => ({ language }))
}

export function GET(_request: Request, { params: { language } }: { params: { language: string } }) {
  if (!idiomas.has(language)) return new Response(null, { status: 404 })
  return Response.json({ language, series: series[language] ?? {}, refino: refino[language] ?? {} }, {
    headers: { 'Cache-Control': 'public, max-age=86400, must-revalidate', 'X-Robots-Tag': 'noindex' },
  })
}
