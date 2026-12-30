// AH: the signup return and a first visit now share one path.
// The live component and the Back stack are exercised by test-link-editor-novo-2912.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')

let pass = 0
let fail = 0
function ok(cond, label) {
  if (cond) {
    pass += 1
    console.log(`  ok   ${label}`)
  } else {
    fail += 1
    console.log(`  FALHA ${label}`)
  }
}

const page = read('app/go/[token]/page.tsx')
const rota = read('app/api/gpt/handoff/go/route.ts')

const bloco = read('app/go/[token]/HandoffNotice.tsx')
const post = rota.slice(rota.indexOf('export async function POST'),rota.indexOf('export async function GET'))
ok(page.includes('handoffPreview(headers())') && !/backFromSignup|searchParams\??\.signup|redirect\(/.test(page) && page.includes('searchParams?.restore'), 'no signup or session prerequisite')
ok(bloco.includes('const auto = !bot && !long') && bloco.includes('if (auto) openFilm(true)'), 'only a human with a fitting script')
ok(bloco.includes('window.location.replace(\'/create/film?\'') && !/location.assign|router.push/.test(bloco), 'Back never repeats /go')
ok(bloco.includes('saveGuestFilmDraft(draft, sessionStorage, false, owner)'), 'draft belongs to this tab and account')
ok(bloco.includes("fetch('/api/gpt/handoff/go'") && bloco.includes('JSON.stringify({ token, automatic })') && bloco.includes('keepalive: true'), 'automatic passage reaches counter')
ok(post.includes('token: row.token') && post.includes('markHandoffClicked(row, userId)') && post.includes("name: 'gpt_landing_clicked'") && post.includes("name: 'gpt_landing_auto_forwarded'"), 'both events share token')
ok(!post.includes('authPath') && post.includes("if (form) return NextResponse.redirect(new URL('/create/film'") && !/login|signup/.test(bloco), 'counting cannot redirect to login')

// Existing links on previously served pages still rely on the GET contract.
const ternario = (rota.match(/const url = userId\s*\n?\s*\?([\s\S]{0,120}?)\n\s*:/) || [])[1] ?? ''
ok(ternario.trim().length > 0, '(7) o ramo logado de /api/gpt/handoff/go foi encontrado')
ok(/\$\{destino\}/.test(ternario), '(7) logado → destino (Studio), montado por buildStudioDestination()')
ok(!/GO_PATH_PREFIX|\/go\//.test(ternario), '(7) o ramo logado NUNCA volta para /go — é isso que impede o laço')
ok(!/signup|login|authPath/.test(ternario), '(7) o ramo logado NUNCA volta para o cadastro')
ok(
  // Reancorado 29/09 (KINEO-ENTRADA-SEEDANCE15, E2b/B2): o destino ganhou o 2º argumento (a entrada curta).
  /let destino = STUDIO_PATH/.test(rota) && /normalizeInternalRedirect\(buildStudioDestination\(row, entradaCurta\)\)/.test(rota),
  '(7) destino cai para STUDIO_PATH se buildStudioDestination falhar (falha fechada no Studio)',
)

// (8) Nada de gerar filme sozinho: o link de terceiro jamais gasta crédito de
// quem clica. A trava do ciclo continua valendo no caminho novo.
ok(
  !/create_intent|autoanalyze/.test(bloco),
  '(8) o desvio não carrega create_intent/autoanalyze — o Studio abre preenchido e ESPERA o Generate',
)

console.log(`\n${pass} ok, ${fail} falhas`)
process.exit(fail ? 1 : 0)
