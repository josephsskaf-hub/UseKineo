// node scripts/test-support/historia-longa-0101/verificar.mjs respostas.json
// Array de {id, leitura:{kind,minor}, resposta:{...}}. Envie só system, schema e user ao modelo.
// Casos recusados não precisam de resposta. A conferência lexical sinaliza paráfrases para revisão.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const ler = f => JSON.parse(readFileSync(f,'utf8'))
export const bancada = ler(new URL('./bancada.json',import.meta.url))
const esperadas = ler(new URL('./leitura.json',import.meta.url)).itens
const termos = grupo => grupo.split(' ').map(t => new RegExp('(?<![\\p{L}\\p{N}])(?:'+t+')','iu'))
const contem = (s,grupo) => termos(grupo).every(re => re.test(s))
function emOrdem(texto,grupos) {
  let resto=texto
  for(const g of grupos) {
    const pos=termos(g).map(re=>resto.search(re))
    if(pos.includes(-1)) return false
    resto=resto.slice(Math.max(...pos)+1)
  }
  return true
}
const tamanho = s => s.trim().split(/\s+/u).length
export function conferir(item, leitura, r) {
  const erros=[]
  const exigir=(ok,erro)=>{if(!ok) erros.push(erro)}
  const esperada=esperadas.find(x=>x.id===item.id)
  exigir((esperada.aceita??[esperada.kind]).includes(leitura?.kind),'leitura')
  exigir(leitura?.minor===esperada.minor,'idade')
  if(item.kind!=='story' || leitura?.kind!=='story') {
    exigir(!r || r.kind==='other','recusa')
    return erros
  }
  if(!r || r.kind!=='story') return [...erros,'história ausente']
  if(!bancada.schema.required.every(k=>typeof r[k]==='string' && r[k].trim() && r[k].trim()!=='-') ||
     Object.keys(r).length!==bancada.schema.required.length || !bancada.schema.properties.pose.enum.includes(r.pose))
    return [...erros,'campos']
  const linhas=[r.l1,r.l2,r.l3], fala=linhas.join(' ').normalize('NFC').replace(/\s+/gu,' ').trim()
  const planos=[r.s1,r.s2,r.s3]
  exigir(tamanho(fala)>=34 && tamanho(fala)<=48 && Array.from(fala).length<=250,'tamanho')
  exigir(linhas.every(l=>tamanho(l)>=8 && tamanho(l)<=19),'equilíbrio')
  exigir(!fala.includes(';'),'ponto e vírgula')
  exigir([...linhas,...planos,r.place].every(l=>!/[\r\n\[\]]/.test(l)),'formato')
  exigir(!linhas.some(l=>/^\s*[\p{L} ]{1,30}[:：]/u.test(l)),'diálogo')
  exigir(!/\b(style|camera|subtitles?|captions?|music|duration|format|weather report|scene \d+)\b|9:16/i.test([fala,...planos,r.place].join(' ')),'rubrica')
  if(item.nome) {
    const nome=new RegExp('(?<!\\p{L})'+item.nome+'(?!\\p{L})','u')
    exigir(nome.test(r.given) && nome.test(r.s1) && nome.test(fala),'nome')
  }
  if(item.roupa) exigir(r.s1.toLowerCase().includes(item.roupa) && r.given.toLowerCase().includes(item.roupa),'roupa')
  if(item.lugar) exigir(contem(r.place,item.lugar) && contem(r.given,item.lugar),'lugar')
  if(item.personagem) exigir(contem(r.s1,item.personagem) && contem(r.given,item.personagem),'personagem')
  const fatos=item.ingles??item.fatos
  exigir(emOrdem(r.given,item.ordem??fatos),'given')
  for(const [i,g] of item.fatos.entries()) {
    exigir(contem(linhas[i],g),['começo','virada','fim'][i])
    exigir(contem(planos[i],fatos[i]),'ação '+(i+1))
  }
  const fim=r.l3.split(/(?<=[.!?])\s+/u).at(-1)
  exigir(contem(fim,item.fatos[2]),'desfecho posterior')
  const final=r.l3.replace(/\bnever (?:went|goes) out\b/gi, item.caso==='fantasia'?'':'$&')
  exigir(!/\b(?:never|does not|did not|doesn't|didn't|nunca|jamais|nicht)\b|(?<!\p{L})не\s/iu.test(final),'fim negado')
  return erros
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  if(!process.argv[2]) throw Error('Use verificar.mjs respostas.json com [{id, leitura, resposta}]')
  const resultados=ler(process.argv[2])
  if(!Array.isArray(resultados) || resultados.some(x=>!bancada.itens.some(i=>i.id===x?.id))) throw Error('Confira os identificadores')
  let falhas=0
  for(const item of bancada.itens) {
    const partes=resultados.filter(r=>r.id===item.id)
    const erros=partes.length===1 ? conferir(item,partes[0].leitura,partes[0].resposta) : ['ausente ou repetido']
    if(erros.length) { falhas++; console.log(item.id,erros.join(', ')) }
  }
  console.log(bancada.itens.length-falhas,'de',bancada.itens.length,'sem divergência lexical. Confira sentido e causalidade na leitura humana.')
  if(falhas) process.exitCode=1
}
