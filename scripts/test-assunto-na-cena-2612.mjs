// KINEO-ASSUNTO-NA-CENA-2612 — "5 strange animals": o juiz tira a ficha do primeiro bicho da cena do segundo, e o assunto do pedido (o primeiro bicho) entrava no lugar. O filme pela rota inteira, sem rede e
// sem banco, com histórias nossas: o texto que o juiz do plano lê é o que vai ao motor. A garantia antiga continua cobrada: se nenhuma cena mostra o assunto, a frase entra. Cada defeito plantado tem de ficar vermelho.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), MOD = 'lib/cinematic/assuntoNaCena2612.ts', FICHA = 'lib/cinematic/fichaAntesDoRender1311.ts', IDEIA = 'lib/cinematic/elencoDaIdeia2612.ts'
const CASA = createOfflineLoader()('@/lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0], ASSUNTO = 'a hoatzin bird standing in a swamp', FRASE = `Main subject clearly visible in frame: ${ASSUNTO}.`
const LISTA = { idea: '5 strange animals that look fake, starting with the hoatzin bird', falas: ['The hoatzin bird smells like a barn and still climbs trees.', 'The pangolin rolls into a ball of armour when it is scared.', 'The blobfish only looks sad far out of the deep sea.'], pistas: ['hoatzin on branch', 'pangolin on leaves', 'blobfish sea floor'],
  planos: ['Medium shot. A hoatzin climbs a wet branch above a green swamp.', 'Close-up. A pangolin rolls into a tight ball on dry leaves.', 'Slow push-in. A blobfish rests on the dark sea floor.'] }
/** O texto de cada plano que chega ao juiz do envio, com o juiz de antes acusando a ficha da cena 2. */
async function filmar(h, source) {
  let lido = null; const ser = { name: null, role_text: 'hoatzin', role_en: 'hoatzin', kind: 'animal', species: 'hoatzin', species_en: 'hoatzin', appearance_from_text: '', appearance_en: '', gender_if_stated: null, age_text: null, on_screen: true }
  const r = await pedirFilme({ email: CASA, perfil: { plan: 'creator', has_paid: true, trial_status: null, video_credits: 150 }, source, idea: h.idea, script: h.falas.map((f, i) => ['HOOK', 'MICRO REWARD 1', 'PAYOFF'][i] + ': [Pexels: ' + h.pistas[i] + '] ' + f).join('\n\n'), corpo: { duration: 15, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, dry_run: true, como_cliente: true },
    iaAntes: (t, c) => { const n = c.response_format?.json_schema?.name
      if (/^juiz_plano/.test(n ?? '')) { const cenas = String(c.messages.at(-1).content).split(/\nSHOT \d+/).slice(1), fic = /Identity: [^.\n]+/.exec(cenas[1])?.[0] ?? ''; if (n === 'juiz_plano_v2') lido = cenas.map((x) => x.slice(x.indexOf('text: ') + 6))
        const v = JSON.stringify({ protagonista: 'animals', planos: [1, 2, 3].map((k) => ({ plano: k, ficha_no_texto: k === 2 ? fic : '', historia_diz: k === 2 && fic ? h.falas[1].split(' ').slice(0, 6).join(' ') : '', a_ficha_contradiz: k === 2 && fic ? 'sim' : 'sem_ficha', b_nome_falso: 'nao', b_nome: '', c_criatura_no_lugar: 'nao', c_citacao: '' })), d_sujeito: 'animals', d_sujeito_e_pessoa: 'nao', d_sujeito_aparece: 'sim', e_promessa: '', e_final_entrega: 'nao_se_aplica', e_motivo: '', cenas_genericas_a2: [] }); return Array.from({ length: c.n ?? 1 }, () => v) }
      return /return its CAST/.test(t) ? JSON.stringify({ protagonist: ser, supporting: [], places_and_orgs: [] }) : /You are the casting director/.test(t) ? JSON.stringify({ characters: [{ name: 'the hoatzin', description: 'a hoatzin with a spiky orange crest and red eyes' }] }) : /You are a cinematographer/.test(t) ? JSON.stringify({ descriptions: h.planos }) : /continuity supervisor/.test(t) ? '{"scenes":[]}'
        : n === 'sujeito_do_pedido' ? JSON.stringify({ reasoning: 'x', word_use: 'literal', subject: ASSUNTO, subject_visual: ASSUNTO, subject_visual_no_people: ASSUNTO, head_noun: 'hoatzin', kind: 'creature', has_human: false, real_person: false, mention_words: ['hoatzin'], request_language: 'en' }) : null } })
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 200)); assert.equal(lido?.length, 3); assert.deepEqual([...(r.evento('juiz_plano_ficha_antes')[0]?.planos_contradiz ?? [])], [2], 'o ensaio passou pelo caminho do juiz')
  return lido
}
async function filme(source) {
  { const semArtigo = { ...LISTA, planos: [LISTA.planos[0], 'Close-up. Pangolins roll into tight balls on dry leaves.', LISTA.planos[2]] }, l = await filmar(semArtigo, source); assert.ok(l[1].includes('Pangolins roll') && !l[1].includes('hoatzin'), 'sem artigo, a cena 2 diz: ' + l[1].slice(0, 160)) }
  const l = await filmar(LISTA, source); l.forEach((x, i) => assert.ok(x.includes(LISTA.planos[i].replace(/^[^.]*\. /, '').slice(0, 30)), 'a ação da cena ' + (i + 1))); assert.ok(!l[1].includes('hoatzin'), 'a cena 2 diz: ' + l[1].slice(0, 160)); assert.ok(!l[2].includes(FRASE))
}
async function regras(f = {}) {
  const L = createOfflineLoader({ source: (r, t) => f[r] ?? t }), M = L('@/' + MOD), F = L('@/' + FICHA), I = L('@/' + IDEIA)
  for (const [x, n] of [[ASSUNTO, 'hoatzin'], ['a giant dragon', 'dragon'], ['a flying bird', 'bird'], ['a strange animal', 'animal'], ['a ghost ship in fog', 'ship'], ['two red foxes', 'fox'], ['the bus', 'bus']]) assert.equal(M.nucleoDoAssunto2612(x), n, x)
  for (const [x, certo] of [['An axolotl rests on the lake bed.', true], ['A market at night.', true], ['Pangolins curl into tight balls.', true], ['Nina walks alone.', true], ['Her brother waves.', true], ['Close-up of pangolin claws digging.', true], ['Low-angle shot of skyscrapers at night.', true], ['Extreme close-up of its red eye.', false], ['Two pangolins fight.', true], ['Inside the cave, bats hang upside down.', true], ['Wide shot, soft morning light.', false], ['Medium shot. Wild horses run.', true], ['Dr. Lee opens a box.', true], ['Slow push-in. It turns.', false], ['Its red eyes blink.', false], ['Hoatzins perch on reeds.', false], ['Slowly, it turns.', false], ['Moonlight falls. It waits.', false], ['Standing still, it waits.', false], ['It spreads its wings slowly.', false], ['The wings open wide.', false], ['The camera moves across the frame.', false], ['A hoatzin stands still.', false], ['Film visual medium: photoreal look. It turns. 9:16 vertical framing, subject in the upper two-thirds', false]]) assert.equal(M.mostraOutraCoisa2612(x, ASSUNTO), certo, x)
  const P = ['Film. A hoatzin climbs a branch.', 'Film. A pangolin rolls into a ball.', 'Film. A blobfish rests on the sea floor.'], NADA = 'Film. It opens its wings.'
  assert.equal(M.temCenaPropria2612(P, 1, ASSUNTO), true); assert.equal(M.temCenaPropria2612([P[1], P[2]], 1, ASSUNTO), false, 'nenhuma cena mostra o assunto: a frase entra'); assert.equal(M.temCenaPropria2612([P[0], NADA], 1, ASSUNTO), false, 'cena sem outra coisa: a frase entra')
  // o plano que perde a ficha, com o veredito do juiz
  const ordem = 'The only person in this shot is the same main character (a man with a red cap); any other person described below is replaced by this same character. ', v = { status: 'JUDGED', cenas: 2, falhas: ['a_ficha'], planos: [{ plano: 2, a: 'contradiz' }], defeitos: ['plano 2 · ficha contradiz "x"'], reprovado: true }
  const refaz = (a, b) => F.refazerPlanoDaFicha({ prompts: [a, ordem + b], veredito: v, pessoaDaIdeia: null, sujeitoDoPedido: { sujeito: ASSUNTO, tipo: 'criatura' } }).prompts[1]
  assert.equal(refaz(P[0], P[1]), P[1]); assert.equal(refaz('A hoatzin bird perches on reeds.', 'Pangolins curl into tight balls on dry leaves.'), 'Pangolins curl into tight balls on dry leaves.'); assert.ok(refaz(P[2], P[1]).startsWith(FRASE), 'o assunto precisa aparecer no filme'); assert.ok(refaz(P[0], NADA).startsWith(FRASE))
  // a conferência do fim
  { const D = 'Main subject clearly visible in frame: a giant dragon.'; assert.equal(I.semAssuntoAdiantado2612(`${D} Nina walks alone.`, [`${D} Nina walks alone.`, 'The dragon lands.']), 'Nina walks alone.') }
  assert.equal(I.semAssuntoAdiantado2612(`${FRASE} ${P[1]}`, [P[0], `${FRASE} ${P[1]}`]), P[1]); assert.equal(I.semAssuntoAdiantado2612(`${FRASE} ${NADA}`, [P[0], NADA]), `${FRASE} ${NADA}`); assert.equal(I.semAssuntoAdiantado2612(`${FRASE} A bird lands on a rock.`, [P[0]]), `${FRASE} A bird lands on a rock.`)
}
if (process.env.SO_LISTA) { for (const off of [true, false]) { const l = await filmar(LISTA, (r, t) => (off && r === MOD ? t.replace("ModoAssuntoNaCena2612 = 'public'", "ModoAssuntoNaCena2612 = 'off'") : t)); console.log(off ? 'antes: ' : 'depois:', l[1].slice(0, 170)) } process.exit(0) }
await regras(); await filme()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  [muda(MOD, "ASSUNTO_NA_CENA_2612: ModoAssuntoNaCena2612 = 'public'", "ASSUNTO_NA_CENA_2612: ModoAssuntoNaCena2612 = 'off'"), true], [muda(FICHA, 's2612 = args.sujeitoDoPedido && temCenaPropria2612(semOrdem2612, i, args.sujeitoDoPedido.sujeito) ? null :', 's2612 ='), true],
  [muda(MOD, '!cita(planos[i] ?? \'\') && planos.some((p, j) => j !== i && cita(p)) && ', '!cita(planos[i] ?? \'\') && '), false], [muda(MOD, " && mostraOutraCoisa2612(planos[i] ?? '', frase) }", ' }'), false], [muda(MOD, 'if (acao.split(', 'if (false && acao.split('), true], [muda(MOD, '!NAO_E_SUJEITO.test(ws[0]) && !NAO_E_SUJEITO.test(n) && ', ''), false], [muda(MOD, '!np.some((w) => NAO_E_COISA.test(w)) && ', ''), false], [muda(MOD, '.split(/\\b9:16\\b/u)[0]', ''), false],
  [muda(MOD, 'antes) && !QUALIDADE.test(antes) ? antes', 'antes) ? antes'), false], [muda(IDEIA, ' && mostraOutraCoisa2612(plano, m[1])', ''), false], [muda(IDEIA, 'nomes = m ? nomesDoAssunto2612(m[1]) : []', "nomes = m ? ['standing'] : []"), false], [muda(FICHA, "prompts.map((p) => p.replace(ORDEM_RE, ' '))", 'prompts.map((p) => p)'), false],
]
const vivos = []
for (const [i, [m, rota]] of MUTANTES.entries()) { let caiu = false; try { if (rota) await filme((r, t) => m[r] ?? t.replace(/\r\n/g, '\n')); else await regras(m) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: assunto na cena (${MUTANTES.length} contraprovas reprovadas)`)
