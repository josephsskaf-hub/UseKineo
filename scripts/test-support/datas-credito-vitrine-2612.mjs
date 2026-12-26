// KINEO-CREDITO-VITRINE-2612 — as datas ao lado dos nossos números. Funções puras sobre a mesma página em dois relógios; quem desenha é o teste.
//   1. a data em que um rival, uma plataforma ou o texto foi conferido fica como está: ela só anda quando alguém confere de novo;
//   2. página com os nossos números novos não deixa uma dessas datas falar por eles: a frase diz de quem é a data, ou traz a nossa ao lado;
//   3. a data para máquina (dateModified) anda só no endereço cujo conteúdo mudou, nunca por cima de uma mais nova, e datePublished não anda nunca.
import { frasesDe, textoDe } from './vitrine-credito-2612.mjs'

export const DIA = '2027-01-01'
/** O rodapé comum do site vai marcado no desenho: o número que só aparece nele não conta como mudança da página. */
export const semPe = (html) => html.replace(/<pe-do-site>[\s\S]*?<\/pe-do-site>/g, '')
export const mudouDeVerdade = (a, b) => (a.desvio || b.desvio ? a.desvio !== b.desvio : semPe(a.html) !== semPe(b.html) || a.dados !== b.dados)
/** "app/vs/[pair]/page.tsx {"pair":"x-vs-y"}" → "/vs/x-vs-y" */
export function enderecoDe(nome) {
  const i = nome.indexOf(' '), arquivo = i < 0 ? nome : nome.slice(0, i), params = i < 0 ? {} : JSON.parse(nome.slice(i + 1))
  return '/' + arquivo.replace(/^app\//, '').replace(/\/?page\.tsx$/, '').split('/').filter((x) => x && !/^\(.*\)$/.test(x)).map((x) => (/^\[(?:\.{3})?(.+)\]$/.test(x) ? [].concat(params[/^\[(?:\.{3})?(.+)\]$/.exec(x)[1]]).join('/') : x)).join('/')
}

const MES = 'January|February|March|April|May|June|July|August|September|October|November|December|janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|enero|febrero|marzo|mayo|junio|julio|septiembre|octubre|noviembre|diciembre|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|Januar|Februar|März|Juni|Juli|Oktober|Dezember'
const DATAS = new RegExp(`2026-\\d\\d(?:-\\d\\d)?|(?:\\d{1,2}[.º]? (?:de )?)?(?:${MES})(?: \\d{1,2},)? (?:de )?2026|\\d{1,2}[./]\\d{1,2}[./]2026`, 'gi')
const datasDe = (s) => s.match(DATAS) ?? []
const NOSSA_DATA = /2027-01-01|January 1, 2027|1 January 2027|January 2027|1 de janeiro de 2027|1 de enero de 2027|1 janvier 2027|1\. ?Januar 2027/
const CONFERENCIA = /\b(?:check|verif|review|read (?:on|off|from|at|\d)|updat|as of|pricing source|sources?\b|atualiz|revis|conferid|vérifi|mis à jour|aktualisiert|geprüft|actualiz)/i
const RIVAIS = 'InVideo|OpusClip|opus\\.pro|Submagic|Pictory|HeyGen|Synthesia|Captions(?= (?:Max|Pro|pric|figure|facts|page|and [A-Z]))|captions\\.ai|quso|Vidyo|Descript|Creatify|Klap|CapCut|Fliki|Revid|AutoShorts|Zebracat|Crayo|Higgsfield|Hailuo|Google Flow|Dreamina|Faceless\\.video|VEED|Runway|Pika|Luma|FlowShorts|ElevenLabs|Kineo Studio|kineo\\.studio|ttcalculator|Kenerate'
const TERCEIRO = new RegExp(`${RIVAIS}|YouTube|TikTok|Instagram|Meta\\b|Facebook|AdSense|Sora|OpenAI|Google|competitor|\\brivals?\\b|vendor|provider|other tools|third-party`, 'i')
/** "Read from their own pricing pages": a página é a dos dois rivais comparados. */
const PAGINA_DELES = /\bboth pricing pages\b|\b(?:their|its|that tool’s) (?:own )?(?:official |pricing )*(?:pricing )?pages?\b/i

/** Frase com data de conferência que não é nossa e não diz o nome de quem é. O terceiro campo limita ao endereço. */
const DATA_DE_OUTRO = [
  [/^(?:[A-Z][^()]{2,60} (?:\([^()]*\) )?\(20\d\d-\d\d-\d\d\)(?: · )?)+$/, 'etiqueta da fonte do rival'],
  [/per seat|\/seat\/|Pro and Ultra only|help center article|per second \(|Direct route|^checked on 20\d\d-\d\d-\d\d$/, 'célula ou preço do rival numa tabela que já traz o nome dele'],
  [/^What each tool delivers and what it publicly charges/, 'a tabela é só de ferramentas de fora ("Outside Kineo")'],
  [/Policy sources|requirements|^Positioning|^Third-party|Other places that host/i, 'regra de plataforma ou descrição das ferramentas'],
  [/All payout figures|All rates on this page|page dated/, 'pagamento de plataforma, estimado'],
  [/^(?:All (?:sources|pages)|Both (?:pages|were)|Every number below|Sources checked|The three Creator Rewards Program pages|Updated (?:December 2026|November 18, 2026)\.)/, 'as fontes são da Meta e do TikTok', /^\/how-much-do/],
  [/^Sources \(read/, 'as fontes são do YouTube', /^\/can-you-monetize/],
  [/^(?!From-scratch)[^·]+ · \d+ comparisons? · verified|^Checked November 2026\.$/, 'a lista das ferramentas de fora', /^\/vs$/],
  [/tier table|^No permanently free plan is listed/, 'o plano que se descreve é o do rival'],
  [/^(?:Public experiment record · )?verified September 1, 2026/, 'o registro do canal, sem preço', /case-study/],
  [/production database|State of AI Shorts|Original Data|Kineo AI Video Index/, 'medição nossa com a janela dela'],
  [/^(?:Source|Fonte): /, 'a fonte de um preço de mercado'],
  [/^Example reviewed/, 'o filme de exemplo'],
  [/^As verified August 28, 2026, Kineo publishes 30%/, 'a comissão de afiliado, que não muda', /^\/partners$/],
]
const textoComDatas = (p) => (p.desvio ? '' : textoDe(p.html.replace(/"dateModified":"[^"]*"/g, '"dateModified":""')).replace(/(\d{1,2}\.) (?=(?:Januar|November|Dezember) )/g, '$1') + '\n' + p.dados) // dateModified tem o exame dela, abaixo; "8. November" não termina frase
const comData = (p) => frasesDe(textoComDatas(p)).filter((s) => s.length < 1500 && datasDe(s).length)

/** Frases em que uma data de antes da virada fala pelos nossos números. */
export function datasQueFalamPorNos(nome, p) {
  const onde = enderecoDe(nome)
  return comData(p).filter((s) => {
    if (NOSSA_DATA.test(s) || !CONFERENCIA.test(s) || DATA_DE_OUTRO.some(([r, , so]) => r.test(s) && (!so || so.test(onde)))) return false
    if (/^\/vs\/.*kineo/.test(onde) && /\bboth\b/i.test(s)) return true
    const nos = s.search(/\bKineo\b(?! Studio)|usekineo/), data = s.search(new RegExp(DATAS.source, 'i'))
    if (nos < 0 || nos > data) return !TERCEIRO.test(s) && !PAGINA_DELES.test(s)
    // as duas marcas na frase: a data é do rival se o nome dele vier depois do nosso e nada disser "both" ou "each"
    const antes = s.slice(0, data), trecho = antes.slice(Math.max(antes.lastIndexOf('Kineo'), antes.lastIndexOf('usekineo')))
    return !TERCEIRO.test(trecho) || /\b(?:both|each (?!rival))\b/i.test(trecho)
  }).map((s) => `${onde}: ${s.slice(0, 220)}`)
}

const DE_ATUALIZACAO = /updated|atualizado|mis à jour|aktualisiert|actualizado|as of|pricing source|in effect since|terms since|fact sheet \(|^\$[\d.]+\/mo |^From-scratch generator · |usekineo\.com\/pricing$/i
const nomesDe = (s) => [...new Set((s.match(new RegExp(RIVAIS, 'g')) ?? []).map((x) => x.toLowerCase()))]
/** Datas que sumiram na virada sem que alguém tenha conferido nada: a de um rival, ou qualquer uma que não seja de atualização da nossa página. */
export function datasQueAndaram(nome, a, b) {
  if (a.desvio || b.desvio) return []
  const antes = comData(a), depois = comData(b), l = []
  const pares = (fs) => new Set(fs.flatMap((s) => nomesDe(s).flatMap((r) => datasDe(s).map((d) => r + ' ' + d)))), ficaram = pares(depois)
  for (const par of pares(antes)) if (!ficaram.has(par)) l.push(`${enderecoDe(nome)}: a leitura de ${par} sumiu`)
  const conta = (fs) => { const m = new Map(); for (const s of fs) for (const d of datasDe(s)) m.set(d, (m.get(d) ?? 0) + 1); return m }, na = conta(antes), nb = conta(depois)
  for (const [d, n] of na) { const some = n - (nb.get(d) ?? 0), podem = antes.filter((s) => s.includes(d) && DE_ATUALIZACAO.test(s)).length; if (some > podem) l.push(`${enderecoDe(nome)}: ${d} aparecia ${n} vezes, agora ${nb.get(d) ?? 0}`) }
  return l
}

const estruturas = (html) => [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
function nos(x, l = []) { if (Array.isArray(x)) x.forEach((y) => nos(y, l)); else if (x && typeof x === 'object') { l.push(x); Object.values(x).forEach((y) => nos(y, l)) } return l }
/** Uma leitura com data própria: os números medidos (Dataset) ou o retrato do preço de um rival. */
const ehLeitura = (n) => n['@type'] === 'Dataset' || (n['@type'] === 'CreativeWork' && /snapshot/i.test(n.name ?? ''))
export function datasDeMaquina(nome, a, b) {
  if (a.desvio || b.desvio) return []
  const l = [], onde = enderecoDe(nome), na = nos(estruturas(a.html)), nb = nos(estruturas(b.html)), muda = mudouDeVerdade(a, b)
  if (na.length !== nb.length) return [`${onde}: os dados estruturados mudaram de forma`]
  na.forEach((n, i) => {
    for (const k of ['datePublished', 'uploadDate', 'dateCreated']) if (n[k] !== nb[i][k]) l.push(`${onde}: ${k} mudou de ${n[k]} para ${nb[i][k]}`)
    if (n.dateModified === undefined && nb[i].dateModified === undefined) return
    const certa = muda && !ehLeitura(n) && String(n.dateModified) < DIA ? DIA : n.dateModified
    if (nb[i].dateModified !== certa) l.push(`${onde}: dateModified de ${n['@type']} devia ser ${certa} e é ${nb[i].dateModified}`)
  })
  return l
}
/** Tudo o que há de errado nas datas de uma página que se viu antes (a) e depois (b) da virada. */
export const datasErradas = (nome, a, b) => [...(mudouDeVerdade(a, b) ? datasQueFalamPorNos(nome, b) : []), ...datasQueAndaram(nome, a, b), ...datasDeMaquina(nome, a, b)]

/** O mapa do site: `antes` e `depois` são a mesma lista nos dois relógios; `muda` diz se o conteúdo do endereço mudou. */
export function mapaErrado(antes, depois, muda, virada) {
  const l = []; if (antes.length !== depois.length) return ['o mapa mudou de tamanho']
  antes.forEach((e, i) => {
    const d = depois[i], onde = new URL(e.url).pathname, { lastModified: x, ...resto } = e, { lastModified: y, ...outro } = d
    if (JSON.stringify(resto) !== JSON.stringify(outro)) l.push(`${onde}: mudou mais do que a data`)
    const certa = muda(onde) ? Math.max(new Date(x ?? 0).getTime(), virada) : x === undefined ? undefined : new Date(x).getTime()
    if ((y === undefined ? undefined : new Date(y).getTime()) !== certa) l.push(`${onde}: lastmod devia ser ${certa === undefined ? 'nenhum' : new Date(certa).toISOString()} e é ${y === undefined ? 'nenhum' : new Date(y).toISOString()}`)
  })
  return l
}
