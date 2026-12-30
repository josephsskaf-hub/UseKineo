// Comparação de uma ficha real ou simulada com o que o escritor de fato colocou no roteiro.
import { createOfflineLoader } from './offline-ts-loader.mjs'
export const carregar = source => {
  const load = createOfflineLoader({ source, evaluationTimeoutMs: 90000 })
  const m = n => load('@/lib/cinematic/'+n)
  return { E:m('escritorDeDialogo2511'), L:m('elencoDaDupla3012'), R:m('leitorDaDupla3012'), D:m('dialogoVira2412'),
    S:m('desenhoFalado2412'), parser:load('@/lib/scriptParser'), casa:load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0] }
}
function confere(fichas, pedido) {
  if (fichas.length !== 2) return false
  const limpo = s => s.toLowerCase().replace(/\b(?:his|her|their|its)\b/g,'the')
  const bate = (f,p) => {
    const [nome, corpo] = f.split(', ')
    if (!corpo) return false
    if (p.nome ? nome.toLowerCase() !== p.nome.toLowerCase() :
      !p.bicho.toLowerCase().endsWith(nome.toLowerCase().replace(/^(first|second) /,''))) return false
    const [cabeca,traje=''] = corpo.split(' with ')
    const tem = (s,w) => (' '+limpo(s)+' ').includes(' '+limpo(w)+' ')
    return tem(cabeca,p.bicho) && p.jeito.every(w=>tem(cabeca,w)) && (!p.oficio || tem(cabeca,p.oficio)) && p.roupa.every(w=>tem(traje,w))
  }
  return [0,1].some(i=>bate(fichas[i],pedido.quem[0]) && bate(fichas[1-i],pedido.quem[1]))
}
export function elencoCerto(m,pedido,dois) {
  // O aposto omite o tamanho de acessórios. Na prova do elenco, conferir o traje integral antes dessa redução.
  const fichas=m.L.elencoDosDois3012(pedido.ideia,dois,true).fichas
  return confere(fichas.map((f,i)=>f.aposto.split(' with ')[0]+' with '+[dois.a,dois.b][i].traje),pedido)
}
export function roteiroCerto(m,pedido,r) {
  if (!r.script || r.relato.falantes !== 2) return false
  const texto = r.script+'\n'+pedido.ideia
  const {elenco,textoIdade} = m.D.elencoDoDialogo2412(m.parser.parseUserScript(r.script).segments,texto,{estilizado:true},true,pedido.ideia)
  return !!elenco && !m.S.recusaDaFolha2412(elenco,texto,true,true,textoIdade) && confere(elenco.map(f=>f.canonica),pedido)
}
