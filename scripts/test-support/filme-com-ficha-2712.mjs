// O ensaio de um filme com personagem, pela rota inteira e com os fornecedores de mentira: as histórias inventadas, as leituras e o que cada pedido pagou. Usado por test-foto-com-ficha-2612 e test-so-a-foto-que-vai-2712.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import { pedirFilme } from './rota-do-filme-2412.mjs'
export const FIGURAS = 'lib/cinematic/figurasDaFoto2612.ts'
export const lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), puro = (x) => JSON.parse(JSON.stringify(x))
/** As quatro chaves abertas, estejam como estiverem no código: as partes provam a peça ligada, e a parte "nasce" prova o que cada estado delas faz. */
export const comChaves = (t, chaves = {}) => String(t).replace(/\r\n/g, '\n').replace(/^  (retrato|folha|blocos|curto|cedo|conferente|texto): '(?:off|casa|public)',/gm, (_m, n) => `  ${n}: '${chaves[n] ?? 'public'}',`)
export const ABERTA = (rel, t) => (rel === FIGURAS ? comChaves(t) : String(t).replace(/\r\n/g, '\n'))
export const img = (n) => `https://fal.media/${n}.png`
export const G = (sex = 'unclear', age = 'unclear') => ({ kind: 'human', sex, age }), B = (kind) => ({ kind, sex: 'unclear', age: 'unclear' })
export const lida = (x) => JSON.stringify({ medium: 'photo', characters: 1, who: G('female', 'middle_aged'), ...x })
export const VIU = (x) => ({ ground_side: 'bottom', head_from_body: 'above', turn_needed: 0, seen: 'x', medium: 'photo', people_visible: 1, anatomy_defect: false, garbled_text: false, artifact: false, pictures: 1, figures: [G('female', 'middle_aged')], era_violation: false, origin_mismatch: false, reason: '', ...x })
export const PESSOA = (name, x = {}) => ({ name, role_text: null, role_en: null, kind: 'human', species: 'human', species_en: 'human', appearance_from_text: '', appearance_en: '', gender_if_stated: null, age_text: null, on_screen: true, ...x })
export const NADIA = { elenco: { protagonist: PESSOA('Nadia', { gender_if_stated: 'female' }), supporting: [] }, ideia: 'Nadia is a bus driver with short dark hair, 44 years old. She wears a green uniform jacket.',
  falas: ['Every night the last bus leaves with one empty seat.', 'Nadia, the driver, never lets anyone sit there.', 'The seat is always warm when she checks it.', 'Nadia turns the engine off and listens.', 'Something breathes behind the last row.', 'Nadia walks slowly to the back of the bus.', 'Then the bell rings once. She looks at the empty seat. On the other side, a small voice says: next stop, please, and the door opens by itself.'],
  visuais: ['an empty bus at a night terminal', 'Nadia sits behind the wheel of the bus', 'close-up of a worn bus seat', 'Nadia turns a key on the dashboard', 'the dark last row of the bus', 'Nadia walks between the seats', 'Nadia stands by the open bus door'] }
export const ORIN = { elenco: { protagonist: PESSOA('Orin', { kind: 'animal', species: 'bear', species_en: 'bear' }), supporting: [PESSOA(null, { role_text: 'the kite', role_en: 'kite', kind: 'creature', species: 'kite', species_en: 'kite' })] }, ideia: 'A 3D animated story. Orin is a small brown bear with a blue scarf. The kite is a red kite that comes alive.',
  falas: ['A small bear named Orin finds a kite in the grass.', 'The kite opens its eyes and asks for wind.', 'Orin runs up the hill with the kite.', 'The kite laughs above the trees.', 'A storm pulls the kite away from Orin.', 'Orin holds the string and does not let go.', 'When the sky clears, the kite lands softly beside Orin, and the two of them watch the first star come out over the hill.'],
  visuais: ['Orin finds the kite in tall grass', 'the kite opens its eyes', 'Orin runs up a green hill with the kite', 'the kite flies above the trees', 'the kite is pulled by a storm away from Orin', 'Orin holds a long string', 'Orin and the kite sit together on a hill'] }
// as histórias que passam pelos três lugares do texto: o bebê marcado como bicho, e a estrela com jeito de gente num filme de terror. O plano sem ninguém é a última fila escura da NADIA
export const COISA = (role_en, kind) => PESSOA(null, { role_text: 'the ' + role_en, role_en, kind, species: role_en, species_en: role_en })
export const BEBE = { elenco: { protagonist: COISA('baby', 'animal'), supporting: [] }, ideia: 'The baby, a newborn baby, wakes up alone in a quiet house.', falas: NADIA.falas.map((x) => x.replace(/Nadia, the driver,|Nadia/g, 'The baby')), visuais: NADIA.visuais.map((x) => x.replace(/Nadia/g, 'the baby')) }
export const TERROR = { elenco: { protagonist: PESSOA('Nadia', { gender_if_stated: 'female' }), supporting: [COISA('star', 'creature')] }, ideia: 'A horror story. Nadia is a bus driver, 44 years old. The star is an anthropomorphic star with long arms that haunts the village.', falas: ORIN.falas.map((x) => x.replace(/A small bear named Orin|Orin/g, 'Nadia').replace(/the first star/, 'the first light').replace(/a kite/g, 'the star').replace(/[Tt]he kite/g, 'The star')), visuais: ORIN.visuais.map((x) => x.replace(/Orin/g, 'Nadia').replace(/the kite/g, 'the star')) }
export const CURTA = { ...NADIA, falas: ['Every night the last bus leaves with one empty seat.', 'Nadia, the driver, checks it, and it is always warm.', 'Then the bell rings once, and nobody is there.'], visuais: ['Nadia drives an empty bus at night', 'Nadia touches a worn bus seat', 'Nadia stands by the open bus door'] }
// As duas execuções assinam o mesmo pedido no mesmo instante, inclusive a URL completa do aviso.
const instanteDoPedido = Date.now()
export async function filmar(h, { corpo = {}, email = 'a@example.org', le = () => ({}), olha = () => ({}), quebra = () => false /* (texto do pedido) => esta imagem não sai */, diz = () => null /* (texto, pedido) => o que o teste responde antes de todos */, source = ABERTA, ...outros } = {}) {
  const transformar = source
  source = (f, t) => {
    const s = transformar ? transformar(f, t) : t
    return f === 'lib/cinematic/aviso3112.ts' ? s.replace('const t = String(Date.now())', 'const t = String(' + instanteDoPedido + ')') : s
  }
  const nomes = new Map(), quebradas = new Set(), pedidos = [], leituras = [], vezes = {}, roteiro = h.falas.map((x, i) => `${['HOOK (0-4s)', 'MICRO REWARD 1', 'MICRO REWARD 2', 'MICRO REWARD 3', 'ESCALATION', 'RHYTHM', 'PAYOFF'][i]}: [Pexels: ${h.visuais[i]}] ${x}`).join('\n\n')
  const nomeia = (url, p) => { const base = /Character reference sheet|tudio photograph of (?:one )?real/.test(p) ? 'folha-' + (/(?:nobody else|nothing else|only them): (?:the )?([\p{L}-]+)/u.exec(p)?.[1] ?? '?').toLowerCase() : (/flux/.test(url) ? 'base' : 'cena') + '-' + (h.visuais.findIndex((v) => p.includes(v)) + 1); vezes[base] = (vezes[base] ?? 0) + 1; return `${base}-${vezes[base]}` }
  const r = await pedirFilme({ ...(source ? { source } : {}), email, perfil: { video_credits: 400, plan: 'creator', has_paid: true, trial_status: null }, script: roteiro, idea: h.ideia, corpo: { duration: 30, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: 'verbatim', engine: 'seedance', ...corpo }, ...outros,
    redeAntes: async (url, init) => {
      // true percorre todas as reservas até Kling. O número 1 recusa apenas o primeiro Omni.
      if (outros.recusaDoMotor === true && /\/vidu\/q4\//.test(url) && init.method === 'POST')
        return Response.json({detail:[{type:'schema'}]}, {status:422})
      const m = /^https:\/\/queue\.fal\.run\/(fal-ai\/(?:flux|nano)[^?]*?)(?:\/requests\/([^/?]+)(\/status)?)?$/.exec(url.split('?')[0]), J = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } }); if (!m) return null
      if (m[2]) return m[3] ? J({ status: 'COMPLETED' }) : J({ images: quebradas.has(m[2]) ? [] : [{ url: img(nomes.get(m[2])), width: 768, height: 1376 }] })
      const id = randomUUID(), nome = nomeia(url, init.corpo.prompt); nomes.set(id, nome); if (quebra(init.corpo.prompt)) quebradas.add(id); pedidos.push({ nome, imagens: (init.corpo.image_urls ?? []).map((u) => /media\/(.+)\.png/.exec(u)[1]), prompt: init.corpo.prompt }); return J({ request_id: id }) },
    iaAntes: (t, c) => { const meu = diz(t, c); if (meu) return meu; const imagens = [...t.matchAll(/fal\.media\/([\w-]+)\.png/g)].map((m) => m[1]), alvo = imagens.at(-1) ?? null
      if (/return its CAST/.test(t)) return JSON.stringify({ ...h.elenco, places_and_orgs: [] })
      if (/props master of a short film/.test(t)) return JSON.stringify({ object: null })
      if (/You look at ONE picture of a character/.test(t)) { leituras.push(['folha', alvo]); const x = le(alvo); return x === null ? 'nada' : lida(x) }
      if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
      if (/inspect ONE still|You check ONE still/.test(t)) { leituras.push(['foto', alvo, /"figures":\[</.test(t) || /figures\\":\[</.test(t) ? 'quem' : /You check ONE/.test(t) ? 'antigo' : 'observa']); return JSON.stringify(/inspect/.test(t) ? { ...VIU(), subject_kind_ok: true, ...olha(alvo, imagens) } : { verdict: 'PASS', issues: [], reason: '', score: 95, ...olha(alvo, imagens) }) }
      return null } })
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300))
  const video = r.mundo.registro.filter((x) => x.tipo === 'rede' && x.metodo === 'POST' && /google\/gemini-omni|kling|minimax/.test(x.url)).map((x) => { const c = typeof x.corpo === 'string' ? JSON.parse(x.corpo) : x.corpo; return { prompt: c.prompt, imagens: (c.image_urls ?? (c.image_url ? [c.image_url] : [])).map((u) => /media\/(.+)\.png/.exec(u)?.[1] ?? u) } })
  const [ev] = r.evento('cinematic_character_sheet'); return { r, pedidos, video, leituras, ev: ev ? puro(ev) : null, refs: (r.json?.quality_snapshot?.characterReferences ?? []).map((x) => [x.nome, /media\/(.+)\.png/.exec(x.url)?.[1]]), de: (n) => pedidos.filter((p) => p.nome.startsWith(n)).map((p) => p.nome) }
}
export const chave = (chaves) => (rel, t) => (rel === FIGURAS ? comChaves(t, chaves) : String(t).replace(/\r\n/g, '\n'))
// Nos confrontos históricos, manter a mesma política de fotos nos dois lados.
export const fichaNaCasa = chave({ retrato: 'casa', folha: 'casa', blocos: 'casa', curto: 'casa', cedo: 'casa', conferente: 'casa', texto: 'casa' })
