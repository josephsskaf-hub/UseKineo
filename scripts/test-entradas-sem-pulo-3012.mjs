// ENTRADAS-SEM-PULO-3012 — somente leitura, sem build e sem montar os editores.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { posix } from 'node:path'
import ts from 'typescript'
const ler = f => readFileSync(f, 'utf8')
const cache = new Map()
function imports(f, fonte) {
  if (fonte === undefined && cache.has(f)) return cache.get(f)
  const alvos = []
  const ast = ts.createSourceFile(f, fonte ?? ler(f), ts.ScriptTarget.Latest)
  for (const n of ast.statements) {
    if (!ts.isImportDeclaration(n) || n.importClause?.isTypeOnly) continue
    const nome = n.moduleSpecifier.text
    if (!nome.startsWith('@/') && !nome.startsWith('.')) continue
    const base = nome.startsWith('@/') ? nome.slice(2) : posix.join(posix.dirname(f), nome)
    const alvo = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map(s => base + s).find(p => /\.(css|tsx?)$/.test(p) && existsSync(p))
    if (alvo) alvos.push(alvo)
  }
  if (fonte === undefined) cache.set(f, alvos)
  return alvos
}

// O servidor escolhe o editor. O import() da peça não conta como folha da entrada.
function folhas(raiz, trocas = {}) {
  const vistas = new Set(), css = []
  function visita(f) {
    if (vistas.has(f)) return
    vistas.add(f)
    if (f.endsWith('.css')) css.push(f)
    else for (const alvo of imports(f, trocas[f])) visita(alvo)
  }
  visita(raiz)
  return css
}

const criar = 'app/create/[tab]/page.tsx'
const editores = 'app/create/[tab]/Editores.tsx'
const inicio = 'app/recreate/page.tsx'
const modelo = 'app/recreate/[id]/page.tsx'
const previa = 'app/recreate-flow-preview/page.tsx'
const previaId = 'app/recreate-flow-preview/[id]/page.tsx'
const clip = 'components/create/ClipTemplateWorkspace.tsx'
const rc = 'app/recreate/RecreateClient.tsx'
const video = 'app/recreate-preview/SeuVideoRecreateClient.tsx'
const caixa = 'components/create/clip-workspace.css'
const vitrine = 'app/recreate/showcase2511.css'
const fluxo = 'app/recreate/currentFlow.css'
const media = 'app/recreate/studio-media.css'
const painel = 'components/create/studio-panel.css'

function prova(trocas = {}) {
  const base = folhas(rc, trocas)
  const proprio = folhas(video, trocas)
  const workspace = folhas(clip, trocas)
  const semVitrine = base.filter(f => f !== vitrine)
  const soVideo = proprio.filter(f => !base.includes(f))
  assert.ok(base.includes(vitrine) && base.includes(fluxo) && proprio.length === 5 && soVideo.length === 2)
  // /create já tem recreate.css e create.css na moldura comum a todas as abas.
  const aba = folhas(criar, trocas)
  const extrasClip = [media, fluxo, caixa]
  assert.deepEqual(workspace.filter(f => extrasClip.includes(f)), extrasClip)
  assert.deepEqual(aba.filter(f => extrasClip.includes(f)), workspace.filter(f => extrasClip.includes(f)), 'ordem Clip')
  assert.deepEqual(aba.filter(f => [...extrasClip, painel].includes(f)), [media, painel, fluxo, caixa])
  assert.ok(!aba.some(f => [vitrine, ...soVideo].includes(f)), 'outra entrada em /create')
  assert.deepEqual(folhas(inicio, trocas), [...base, caixa], 'ordem /recreate')
  // Nesta rota o RecreateClient estático já trouxe recreate.css antes de SeuVideo.
  assert.deepEqual(folhas(modelo, trocas), [...base, ...soVideo, caixa], 'ordem /recreate/[id]')
  assert.deepEqual(folhas(previa, trocas), semVitrine, 'ordem prévia')
  const dupla = folhas(previaId, trocas)
  assert.deepEqual(dupla.filter(f => proprio.includes(f)), proprio, 'ordem do vídeo próprio na prévia')
  assert.deepEqual(dupla.filter(f => !soVideo.includes(f)), semVitrine, 'ordem do modelo na prévia')
  assert.equal(dupla.at(-1), proprio.at(-1))
  for (const rota of [criar, inicio, modelo]) {
    const chega = folhas(rota, trocas)
    assert.ok(!chega.some(f => /clip-recreate-juntos|premiere\.module|cinema14|cartoon-screen/.test(f)))
    assert.equal(chega.filter(f => f === caixa).length, 1, 'falta a caixa em ' + rota)
  }
}

prova()
let mutantes = 0
for (const arquivo of [editores, inicio, modelo, previa, previaId]) {
  const fonte = ler(arquivo)
  const linhas = fonte.match(/^import '[^']+\.css'/gm)
  const rejeita = texto => {
    assert.notEqual(texto, fonte)
    assert.throws(() => prova({ [arquivo]: texto }), assert.AssertionError, arquivo)
    mutantes++
  }
  // Remover só o import antecipado. O componente tardio ainda tem a folha.
  for (const linha of linhas) {
    if (arquivo === editores && ![media, painel, fluxo, caixa].some(f => linha.includes(f))) continue
    rejeita(fonte.replace(linha, ''))
  }
  const [a, b] = linhas.slice(-2)
  if (b) rejeita(fonte.replace(a, '__TROCA__').replace(b, a).replace('__TROCA__', b))
}
console.log('PASS folhas de Clip, Recreate, modelos, vídeo próprio e prévias · ' + mutantes + ' mutantes')

