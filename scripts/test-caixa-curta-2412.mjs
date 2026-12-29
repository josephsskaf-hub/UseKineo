// O botão das páginas de busca com 1 ou 2 letras: diz o que falta em vez de ficar mudo. Componentes reais, sem navegador e sem rede.
// Run: node scripts/test-caixa-curta-2412.mjs
import { createRequire } from 'node:module'
import { abrir } from './test-support/tela-viva-2312.mjs'
const React = createRequire(import.meta.url)('react')
let ok = 0; const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }
const FRASE = 'Add a few more words so we know what to film.'
const CENA = { cena: { nome: 'x', tipo: 'film', frase: 'A whale rises.' }, frase: 'A whale rises.', indice: 0, pronto: true }

async function caixa(props = {}, naTela = CENA) {
  const v = abrir({ conta: () => null }), focos = []
  globalThis.document.getElementById = id => ({ focus: () => focos.push(id) })
  const { default: Form } = v.m('components/../app/youtube-shorts-from-topic/TopicGeneratorForm')
  let palco = null
  await v.montar(React.createElement(Form, { formId: 'f', ...(naTela ? { desenha: c => { palco = c(naTela, props.scriptMode === 'verbatim'); return null } } : {}), ...props }))
  const navigations = []
  window.location.assign = url => navigations.push(url)
  const envia = async aoEnviar => {
    let intercepted = false
    aoEnviar({ preventDefault() { intercepted = true } })
    await v.assentar()
    checa('no default submission', intercepted)
    if (!navigations.length) return true
    const url = new URL(navigations[0], 'https://example.test')
    checa('one private navigation', navigations.length === 1 && url.pathname === '/create/film' &&
      !url.searchParams.has('prompt') && !url.searchParams.has('redirect') &&
      v.m('lib/create/ideiaDaAba2512').ideiaDaAba(null)?.texto === (palco.texto || naTela.frase))
    return false
  }
  return { v, focos, envia, get palco() { return palco }, enviados: () => v.log.events.filter(([n]) => n === 'organic_topic_submitted').length }
}

// A — a caixa no palco da home (páginas de busca novas)
for (const t of ['a', 'ab', ' ab ']) {
  const c = await caixa(); c.palco.muda(t); await c.v.assentar()
  checa(`A "${t}": antes de apertar, nenhum aviso`, !c.palco.aviso)
  const parou = await c.envia(c.palco.aoEnviar)
  checa(`A "${t}": não envia, diz o que falta e volta para a caixa`, parou && c.palco.aviso === FRASE && c.focos[0] === 'f-input' && c.enviados() === 0)
  checa(`A "${t}": o que a pessoa escreveu fica`, c.palco.texto === t)
  c.palco.muda('A cat'); await c.v.assentar()
  checa(`A "${t}": escreveu mais, o aviso some e o envio passa`, !c.palco.aviso && !(await c.envia(c.palco.aoEnviar)) && c.enviados() === 1)
}
{ const c = await caixa(); checa('A vazia: segue com a frase da cena, como antes', !(await c.envia(c.palco.aoEnviar)) && !c.palco.aviso && c.enviados() === 1) }
{ const c = await caixa({ scriptMode: 'verbatim' }); c.palco.muda('   '); await c.v.assentar(); checa('A só espaços no roteiro pronto: também diz', (await c.envia(c.palco.aoEnviar)) && c.palco.aviso === FRASE) }
{ const c = await caixa(); c.palco.muda('x'.repeat(9000)); await c.v.assentar(); checa('A texto longo demais: continua o aviso do limite, não o de texto curto', (await c.envia(c.palco.aoEnviar)) && c.palco.aviso && c.palco.aviso !== FRASE) }

// B — a caixa comum das outras páginas
{ const c = await caixa({}, null), campo = p => p.id === 'f-input', botao = (p, t) => t === 'button' && p.type === 'submit', forma = (_, t) => t === 'form'
  checa('B o botão não nasce morto', c.v.um(botao, 'botão').props.disabled === false)
  await c.v.escrever(campo, 'ab', 'caixa')
  checa('B o navegador exige o texto mínimo', c.v.um(campo, 'caixa').props.required && c.v.um(campo, 'caixa').props.minLength === 3 && c.v.um(botao, 'botão').props.disabled === false)
  await c.envia(c.v.um(forma, 'form').props.onSubmit)
  const avisos = c.v.achar(p => p.role === 'alert')
  checa('B o aviso aparece na tela', avisos.length === 1 && c.v.texto(avisos[0]) === FRASE && c.enviados() === 0)
  await c.v.escrever(campo, 'x'.repeat(9000), 'caixa')
  checa('B texto longo demais continua travado, com o botão de encurtar', c.v.um(botao, 'botão').props.disabled === true && c.v.achar(p => p.role === 'alert').length === 1) }
for (const [l, inicio] of [['es', 'Añade'], ['de', 'Add']]) { const c = await caixa({ language: l }); c.palco.muda('a'); await c.v.assentar(); await c.envia(c.palco.aoEnviar); checa(`B língua ${l}`, String(c.palco.aviso).startsWith(inicio)) }

console.log(`test-caixa-curta-2412: ${ok} ok, ${falhas.length} falhas`)
for (const f of falhas) console.log('  ✗ ' + f)
process.exit(falhas.length ? 1 : 0)
