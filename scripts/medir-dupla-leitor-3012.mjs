// Medição manual, com custo de texto só quando executada com --reais.
// Mesmo escritor e mesmas conferências do desenho. Sem render, banco ou publicação.
import { readFileSync } from 'node:fs'
import { carregar, roteiroCerto } from './test-support/leitor-da-dupla-3012.mjs'

const [modo,arquivo] = process.argv.slice(2)
if (!['--reais','--conferir'].includes(modo) || !arquivo) throw Error('Use --conferir ou --reais e o caminho do JSON privado')
const dados = JSON.parse(readFileSync(arquivo,'utf8'))
const texto = s=>typeof s==='string' && !!s.trim()
const lista = a=>Array.isArray(a) && a.every(texto)
const ficha = p=>p && (p.nome===null || texto(p.nome)) && texto(p.bicho) && lista(p.jeito) && lista(p.roupa) && (p.oficio===null || texto(p.oficio))
if (!Array.isArray(dados) || dados.length!==24 || !dados.every(r=>r && texto(r.ideia) && r.falam===2 && !r.humano &&
  Array.isArray(r.quem) && r.quem.length===2 && r.quem.every(ficha)) ||
  new Set(dados.map(r=>r.ideia.toLowerCase().trim().replace(/\s+/g,' '))).size!==24) throw Error('São necessários 24 pedidos distintos de dupla com ficha de referência')
if (modo==='--conferir') {
  console.log('Formato dos 24 pedidos conferido. Nenhuma chamada.')
} else {
  const { default: OpenAI } = await import('openai')
  const cliente = new OpenAI({maxRetries:0})
  const m = carregar()
  const chamar = async (corpo,timeout)=>{
    const c=await cliente.chat.completions.create(corpo,{timeout,signal:AbortSignal.timeout(timeout),maxRetries:0})
    return c.choices[0]?.message?.content ?? null
  }
  let acertos=0
  for (const [i,r] of dados.entries()) {
    const x=await m.E.escreverDialogo2511({ideia:r.ideia,segundos:15,umPersonagem:true,dupla:true,casa:true,chamar,leitor:chamar})
    const ok=roteiroCerto(m,r,x)
    if (ok) acertos++
    console.log(i+1,ok?'certo':'rever',x.relato.caminho??'sem elenco',x.relato.recusa_leitor??'-',x.relato.motivo??'-',x.relato.ms,'ms')
  }
  console.log(acertos+'/24',acertos>=22?'atingiu o piso para revisão':'manter interno')
  if (acertos<22) process.exitCode=1
}
