// Recibos da foto e do mapa entre 9d90e5d00 e 8801f91e2. Só a versão exata
// aceita a projeção. Cada trecho repõe linhas da base, de baixo para cima.
import { createHash } from 'node:crypto'

const recibos = {
  'lib/hollywood/anchors.ts': {
    antes: '84d922968885eab530af1e62e71055ebdf8a9ee8821ed1ec524657ab8764d076',
    depois: 'e4bb0ee1f35b005d2f4a50798abb3248e5e77a469d23176be1d60d3173239386',
    trechos: [
      [318,1,["    return await generateAnchorImage(prompt, args.seed, args.pollWindowMs ?? 12_000, args.aspect)"]],
      [298,1,[]],
      [286,11,[]],
      [137,4,[]],
      [131,1,[]],
      [127,1,["  while (Date.now() < deadline) {"]],
      [110,1,["    requestId = await submitFalQueueOnce(model, input)"]],
      [103,5,["  const model: string = ANCHOR_IMAGE_MODEL"]],
      [92,2,[]],
      [28,1,[]],
    ],
  },
  'lib/cinematic/criticoStill.ts': {
    antes: '459032b58b569217953e771851891d66cdfd0e5c8254ebe8183b9d0fdee5251a',
    depois: 'f47974d5b8bc2da0aa1f82d20457d915429dcaa3dcd23068d52a21e2a740502d',
    trechos: [
      [862,4,[]],
      [855,1,["      r.tentativas.push({ n, origem: 'regerada', url: urlNova, veredito: vN.veredito, problemas: vN.problemas, motivo: vN.motivo, nota: vN.nota, instrucao: instrucaoN.slice(0, 240), ...(vN.olhar ? { olhar: vN.olhar } : {}), ...(vN.faltam ? { faltam: vN.faltam } : {}), ...(vN.olho ? { olho: vN.olho } : {}) }) // KINEO-JUIZ-REFAZ-2810"]],
      [848,5,["      if (restante() < STILL_CRITIC_MIN_CHAMADA_MS) { r.tentativas.push({ n, origem: 'regerada', url: urlNova, veredito: 'PULADO', problemas: [], motivo: 'sem tempo para julgar', nota: null, instrucao: instrucaoN.slice(0, 240) }); r.notas.push(null); break } // KINEO-JUIZ-REFAZ-2810 — foto nova sem 2º veredito: segue (regra de antes), o laço para","      const vN = await chamarCritico(e, urlNova, { timeoutMs: Math.min(STILL_CRITIC_TIMEOUT_MS, restante()), fetchImpl: d.fetchImpl, apiKey: d.apiKey, agora, ...(e.olho ? { restanteMs: restante(), filme } : {}) }) // KINEO-JUIZ-REFAZ-2810 — JULGA DE NOVO, sempre que há tempo"]],
      [846,1,["      if (!urlNova) { r.tentativas.push({ n, origem: 'regerada', url: null, veredito: 'PULADO', problemas: [], motivo: 'foto nova não saiu', nota: null, instrucao: instrucaoN.slice(0, 240) }); r.notas.push(null); break } // KINEO-JUIZ-REFAZ-2810 — gerador falhou/estourou a janela: não insiste (a 2ª falharia igual e o prazo acabaria)"]],
      [836,4,["        const saida = await d.gerarStill(promptDaRegeracaoCritico(e.prompt, instrucaoN), seedDaRegeracaoCritico(e.seed, e.indice, n), Math.max(1_000, Math.min(janelaMs, restante() - STILL_CRITIC_MIN_CHAMADA_MS))) // KINEO-META95-PERSONAGEM-AJUSTE-2010 · KINEO-JUIZ-REFAZ-2810 — semente própria por tentativa"]],
      [830,1,["      if (n === 1) { r.instrucao = instrucaoN.slice(0, 240); r.regeracao_ok = false } // KINEO-JUIZ-REFAZ-2810 — `instrucao` do relato = a da 1ª foto nova (como antes); as demais ficam em `tentativas`"]],
      [827,1,[]],
      [825,1,["      const instrucaoN = instrucaoDaTentativa(atual.problemas, atual.motivo, e.mostra || e.prompt, n) // KINEO-JUIZ-REFAZ-2810 — 1ª: a de sempre (+ exigência do motivo); 2ª: + a cena inteira ditada"]],
      [823,1,["    for (let n = 1; n <= maxCena && atual.veredito === 'FAIL'; n++) { // KINEO-JUIZ-REFAZ-2810"]],
      [815,1,["    const instrucao = instrucaoDoCritico(v1.problemas)"]],
      [804,6,["    if (v1.veredito !== 'FAIL') return { url, relato: r }"]],
      [746,9,[]],
      [479,1,[]],
      [471,1,["      body: JSON.stringify(pedidoDaLeitura2612('critico', { model: STILL_CRITIC_MODELO, temperature: 0, max_tokens: (observa ? STILL_CRITIC_OBSERVA_MAX_TOKENS : 120) + (e.olhar ? 40 : 0) + (observa && e.quem ? 140 : 0) + (observa && e.base3112 && !e.quem ? 140 : 0), response_format: { type: 'json_object' }, messages }, opts.medir)), // KINEO-CRITICO-OBSERVA-0911 — a observação é mais longa que o veredito; era: max_tokens: 120"]],
      [386,1,["    messages: [{ role: 'system', content: sistema }, { role: 'user', content: [{ type: 'text', text: texto }, { type: 'image_url', image_url: { url, detail: 'low' } }] }],"]],
      [376,1,[]],
      [271,1,["  return { messages: [{ role: 'system', content: sistema }, { role: 'user', content: parts }], imagens: e.referencia ? 2 : 1, caracteres: sistema.length + texto.length + textoReferencia.length } // KINEO-META95-PERSONAGEM-2010 — era: sistema fixo, 1 imagem (sem folha, os mesmos números)"]],
      [259,1,[]],
      [130,1,[]],
      [34,2,[]],
    ],
  },
}

const sha = texto => createHash('sha256').update(texto).digest('hex')

export function semMapaFoto0201(texto, arquivo) {
  const recibo = recibos[arquivo]
  if (!recibo || sha(texto) !== recibo.depois) return texto
  const linhas = texto.split('\n')
  for (const [inicio, quantidade, originais] of recibo.trechos) {
    linhas.splice(inicio - 1, quantidade, ...originais)
  }
  const base = linhas.join('\n')
  if (sha(base) !== recibo.antes) throw Error('Recibo divergente em ' + arquivo)
  return base
}
