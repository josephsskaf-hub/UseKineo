// Somente os leitores de históricos em scripts/. Fonte das janelas: e38f6dac76ff31fc9f32f305068395692ffdd312.
// As entradas originais continuam intactas. Não se procura “a linha mais próxima”.
// Cada descrição é [âncora única, posição dela, número de linhas, hash LF do bloco, recortes].
// Cada recorte é [primeira linha, quantidade, eventual restituição]. Posições com base zero.
// A edição de outro dia fica na saída e na comparação final do chamador, inclusive se ficar entre duas remoções.
import { createHash } from 'node:crypto'

const route = 'app/api/generate-video-cinematic/route.ts'
const editor = 'app/(dashboard)/generate/GenerateClient.tsx'
const recusa = 'KINEO-RECUSA-BOTAO-3110'
const slices = {
  // 228bc5329. O import deixou de trazer usesMiniMax, a negação ganhou
  // um estado próprio e a conversão da caixa usa captionUpper. Preservar os três.
  'lib/compose.ts': {
    'KINEO-LEGENDA-RTL-2710': {
      0: [['import { captionFontFor, DEFAULT_CAPTION_FONT, isRtlLanguage', 0, 1, 'b558130dca97b32993be2ed8c4b7ee6a0023d106a097220b93594af603b920c7', [[0, 1, 'importRtl']]]],
      1: [['let ACTIVE_CAPTION_RTL = false', 1, 7, '278a4e8302462f8f98a93b6c6c2e89e15ce7410db6c49340004400128a3fc433', [[0, 2], [6, 1]]]],
      3: [['const rtl = textDirectionOf(text) ?? ACTIVE_CAPTION_RTL', 4, 12, '406a1ce66461a7914d5c9edf3d88f58ff73ad97110c477008c4a010dec5e3df3', [[0, 5], [11, 1]]]],
    },
  },
  // 228bc5329. Tira o tema de 27/10 e conserva nomear, tituloDoTema,
  // tituloGravado, duplicata, nota e as demais mudanças posteriores.
  'app/api/compose/status/[renderId]/route.ts': {
    'KINEO-PEDIDO-CERTO-2710': {
      1: [['temasCandidatos?: () => Array', 2, 6, '34a708b0cc075e180e84c15823e4318319391ac82585add1404dc674650349c8', [[0, 3], [5, 1, 'tipoPedido']]]],
      2: [['const temaEscolhido = escolherTemaDoFilme', 3, 10, 'a8a525cc304b399c1ceb3175a817fa61f06de7dedb8fdb6fbae913bbda4d8643', [[0, 6], [6, 4, 'tituloPedido']]]],
      4: [['return { ok: true, id: String(id), topic:', 0, 1, '212aa93c1f2629ef821bd271b89a07480d4b5f35aab7de0d44e2a620802ba368', [[0, 1, 'retornoPedido']]]],
      5: [['return { ok: true, duplicate: true, id, topic:', 0, 1, 'f33247cfcdfc4b5f65c679ef5516a6c1d51147543f8f36d35315b2b22d678eeb', [[0, 1, 'retornoPedido']]]],
      8: [
        ['temasCandidatos: () => [', 2, 7, '396e61d437e076f2e34b3f3115f1ba68929d06a21217e2de892a3ebc1a923c1d', [[0, 7]]],
        ['if (result.topic) topicFinal = result.topic', 0, 1, '846cf59ff0a5a09078825088d74e4d2472c9382a8077ac618423c5021340dfba', [[0, 1]]],
      ],
    },
  },
  [route]: {
    [recusa]: {
      // 181–189. As duas importações de dezembro e novembro permanecem entre os imports da fila.
      0: [["import { anexarFixDaRecusa }", 3, 9, '0d48416593e586c3efa3186faff9dc4d896663615259e0f13d3eea05ddd243f8', [[3, 1]]]],
    },
    'KINEO-FILA-QUEDA-FAL-2810': {
      // 180–190 após retirar a recusa (184). Não descartar falaLongaTrancada2212 nem estornoPorSaldo.
      0: [['import { PARKED_EVENT, PARKED_MESSAGE', 3, 10, 'a4080e2bdf00394551fd35981a408dd224f8e3225e40d65473151a4069d3e318', [[3, 1], [6, 1]]]],
      // 1784–1813. A leitura da sessão de serviço passou a copiar email_confirmed_at.
      2: [['const serviceUserHeader =', 6, 30, '32e4d607abaf01b50dfde226f0329717469644f2a32fab69eca87b94d2cb58db', [[3, 24, 'auth']]]],
      3: [['const pedidoEstacionado = pedidoEstacionavel(', 3, 7, '6688eada9939e15c4b93043c3313d58bafc54307b7b9294ff9f308ef71d6c091', [[3, 1]]]],
      // 3770–3793. O evento passou a guardar também a regra do débito.
      4: [['const estacionarSePossivel = async', 9, 24, '2aa47103cee6c39e01b00755947eacfc54fb2e33a249174ec9e24866236a78a1', [[3, 18]]]],
    },
    'KINEO-ELENCO-EPOCA-2710': {
      0: [['import { aplicarElencoEEpoca, epocaDaHistoria,', 1, 3, '41709d9fc340917fcd9babbeea1290ff4b4c548c3522ae25527c45bf07dbf70c', [[1, 1, 'epoca']]]],
      1: [['elencoEpoca?: RelatoElencoEpoca', 3, 5, '99df44e3da6cd741bc08b1590fbb2aca7ed35bed827cec52500dff3563df60ff', [[1, 3, 'monumento']]]],
      // 8492–8513. Preservar prepararEpocaVisual e as duas linhas da entrega de 29/10.
      3: [['let elencoEpocaRelato: RelatoElencoEpoca', 12, 22, '85b03e7e25f24c1f47337487083cd496d4f82e23b68a3a607061ece365c00038', [[1, 4], [12, 3], [16, 2], [19, 2]]]],
    },
    'KINEO-JUIZ-FICHA-2710': {
      1: [['const fichaLiteral = !qualidadeHerdada', 3, 6, '7d1882e96063dc48aa19be3b5b7fc09d4b03398133d5ed9b7076f3a156930288', [[1, 4]]]],
      // 8566–8572 sem a linha 8568, já desfeita por semFichaDoPedido0911.
      2: [['const fichaLiteral15 = !qualidadeHerdada', 3, 6, 'eff1ba5f933a1a665d23469dda61f0a899c3e409593acbd900cc7b0ec37b33fd', [[1, 1], [3, 2]]]],
      // 9629–9659 e 9738–9740. O Object.assign de 9638–39 passou a ocupar duas linhas.
      4: [
        ['const semFolha = await julgarSemFolha(', 1, 31, 'd4929d0da65288fb24e33181d5e57967d5dae1ccd0a71924c291540cef38ee25', [[1, 1], [3, 1], [8, 3], [25, 1], [29, 1]]],
        ['if (personagemRelatoFinal) personagemRelatoFinal = { ...personagemRelatoFinal, ...relatoJuizFicha(', 1, 3, '339d50b61361afea0948653b02f1c9e66a2f0b962688f7222f54fa9fbad5361e', [[1, 1]]],
      ],
    },
    'KINEO-BANCO-PROVA-2710': {
      1: [['let body: { look?: unknown; generationId?', 1, 3, '77386488e07d87250f8d0e7096dde788173afeb305d3f489ccc1f7d6b027114c', [[1, 1, 'dry']]]],
      6: [
        ['bancoProvaFolha = { folhas:', 1, 3, '567f80cf106270447845a1c99cfd5ac86c6704b9618c73a11adedb3ec342eeb8', [[1, 1]]],
        ['if (bancoProvaStills) { // KINEO-BANCO-PROVA-2710', 9, 29, '31ae1140795ede5824a81408cef1278556cbbd0e9b8d35e2a4ba43aff2ebfd1a', [[1, 28]]],
      ],
    },
  },
  [editor]: {
    [recusa]: {
      // 474–481. O import compartilhado ainda é necessário para o primeiro filme de 03/11.
      0: [["import RecusaBotao from '@/components/RecusaBotao'", 3, 8, 'f7989ff27f22e0831917f9fa8dfa087f1788ecbd35246fdac27a654bbcefda92', [[3, 2, 'muro']]]],
      1: [['const [recusaResposta, setRecusaResposta]', 3, 8, '82e4bd81ac11b0219a2c161c2de2fe2a7c956543f6451169b4ecdba45842e444', [[3, 2]]]],
      2: [['if (!res.ok) setRecusaResposta(data', 3, 7, 'dd378ea05fb1f26ff3234f72f855911d17ac115cf3f818d2846cd800f9c79b19', [[3, 1]]]],
      3: [['setRecusaResposta(!res.ok ? data : null)', 3, 7, 'c73f849f4d097b2822e71e04db4316686aaaacba0a3e2ee19de63f50c20bce38', [[3, 1]]]],
      4: [['function aplicarConsertoDaRecusa(', 7, 52, '83b425b14bbab571dd8792aa218a34e4e09aeee714dc492d1019404d836a079e', [[3, 46]]]],
      5: [['const recusaBotaoNaTela = recusaBotoes', 11, 22, '6517412e4adacb1bd3237aeb72e63578692dcaaca24dbd2c32b37a0327f6ea9e', [[3, 16]]]],
      7: [['{recusaBotaoNaTela /* KINEO-RECUSA-BOTAO-3110 — a saída', 3, 7, '71a3a2f6d79302f97ab8b34632767f076831f51001d79888a0a62acefdc5e903', [[3, 1]]]],
    },
  },
}

function replacement(kind, old, line, nextLine, block) {
  switch (kind) {
    case 'importRtl': return [line.replace(', isRtlLanguage, textDirectionOf', '').replace(' // KINEO-LEGENDA-RTL-2710', '')]
    case 'tipoPedido': return [line.replace(' topic?: string;', '').replace(' // KINEO-PEDIDO-CERTO-2710', '')]
    case 'tituloPedido': return block.split('\n').map(item => item.replace('KINEO-PEDIDO-CERTO-2710 — ', '').replace('temaDoFilme', 'args.topic'))
    case 'retornoPedido': return [line.replace(', topic: temaDoFilme', '').replace(' // KINEO-PEDIDO-CERTO-2710', '')]
    case undefined: return []
    case 'auth': return old.before.split('\n').slice(3, 5)
    case 'monumento': return [old.before[1], nextLine] // manter a medida de leitura 24/11 entre os campos
    case 'epoca': return ["import { epocaDaHistoria } from '@/lib/cinematic/elencoEpoca'"]
    case 'muro': return ["import { MURO_PRIMEIRO_FILME_VERSION, consertoAutomaticoDoPrimeiroFilme } from '@/lib/recusaBotao' // KINEO-MURO-PRIMEIRO-FILME-0311 — no 1º filme ela se aperta sozinha"]
    case 'dry': return [line.replace("dry_run?: boolean | 'stills'; /* KINEO-BANCO-PROVA-2710 — 'stills' = o banco de pedidos-prova (para no still, só conta do ensaio) */", 'dry_run?: boolean;')]
    default: throw new Error('Regra desconhecida no recibo de 27/12')
  }
}

// Só chamada quando o bloco original ocorre zero vezes. Duplicação nunca habilita uma variante.
export function varianteDaCadeia2712(text, file, marker, index, hunk) {
  const windows = slices[file]?.[marker]?.[index]
  if (!windows) return null
  const lines = text.split('\n')
  const patches = []
  let end = 0
  for (const [anchor, offset, length, expected, ranges] of windows) {
    const at = lines.findIndex(line => line.includes(anchor))
    const first = at - offset
    const fail = () => { throw new Error('desfaz ' + marker + ' divergente em ' + file + ' bloco ' + (index + 1) + ' perto de ' + anchor) }
    if (first < end || first + length > lines.length || text.split(anchor).length !== 2) fail()
    const window = lines.slice(first, first + length)
    if (createHash('sha256').update(window.join('\n')).digest('hex') !== expected) fail()
    let next = 0
    for (const [pos, count, kind] of ranges) {
      if (pos < next || count < 1 || pos + count > length) fail()
      const block = window.slice(pos, pos + count).join('\n')
      if (!block.includes(marker) || text.split('\n' + block + '\n').length !== 2) fail()
      patches.push([first + pos, count, ...replacement(kind, hunk, window[pos], window[pos + 1], block)])
      next = pos + count
    }
    end = first + length
  }
  for (const [start, count, ...replacementLines] of patches.reverse()) lines.splice(start, count, ...replacementLines)
  return lines.join('\n')
}
