// KINEO-OMNI-PAGANTE-LONGO-0912 — guardião offline + mutantes da porta do assinante longo (36..60 s e 35 s em 16:9) para o
// Gemini multibloco em vez do H3. Zero rede, zero banco, zero gasto. Normaliza CRLF.
//   · assinante longo com o Gemini disponível NUNCA cai no H3;
//   · Gemini com 0 blocos aceitos → reserva de hoje (fallback); falha parcial → estorno (nunca filme quebrado/misturado);
//   · casa (casa_internal), grátis, 90 s, "Characters talk", não-Standard e Estrela: sem mudança;
//   · a porta pagante_35s (9:16 narrador 17..35 s) mantém a prioridade.
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => {
  if (cond) { ok++; console.log('  ok  ' + nome) }
  else { falhas.push(nome); console.log('  FALHA ' + nome) }
}

const MOD_LONGO = 'lib/cinematic/omniPaganteLongo0912.ts'
const MOD_35 = 'lib/cinematic/omniPagante35s0612.ts'
const carrega = (alvo, muts = {}) =>
  createOfflineLoader({
    source: (rel, text) => {
      const norm = text.replace(/\r\n/g, '\n')
      return muts[rel] ? muts[rel](norm) : norm
    },
  })(alvo)

const pedido = (extra = {}) => ({ casaExata: false, paganteAtivo: true, segundosAlvo: 45, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador', ...extra })
const despachoOk = { ok: true, ids: ['a', 'b', 'c'], models: ['google/gemini-omni-flash/v1.2/reference-to-video'], blocosQtd: 3, custoEstUsd: 4.03, fallbacksSemRef: 0 }
const despachoZero = { ok: false, idsAceitos: [], blocosFalhos: [{ indice: 0 }, { indice: 1 }, { indice: 2 }], motivo: 'omni_multibloco_bloco_falhou:0,1,2' }
const despachoParcial = { ok: false, idsAceitos: ['a'], blocosFalhos: [{ indice: 1 }, { indice: 2 }], motivo: 'omni_multibloco_bloco_falhou:1,2' }

const SUITE = (L, P) => {
  try {
    if (L.OMNI_PAGANTE_LONGO_0912 !== 'public') return false
    const via = (extra) => P.resolverViaMultiBloco0612({ ...pedido(extra), modoCasa: 'internal' })
    // assinante longo → Gemini
    for (const s of [36, 45, 60]) {
      for (const aspecto of ['9:16', '16:9']) {
        const v = via({ segundosAlvo: s, aspecto })
        if (!(v.ativa && v.via === 'pagante_longo_0912' && v.modoDespacho === 'public' && v.fallbackH3EmZeroAceitos === true)) return false
      }
    }
    const v35h = via({ segundosAlvo: 35, aspecto: '16:9' })
    if (!(v35h.ativa && v35h.via === 'pagante_longo_0912')) return false
    // prioridade: pagante_35s e casa
    const v35 = via({ segundosAlvo: 35, aspecto: '9:16' })
    if (!(v35.ativa && v35.via === 'pagante_35s')) return false
    const vCasa = via({ casaExata: true, segundosAlvo: 60 })
    if (!(vCasa.ativa && vCasa.via === 'casa_internal' && vCasa.fallbackH3EmZeroAceitos === false)) return false
    // sem mudança: grátis, 90 s, 15 s, personagens, não-Standard, Estrela, aspecto estranho
    for (const extra of [{ paganteAtivo: false }, { segundosAlvo: 90 }, { segundosAlvo: 15 }, { modoVoz: 'personagens' }, { ehStandard: false }, { estrelaAtiva: true }, { aspecto: '1:1' }]) {
      const v = via(extra)
      if (v.ativa !== false || v.via !== null) return false
    }
    // grátis da casa? casa continua casa_internal (mesmo sem plano)
    const vCasaGratis = via({ casaExata: true, paganteAtivo: false, segundosAlvo: 45 })
    if (vCasaGratis.via !== 'casa_internal') return false
    // desfecho: Gemini disponível nunca cai no H3
    const v45 = via({ segundosAlvo: 45 })
    const dOk = P.resolverDesfechoDespachoMultiBloco0612({ via: v45, despacho: despachoOk })
    if (!(dOk.acao === 'usar_omni' && dOk.caiuNoH3 === false)) return false
    const dZero = P.resolverDesfechoDespachoMultiBloco0612({ via: v45, despacho: despachoZero })
    if (!(dZero.acao === 'fallback_h3' && dZero.caiuNoH3 === true)) return false
    const dParcial = P.resolverDesfechoDespachoMultiBloco0612({ via: v45, despacho: despachoParcial })
    if (!(dParcial.acao === 'estornar_sem_h3' && dParcial.ids.length === 0)) return false
    // chave em off = hoje (assinante longo segue o caminho antigo)
    const off = L.decidirOmniPaganteLongo0912({ ...pedido(), modo: 'off' })
    if (off.admitido !== false || off.motivo !== 'chave_off') return false
    const intern = L.decidirOmniPaganteLongo0912({ ...pedido(), modo: 'internal' })
    if (intern.admitido !== false) return false
    // [revisor 09/12] as duas chaves são independentes: a da porta 35 s em 'off' devolve o 9:16 17..35 s ao caminho de hoje
    // e não desliga o longo; a chave longa em 'off' (modoLongo) devolve o longo ao caminho de hoje.
    for (const s of [17, 25, 35]) {
      const v = P.resolverViaMultiBloco0612({ ...pedido({ segundosAlvo: s, aspecto: '9:16' }), modo: 'off', modoCasa: 'internal' })
      if (v.ativa !== false || v.via !== null) return false
      const d = L.decidirOmniPaganteLongo0912(pedido({ segundosAlvo: s, aspecto: '9:16' }))
      if (d.admitido !== false || d.motivo !== 'territorio_da_porta_35s') return false
    }
    const v45sem35 = P.resolverViaMultiBloco0612({ ...pedido({ segundosAlvo: 45 }), modo: 'off', modoCasa: 'internal' })
    if (!(v45sem35.ativa && v45sem35.via === 'pagante_longo_0912')) return false
    const v45off = P.resolverViaMultiBloco0612({ ...pedido({ segundosAlvo: 45 }), modoLongo: 'off', modoCasa: 'internal' })
    if (v45off.ativa !== false || v45off.via !== null) return false
    const v35pub = P.resolverViaMultiBloco0612({ ...pedido({ segundosAlvo: 35, aspecto: '9:16' }), modoLongo: 'off', modoCasa: 'internal' })
    if (!(v35pub.ativa && v35pub.via === 'pagante_35s')) return false
    // evento aceita a via nova
    const ev = P.montarEventoOmniPagante35s0612({ userId: 'abcdefgh-1', generationId: 'g', duracao: 45, aspecto: '9:16', plano: 'basic', via: 'pagante_longo_0912', desfecho: 'aceito', caiuNoH3: false, blocosAceitos: 3, blocosTotal: 3, custoPrevistoUsd: 4.03 })
    if (ev.via !== 'pagante_longo_0912' || ev.conta !== 'abcdefgh') return false
    return true
  } catch (e) {
    console.log('    erro: ' + (e && e.message))
    return false
  }
}

const L = carrega(MOD_LONGO)
const P = carrega(MOD_35)
checa('chave OMNI_PAGANTE_LONGO_0912 em public', L.OMNI_PAGANTE_LONGO_0912 === 'public')
checa('suíte passa no código real', SUITE(L, P))

// Fiação na rota (texto): o despacho roda sempre que a via está ativa, e o H3 só entra em fallback_h3 (0 aceitos).
const rota = readFileSync(new URL('../app/api/generate-video-cinematic/route.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
checa('rota: despacha o Gemini quando a via está ativa', rota.includes(': !kling4Trial?.job && viaMultiBloco0612.ativa\n      ? await despacharOmniMultiBloco0612({'))
const dispatch = rota.slice(rota.indexOf('const submittedScenes = kling4Trial?.job'), rota.indexOf(': await submitAllScenes(usedModel)') + ': await submitAllScenes(usedModel)'.length).replace(/\/\/[^\n]*/g, '').replace(/\s+/g, ' ')
const protectsAccepted = s => /: despachoMultiBloco0612 && desfechoMultiBloco0612\.acao !== 'fallback_h3' \? \(despachoMultiBloco0612\.ok \? \{ ids: despachoMultiBloco0612\.ids, models: despachoMultiBloco0612\.models \} : \{ ids: \[\], models: \[\] \}\) : bloqueioH3Assinante0712\.bloquearH3 \? \{ ids: \[\], models: \[\] \} : typeof retomadaSemH3_1012 !== 'undefined' && retomadaSemH3_1012 \? \{ ids: \[\], models: \[\] \} : await submitAllScenes\(usedModel\)$/.test(s)
checa('rota: H3 só se o Omni não cobrir, sem bloqueio ou retomada', protectsAccepted(dispatch))
for (const flag of ['fallback_h3','bloquearH3','&& retomadaSemH3_1012']) checa('protege ' + flag, !protectsAccepted(dispatch.replace(flag,'false')))
checa('rota: a via vai para o evento de medição', rota.includes('via: viaMultiBloco0612.via,'))

// Mutantes (cada um precisa ser pego)
const mutantes = [
  ['porta longa some do resolvedor', { [MOD_35]: (s) => s.replace('if (decidirOmniPaganteLongo0912({ ...args, modo: args.modoLongo }).admitido) {', 'if (false) {') }],
  ['porta longa sem reserva em 0 aceitos', { [MOD_35]: (s) => s.replace("via: 'pagante_longo_0912',\n      modoDespacho: 'public',\n      fallbackH3EmZeroAceitos: true,", "via: 'pagante_longo_0912',\n      modoDespacho: 'public',\n      fallbackH3EmZeroAceitos: false,") }],
  ['90 s admitido', { [MOD_LONGO]: (s) => s.replace('export const OMNI_PAGANTE_LONGO_MAX_SEGUNDOS = 60', 'export const OMNI_PAGANTE_LONGO_MAX_SEGUNDOS = 90') }],
  ['grátis admitido', { [MOD_LONGO]: (s) => s.replace("if (args.paganteAtivo !== true) return { admitido: false, versao: v, motivo: 'nao_pagante' }", '') }],
  ['Characters talk admitido', { [MOD_LONGO]: (s) => s.replace("if (args.modoVoz !== 'narrador') return { admitido: false, versao: v, motivo: 'voz_personagens' }", '') }],
  ['Estrela admitida', { [MOD_LONGO]: (s) => s.replace("if (args.estrelaAtiva === true) return { admitido: false, versao: v, motivo: 'estrela_ativa' }", '') }],
  ['16:9 recusado', { [MOD_LONGO]: (s) => s.replace("if (aspecto !== '9:16' && aspecto !== '16:9')", "if (aspecto !== '9:16')") }],
  ['chave em off', { [MOD_LONGO]: (s) => s.replace("OMNI_PAGANTE_LONGO_0912: ModoOmniPaganteLongo0912 = 'public'", "OMNI_PAGANTE_LONGO_0912: ModoOmniPaganteLongo0912 = 'off'") }],
  ['porta longa passa na frente da casa', { [MOD_35]: (s) => s.replace('  if (omniMultiBlocoLigado(modoCasa, args.casaExata)) {', "  if (decidirOmniPaganteLongo0912({ ...args, casaExata: false }).admitido) return { ativa: true, via: 'pagante_longo_0912', modoDespacho: 'public', fallbackH3EmZeroAceitos: true, motivoBloqueioPagante: null }\n  if (omniMultiBlocoLigado(modoCasa, args.casaExata)) {") }],
  ['porta longa recolhe o 9:16 17..35 s (chave 35 s perde o poder de desligar)', { [MOD_LONGO]: (s) => s.replace("  if (aspecto === '9:16' && s <= OMNI_PAGANTE_LONGO_TETO_DA_PORTA_35S) return { admitido: false, versao: v, motivo: 'territorio_da_porta_35s' }", '') }],
  ['porta longa lê a chave da porta 35 s', { [MOD_35]: (s) => s.replace('if (decidirOmniPaganteLongo0912({ ...args, modo: args.modoLongo }).admitido) {', 'if (decidirOmniPaganteLongo0912(args).admitido) {') }],
  ['ignora o resultado da porta (admite tudo)', { [MOD_35]: (s) => s.replace('if (decidirOmniPaganteLongo0912({ ...args, modo: args.modoLongo }).admitido) {', 'if (true) {') }],
]
for (const [nome, muts] of mutantes) {
  const ML = carrega(MOD_LONGO, muts)
  const MP = carrega(MOD_35, muts)
  const mudou = Object.entries(muts).every(([rel, fn]) => fn(readFileSync(new URL('../' + rel, import.meta.url), 'utf8').replace(/\r\n/g, '\n')) !== readFileSync(new URL('../' + rel, import.meta.url), 'utf8').replace(/\r\n/g, '\n'))
  checa(`mutante aplicado: ${nome}`, mudou)
  checa(`mutante pego: ${nome}`, SUITE(ML, MP) === false)
}

console.log(`\n${ok} ok, ${falhas.length} falha(s)`)
if (falhas.length) process.exit(1)
