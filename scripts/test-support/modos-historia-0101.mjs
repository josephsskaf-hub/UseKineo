import assert from 'node:assert/strict'
import { fonteGit } from './dupla-abre-3012.mjs'
import { fichaNaCasa } from './filme-com-ficha-2712.mjs'

// As revisões de 01/01 ainda não assinavam a origem. Complete apenas o recibo
// histórico, depois do envio, para comparar inclusive o hash e a assinatura.
export function comReciboGemini0201(fontes, { escolha = false } = {}) {
  const rota = 'app/api/generate-video-cinematic/route.ts'
  const antes = fontes.get(rota)
  const ponto = '      if (kling4Trial.job) (response.kling4_trial as Record<string, unknown>).fallback_scenes ='
  assert.equal(antes.split(ponto).length, 2)
  assert.ok(!antes.includes('origem_0201'))
  let historica = antes.replace(ponto, `      if (kling4Trial.job?.model.includes('gemini-omni')) {
        Object.assign(response.kling4_trial, { origem_0201: { motor: 'gemini', envio: kling4Trial.job.submittedAt } })
      }
` + ponto)
  // A rota antiga fazia estes três blocos em linha. Reproduza só a passagem
  // pela fila de microtarefas dos await, preservando a ordem integral do recibo.
  for (const fim of [
    '    // KINEO-QUALIDADE-TODOS-MOTORES-2910 — signed snapshot shared',
    '    // L2B - prefer the smart BrollPlan',
    '    if (romanceAdulto.ativo) { // KINEO-ROMANCE-ADULTO-2026-10-13',
  ]) {
    assert.equal(historica.split(fim).length, 2, fim)
    historica = historica.replace(fim, '    await Promise.resolve()\n' + fim)
  }
  if (escolha) {
    // Estes filmes antigos usam Gemini por padrão ou por escolha explícita.
    // Complete a gravação na mesma posição, sem remover eventos nem renumerar IDs.
    const ponto = '    let despachoFalaLongaAssinante0712:'
    assert.equal(historica.split(ponto).length, 2)
    assert.ok(!historica.includes('semMuse0201'))
    historica = historica.replace(ponto, `    if (duration === 15) {
      void import('@/lib/cinematic/registroMotor0201').then(m => m.semMuse0201({ db: cinematicAdmin, userId: user.id, generationId },
        body.motor_0201 === 'gemini' ? 'escolha' : 'padrao'))
    }
` + ponto)
  }
  return (f,t) => f === rota ? historica : fontes.get(f) ?? t
}

// Aplique o modo depois de escolher a revisão. Só a declaração da chave muda.
function definir(codigo, chave, modo) {
  const regra = new RegExp("^(export const " + chave + ": .* = )'(off|internal|public)'$", 'gm')
  assert.equal(codigo.match(regra)?.length, 1, chave)
  assert.match(modo, /^(off|internal|public)$/)
  return codigo.replace(regra, "$1'" + modo + "'")
}

const modoNaHistoria = chave => (modo, fonte) => {
  const ler = (f,t) => {
    const codigo = fonte?.(f,t) ?? t
    if (f !== 'lib/historia3112.ts' || (modo !== 'public' && !codigo.includes(chave))) return codigo
    return definir(codigo, chave, modo)
  }
  ler.gitFiles = fonte?.gitFiles
  return ler
}
const modoPronto = modoNaHistoria('PEDIDO_PRONTO_0101')
const modoMarca = modoNaHistoria('MARCA_CRUA_0201')
const modoMapa0201 = modoNaHistoria('MAPA_DO_CENARIO_0201')
export const modoComoEscrita0201 = modoNaHistoria('HISTORIA_COMO_ESCRITA_0201')
export const modoPedidoLongo0201 = modoNaHistoria('PEDIDO_LONGO_0201')
export const modoPrimeiraPessoa0201 = modoNaHistoria('PRIMEIRA_PESSOA_0201')
export const modoCenaCompleta0201 = (modo, fonte) => modoComoEscrita0201('off',modoPedidoLongo0201('off',modoMapa0201('off',modoNaHistoria('CENA_COMPLETA_0201')(modo,fonte))))
export const modosPedido0201 = (modo, fonte) => modoCenaCompleta0201('off', modoPrimeiraPessoa0201('off', modoPronto(modo, modoMarca(modo, fonte))))
export const semPedido0201 = fonte => modosPedido0201('off', fonte)

export const semEstilo0101 = (f,t) => f === 'lib/cinematic/estiloNoTexto0101.ts' ? definir(t,'ESTILO_NO_TEXTO_0101','off') : t
export const semVisual0101 = fonte => (f,t) => {
  const codigo = fonte?.(f,t) ?? t
  return f === 'lib/pedidoVisual0101.ts' ? definir(codigo,'PEDIDO_VISUAL_0101','off') : codigo
}
// Recibos anteriores ao pedido visual, à leitura de estilo e ao corte no salto de tempo.
export const semPedidos0101 = fonte => {
  const ler = semVisual0101(semPedido0201(fonte))
  return Object.assign((f,t) => f === 'lib/cinematic/saltoDeTempo0101.ts' ? definir(ler(f,t),'SALTO_DE_TEMPO_0101','off') : semEstilo0101(f,ler(f,t)), {gitFiles:fonte?.gitFiles})
}
export const modoVisual0101 = modo => (f,t) => f === 'lib/pedidoVisual0101.ts' ? definir(t,'PEDIDO_VISUAL_0101',modo) : t
export const modoEstilo0101 = modo => (f,t) => f === 'lib/cinematic/estiloNoTexto0101.ts' ? definir(t,'ESTILO_NO_TEXTO_0101',modo) : t
export const modoChegada0101 = modoNaHistoria('CHEGADA_VISIVEL_0101')
export const modoCrianca0101 = modoNaHistoria('LONGA_COM_CRIANCA_0101')
export const modoLonga0101 = modoNaHistoria('HISTORIA_LONGA_0101')
// O estado anterior à abertura: a história longa e a chegada visível só na conta da casa.
export const antesDeAbrir0101 = fonte => modoLonga0101('internal', modoChegada0101('internal', semPedido0201(fonte)))

export const modoQuemChega0101 = (modo, fonte) => (f,t) => {
  const codigo = fonte?.(f,t) ?? t
  return f === 'lib/quemChega0101.ts' ? definir(codigo, 'QUEM_CHEGA_0101', modo) : codigo
}

export function modos0101(escritor, movimento = escritor, som = escritor, fonte, chegada = 'off') {
  const ler = (f,t) => {
    const codigo = fonte?.(f,t) ?? t
    if (f === 'lib/cinematic/estiloNoTexto0101.ts') return semEstilo0101(f,codigo)
    if (f === 'lib/cinematic/saltoDeTempo0101.ts') return definir(codigo, 'SALTO_DE_TEMPO_0101', 'off')
    if (f === 'lib/pedidoVisual0101.ts') return definir(codigo, 'PEDIDO_VISUAL_0101', 'off')
    if (f === 'lib/historia3112.ts') return definir(codigo, 'ESCRITOR_FIEL_0101', escritor)
    if (f === 'lib/emPe0101.ts') return definir(codigo, 'EM_PE_0101', movimento)
    if (f === 'lib/cinematic/somDeCena0101.ts') return definir(codigo, 'SOM_DE_CENA_0101', som)
    if (f === 'lib/quemChega0101.ts') return definir(codigo, 'QUEM_CHEGA_0101', 'off') // a aparência própria tem guardião próprio
    return codigo
  }
  ler.gitFiles = fonte?.gitFiles
  return semPedido0201(modoLonga0101('internal', modoCrianca0101('off', modoChegada0101(chegada, ler))))
}

export const desligado0101 = modos0101('off')
// As revisões anteriores à ficha rápida não perguntavam quem aparece na foto-base.
export const fichaHistorica0101 = fonte => (f,t) => {
  const codigo = fichaNaCasa(f,fonte?.(f,t) ?? t)
  if (f !== 'lib/cinematic/fotoBaseBasta3112.ts') return codigo
  const regra = /^(export const FOTO_BASE_BASTA_3112: .* = )'(off|internal|public)'$/gm
  assert.equal(codigo.match(regra)?.length, 1)
  return codigo.replace(regra, "$1'off'")
}

export function mainDesligada0101() {
  const base = fonteGit('83b2969d3')
  assert.ok(base)
  return modos0101('off','off','off',base.fonte)
}
