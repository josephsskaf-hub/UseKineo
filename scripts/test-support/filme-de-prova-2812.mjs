// O estúdio de prova do filme de 15 s: um roteiro inteiro pela rota de verdade, com escritores, conferente e motor de mentira. Sem rede e sem custo.
import fs from 'node:fs'
import { createOfflineLoader } from './offline-ts-loader.mjs'
import { pedirFilme } from './rota-do-filme-2412.mjs'
export const ROTA = 'app/api/generate-video-cinematic/route.ts', PLANOS = 'lib/kling4QuatroPlanos.ts', lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), puro = (x) => JSON.parse(JSON.stringify(x)), fonte = (f) => (r, t) => f[r] ?? t.replace(/\r\n/g, '\n'), carrega = (f = {}, globals = {}) => createOfflineLoader({ source: fonte(f), globals: { Intl, ...globals } })
/** A peça do roteiro colado está desligada no site. Estes testes a ligam na casa, para ela seguir provada enquanto o código existir. */
const COLADO = 'lib/cinematic/roteiroColado2812.ts', NASCE = "ROTEIRO_COLADO_2812: ModoRoteiroColado2812 = 'off'"
export const COLADO_NA_CASA = { [COLADO]: lf(COLADO).replace(NASCE, NASCE.replace("'off'", "'casa'")) }
export const CASA = 'josephsskaf@gmail.com', PAGO = { plan: 'creator', has_paid: true, trial_status: null, video_credits: 150 }
/** `forte(n, fala, vez)` = o que o escritor forte escreve de cada parte (texto, null, 'erro' ou 'nunca'); `fraco(n)` = o de sempre; `nomes(texto)` = os nomes de terceiros que o conferente acha; `quem` = o personagem que a leitura do pedido encontra; `supervisor` = o que ele reescreve; `demora` = quantos ms o escritor forte leva. */
export async function filme(f, { email = CASA, texto, pedido = null, corpo = {}, forte = (n) => `The scene number ${n} of the story happens in full view, exactly here.`, fraco = (n) => `A plain view number ${n} of an ordinary place, quiet and empty.`, nomes = () => [], quem = null, supervisor = { scenes: [] }, demora = 0, folha } = {}) {
  const pedidosAoForte = [], pedidosAoFraco = [], ditos = [], cenasDe = (u) => [...u.matchAll(/^Scene (\d+):\n\s+narration: (.*)$/gmu)].map((m) => [Number(m[1]), m[2]])
  const r = await pedirFilme({ email, perfil: PAGO, idea: pedido ?? texto, script: texto, source: fonte(f), ...(folha ? { folha } : { folha: { medium: 'photo_or_realistic_render', characters: 1, traits: [] } }), corpo: { duration: 15, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: 'verbatim', look: 'photoreal', look_source: 'create_film', juiz_do_pedido_2712: false, duas_fotos_2812: false, ...corpo },
    iaAntes: async (t, c) => { const m = c.messages?.at(-1)?.content, u = String(Array.isArray(m) ? m.map((x) => x.text ?? '').join(' ') : m ?? '')
      if (/You are a cinematographer/.test(t)) {
        const cenas = cenasDe(u)
        if (!/KINEO-PLANO-DA-FALA-1911/.test(t)) { pedidosAoFraco.push({ modelo: c.model, cenas, u }); return JSON.stringify({ descriptions: cenas.map(([n]) => fraco(n)) }) }
        pedidosAoForte.push({ modelo: c.model, cenas, u, t }); const textos = cenas.map(([n, fala]) => forte(n, fala, pedidosAoForte.length)); if (textos.includes('nunca')) return new Promise(() => {}); if (textos.includes('erro')) throw new Error('fora do ar'); if (demora) await new Promise((ok) => setTimeout(ok, demora)); return JSON.stringify({ descriptions: textos })
      }
      if (/You check short video-generation prompts/.test(t)) { ditos.push(u); return JSON.stringify({ achados: [...u.matchAll(/^SHOT (\d+): (.*)$/gmu)].flatMap((x) => nomes(x[2]).map((nome) => ({ plano: Number(x[1]), nome, tipo: 'third_party_brand' }))) }) }
      if (/return its CAST/.test(t)) return JSON.stringify({ protagonist: quem, supporting: [], places_and_orgs: [] })
      if (/You are the casting director/.test(t)) return JSON.stringify({ characters: quem ? [{ name: quem.name, description: 'a man in his 60s with a grey moustache, wearing a green cardigan' }] : [] })
      if (/inspect ONE still/.test(t)) return JSON.stringify({ ground_side: 'bottom', head_from_body: 'above', turn_needed: 0, seen: 'x', medium: 'photo', people_visible: quem ? 1 : 0, anatomy_defect: false, garbled_text: false, artifact: false, pictures: 1, figures: quem ? [{ kind: 'human', sex: 'male', age: 'senior' }] : [], era_violation: false, origin_mismatch: false, reason: '', subject_kind_ok: true })
      return /continuity supervisor/.test(t) ? JSON.stringify(supervisor) : null } })
  const g = r.envios.filter((x) => /google\/gemini-omni/.test(x)).map((x) => JSON.parse(x.slice(x.indexOf('{')))), voz = r.envios.filter((x) => /tts|speech/i.test(x.slice(0, 90))).map((x) => { const b = JSON.parse(x.slice(x.indexOf('{'))); return b.prompt ?? b.text ?? b.input })
  return { status: r.status, json: r.json, saldo: r.saldo, motor: g[0]?.prompt ?? '', planos: (g[0]?.prompt ?? '').split('\n').filter((l) => /\(shot \d/.test(l)), voz, narracao: r.json?.voiceover_script ?? null, forte: pedidosAoForte, fraco: pedidosAoFraco, ditos, moderado: r.registro?.filter((x) => x.tipo === 'moderacao').map((x) => JSON.stringify(x.corpo)) ?? null, envios: r.envios, evento: (nome) => r.evento(nome)[0] ?? null }
}
