// KINEO-NANO-BANANA-3-0912 — guardião do Nano Banana 3 no gerador de imagem (/api/images/generate), atrás da chave NANO_BANANA_3_MODE.
//
// Prova EXECUTANDO a rota de verdade (transpilada, com fal, banco, crédito e moderação falsos — sem rede, sem crédito, sem fal paga):
//   A. chave 'internal': só a conta da casa EXATA (lib/internalAccounts de verdade) vai para google/nano-banana-3 (texto) e
//      google/nano-banana-3/edit (com foto); qualquer outra conta segue no fal-ai/nano-banana-pro de hoje.
//   B. corpo do pedido com os campos do schema conferido em 09/12 (prompt, image_urls, aspect_ratio, num_images, resolution,
//      limit_generations), resolução SEMPRE '1K', 1 imagem.
//   C. débito inalterado: uma chamada a debitVideoCredits, o mesmo custo do Nano Banana Pro (imageCreditCost), estorno em falha.
//   D. selo honesto: galeria, resposta e evento gravam 'nanobanana3' só quando ele foi o usado; a tela mostra "Nano Banana 3".
//   E. chave 'off' = Pro para todos; o anúncio (lib/ads/cena/adapters.ts) não foi tocado.
//   F. mutantes ficam vermelhos.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const ts = require(join(root, 'node_modules', 'typescript'))
const nodeCrypto = require('node:crypto')
const rd = (p) => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n')

let ok = 0
const falhas = []
const checa = (nome, cond) => { if (cond) { ok += 1; return } falhas.push(nome); console.error('  ✗ ' + nome) }

function roda(src, req = {}) {
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText
  const m = { exports: {} }
  new Function('module', 'exports', 'require', 'process', js)(m, m.exports, (n) => { if (n in req) return req[n]; throw new Error('import inesperado ' + n) }, process)
  return m.exports
}

const U = '11111111-2222-4333-8444-555555555555'
const refPath = (n) => `images/${U}/refs/${String(n).padStart(8, '0')}-aaaa-4bbb-8ccc-dddddddddddd.jpg`
const SRC = {
  nb3: rd('lib/nanoBanana3Imagem0912.ts'),
  lib: rd('lib/imageReference.ts'),
  catalog: rd('lib/imageModels.ts'),
  gen: rd('app/api/images/generate/route.ts'),
  contas: rd('lib/internalAccounts.ts'),
  policy: rd('lib/safety/moderationPolicy.ts'),
}
const contas = roda(SRC.contas)
const CASA = contas.INTERNAL_EXACT_EMAILS[0] // e-mail da casa exata (lido do código, nunca impresso)
const CLIENTE = 'cliente-qualquer@example.com'

function mundo(opts = {}) {
  const log = []
  const w = { log, balances: [], debits: [], refunds: [], fal: [], mods: [], events: [], persisted: [], signed: [] }
  const NextResponse = { json: (body, init) => ({ body, status: init?.status ?? 200 }) }
  const supa = { auth: { getUser: async () => ({ data: { user: { id: U, email: opts.email ?? CLIENTE } } }) } }
  w.req = (src = SRC) => ({
    'next/server': { NextResponse },
    '@/lib/imageModels': roda(src.catalog),
    '@/lib/supabase/server': { createClient: () => supa },
    '@fal-ai/client': { fal: { config() {}, subscribe: async (slug, { input }) => {
      log.push('fal'); w.fal.push({ slug, input })
      if (opts.falThrows) throw new Error('fal 500')
      return { data: { images: [{ url: 'https://v3.fal.media/files/out.png' }], description: '' } }
    } } },
    crypto: nodeCrypto,
    // The balance read has its own guard (test-saldo-respostas-2812); here the account always has enough, and the amount asked is noted.
    '@/lib/credits/mediaBalance': { mediaBalanceRefusal: async (userId, cost) => { w.balances.push({ userId, cost }); return null } },
    '@/lib/credits/mediaRefusal': roda(rd('lib/credits/mediaRefusal.ts')),
    '@/lib/credits/debit': { debitVideoCredits: async (_s, a) => { log.push('debit'); w.debits.push(a); return { data: 100, error: null } } },
    '@/lib/credits/refund': { refundRenderCredits: async (id) => { log.push('refund'); w.refunds.push(id) } },
    '@/lib/imageStore': {
      persistImage: async (a) => { log.push('persist'); w.persisted.push(a); return { id: 'img-1', url: 'https://proj.supabase.co/storage/v1/object/public/renders/images/' + U + '/out.png' } },
      signReferencePhotos: async (paths, secs) => { log.push('sign'); w.signed.push({ paths, secs }); return paths.map((p) => `https://proj.supabase.co/storage/v1/object/sign/renders/${p}?token=t`) },
    },
    '@/lib/imageReference': roda(src.lib),
    '@/lib/nanoBanana3Imagem0912': roda(src.nb3),
    '@/lib/internalAccounts': roda(src.contas),
    '@/lib/serverEvents': { writeServerEvent: async (e) => { w.events.push(e); return true } },
    '@/lib/falAlert': { alertFalExhausted: async () => 'sent', falErrorText: (e) => String(e?.message ?? ''), looksExhausted: () => false },
    '@/lib/safety/contentModeration': { moderateContent: async (a) => { log.push(`mod:${a.stage}`); w.mods.push(a); return { ok: true } } },
    '@/lib/safety/accountSuspension': roda(rd('lib/safety/accountSuspension.ts')),
    '@/lib/safety/moderationPolicy': roda(src.policy),
  })
  return w
}

process.env.FAL_KEY = process.env.FAL_KEY || 'teste-sem-rede'
async function gerar(body, opts = {}, src = SRC) {
  const w = mundo(opts)
  const route = roda(src.gen, w.req(src))
  w.res = await route.POST({ json: async () => body })
  return w
}

const TEXTO = { prompt: 'a lighthouse in a storm at night', model: 'nanobanana', size: 'portrait_16_9' }
const FOTO = { ...TEXTO, prompt: 'my friend as Achilles in the Trojan war', reference_paths: [refPath(1), refPath(2)], reference_consent: true }
const CHAVES_TEXTO = '["aspect_ratio","limit_generations","num_images","prompt","resolution"]'
const CHAVES_FOTO = '["aspect_ratio","image_urls","limit_generations","num_images","prompt","resolution"]'
const custoPro = roda(SRC.catalog).imageCreditCost('nanobanana')

const cenario = {
  async casaTexto(src) {
    const w = await gerar(TEXTO, { email: CASA }, src); const f = w.fal[0]
    return w.res.status === 200 && f?.slug === 'google/nano-banana-3' && JSON.stringify(Object.keys(f.input).sort()) === CHAVES_TEXTO
      && f.input.prompt === TEXTO.prompt && f.input.aspect_ratio === '9:16' && f.input.num_images === 1 && f.input.resolution === '1K' && f.input.limit_generations === true
  },
  async casaFoto(src) {
    const w = await gerar(FOTO, { email: CASA }, src); const f = w.fal[0]
    return w.res.status === 200 && f?.slug === 'google/nano-banana-3/edit' && JSON.stringify(Object.keys(f.input).sort()) === CHAVES_FOTO
      && f.input.image_urls.length === 2 && f.input.image_urls.every((u, i) => u === `https://proj.supabase.co/storage/v1/object/sign/renders/${FOTO.reference_paths[i]}?token=t`)
      && f.input.resolution === '1K' && f.input.num_images === 1
  },
  async clienteSegueNoPro(src) {
    const a = await gerar(TEXTO, { email: CLIENTE }, src); const b = await gerar(FOTO, { email: CLIENTE }, src)
    return a.fal[0]?.slug === 'fal-ai/nano-banana-pro' && b.fal[0]?.slug === 'fal-ai/nano-banana-pro/edit' && a.persisted[0]?.model === 'nanobanana' && b.persisted[0]?.model === 'nanobanana' && a.res.body.model === 'nanobanana'
  },
  async outroMotorNaCasa(src) { const w = await gerar({ ...TEXTO, model: 'dev' }, { email: CASA }, src); return w.fal[0]?.slug === 'fal-ai/flux/dev' && w.debits[0]?.cost === 2 && w.persisted[0]?.model === 'dev' },
  async debito(src) {
    const a = await gerar(TEXTO, { email: CASA }, src); const b = await gerar(FOTO, { email: CASA }, src)
    return [a, b].every((w) => w.balances.length === 1 && w.balances[0].userId === U && w.balances[0].cost === w.debits[0]?.cost && w.debits.length === 1 && w.debits[0].cost === custoPro && w.debits[0].userId === U && /^image-/.test(w.debits[0].renderId))
  },
  async selo(src) {
    const a = await gerar(TEXTO, { email: CASA }, src); const b = await gerar(FOTO, { email: CASA }, src)
    const ev = b.events.find((e) => e.name === 'images_reference_used')
    return a.persisted[0]?.model === 'nanobanana3' && a.res.body.model === 'nanobanana3' && b.persisted[0]?.model === 'nanobanana3' && ev?.metadata.model === 'nanobanana3'
  },
}

console.log('A) a chave')
{
  const n = roda(SRC.nb3)
  checa('A1. a chave nasce internal', n.NANO_BANANA_3_MODE === 'internal' && /export const NANO_BANANA_3_MODE: ModoNanoBanana3 = 'internal'/.test(SRC.nb3))
  checa('A2. internal: só casa exata; off: ninguém; public: todos', n.nanoBanana3Ligado('internal', true) && !n.nanoBanana3Ligado('internal', false) && !n.nanoBanana3Ligado('off', true) && n.nanoBanana3Ligado('public', false))
  checa('A3. só o cartão Nano Banana Pro troca (outro motor nunca)', n.usaNanoBanana3({ modelKey: 'nanobanana', casaExata: true }) && !['dev', 'schnell', 'recraft', 'seedream', 'grok'].some((k) => n.usaNanoBanana3({ modelKey: k, casaExata: true, modo: 'public' })))
  checa('A4. casa exata lida da lib real (o e-mail da casa existe e um cliente não é casa)', typeof CASA === 'string' && contas.contaDaCasaExata(CASA) && !contas.contaDaCasaExata(CLIENTE))
  checa('A5. a rota decide pela casa EXATA do usuário autenticado', SRC.gen.includes('const nb3 = usaNanoBanana3({ modelKey, casaExata: contaDaCasaExata2511(user.email) })') && SRC.gen.includes("import { contaDaCasaExata as contaDaCasaExata2511 } from '@/lib/internalAccounts'"))
}

console.log('B) endpoint e campos')
checa('B1. casa + texto: google/nano-banana-3 com {prompt, aspect_ratio, num_images 1, resolution 1K, limit_generations}', await cenario.casaTexto())
checa('B2. casa + foto: google/nano-banana-3/edit com image_urls assinadas do nosso storage', await cenario.casaFoto())
{
  const w = await gerar(FOTO, { email: CASA })
  checa('B3. foto: prompt da pessoa + a MESMA instrução de identidade do Pro', w.fal[0].input.prompt.startsWith(FOTO.prompt) && w.fal[0].input.prompt.endsWith(roda(SRC.lib).IDENTITY_INSTRUCTION))
  const n = roda(SRC.nb3)
  const todos = ['square_hd', 'portrait_16_9', 'landscape_16_9'].flatMap((s) => [n.buildNanoBanana3Input('x', s), n.buildNanoBanana3EditInput('x', s, ['u'])])
  checa('B4. resolução SEMPRE 1K e 1 imagem em todo formato (nunca 2K/4K/8K)', todos.every((i) => i.resolution === '1K' && i.num_images === 1) && !/'(2K|4K|8K)'/.test(SRC.nb3.replace(/^\/\/.*$/gm, '')))
  checa('B5. formatos: 1:1, 9:16, 16:9', ['square_hd', 'portrait_16_9', 'landscape_16_9'].map((s) => n.buildNanoBanana3Input('x', s).aspect_ratio).join(',') === '1:1,9:16,16:9')
  const iMod = w.log.indexOf('mod:input'); const iDeb = w.log.indexOf('debit'); const iFal = w.log.indexOf('fal')
  checa('B6. mesmo fluxo: moderação → débito → fal → moderação da saída → bucket', iMod >= 0 && iMod < iDeb && iDeb < iFal && iFal < w.log.indexOf('mod:output') && w.log.indexOf('mod:output') < w.log.indexOf('persist'))
  checa('B7. a imagem vai para o nosso bucket (persistImage com a URL da fal) e a resposta traz a nossa URL', w.persisted[0]?.sourceUrl === 'https://v3.fal.media/files/out.png' && w.res.body.url.includes('/storage/v1/object/public/renders/'))
}

console.log('C) débito')
checa('C1. uma chamada a debitVideoCredits, custo = Nano Banana Pro (' + custoPro + ' cr), com e sem foto', await cenario.debito())
{
  const w = await gerar(TEXTO, { email: CASA, falThrows: true })
  checa('C2. falha da fal no Nano Banana 3: estorno do mesmo renderId e 502', w.res.status === 502 && w.refunds.length === 1 && w.refunds[0] === w.debits[0]?.renderId)
  checa('C3. preço público do Nano Banana Pro intacto (5 cr) e nenhum motor novo no catálogo', custoPro === 5 && !SRC.catalog.includes('nanobanana3'))
  checa('C4. a rota segue debitando só por debitVideoCredits', SRC.gen.split('debitVideoCredits(').length - 1 === 1 && !/from\('credits'\)|rpc\(/.test(SRC.gen))
}

console.log('D) selo honesto e tela')
checa('D1. casa: galeria, resposta e evento gravam nanobanana3', await cenario.selo())
checa('D2. cliente: segue no Pro e grava nanobanana', await cenario.clienteSegueNoPro())
{
  const n = roda(SRC.nb3)
  checa('D3. rótulo "Nano Banana 3" só para nanobanana3', n.rotuloMotorImagemGravado('nanobanana3') === 'Nano Banana 3' && n.rotuloMotorImagemGravado('nanobanana') === null && n.rotuloMotorImagemGravado(null) === null)
  const ui = rd('app/(dashboard)/images/ImagesClient.tsx')
  checa('D4. a tela usa o motor que o servidor devolveu e mostra o rótulo dele na prévia', ui.includes("const realModel = (typeof data.model === 'string' && data.model ? data.model : model) as ImgModelKey") && ui.includes('model: realModel }') && ui.includes('name: rotuloMotorImagemGravado(it.model) ?? IMG_ENGINES.find(engine => engine.key === it.model)?.name ?? it.model'))
}

console.log('E) fora da chave')
{
  const off = { ...SRC, nb3: SRC.nb3.replace("NANO_BANANA_3_MODE: ModoNanoBanana3 = 'internal'", "NANO_BANANA_3_MODE: ModoNanoBanana3 = 'off'") }
  const a = await gerar(TEXTO, { email: CASA }, off); const b = await gerar(FOTO, { email: CASA }, off)
  checa('E1. chave off: a casa também volta ao Pro (texto e foto), grava nanobanana', a.fal[0]?.slug === 'fal-ai/nano-banana-pro' && b.fal[0]?.slug === 'fal-ai/nano-banana-pro/edit' && a.persisted[0]?.model === 'nanobanana')
  checa('E2. casa em outro motor não muda', await cenario.outroMotorNaCasa())
  const ads = rd('lib/ads/cena/adapters.ts')
  checa('E3. o anúncio segue no fal-ai/nano-banana-pro/edit (não tocado)', ads.includes('fal-ai/nano-banana-pro/edit') && !ads.includes('nano-banana-3'))
  checa('E4. Pro de hoje intacto no catálogo da rota', SRC.gen.includes("slug: 'fal-ai/nano-banana-pro',") && roda(SRC.lib).NANO_BANANA_EDIT_SLUG === 'fal-ai/nano-banana-pro/edit')
}

console.log('F) mutantes')
const mut = (campo, de, para) => { if (SRC[campo].split(de).length !== 2) throw new Error('âncora do mutante não achada: ' + de); return { ...SRC, [campo]: SRC[campo].replace(de, para) } }
const MUTANTES = [
  ['chave nasce public', 'clienteSegueNoPro', mut('nb3', "NANO_BANANA_3_MODE: ModoNanoBanana3 = 'internal'", "NANO_BANANA_3_MODE: ModoNanoBanana3 = 'public'")],
  ['internal ignora a casa', 'clienteSegueNoPro', mut('nb3', "if (modo === 'internal') return casaExata === true", "if (modo === 'internal') return true")],
  ['rota ignora a chave', 'clienteSegueNoPro', mut('gen', 'const nb3 = usaNanoBanana3({ modelKey, casaExata: contaDaCasaExata2511(user.email) })', "const nb3 = modelKey === 'nanobanana'")],
  ['outro motor também troca', 'outroMotorNaCasa', mut('nb3', 'args.modelKey === NANO_BANANA_3_SUBSTITUI &&', 'true &&')],
  ['endpoint de texto errado', 'casaTexto', mut('nb3', "NANO_BANANA_3_SLUG = 'google/nano-banana-3'", "NANO_BANANA_3_SLUG = 'fal-ai/nano-banana-3'")],
  ['endpoint de foto errado', 'casaFoto', mut('nb3', "NANO_BANANA_3_EDIT_SLUG = 'google/nano-banana-3/edit'", "NANO_BANANA_3_EDIT_SLUG = 'google/nano-banana-3'")],
  ['campo image_urls com nome do outro motor', 'casaFoto', mut('nb3', '    image_urls: imageUrls,', '    image_url: imageUrls,')],
  ['resolução 4K', 'casaTexto', mut('nb3', "NANO_BANANA_3_RESOLUTION = '1K'", "NANO_BANANA_3_RESOLUTION = '4K'")],
  ['foto vai ao endpoint de texto', 'casaFoto', mut('gen', '(withReference ? NANO_BANANA_3_EDIT_SLUG : NANO_BANANA_3_SLUG)', 'NANO_BANANA_3_SLUG')],
  ['débito diferente no Nano Banana 3', 'debito', mut('gen', 'renderId, cost })', 'renderId, cost: nb3 ? cost + 1 : cost })')],
  ['selo desonesto (grava o Pro)', 'selo', mut('gen', 'const engineKey: string = nb3 ? NANO_BANANA_3_MODEL_KEY : modelKey', 'const engineKey: string = modelKey')],
]
for (const [nome, qual, src] of MUTANTES) {
  let passou
  try { passou = await cenario[qual](src) } catch { passou = false }
  checa(`F. mutante "${nome}" é pego`, passou === false)
}

console.log(`\n═══ ${ok} passaram, ${falhas.length} falharam ═══`)
process.exit(falhas.length ? 1 : 0)
