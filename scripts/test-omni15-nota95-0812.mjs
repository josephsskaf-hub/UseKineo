// KINEO-OMNI15-NOTA95-0812 — guardião offline + mutantes dos consertos do texto do Omni 15 s (um bloco por defeito do revisor).
// Zero rede, zero banco, zero gasto. Os roteiros são os de filmes reais com nota baixa (film_review_notes, 7 dias até 08/12); o texto do plano
// é reconstruído no formato do planejador (o banco não guarda o texto exato enviado ao motor). Normaliza CRLF.
import { trechosDaRota } from './test-support/trechos-rota-cinematica.mjs'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/omni15Nota95_0812.ts'
const MOD_GEM = 'lib/cinematic/geminiNaEsteira2511.ts'
const ROUTE = 'app/api/generate-video-cinematic/route.ts'

const carrega = (alvo, muts = {}) =>
  createOfflineLoader({
    evaluationTimeoutMs: 20000,
    source: (rel, text) => {
      const norm = text.replace(/\r\n/g, '\n')
      return muts[rel] ? muts[rel](norm) : norm
    },
  })(alvo)

// ── Filmes reais (roteiro do cliente; plano no formato do planejador) ──
const t2v = (planos, durs = [5, 5, 5]) => ({ duration: 15, resolution: '720p', aspect_ratio: '9:16', multi_prompt: planos.map((prompt, k) => ({ prompt: `Scene ${k + 1}: text-directed shot, no new keyframe for this scene. ${prompt}`, duration: durs[k] })) })
const FILMES = {
  // 0712-1831 · nota 8,0 · CENA_FORA_DO_PEDIDO: "no boat was missing" e o píer aparece vazio
  farol: {
    planos: [
      'A stone lighthouse on a cold rocky island at dusk, grey sea and low clouds, cinematic.',
      'Inside the lighthouse: brass lamps neatly trimmed, a bolted wooden door, the small harbour pier below.',
      'The empty island at night, the lighthouse beam sweeping over the dark water.',
    ],
    falas: ['In nineteen hundred a lighthouse crew vanished from a cold island.', 'Every lamp was found trimmed, every door bolted, and no boat was missing.', 'Nobody ever explained it.'],
  },
  // 0712-1443 · nota 7,0 · CENA_FORA_DO_PEDIDO + FINAL_FRACO: 3 patinhos em vez de 5, final parado
  patinhos: {
    planos: [
      'Pixar-style 3D cartoon: a mother duck with an orange polka-dot scarf watches her ducklings waddle toward green mountains.',
      'The mother duck calls out by the pond, ducklings returning over the hill.',
      'The mother duck hugs her ducklings by the pond at sunset.',
    ],
    falas: ['Cinco patinhos foram além das montanhas brincar.', 'A mãe pata chamou: "Quá, quá, quá, quá!"... quatro voltaram. No dia seguinte... três patinhos voltaram.', 'A mãe gritou... os cinco voltaram!'],
  },
  // 0712-1640 · nota 6,0 · CENA_FORA_DO_PEDIDO + PERSONAGEM_TROCOU: Rolls-Royce no lugar do Lamborghini
  lamborghini: {
    planos: [
      'Anime style: students laugh at a quiet young man in a plain hoodie outside a university gate.',
      'A sleek car pulls up at the gate and the young man steps out calmly.',
      'The students fall silent, staring at him.',
    ],
    falas: ['They mocked him — until he revealed his true wealth. Everyone thought he was just an ordinary student.', 'Then he arrived in a sleek Lamborghini.', "The rich kid — secretly a billionaire's son. Laughter ceased."],
  },
  // 0312-1911 · nota 4,0 · CENA_FORA_DO_PEDIDO + REPETICAO: a mesma mulher parada na mesma sala por 15 s
  celeste: {
    planos: [
      'Captain Elena Ward, a woman in a Victorian coat, on a foggy night in 1872.',
      'Captain Elena Ward looks at a set table, a ticking clock and an open logbook.',
      'Captain Elena Ward grips the cold wheel and whispers.',
    ],
    falas: ['On a foggy night in 1872, Captain Elena Ward boards the silent ship Mary Celeste.', 'The table is set, the clock still ticks, the logbook lies open.', 'She grips the cold wheel and whispers: where did they go?'],
  },
}

// 0812-1238 (1º filme pago da escada, CEO 12:4x): "the keeper was gone ... Nobody ever found him" pôs o faroleiro em cena; "Not one was missing" acertou
FILMES.faroleiro = {
  planos: [
    'Photoreal film. Medium shot. The old lighthouse keeper lights the brass lamp at the top of the tower on a stormy winter night in 1900.',
    'Photoreal film. Close-up of the trimmed brass lamp and the bolted wooden door inside the lighthouse at dawn, keys on the table.',
    'Photoreal film. Wide shot of the small harbour below the lighthouse in grey morning light.',
  ],
  falas: ['On a winter night in 1900, the keeper lit the lamp one last time.', 'By morning the lamp was trimmed, the door bolted, and the keeper was gone. Nobody ever found him.', 'Not one boat was missing from the harbour.'],
}

// 0812-1238 com o roteiro real (videos.script): "the night the lighthouse went dark" saiu com o feixe aceso girando (nota 8,0, CEO 08/12 tarde)
FILMES.farolApagou = {
  planos: [
    'Photoreal film. Wide shot of a stone lighthouse at night, its beam sweeping over the harbour as the fishing boats come home.',
    "Photoreal film. Close-up of a warm brass lamp and a door bolted from the inside in the empty keeper's room.",
    'Photoreal film. Medium shot of the empty lighthouse room at dawn.',
  ],
  falas: ['On the night the lighthouse went dark, every boat in the harbor came home. Not one was missing.', 'But the keeper was gone, his lamp still warm, his door locked from the inside.', 'Nobody ever found him.'],
}
// 0812-1246 com o roteiro real: "A baker in Lisbon ... her grandmother. She opened it" saiu com um padeiro homem de barba (nota 7,0)
FILMES.padeira = {
  planos: [
    'Photoreal film. Medium shot. A baker in a small Lisbon bakery pulls an old letter out of a flour sack.',
    'Photoreal film. Close-up of the yellowed 1922 letter on the wooden table as the baker opens it.',
    'Photoreal film. The baker reads a handwritten recipe at the table in warm morning light.',
  ],
  falas: ['A baker in Lisbon found a letter hidden in a flour sack.', 'It was dated 1922, addressed to her grandmother. She opened it at the table.', 'Inside was one recipe and one line: bake this for me.'],
}

function montaOmni(GEM, filme) {
  const r = GEM.geminiDoGratis0212('on', 'kling/v4/text-to-video', t2v(filme.planos))
  if (!r) throw new Error('fixture fora do formato do Omni')
  return r.entrada.prompt
}

const TUDO_OFF = { continuidade: 'off', fiel: 'off', ausencia: 'off', estado: 'off', genero: 'off', boca: 'off', corte: 'off', final: 'off', identidade: 'off' }
const SO = (k) => ({ ...TUDO_OFF, [k]: 'internal' })

// ── Checagens (devolvem a lista de falhas; o original passa todas, cada mutante derruba pelo menos uma) ──
function checagens(M, GEM, ROUTE_SRC, SP) {
  const falhas = []
  const checa = (nome, cond) => { if (!cond) falhas.push(nome) }
  const base = Object.fromEntries(Object.entries(FILMES).map(([k, f]) => [k, montaOmni(GEM, f)]))

  const interno = Object.fromEntries(Object.keys(TUDO_OFF).map(k => [k, 'internal']))
  // Isolamento: cliente com a chave 'internal' e 'off' na casa = byte a byte
  for (const [k, f] of Object.entries(FILMES)) {
    checa(`cliente igual byte a byte (${k})`, M.aplicarOmni15Nota95_0812(base[k], { casaExata: false, falas: f.falas, modos: interno }) === base[k])
    const cliente = M.aplicarOmni15Nota95_0812(base[k], { casaExata:false, falas:f.falas })
    const clean = cliente.split('\n')
    if (k === 'farolApagou') checa('cliente: apagar só o feixe do farol', clean[1].includes('lantern dark and still') && !clean[1].includes('beam sweeping') && clean[2].includes('warm brass lamp'))
    if (k === 'patinhos') checa('cliente: conservar cinco na saída sem inventar quantidade na volta', clean[1].includes('her five ducklings') && !clean[2].includes('five ducklings'))
    checa('cliente com identidade, corte e fim com a narração separada ' + k, cliente.includes('CHARACTER LOCK') && cliente.includes('Every hard cut') && cliente.includes('Final shot:') && cliente.includes('Off-screen narration only') && !cliente.includes('Story beat'))
    checa(`off na casa igual byte a byte (${k})`, M.aplicarOmni15Nota95_0812(base[k], { casaExata: true, falas: f.falas, modos: TUDO_OFF }) === base[k])
  }
  checa('fora do formato não muda', M.aplicarOmni15Nota95_0812('texto solto sem planos', { casaExata: true, falas: ['a'] }) === 'texto solto sem planos')
  checa('linha estranha no meio não muda', M.aplicarOmni15Nota95_0812(base.farol + '\nlinha estranha', { casaExata: true, falas: FILMES.farol.falas }) === base.farol + '\nlinha estranha')
  checa('exposição da montagem, identidade, continuidade e final', M.OMNI15_CONTINUIDADE === 'public' && M.OMNI15_FIEL_AO_PEDIDO_0812 === 'public' && M.OMNI15_AUSENCIA_0812 === 'public' && M.OMNI15_ESTADO_0812 === 'public' && M.OMNI15_GENERO_0812 === 'internal' && M.OMNI15_BOCA_FECHADA_0812 === 'public' && M.OMNI15_CORTE_MUDA_0812 === 'public' && M.OMNI15_FALA_SEM_ROTULO_0812 === 'public' && M.OMNI15_FINAL_FECHA_0812 === 'public' && M.OMNI15_IDENTIDADE_FECHADA_0812 === 'public')

  // 1 · CENA_FORA_DO_PEDIDO
  checa('guarda de ausência não apaga o reencontro', ['She found the missing puppy.', 'The keeper was not missing.', 'The lighthouse had gone dark.', 'Ela encontrou a amiga desaparecida.', 'O menino não sumiu.', 'The missing kitten returned home.'].every(s => !M.falaDeAusencia0812(s)))
  checa('restauração na mesma cena', ['The lamp went out, then lit up again.', 'O farol se apagou e voltou a brilhar.'].every(s => !M.falaDeEstado0812(s)))
  checa('cliente preserva a voz e a ausência por plano', M.aplicarOmni15Nota95_0812(base.faroleiro, { casaExata:false, falas:FILMES.faroleiro.falas }).split('\n')[2].includes('Keep the missing subject'))
  checa('cliente preserva o estado por plano', M.aplicarOmni15Nota95_0812(base.farolApagou, { casaExata:false, falas:FILMES.farolApagou.falas }).split('\n')[1].includes('Show the changed state'))
  const casa = (k, extra = {}) => M.aplicarOmni15Nota95_0812(base[k], { casaExata: true, falas: FILMES[k].falas, ...extra })
  const farol = casa('farol').split('\n')
  checa('1 cabeçalho leva a cláusula literal', farol[0].includes(M.OMNI15_CLAUSULA_FIEL_0812))
  checa('1 cabeçalho mantém o começo de hoje', farol[0].startsWith(base.farol.split('\n')[0]))
  checa('1 farol: "no boat was missing" vai no plano 2', /^5-10 s \(shot 2, hard cut\): .*Story beat .*"Every lamp was found trimmed, every door bolted, and no boat was missing\."$/.test(farol[2]))
  checa('1 farol: o plano 1 não leva a fala do plano 2', !farol[1].includes('no boat'))
  checa('1 farol: plano de hoje continua inteiro', farol[2].includes(base.farol.split('\n')[2].replace(/^5-10 s \(shot 2, hard cut\): /, '')))
  const pat = casa('patinhos').split('\n')
  checa('1 patinhos: "Cinco patinhos" no plano 1', pat[1].includes('"Cinco patinhos foram além das montanhas brincar."'))
  checa('1 patinhos: aspas da fala viram aspas simples', pat[2].includes("'Quá, quá, quá, quá!'") && !/"Quá/.test(pat[2]))
  checa('1 patinhos: "os cinco voltaram" no último plano', pat[3].includes('os cinco voltaram!'))
  const lam = casa('lamborghini').split('\n')
  checa('1 lamborghini: a marca vai no plano 2', lam[2].includes('sleek Lamborghini'))
  checa('1 número de linhas igual', lam.length === base.lamborghini.split('\n').length)
  // falas desalinhadas (seção partida) = a história inteira no cabeçalho, nenhum plano com fala
  const desal = M.aplicarOmni15Nota95_0812(base.celeste, { casaExata: true, falas: ['On a foggy night in 1872, Captain Elena Ward boards the silent ship Mary Celeste.', 'The table is set.'] }).split('\n')
  checa('1 desalinhado: história no cabeçalho', desal[0].includes(M.OMNI15_ROTULO_HISTORIA_BOCA_0812 + ': "') && desal[0].includes('Mary Celeste'))
  checa('1 desalinhado: nenhum plano com fala', desal.slice(1).every((l) => !l.includes('Story beat')))
  // fala longa: corta em fronteira de palavra
  const longa = 'abcdefg '.repeat(60).trim()
  const cort = M.cortaFala0812(longa, 220)
  checa('1 corte em fronteira de palavra', cort.endsWith(' abcdefg…') && Array.from(cort).length <= 221)
  checa('1 sem falas: só a cláusula', M.aplicarOmni15Nota95_0812(base.farol, { casaExata: true, falas: [], modos: SO('fiel') }).split('\n').slice(1).join('\n') === base.farol.split('\n').slice(1).join('\n'))
  checa('1 public liga para o cliente', M.aplicarOmni15Nota95_0812(base.farol, { casaExata: false, falas: FILMES.farol.falas, modos: { fiel: 'public' } }) !== base.farol)

  // 2 · REPETICAO
  const cel = casa('celeste', { modos: SO('corte') }).split('\n')
  checa('2 cabeçalho leva a cláusula do corte', cel[0].includes(M.OMNI15_CLAUSULA_CORTE_0812))
  checa('2 celeste: plano 1 aberto', cel[1].startsWith('0-5 s (shot 1, hard cut): Wide shot. Captain Elena Ward'))
  checa('2 celeste: plano 2 médio', cel[2].startsWith('5-10 s (shot 2, hard cut): Medium shot. Captain Elena Ward'))
  checa('2 celeste: plano 3 fechado', cel[3].startsWith('10-15 s (shot 3, hard cut): Close-up. Captain Elena Ward'))
  checa('2 só o corte: nenhuma fala nos planos', cel.slice(1).every((l) => !l.includes('Story beat')))
  const comEnq = M.aplicarOmni15Nota95_0812(montaOmni(GEM, { planos: ['Wide establishing shot of a ship in fog.', 'Close-up of the open logbook on the table.', 'Captain Elena Ward at the wheel.'] }), { casaExata: true, modos: SO('corte') }).split('\n')
  checa('2 enquadramento já pedido fica como está', comEnq[1].endsWith('): Wide establishing shot of a ship in fog.') && comEnq[2].endsWith('): Close-up of the open logbook on the table.'))
  checa('2 plano sem enquadramento depois de um fechado vira médio', comEnq[3].endsWith('): Medium shot. Captain Elena Ward at the wheel.'))
  checa('2 detector: o mais fechado vence', M.enquadramentoDoPlano0812('wide street, then a close-up of her hand') === 'fechado' && M.enquadramentoDoPlano0812('a quiet room') === null && M.enquadramentoDoPlano0812('over-the-shoulder view') === 'medio')
  const um = 't2v-1'
  const umPlano = GEM.geminiDoGratis0212('on', 'kling/v4/text-to-video', { duration: 15, resolution: '720p', aspect_ratio: '9:16', multi_prompt: [{ prompt: 'A ship in fog.', duration: 15 }] }).entrada.prompt
  checa('2 plano único: sem cláusula de corte nem enquadramento', M.aplicarOmni15Nota95_0812(umPlano, { casaExata: true, modos: SO('corte') }) === umPlano && um)
  checa('2 public liga para o cliente', M.aplicarOmni15Nota95_0812(base.celeste, { casaExata: false, modos: { ...TUDO_OFF, corte: 'public' } }) !== base.celeste)

  // 3 · VOZ_OU_LEGENDA_ERRADA (0712-1614: a voz leu "BABA:/ELİF:/EFE:/ANLATICI:"; o parser da main ainda deixa os rótulos numa linha só)
  const TURCO = 'Baba: Çocuklar! Elif: Neden baba? Baba: Çünkü bu evde son sözü ben söylerim! Efe: Ama orada da anne vardır baba! Anlatıcı: Bizim evde patron çok, çalışan yok!'
  const LIMPO = 'Çocuklar! Neden baba? Çünkü bu evde son sözü ben söylerim! Ama orada da anne vardır baba! Bizim evde patron çok, çalışan yok!'
  const narrMain = SP.parseUserScript(TURCO).narration
  checa('3 a main ainda lê os rótulos (o defeito existe)', narrMain.startsWith('Baba: Çocuklar!'))
  const rt = M.rotulosDeFalante0812(narrMain)
  checa('3 turco numa linha: 4 rótulos', JSON.stringify(rt) === JSON.stringify(['Baba', 'Elif', 'Efe', 'Anlatıcı']))
  checa('3 turco numa linha: voz limpa', M.semRotulosDeFalante0812(narrMain, rt) === LIMPO)
  const TURCO_LINHAS = TURCO.replace(/ (?=(?:Elif|Baba|Efe|Anlatıcı):)/g, '\n')
  checa('3 turco em linhas: limpo linha a linha', M.semRotulosDeFalante0812(TURCO_LINHAS, M.rotulosDeFalante0812(TURCO_LINHAS)) === LIMPO.replace(/ (?=Neden|Çünkü|Ama|Bizim)/g, '\n'))
  checa('3 por cena: rótulo achado no todo sai da cena', M.semRotulosDeFalante0812('Efe: Ama orada da anne vardır baba!', rt) === 'Ama orada da anne vardır baba!')
  checa('3 inglês', M.semRotulosDeFalante0812('Mom: Where are you? Tim: Right here!', M.rotulosDeFalante0812('Mom: Where are you? Tim: Right here!')) === 'Where are you? Right here!')
  for (const txt of ['The leading theory: alcohol fumes from the cargo sparked a panicked evacuation.', 'She grips the cold wheel and whispers: where did they go?', "At 2:17 AM, a man's phone rang... from his own number.", 'Chicken mom looks around, surprised: "Где мои цыплята?" First chick peeks out.', 'Note: this is real. Then it happened.', 'Mia: Are you here?', 'Mia: Hello! Mia: Where are you?', 'Title: The key. Location: York.', 'Fun fact: honey never spoils. Pro tip: seal the jar.'])
    checa('3 sem diálogo não mexe: ' + txt.slice(0, 30), M.rotulosDeFalante0812(txt).length === 0)
  checa('3 rótulo de duas palavras', M.semRotulosDeFalante0812('Mamãe Galinha: Cadê meus pintinhos? Primeiro Pintinho: Aqui!', M.rotulosDeFalante0812('Mamãe Galinha: Cadê meus pintinhos? Primeiro Pintinho: Aqui!')) === 'Cadê meus pintinhos? Aqui!')
  checa('3 rótulo fora da lista fica', M.semRotulosDeFalante0812('Tim: oi. Ana: olá.', ['Tim']) === 'oi. Ana: olá.')
  checa('3 chave: casa e cliente sim, falado não, off não', M.falaSemRotuloLigada0812({ casaExata: true }) && M.falaSemRotuloLigada0812({ casaExata: false }) && !M.falaSemRotuloLigada0812({ casaExata: false, modo: 'internal' }) && !M.falaSemRotuloLigada0812({ casaExata: true, falado: true }) && !M.falaSemRotuloLigada0812({ casaExata: true, modo: 'off' }))
  const iParse = ROUTE_SRC.indexOf('    const parsedScript = parseUserScript(prompt)\n'), iChave = ROUTE_SRC.indexOf("    const falaSemRotulo0812 = typeof falaSemRotuloLigada0812 === 'function' && falaSemRotuloLigada0812({ casaExata: contaDaCasaExata2511(user.email), falado: faladoPedido2511 })")
  checa('3 rota: chave da casa logo depois do parse', iParse > 0 && iChave > iParse && iChave - iParse < 60)
  checa('3 rota: narração limpa', ROUTE_SRC.includes('if (falaSemRotulo0812) { const r0812 = rotulosDeFalante0812(parsedScript.narration); if (r0812.length) parsedScript.narration = semRotulosDeFalante0812(parsedScript.narration, r0812) }'))
  const iCenas = ROUTE_SRC.indexOf("if (falaSemRotulo0812) { const r0812 = rotulosDeFalante0812(scenes.map((s) => s.voiceover).join('\\n')); if (r0812.length) scenes = scenes.map((s) => ({ ...s, voiceover: semRotulosDeFalante0812(s.voiceover, r0812), caption: semRotulosDeFalante0812(s.caption, r0812) })) }"), iMeta = ROUTE_SRC.indexOf('const metaDasCenas = cenasSemMetaTexto(scenes'), iBroll = ROUTE_SRC.indexOf('const decisaoPlanoDeBroll = decidirPlanoDeBroll(')
  checa('3 rota: cenas limpas depois da recuperação e antes do b-roll', iCenas > iMeta && iMeta > 0 && iBroll > iCenas)

  // 4 · FINAL_FRACO (0712-1443: 00:11-00:14 parado; 0712-1614: fim mudo e parado)
  const patF = casa('patinhos', { modos: SO('final') }).split('\n'), patB = base.patinhos.split('\n')
  checa('4 último plano termina com a cláusula do final', patF[3].endsWith(M.OMNI15_CLAUSULA_FINAL_0812) && patF[3].startsWith(patB[3]))
  checa('4 só o último plano muda', patF[0] === patB[0] && patF[1] === patB[1] && patF[2] === patB[2])
  const patT = casa('patinhos').split('\n')
  checa('4 com tudo ligado: final antes da fala do plano', patT[3].indexOf('Final shot:') > 0 && patT[3].indexOf('Final shot:') < patT[3].indexOf('Story beat'))
  checa('4 final só uma vez no texto', casa('patinhos').split('Final shot:').length === 2)
  const umF = M.aplicarOmni15Nota95_0812(umPlano, { casaExata: true, modos: SO('final') })
  checa('4 plano único também fecha', umF.split('\n')[1].endsWith(M.OMNI15_CLAUSULA_FINAL_0812))

  // 5 · PERSONAGEM_TROCOU (0712-1640 o rapaz troca; 0712-1642 o robô ganha rosto; 0212-0031 boneco vira homem realista)
  const lamI = casa('lamborghini', { modos: SO('identidade') }).split('\n'), lamB = base.lamborghini.split('\n')
  checa('5 cabeçalho leva a trava de identidade', lamI[0] === lamB[0] + ' ' + M.OMNI15_CLAUSULA_IDENTIDADE_0812)
  checa('5 plano 1 sem lembrete', lamI[1] === lamB[1])
  checa('5 planos 2 e 3 com lembrete', lamI[2] === lamB[2] + ' ' + M.OMNI15_LEMBRETE_IDENTIDADE_0812 && lamI[3] === lamB[3] + ' ' + M.OMNI15_LEMBRETE_IDENTIDADE_0812)
  const lamT = casa('lamborghini').split('\n')
  checa('5 tudo ligado: lembrete, depois final, depois fala', lamT[3].indexOf('Same characters') > 0 && lamT[3].indexOf('Same characters') < lamT[3].indexOf('Final shot:') && lamT[3].indexOf('Final shot:') < lamT[3].indexOf('Story beat'))
  checa('5 tudo ligado: cabeçalho na ordem G2, corte, trava, literal', (() => { const h = lamT[0]; const a = h.indexOf('Every hard cut'), b = h.indexOf('CHARACTER LOCK'), c = h.indexOf('Follow the story literally'); return a > 0 && b > a && c > b })())
  const umI = M.aplicarOmni15Nota95_0812(umPlano, { casaExata: true, modos: SO('identidade') }).split('\n')
  checa('5 plano único: trava no cabeçalho, sem lembrete', umI[0].endsWith(M.OMNI15_CLAUSULA_IDENTIDADE_0812) && umI[1] === umPlano.split('\n')[1])

  // 1b · AUSÊNCIA (o faroleiro "gone" não aparece; "Not one ... was missing" mostra todos)
  const AUS = { ...TUDO_OFF, fiel: 'internal', ausencia: 'internal' }
  const far = casa('faroleiro', { modos: AUS }).split('\n'), farSemAus = casa('faroleiro', { modos: SO('fiel') }).split('\n')
  checa('1b cabeçalho leva a regra da ausência', far[0] === farSemAus[0] + ' ' + M.OMNI15_CLAUSULA_AUSENCIA_0812)
  checa('1b plano 2 ("the keeper was gone") mostra a ausência', far[2].includes(M.OMNI15_PLANO_AUSENCIA_0812) && far[2].indexOf(M.OMNI15_PLANO_AUSENCIA_0812) < far[2].indexOf('Story beat'))
  checa('1b plano 3 ("Not one boat was missing") sem ausência, com a fala', !far[3].includes('shows the absence') && far[3].includes('"Not one boat was missing from the harbour."'))
  checa('1b plano 1 sem ausência', far[1] === farSemAus[1])
  checa('1b ausência off = o texto dos 5 consertos', casa('faroleiro', { modos: { ...AUS, ausencia: 'off' } }) === casa('faroleiro', { modos: SO('fiel') }))
  checa('1b sem a fiel, a ausência não age', casa('faroleiro', { modos: { ...TUDO_OFF, ausencia: 'internal' } }) === base.faroleiro)
  checa('1b filme sem ausência: nada muda', casa('lamborghini', { modos: AUS }) === casa('lamborghini', { modos: SO('fiel') }) && casa('celeste', { modos: AUS }) === casa('celeste', { modos: SO('fiel') }))
  for (const [txt, esperado] of [['The keeper was gone.', true], ['Nobody ever found him.', true], ['In nineteen hundred a lighthouse crew vanished from a cold island.', true], ['The deck was deserted, lifeboat missing.', true], ['O faroleiro sumiu e ninguém voltou.', true], ['Nadie volvió.', true],
    ['Not one was missing.', false], ['Every lamp was found trimmed, every door bolted, and no boat was missing.', false], ['Nothing was missing from the table.', false], ['Nenhum barco faltava.', false], ['No faltaba nadie.', false], ['Nobody ever explained it.', false], ['Ninguém sabe por quê.', false], ['The rocket rises over Florida.', false]])
    checa('1b detector: ' + txt, M.falaDeAusencia0812(txt) === esperado)
  checa('1b fiel public + cliente: a ausência (internal) fica fora', !M.aplicarOmni15Nota95_0812(base.faroleiro, { casaExata: false, falas: FILMES.faroleiro.falas, modos: { fiel: 'public', ausencia: 'internal' } }).includes('Keep the missing subject'))
  checa('1b cliente igual com a ausência', M.aplicarOmni15Nota95_0812(base.faroleiro, { casaExata: false, falas: FILMES.faroleiro.falas, modos: interno }) === base.faroleiro)

  // 1c · BOCA FECHADA (0812-1238: o faroleiro mexe a boca no plano 1; a fala entre aspas no plano puxava sincronia labial)
  const BOCA = { ...TUDO_OFF, fiel: 'internal', boca: 'internal' }
  const farB = casa('faroleiro', { modos: BOCA }).split('\n'), farV = casa('faroleiro', { modos: SO('fiel') }).split('\n')
  checa('1c todo plano com fala usa o rótulo de boca fechada', farB.slice(1).every((l) => l.includes(M.OMNI15_ROTULO_FALA_BOCA_0812 + ': "')))
  checa('1c nenhum plano pede a fala sem dizer boca fechada', farB.slice(1).every((l) => !l.includes('never shown as text or spoken on screen')))
  checa('1c o rótulo diz que ninguém em cena fala e a boca fica fechada', /nobody on screen says these words/.test(M.OMNI15_ROTULO_FALA_BOCA_0812) && /every mouth stays closed/.test(M.OMNI15_ROTULO_FALA_BOCA_0812) && /every mouth stays closed/.test(M.OMNI15_ROTULO_HISTORIA_BOCA_0812))
  checa('1c só o rótulo muda (a fala e o resto ficam)', casa('faroleiro', { modos: BOCA }).split(M.OMNI15_ROTULO_FALA_BOCA_0812).join('Story beat (voice-over added later, never shown as text or spoken on screen)') === farV.join('\n'))
  checa('1c boca off = o texto de f11ef4c5', farV.every((l, k) => k === 0 || l.includes('Story beat (voice-over added later, never shown as text or spoken on screen): "')))
  const desalB = M.aplicarOmni15Nota95_0812(base.celeste, { casaExata: true, falas: ['a b c', 'd e'], modos: BOCA }).split('\n')
  checa('1c história inteira no cabeçalho com boca fechada', desalB[0].includes(M.OMNI15_ROTULO_HISTORIA_BOCA_0812 + ': "a b c d e"'))
  checa('1c sem a fiel, a boca não age', casa('faroleiro', { modos: { ...TUDO_OFF, boca: 'internal' } }) === base.faroleiro)
  checa('1c fiel public + cliente: a boca (internal) fica fora', !M.aplicarOmni15Nota95_0812(base.faroleiro, { casaExata: false, falas: FILMES.faroleiro.falas, modos: { fiel: 'public', boca: 'internal' } }).includes('Off-screen narration only'))

  // 1e · ESTADO (0812-1238 real: "the lighthouse went dark" com o feixe aceso; negação na mesma oração = presença)
  const EST = { ...TUDO_OFF, fiel: 'internal', estado: 'internal' }
  const apg = casa('farolApagou', { modos: EST }).split('\n'), apgV = casa('farolApagou', { modos: SO('fiel') }).split('\n')
  checa('1e cabeçalho leva a regra do estado', apg[0] === apgV[0] + ' ' + M.OMNI15_CLAUSULA_ESTADO_0812)
  checa('1e plano 1 ("went dark") mostra o estado, antes da fala', apg[1].includes(M.OMNI15_PLANO_ESTADO_0812) && apg[1].indexOf(M.OMNI15_PLANO_ESTADO_0812) < apg[1].indexOf('Story beat'))
  checa('1e planos 2 e 3 sem o estado', apg[2] === apgV[2] && apg[3] === apgV[3])
  checa('1e estado off = o texto de dc30fb7', casa('farolApagou', { modos: { ...EST, estado: 'off' } }) === casa('farolApagou', { modos: SO('fiel') }))
  checa('1e sem a fiel, o estado não age', casa('farolApagou', { modos: { ...TUDO_OFF, estado: 'internal' } }) === base.farolApagou)
  checa('1e filme sem estado: nada muda', ['farol', 'patinhos', 'lamborghini', 'celeste', 'faroleiro', 'padeira'].every((k) => casa(k, { modos: EST }) === casa(k, { modos: SO('fiel') })))
  const tudo = casa('farolApagou').split('\n')
  checa('1e com 1b: plano 1 estado, planos 2 e 3 ausência', tudo[1].includes(M.OMNI15_PLANO_ESTADO_0812) && !tudo[1].includes(M.OMNI15_PLANO_AUSENCIA_0812) && tudo[2].includes(M.OMNI15_PLANO_AUSENCIA_0812) && tudo[3].includes(M.OMNI15_PLANO_AUSENCIA_0812) && !tudo[2].includes(M.OMNI15_PLANO_ESTADO_0812))
  for (const [txt, esperado] of [['On the night the lighthouse went dark, every boat in the harbor came home. Not one was missing.', true], ['The light went out.', true], ['The clock stopped ticking.', true], ['O farol se apagou.', true], ['La lámpara se apagó.', true], ['The engine broke down.', true], ['The bell fell silent.', true], ['No, the light went out.', true],
    ['The light never went out.', false], ['The lighthouse never went dark.', false], ['It did not go dark.', false], ["It didn't go dark.", false], ['O farol nunca se apagou.', false], ['She went out to the garden.', false], ['But the keeper was gone, his lamp still warm, his door locked from the inside.', false], ['The rocket rises over Florida.', false], ['Every lamp was found trimmed.', false]])
    checa('1e detector: ' + txt, M.falaDeEstado0812(txt) === esperado)
  checa('1e fiel public + cliente: o estado (internal) fica fora', !M.aplicarOmni15Nota95_0812(base.farolApagou, { casaExata: false, falas: FILMES.farolApagou.falas, modos: { fiel: 'public', estado: 'internal' } }).includes('Show the changed state'))

  // 1d · GÊNERO (0812-1246 real: "A baker ... her grandmother. She opened it" virou padeiro de barba)
  const GEN = { ...TUDO_OFF, fiel: 'internal', genero: 'internal' }
  const pad = casa('padeira', { modos: GEN }).split('\n'), padV = casa('padeira', { modos: SO('fiel') }).split('\n')
  checa('1d cabeçalho fixa: a baker é mulher', pad[0] === padV[0] + ' GENDER LOCK: the main character ("a baker") is female (the story calls her "she"), a woman if human: show a female in that role in every shot, never a male.')
  checa('1d só o cabeçalho muda', pad.slice(1).join('\n') === padV.slice(1).join('\n'))
  checa('1d gênero off = o texto de dc30fb7', casa('padeira', { modos: { ...GEN, genero: 'off' } }) === casa('padeira', { modos: SO('fiel') }))
  checa('1d sem a fiel, o gênero não age', casa('padeira', { modos: { ...TUDO_OFF, genero: 'internal' } }) === base.padeira)
  checa('1d filmes sem protagonista sem nome: nada muda', ['farol', 'patinhos', 'lamborghini', 'celeste', 'faroleiro', 'farolApagou'].every((k) => casa(k, { modos: GEN }) === casa(k, { modos: SO('fiel') })))
  checa('1d fiel public + cliente: o gênero (internal) fica fora', !M.aplicarOmni15Nota95_0812(base.padeira, { casaExata: false, falas: FILMES.padeira.falas, modos: { fiel: 'public' } }).includes('GENDER LOCK'))
  checa('1d a cláusula masculina diz homem', M.clausulaGenero0812({ genero: 'm', papel: 'a fisherman' }) === 'GENDER LOCK: the main character ("a fisherman") is male (the story calls him "he"), a man if human: show a male in that role in every shot, never a female.')
  checa('1d sem papel legível: "the main character"', M.clausulaGenero0812({ genero: 'f', papel: null }).startsWith('GENDER LOCK: the main character is female'))
  for (const [txt, esperado] of [[FILMES.padeira.falas.join(' '), 'f:a baker'], ['A fisherman walked to the pier. He waited.', 'm:a fisherman'], ['Uma padeira encontrou uma carta. Ela abriu.', 'f:uma padeira'], ['Un pescador salió al mar. Él volvió solo.', 'm:un pescador'], ['A tourist met a woman. He smiled.', 'm:a tourist'],
    ['A baker found a letter addressed to her grandmother.', null], ['A baker said she was tired.', null], ['Captain Elena Ward boards the ship. She grips the wheel.', null], ['A baker named Rosa found a letter. She opened it.', null], ['A boy and a girl ran. She laughed.', null],
    ['An old woman sat down. She smiled.', null], ['A tourist met a man at the pier. He smiled.', null], ['A nurse walked in. She smiled. He waved.', null], ['The rocket rises. It lands.', null], ['On a foggy night the ship sailed. She was fast.', null], ['The young Maria found a letter. She opened it.', null], ['A woman met a postman. He waved.', null]]) {
    const g = M.generoDoProtagonista0812(txt)
    checa('1d detector: ' + txt, (g ? `${g.genero}:${g.papel}` : null) === esperado)
  }

  const busca = ['15-second vertical 9:16 film, 2 shots with hard cuts.', '0-7 s (shot 1, hard cut): Dog on a path.', '7-15 s (shot 2, hard cut): Dog finds boy.'].join('\n')
  const porta = (opts={}) => M.aplicarOmni15Nota95_0812(busca.replace('Dog on a path.', 'Fynn opens the door.'), {
    casaExata:false,look:'animated3d',falas:['The door stays closed.', 'Fynn smiles.'],...opts
  }).split('\n')[1]
  checa('ação automática respeita a porta fechada', porta().includes('Fynn pauses at the door, still closed'))
  checa('editor protege a ação até a câmera final', porta({preserveEditorMotion:true}).includes('Fynn opens the door.'))
  checa('cena manual preservada até a câmera final', porta({manualShots:true}).includes('Fynn opens the door.'))
  const filme = (look, frase, corpo = busca) => M.aplicarOmni15Nota95_0812(corpo, { casaExata: false, look, falas: [frase, 'They are reunited.'] })
  const cachorro = filme('animated3d', 'A dog tries to find his lost boy.').split('\n')
  checa('busca antes do reencontro no cartoon externo', cachorro[0].includes('stylized 3D animation') && cachorro[1].includes('searcher') && !cachorro[2].includes('searcher'))
  checa('reencontro na mesma cena e estilo realista preservados', !/searcher|stylized 3D animation/.test(filme('photoreal', 'He looks for his lost boy and finds him.')))
  checa('tela incidental sem código inventado', filme('anime', '', busca.replace('path', 'path beside a billboard')).includes('no invented lettering') && !cachorro[0].includes('invented lettering'))

  // Rota: os dois caminhos 9:16 do Omni 15 s passam pelo conserto com a casa exata e as falas por plano
  checa('rota importa o módulo', /import \{ aplicarOmni15Nota95_0812[^}]*\} from '@\/lib\/cinematic\/omni15Nota95_0812'/.test(ROUTE_SRC))
  checa('rota i2v/t2v aplica com casa0812K4', /simples0212\.entrada\.prompt = aplicarOmni15Nota95_0812\(simples0212\.entrada\.prompt, \{ casaExata: casa0812K4, look: typeof styleAnchor !== 'undefined' \? styleAnchor\?\.look : undefined, manualShots: e\.timing\?\.manualShots, plannerShots, noVisualReference, openingStillOnly: typeof openingStillOnly !== 'undefined' && openingStillOnly, falas: \(e\.timing\?\.voiceovers \?\? \[\]\) as string\[\], preserveEditorMotion: editorCartoon15\?\.preserveMotion, shotSources: e\.planos \? \{ groups: e\.planos, sections: parsedScript\.segments \} : null \}\)/.test(ROUTE_SRC))
  checa('rota referência aplica com casa0812K4', /\n\s+if \(typeof aplicarOmni15Nota95_0812 === 'function'\) entrada\.prompt = aplicarOmni15Nota95_0812\(entrada\.prompt, \{ casaExata: casa0812K4, look: typeof styleAnchor !== 'undefined' \? styleAnchor\?\.look : undefined, manualShots: e\.timing\?\.manualShots, plannerShots, noVisualReference, falas: \(e\.timing\?\.voiceovers \?\? \[\]\) as string\[\], preserveEditorMotion: editorCartoon15\?\.preserveMotion \}\)/.test(ROUTE_SRC))
  const iG2 = ROUTE_SRC.indexOf('simples0212.entrada.prompt = aplicarG2NaPrimeiraLinhaOmni0812'), iN = ROUTE_SRC.indexOf('simples0212.entrada.prompt = aplicarOmni15Nota95_0812'), iSub = ROUTE_SRC.indexOf('submitGeminiTrialVideo(simples0212.entrada')
  checa('rota i2v/t2v: depois do G2 e antes do envio', iG2 > 0 && iN > iG2 && iSub > iN)
  const iBicho = ROUTE_SRC.indexOf('entrada.prompt = ajustarPromptRefBicho0412(entrada.prompt, tiposRef0412)'), iNr = ROUTE_SRC.indexOf('entrada.prompt = aplicarOmni15Nota95_0812(entrada.prompt'), iFal = ROUTE_SRC.indexOf('let entrada2511: EntradaDoGemini = entrada')
  checa('rota referência: depois do bicho e antes do falado', iBicho > 0 && iNr > iBicho && iFal > iNr)
  return falhas
}

const ROUTE_SRC = trechosDaRota(fs.readFileSync(ROUTE, 'utf8'))
const GEM = carrega(MOD_GEM)
const SP = carrega('lib/scriptParser.ts')
const original = checagens(carrega(MOD), GEM, ROUTE_SRC, SP)
let ok = true
if (original.length) { ok = false; console.log('FALHA no original:\n  ' + original.join('\n  ')) } else console.log('  ok  original passa todas as checagens')

// ── Mutantes: cada um tem de ser morto (pelo menos uma checagem falha) ──
const troca = (de, para) => (t) => { if (!t.includes(de)) throw new Error('mutante sem alvo: ' + de.slice(0, 60)); return t.replace(de, para) }
const MUTANTES = [
  ['rota i2v perde proteção de cor', ROUTE, troca('plannerShots, noVisualReference, openingStillOnly:', 'plannerShots, openingStillOnly:')],
  ['rota trata qualquer imagem como abertura', ROUTE, troca("openingStillOnly: typeof openingStillOnly !== 'undefined' && openingStillOnly", 'openingStillOnly: true')],
  ['rota perde proteção de cor quando a referência some do texto', ROUTE, troca('plannerShots, noVisualReference, falas:', 'plannerShots, falas:')],
  ['rota sem proteger as cenas manuais', ROUTE, troca('manualShots: e.timing?.manualShots, plannerShots', 'manualShots: false, plannerShots')],
  ['rota referência ignora os marcadores', ROUTE, troca('entrada.prompt = aplicarOmni15Nota95_0812(entrada.prompt, { casaExata: casa0812K4, look: typeof styleAnchor !== \'undefined\' ? styleAnchor?.look : undefined, manualShots: e.timing?.manualShots', 'entrada.prompt = aplicarOmni15Nota95_0812(entrada.prompt, { casaExata: casa0812K4, look: typeof styleAnchor !== \'undefined\' ? styleAnchor?.look : undefined, manualShots: false')],
  ['continuity: cliente sem correção de ação', MOD, troca('continuity && directMotion ? reconcileShots(originais, falas, autoCast)', 'false ? reconcileShots(originais, falas, autoCast)')],
  ['continuity: câmera ignora a escolha do editor', MOD, troca('!ctx.manualShots && !ctx.preserveEditorMotion', '!ctx.manualShots')],
  ['continuity: câmera ignora a cena manual', MOD, troca('!ctx.manualShots && !ctx.preserveEditorMotion', '!ctx.preserveEditorMotion')],
  ['rota perde o mapa do roteiro', ROUTE, troca('groups: e.planos, sections: parsedScript.segments', 'groups: [], sections: []')],
  ['rota ignora o veto do editor', ROUTE, troca('preserveEditorMotion: editorCartoon15?.preserveMotion', 'preserveEditorMotion: false')],
  ['1 cliente recebe o conserto (chave ignora a casa)', MOD, troca("guiaMotorLigado0812(ctx.modos?.fiel ?? OMNI15_FIEL_AO_PEDIDO_0812, ctx.casaExata)", "guiaMotorLigado0812(ctx.modos?.fiel ?? OMNI15_FIEL_AO_PEDIDO_0812, true)")],
  ['1 sem a cláusula literal no cabeçalho', MOD, troca('cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_FIEL_0812)', 'cabeca = cabeca')],
  ['1 fala do plano errado (deslocada)', MOD, troca('cortaFala0812(falas[k].replace', 'cortaFala0812(falas[(k + 1) % falas.length].replace')],
  ['1 aceita falas desalinhadas por plano', MOD, troca('falas.length === corpo.length && falas.some(Boolean)', 'falas.length >= 1 && falas.some(Boolean)')],
  ['1 corta no meio da palavra', MOD, troca("return (k > teto * 0.5 ? cru.slice(0, k) : cru)", "return (cru)")],
  ['1 aspas da fala não trocadas', MOD, troca(`cortaFala0812(falas[k].replace(/"/g, "'")`, 'cortaFala0812(falas[k]')],
  ['1 formato estranho não protegido', MOD, troca('if (!plan || Number(plan[3])', 'if (Number(plan[3])')],
  ['2 cliente recebe o corte', MOD, troca('guiaMotorLigado0812(ctx.modos?.corte ?? OMNI15_CORTE_MUDA_0812, ctx.casaExata)', 'guiaMotorLigado0812(ctx.modos?.corte ?? OMNI15_CORTE_MUDA_0812, true)')],
  ['2 sem a cláusula do corte', MOD, troca('cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_CORTE_0812)', 'cabeca = cabeca')],
  ['2 repete o enquadramento anterior', MOD, troca('ORDEM_ENQ_0812.find((e) => e !== anterior)', 'ORDEM_ENQ_0812.find((e) => e === anterior) ?? anterior')],
  ['2 1º plano não abre', MOD, troca("enq = k === 0 ? 'aberto' :", "enq = k === 0 ? 'medio' :")],
  ['2 prefixo mesmo com enquadramento pedido', MOD, troca('let enq = enquadramentoDoPlano0812(corpo[k])', 'let enq = null as Enquadramento0812 | null')],
  ['2 não lembra o anterior', MOD, troca('      anterior = enq\n', '\n')],
  ['2 plano único também ganha', MOD, troca('if (corte && corpo.length > 1)', 'if (corte && corpo.length > 0)')],
  ['3 rótulo só no começo do texto', MOD, troca('(^|\\n[ \\t]*|(?<!(?:^|[\\n.!?…»"”])\\s*\\d{1,2})[.!?…»"”][ \\t]+)', '(^)')],
  ['3 um nome só já é diálogo', MOD, troca('gente.length >= 2 && nomes.length >= 2 && prova && falam * 2 >= gente.length', 'achados.length >= 1')],
  ['3 tira rótulo fora da lista', MOD, troca('(set.has(nome) ? antes : todo)', '(antes)')],
  ['3 liga no falado', MOD, troca('return ctx.falado !== true && guiaMotorLigado0812', 'return guiaMotorLigado0812')],
  ['3 liga para o cliente', MOD, troca('guiaMotorLigado0812(ctx.modo ?? OMNI15_FALA_SEM_ROTULO_0812, ctx.casaExata)', 'guiaMotorLigado0812(ctx.modo ?? OMNI15_FALA_SEM_ROTULO_0812, true)')],
  ['3 rótulo de uma palavra só', MOD, troca("(?: \\p{Lu}[\\p{L}\\p{M}'’-]{0,23})?)", ')')],
  ['3 rota sem limpar a narração', ROUTE, troca('if (r0812.length) parsedScript.narration = semRotulosDeFalante0812(parsedScript.narration, r0812)', 'if (r0812.length) void 0')],
  ['3 rota sem limpar a legenda', ROUTE, troca('caption: semRotulosDeFalante0812(s.caption, r0812)', 'caption: s.caption')],
  ['3 rota ignora o falado', ROUTE, troca('falado: faladoPedido2511 })', 'falado: false })')],
  ['4 liga para o cliente', MOD, troca('guiaMotorLigado0812(ctx.modos?.final ?? OMNI15_FINAL_FECHA_0812, ctx.casaExata)', 'guiaMotorLigado0812(ctx.modos?.final ?? OMNI15_FINAL_FECHA_0812, true)')],
  ['4 cláusula no 1º plano', MOD, troca('if (final) corpo[corpo.length - 1] = anexa0812(corpo[corpo.length - 1],', 'if (final) corpo[0] = anexa0812(corpo[0],')],
  ['4 sem a cláusula', MOD, troca('if (final) corpo[corpo.length - 1] = anexa0812(corpo[corpo.length - 1], OMNI15_CLAUSULA_FINAL_0812)', 'if (final) void 0')],
  ['4 final desliga o resto', MOD, troca('if ((!fiel && !corte && !final && !identidade && !continuity) ||', 'if ((!fiel || !corte || !final || !identidade) ||')],
  ['5 liga para o cliente', MOD, troca('guiaMotorLigado0812(ctx.modos?.identidade ?? OMNI15_IDENTIDADE_FECHADA_0812, ctx.casaExata)', 'guiaMotorLigado0812(ctx.modos?.identidade ?? OMNI15_IDENTIDADE_FECHADA_0812, true)')],
  ['5 sem a trava no cabeçalho', MOD, troca('cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_IDENTIDADE_0812)', 'cabeca = cabeca')],
  ['5 lembrete também no plano 1', MOD, troca('for (let k = 1; k < corpo.length; k++) corpo[k] = anexa0812(corpo[k], OMNI15_LEMBRETE_IDENTIDADE_0812)', 'for (let k = 0; k < corpo.length; k++) corpo[k] = anexa0812(corpo[k], OMNI15_LEMBRETE_IDENTIDADE_0812)')],
  ['5 sem lembrete', MOD, troca('corpo[k] = anexa0812(corpo[k], OMNI15_LEMBRETE_IDENTIDADE_0812)', 'void 0')],
  ['1b ausência liga para o cliente', MOD, troca('guiaMotorLigado0812(ctx.modos?.ausencia ?? OMNI15_AUSENCIA_0812, ctx.casaExata)', 'guiaMotorLigado0812(ctx.modos?.ausencia ?? OMNI15_AUSENCIA_0812, true)')],
  ['1b dupla negação vira ausência', MOD, troca("const sem = String(fala ?? '').replace(PRESENCA_0812, ' ')", "const sem = String(fala ?? '')")],
  ['1b "gone" não é ausência', MOD, troca("'(?:gone|missing|", "'(?:missing|")],
  ['1b ausência em todo plano', MOD, troca('if (ausencia && falas[k] && falaDeAusencia0812(falas[k])) corpo[k]', 'if (ausencia && falas[k]) corpo[k]')],
  ['1b cabeçalho sem a regra', MOD, troca('cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_AUSENCIA_0812)', 'cabeca = cabeca')],
  ['1b regra no cabeçalho sempre', MOD, troca('if (ausencia && falas.some((f) => f && falaDeAusencia0812(f))) cabeca', 'if (ausencia) cabeca')],
  ['1b "nobody" solto é ausência', MOD, troca("(?: (?:was|were|is))? (?:ever )?(?:there|home|inside|aboard|on board|left|around|found|saw|came back|returned)", "")],
  ['1c a fala entre aspas volta a pedir boca (rótulo velho no plano)', MOD, troca('const rotuloFala = boca ? OMNI15_ROTULO_FALA_BOCA_0812 : ROTULO_DA_FALA_0812', 'const rotuloFala = ROTULO_DA_FALA_0812')],
  ['1c história no cabeçalho volta ao rótulo velho', MOD, troca("const rotuloHistoria = boca ? OMNI15_ROTULO_HISTORIA_BOCA_0812 :", "const rotuloHistoria = false ? OMNI15_ROTULO_HISTORIA_BOCA_0812 :")],
  ['1c boca liga para o cliente', MOD, troca('guiaMotorLigado0812(ctx.modos?.boca ?? OMNI15_BOCA_FECHADA_0812, ctx.casaExata)', 'guiaMotorLigado0812(ctx.modos?.boca ?? OMNI15_BOCA_FECHADA_0812, true)')],
  ['1c rótulo sem "mouth stays closed"', MOD, troca("export const OMNI15_ROTULO_FALA_BOCA_0812 = 'Story beat (off-screen narrator voice-over added later; nobody on screen says these words and every mouth stays closed; never shown as text)'", "export const OMNI15_ROTULO_FALA_BOCA_0812 = 'Story beat (off-screen narrator voice-over added later; never shown as text)'")],
  ['1e estado liga para o cliente', MOD, troca('guiaMotorLigado0812(ctx.modos?.estado ?? OMNI15_ESTADO_0812, ctx.casaExata)', 'guiaMotorLigado0812(ctx.modos?.estado ?? OMNI15_ESTADO_0812, true)')],
  ['1e negação vira estado ("never went dark" apaga o farol)', MOD, troca('if (!NEGA_ESTADO_0812.test(`${antes} ${m[0]}`)) return true', 'return true')],
  ['1e negação de outra oração conta', MOD, troca(".split(/[.!?…;:,]/).pop() ?? ''", ".split(/[.!?…;:]/).pop() ?? ''")],
  ['1e "went dark" não é estado', MOD, troca("'(?:(?:went|go|goes|going|gone|turned|grew|fell)\\\\s+(?:dark|", "'(?:(?:turned|grew|fell)\\\\s+(?:dark|")],
  ['1e "went out" de qualquer um (sem a luz)', MOD, troca("(?:lights?|lamps?|lanterns?|beams?|fires?|flames?|candles?|bulbs?|torch(?:es)?|screens?|signals?|lighthouses?)\\\\s+(?:[\\\\p{L}\\\'’-]+\\\\s+){0,2}?(?:went|go|goes|had gone|was|were) out", "(?:went|go|goes|had gone|was|were) out")],
  ['1e estado em todo plano', MOD, troca('if (estado && falas[k] && falaDeEstado0812(falas[k])) corpo[k]', 'if (estado && falas[k]) corpo[k]')],
  ['1e regra no cabeçalho sempre', MOD, troca('if (estado && falas.some((f) => f && falaDeEstado0812(f))) cabeca', 'if (estado) cabeca')],
  ['1e cabeçalho sem a regra', MOD, troca('cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_ESTADO_0812)', 'cabeca = cabeca')],
  ['1d gênero liga para o cliente', MOD, troca('guiaMotorLigado0812(ctx.modos?.genero ?? OMNI15_GENERO_0812, ctx.casaExata)', 'guiaMotorLigado0812(ctx.modos?.genero ?? OMNI15_GENERO_0812, true)')],
  ['1d possessivo ou pronome no meio da frase conta', MOD, troca('/(?:^|[.!?…]["”»\']?\\s+)(She|He|Ela|Ele|Ella|Él)(?![\\p{L}\\p{M}])/gu', '/(?<![\\p{L}\\p{M}])(She|He|Ela|Ele|Ella|Él|her|his|she|he)(?![\\p{L}\\p{M}])/gu')],
  ['1d nome próprio não bloqueia', MOD, troca("|| /^\\p{Lu}/u.test(w)) return null", ") return null")],
  ['1d "named" e dois personagens não bloqueiam', MOD, troca("if (/^(?:and|e|y|&|named|called|chamad[oa]|llamad[oa])$/iu.test(w)", "if (/^(?:zzz)$/iu.test(w)")],
  ['1d pronome dos dois gêneros não bloqueia', MOD, troca('if (generos.size !== 1) return null', 'if (generos.size < 1) return null')],
  ['1d outra pessoa do mesmo gênero não bloqueia', MOD, troca('if (OUTRA_PESSOA_0812[genero].test(t)) return null', 'void 0')],
  ['1d papel que já diz o gênero não bloqueia', MOD, troca('if (PAPEL_EXPLICITO_0812.test(w)) return null', 'void 0')],
  ['1d gênero trocado', MOD, troca("(/^(?:She|Ela|Ella)$/.test(m[1]) ? 'f' : 'm')", "(/^(?:She|Ela|Ella)$/.test(m[1]) ? 'm' : 'f')")],
  ['1d cabeçalho sem o gênero', MOD, troca('if (gen) cabeca = anexa0812(cabeca, clausulaGenero0812(gen))', 'void gen')],
  ['1d frase não precisa abrir com artigo', MOD, troca("const ABRE_COM_PAPEL_0812 = /^(A|An|The|Um|Uma|O|Un|Una|El|La)\\s+(.+)$/u", "const ABRE_COM_PAPEL_0812 = /^(\\S+)\\s+(.+)$/u")],
  ['rota i2v/t2v sem o conserto', ROUTE, troca('simples0212.entrada.prompt = aplicarOmni15Nota95_0812(simples0212.entrada.prompt, { casaExata: casa0812K4,', 'void ({ casaExata: casa0812K4,')],
  ['rota referência com casaExata fixo', ROUTE, troca('entrada.prompt = aplicarOmni15Nota95_0812(entrada.prompt, { casaExata: casa0812K4,', 'entrada.prompt = aplicarOmni15Nota95_0812(entrada.prompt, { casaExata: true,')],
]
let mortos = 0
for (const [nome, alvo, mut] of MUTANTES) {
  let falhas
  try {
    if (alvo === ROUTE) falhas = checagens(carrega(MOD), GEM, mut(ROUTE_SRC), SP)
    else falhas = checagens(carrega(MOD, { [alvo]: mut }), GEM, ROUTE_SRC, SP)
  } catch (e) { if (String(e.message).startsWith('mutante sem alvo')) { ok = false; console.log('  FALHA ' + e.message); continue } falhas = ['erro: ' + e.message] }
  if (falhas.length) { mortos++; console.log(`  ok  mutante morto: ${nome} (${falhas[0]})`) } else { ok = false; console.log(`  FALHA mutante VIVO: ${nome}`) }
}
console.log(`\nKINEO-OMNI15-NOTA95-0812: ${original.length ? 'original FALHA' : 'original ok'} · mutantes mortos ${mortos}/${MUTANTES.length}`)
if (!ok) process.exit(1)
