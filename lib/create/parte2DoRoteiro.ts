// ROTEIRO-LONGO-2312 — a parte 2 de um roteiro dividido, no mesmo formato de rascunho do Film (GuestFilmDraft).
// Fica no navegador, presa à conta. A tela do filme pronto a mostra como próximo episódio e a caixa vazia do Film a abre.
import { CAMERA_PRESETS } from './filmCameraPresets'
import { validEditorFilmDraft, type GuestFilmDraft } from './publicEditor'

const chave = 'kineo:script-part-2:v1'
const chaveAdiado = 'kineo:free-film-saved:v1'
const chaveInteiro = 'kineo:own-full-text:v1'
const PEDIDO_CORTADO = 1000 // normalizeFastRenderInputs, em GenerateClient
const prazo = 7 * 24 * 3600_000
type Guardado = { parte1: string; draft: GuestFilmDraft & { narracaoPronta?: boolean } }
/** Uma gaveta por conta: duas contas no mesmo navegador não apagam o texto uma da outra. */
const gaveta = (onde: string, owner: string) => onde + ':' + owner

function gravar(onde: string, owner: string, parte1: string, draft: GuestFilmDraft): boolean {
  // A vez diz qual é o mais recente: o relógio empata (dois no mesmo milissegundo) e pode voltar.
  const vez = 1 + Math.max(0, ...registros(owner, onde).map(r => r.vez)), valor = JSON.stringify({ owner, parte1: parte1.trim(), draft, at: Date.now(), vez })
  try {
    localStorage.setItem(gaveta(onde, owner), valor)
    return true
  } catch { /* cheio ou fechado: o que já estava guardado continua como estava */ }
  if (onde !== chaveInteiro && onde !== chaveAdiado) return false
  // O texto inteiro ainda tenta a memória desta aba: a pessoa volta à caixa do Film e o encontra.
  try { sessionStorage.setItem(gaveta(onde, owner), valor); return true } catch { return false }
}

export function guardarParte2(owner: string | null | undefined, parte1: string, draft: Guardado['draft']): boolean {
  if (!owner || !parte1.trim() || !validEditorFilmDraft(draft)) return false
  return gravar(chave, owner, parte1, draft)
}

// VOZ-DE-VERDADE-2512 — a pessoa filmou uma versão curta: o texto inteiro dela fica guardado do mesmo jeito, e a caixa vazia do Film o abre.
// Se havia uma parte 2 presa a este texto, ela passa a acompanhar a versão que virou filme. false = alguma das duas coisas não foi guardada.
export function guardarTextoInteiro(owner: string | null | undefined, versao: string, draft: GuestFilmDraft): boolean {
  if (!owner || !versao.trim() || draft.text.trim() === versao.trim()) return false
  // A versão que ela já tinha aceitado foi recusada na voz e encurtada de novo: o texto dela continua sendo o primeiro, não a versão do meio.
  const primeiro = ler(owner, chaveInteiro), dela = primeiro && semCamera(primeiro.parte1) === semCamera(draft.text) ? primeiro.draft : draft
  // Primeiro o texto dela. Só com ele guardado a parte 2 muda de dono: falhou aqui, a parte 2 fica como estava, e a caixa do Film ainda a abre.
  if (!validEditorFilmDraft(draft) || !gravar(chaveInteiro, owner, versao, dela)) return false
  const segunda = parte2DoTexto(owner, draft.text)
  return !segunda || guardarParte2(owner, versao, segunda)
}

type Registro = Guardado & { at: number; vez: number; apagar: () => void }
/** Tudo o que esta conta tem guardado: a gaveta dela no navegador, a memória da aba e a gaveta única, de antes. */
function registros(owner: string | null | undefined, onde: string): Registro[] {
  if (!owner) return []
  const achados: Registro[] = []
  for (const [memoria, k] of [[() => localStorage, gaveta(onde, owner)], [() => sessionStorage, gaveta(onde, owner)], [() => localStorage, onde]] as const) try {
    const caixa = memoria(), r = JSON.parse(caixa.getItem(k) ?? 'null')
    if (r?.owner !== owner || typeof r.parte1 !== 'string' || !Number.isFinite(r.at) || r.at > Date.now() || Date.now() - r.at > prazo) continue
    if (validEditorFilmDraft(r.draft) && r.draft.text.trim()) achados.push({ parte1: r.parte1, draft: r.draft, at: r.at, vez: Number.isFinite(r.vez) ? r.vez : 0, apagar: () => caixa.removeItem(k) })
  } catch { /* gaveta fechada ou estragada: a próxima */ }
  return achados
}
/** Vale o mais recente, onde quer que esteja. */
const ler = (owner: string | null | undefined, onde = chave): Guardado | null => registros(owner, onde).sort((a, b) => b.vez - a.vez || b.at - a.at)[0] ?? null

// Mesmo prazo e isolamento por conta. A ideia acompanha o roteiro sem substituir uma parte 2.
export function guardarFilmeAdiado(owner: string, ideia: string, roteiro: GuestFilmDraft) {
  return !!owner && validEditorFilmDraft(roteiro) && gravar(chaveAdiado, owner, ideia, roteiro)
}
export function filmeAdiadoGuardado(owner: string | null | undefined) {
  const salvo = ler(owner, chaveAdiado)
  return salvo ? { ideia: salvo.parte1, draft: salvo.draft } : null
}

export const parte2Guardada = (owner: string | null | undefined) => ler(owner)?.draft ?? null
export function segundaNarracao2912(owner: string | null | undefined, texto: string, segundos: number) {
  const segunda = parte2Guardada(owner)
  return segunda?.narracaoPronta === true && segunda.text === texto && segunda.duration === segundos
}
export const textoInteiroGuardado = (owner: string | null | undefined) => ler(owner, chaveInteiro)?.draft ?? null

/** O Studio acrescenta a câmera no fim do texto: é a única sobra que não faz dele outro texto. Só as da lista dele, letra por letra. Qualquer outro
 *  colchete é da pessoa, e o que vem depois é história. */
const CAMERAS = CAMERA_PRESETS.map(c => `\n\n[camera: ${c.prompt}]`)
const semCamera = (t: string) => {
  const texto = t.replace(/\r\n?/g, '\n').trim(), camera = CAMERAS.find(c => texto.endsWith(c))
  return (camera ? texto.slice(0, -camera.length) : texto).trim()
}
/** O mesmo, para o pedido que a tela cortou no meio da câmera. */
const semCameraCortada = (t: string) => {
  for (const c of CAMERAS) for (let n = c.length - 1; n > 2; n--) if (t.endsWith(c.slice(0, n))) return t.slice(0, -n)
  return t
}

/** A parte 2 só acompanha o filme que nasceu da parte 1: o texto inteiro igual, não só o começo. O pedido pode trazer a câmera depois do texto. */
export function parte2DoFilme(owner: string | null | undefined, pedido: string | null | undefined): GuestFilmDraft | null {
  const p = pedido ?? ''
  // A tela do filme guarda só as primeiras mil letras do pedido: ali, e só ali, a câmera pode vir cortada no fim.
  return parte2DoTexto(owner, p.length === PEDIDO_CORTADO ? semCameraCortada(p) : p)
}
function parte2DoTexto(owner: string | null | undefined, texto: string): GuestFilmDraft | null {
  const r = ler(owner)
  return r && semCamera(texto) === semCamera(r.parte1) ? r.draft : null
}

/** Some quando a pessoa manda gerar (ou apaga da caixa) o próprio texto guardado: a parte 2 ou o texto inteiro. */
export function esquecerParte2(owner: string | null | undefined, texto: string): void {
  // Só o registro daquele texto: outro texto guardado na mesma conta continua lá, mesmo que um comece igual ao outro.
  const limpo = semCamera(texto)
  // O adiado também sai pela ideia: quem vai aos planos e volta filma a partir dela.
  for (const onde of [chave, chaveInteiro, chaveAdiado]) for (const r of registros(owner, onde)) if (limpo === semCamera(r.draft.text) || (onde === chaveAdiado && limpo === semCamera(r.parte1))) try { r.apagar() } catch { /* sem armazenamento */ }
}
