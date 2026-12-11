// Remove only the Dia do Impulso CTA delta before applying the historical remix baseline.
const page = "app/v/[id]/page.tsx"
const hunks = [
  [
    "import PublicVideoCtaLink from '@/components/PublicVideoCtaLink'\nimport { IMPULSO_PUBLIC_FILM_CREATE_HREF } from '@/lib/growth/impulsoFilmShare1112'\nimport ShareVideoButton from './ShareVideoButton'",
    "import PublicVideoCtaLink from '@/components/PublicVideoCtaLink'\nimport ShareVideoButton from './ShareVideoButton'"
  ],
  [
    "  const remixMeta = { engine: remixEngine, duration: remixDuration }\n  const filmCtaHref = ready ? IMPULSO_PUBLIC_FILM_CREATE_HREF : remixFilmHref\n  const filmCtaDestination = ready ? '/create/film' : '/studio'",
    "  const remixMeta = { engine: remixEngine, duration: remixDuration }"
  ],
  [
    "          </p>\n          {/* IMPULSO-1112: o filme em reprodução convida a escrever uma ideia nova no Film.\n              O fallback do vídeo indisponível mantém a porta anterior, e o remix de roteiro continua separado. */}\n          <PublicVideoCtaLink\n            href={filmCtaHref}\n            videoId={params.id}\n            placement=\"under_player\"\n            destination={filmCtaDestination}\n            remix={ready ? undefined : remixMeta}\n            style={{",
    "          </p>\n          {/* KINEO-LACO-VIRAL-2026-09-17 — o modelo CapCut: \"refaça este filme com o seu tema\". O botão principal\n              leva ao cadastro com o tema deste filme já na caixa (mesmo contrato /signup?prompt=…&create_intent=fast\n              das outras vitrines); o remix sem cadastro (7 cliques/30 d, 0 contas) vira o caminho secundário. */}\n          {/* KINEO-REMIX-PAGINAS-3110 — o mesmo botão, agora com o filme inteiro: a ideia, o motor e a duração abrem o\n              Studio já preenchidos (sem conta: cadastro → Studio; com conta: direto no Studio), e o filme de origem viaja\n              junto até o cadastro (remix_signup). Antes: /signup?prompt=<título> — o logado caía no /dashboard sem a ideia. */}\n          <PublicVideoCtaLink\n            href={remixFilmHref}\n            videoId={params.id}\n            placement=\"under_player\"\n            destination=\"/studio\"\n            remix={remixMeta}\n            style={{"
  ],
  [
    "          >\n            {ready ? 'Make one like this' : 'Make your own version — free →'}\n          </PublicVideoCtaLink>",
    "          >\n            Make your own version — free →\n          </PublicVideoCtaLink>"
  ],
  [
    "          <div style={{ marginTop: 10 }}>\n            {ready && (\n              <PublicVideoCtaLink\n                href={remixFilmHref}\n                videoId={params.id}\n                placement=\"under_player_remix\"\n                destination=\"/studio\"\n                remix={remixMeta}\n                style={{ display: 'block', marginBottom: 8, color: '#9fb3c8', fontSize: '0.82rem', textDecoration: 'underline' }}\n              >\n                Make your own version — free →\n              </PublicVideoCtaLink>\n            )}\n            <PublicVideoCtaLink",
    "          <div style={{ marginTop: 10 }}>\n            <PublicVideoCtaLink"
  ],
  [
    "      >\n        {/* A barra fixa usa a mesma porta do botão principal. */}\n        <PublicVideoCtaLink\n          href={filmCtaHref}\n          videoId={params.id}\n          placement=\"sticky_bar\"\n          destination={filmCtaDestination}\n          remix={ready ? undefined : remixMeta}\n          style={{",
    "      >\n        {/* KINEO-REMIX-PAGINAS-3110 — a barra fixa acompanha a página inteira; ela agora é a MESMA porta do botão\n            principal (Studio preenchido). O remix só de roteiro, sem cadastro, segue logo abaixo do player. */}\n        <PublicVideoCtaLink\n          href={remixFilmHref}\n          videoId={params.id}\n          placement=\"sticky_bar\"\n          destination=\"/studio\"\n          remix={remixMeta}\n          style={{"
  ],
  [
    "        >\n          {ready ? 'Make one like this' : 'Make your own version →'}\n        </PublicVideoCtaLink>",
    "        >\n          Make your own version →\n        </PublicVideoCtaLink>"
  ]
]

export function semImpulsoFilme1112(text, relative) {
  if (relative !== page || typeof text !== 'string' || !text.includes('IMPULSO_PUBLIC_FILM_CREATE_HREF')) return text
  const crlf = text.includes('\r\n')
  let value = text.replace(/\r\n/g, '\n')
  for (const [after, before] of hunks) {
    const parts = value.split(after)
    if (parts.length !== 2) throw new Error('semImpulsoFilme1112: changed historical CTA context')
    value = parts.join(before)
  }
  return crlf ? value.replace(/\n/g, '\r\n') : value
}
