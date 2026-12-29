import { recordedFilmEngine } from './engineLabel'
import { velocidade2912 } from './velocidade2912'

export const eventoEspera2912 = 'espera_do_filme_2912'
const grupos = [
  'entrada', 'pedido_original', 'regras', 'roteiro', 'perfil', 'reserva', 'saldo', 'admissao',
  'debito', 'heranca', 'elenco', 'cenas', 'descricoes', 'traducao', 'alinhamento', 'marcas',
  'sujeito', 'presenca', 'juiz', 'fotos', 'referencias', 'revisao', 'fala', 'pre_envio',
  'envio', 'liquidacao',
] as const
type Grupo = typeof grupos[number]
type Tempos = Record<string, number>
const ms = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 86_400_000
const campos = [
  'abertura','script','analise','analise_esperada','pedido','pedido_http','camera','montagem','montagem_http',
  'voz','transcricao','musica','envio_creatomate','render','consulta','conferencia','nudez','credito',
  'gravacao','copia','resposta','ate_resposta','player','na_tela','rota','ate_envio','servico_traducao','intervalo_consulta',
  ...grupos.map(g => 'rota_' + g),
]
const motivos = ['pronta','nao_veio','nao_consultada','registro_indisponivel','outro_prompt','sem_pedido',
  'url_invalida','falhou','releitura_indisponivel','sem_job']
const codigo = (x: unknown, lista: string[]) => typeof x === 'string' && lista.includes(x) ? x : null

// Uma única linha do tempo por requisição. Marcar o fim de um grupo mede a espera
// na sequência principal. Um serviço sobreposto tem relógio separado.
export function medirRota2912() {
  const inicio = Date.now()
  let ultimo = inicio
  let enviou = false
  const t: Tempos = {}
  return {
    fim(g: Grupo) {
      if (!velocidade2912.medida || enviou) return
      const agora = Date.now()
      t['rota_' + g + '_ms'] = agora - ultimo
      ultimo = agora
    },
    envio() {
      if (enviou || !velocidade2912.medida) return
      this.fim('pre_envio')
      t.ate_envio_ms = ultimo - inicio
      enviou = true
    },
    aceito() {
      if (!enviou) return
      const agora = Date.now()
      t.rota_envio_ms = agora - ultimo
      ultimo = agora
    },
    resposta(traducao?: number | null) {
      if (!velocidade2912.medida || !enviou) return {}
      if (!('rota_envio_ms' in t)) this.aceito()
      const agora = Date.now()
      if (ms(traducao)) t.servico_traducao_ms = traducao
      return { espera2912: { ...t, rota_liquidacao_ms: agora - ultimo, rota_ms: agora - inicio } }
    },
  }
}

export function montagem2912(t: Record<string, unknown>, inicio: number, aceite: number,
  audio: { musica: string; motivo_musica?: string }) {
  if (!velocidade2912.medida) return {}
  const motivo = audio.motivo_musica ?? (audio.musica === 'sem' ? 'nao_consultada' : audio.musica)
  return { espera2912: {
    montagem_ms: aceite - inicio, aceite, voz_ms: t.voz_ms, transcricao_ms: t.transcricao_ms,
    musica_ms: t.musica_ms, envio_creatomate_ms: t.envio_creatomate_ms, motivo_musica: codigo(motivo, motivos),
  } }
}

// Lista fechada também no servidor. Não transportar prompt, URL de mídia, UTM,
// campos livres nem o objeto completo de uma resposta.
export function limparEspera2912(d: Record<string, unknown>) {
  return {
    ...limparNumeros(d), motor: recordedFilmEngine(typeof d.motor === 'string' ? d.motor : null),
    lingua: typeof d.lingua === 'string' && /^[a-z]{2,3}(-[A-Z]{2})?$/.test(d.lingua) ? d.lingua : null,
    duracao: ms(d.duracao) && d.duracao <= 600 ? d.duracao : null,
    motivo_musica: codigo(d.motivo_musica, motivos), copia_adiada: d.copia_adiada === true,
    origem: codigo(d.origem, ['studio','editor','gerar']),
  }
}

export function inicioStudio2912(texto: string, agora: number) {
  try {
    const token = JSON.parse(sessionStorage.getItem('kineo:studio:go:v1') || 'null')
    if (typeof token?.t === 'number' && token.prompt?.trim() === texto.trim() &&
        agora >= token.t && agora - token.t <= 120_000) return token.t as number
  } catch { /* armazenamento indisponível */ }
  return null
}

const chave = 'kineo:espera:2912'
type Origem = 'studio' | 'editor' | 'gerar'

export function retomarEspera2912(id: string, render: string) {
  if (!velocidade2912.medida || !render) return null
  try {
    const dados = JSON.parse(sessionStorage.getItem(chave) ?? 'null')
    if (dados?.render !== render || !ms(Date.now() - dados.inicio) || typeof dados.inicio !== 'number' ||
        typeof dados.aceito !== 'number' || !dados.tempos) return null
    return espera2912(id, dados.inicio, dados.tempos.origem, { render, aceito: dados.aceito, tempos: dados.tempos })
  } catch { return null }
}

export function espera2912(id: string, inicio: number, origem: Origem,
  salvo?: { render: string; aceito: number; tempos: Record<string, unknown> }) {
  if (!velocidade2912.medida) return null
  let render = salvo?.render ?? '', video = '', aceito = salvo?.aceito ?? 0, resposta = 0, camera = 0, montagem = 0, pedido = 0
  let saiu = false
  const d: Record<string, unknown> = salvo ? limparEspera2912(salvo.tempos) : { origem }
  return {
    id,
    roteiro(abriu: number, script: number) {
      d.abertura_ms = abriu - inicio
      d.script_ms = script
    },
    analise(total: number, esperada: number) {
      d.analise_ms = total
      d.analise_esperada_ms = esperada
    },
    pediu(lingua: string, duracao: number) {
      pedido = Date.now()
      Object.assign(d, { lingua, duracao, pedido_ms: pedido - inicio })
    },
    recebido(t: unknown, lingua?: unknown) {
      camera = Date.now()
      if (typeof lingua === 'string') d.lingua = lingua
      if (t && typeof t === 'object') Object.assign(d, limparNumeros(t))
      d.pedido_http_ms = camera - pedido
    },
    filmado() {
      if (camera) d.camera_ms = Date.now() - camera
    },
    montando() { montagem = Date.now() },
    montado(r: string, t: unknown) {
      render = r
      if (montagem) d.montagem_http_ms = Date.now() - montagem
      const info = t as Record<string, unknown> | null
      if (typeof info?.aceite === 'number') aceito = info.aceite
      d.motivo_musica = codigo(info?.motivo_musica, motivos)
      if (info) Object.assign(d, limparNumeros(info))
      // A restauração é opcional. Nenhuma operação de armazenamento no envio do filme.
      void Promise.resolve().then(() => setTimeout(() => {
        try {
          if (!saiu) sessionStorage.setItem(chave, JSON.stringify({ render, inicio, aceito, tempos: limparEspera2912(d) }))
        } catch { /* sem armazenamento, continua em memória */ }
      }, 0)).catch(() => {})
    },
    consulta(r: string, t: unknown, intervalo?: number) {
      if (r !== render || !t || typeof t !== 'object') return
      const info = t as Record<string, unknown>
      if (!('render_ms' in d) && aceito && typeof info.pronto === 'number') {
        d.render_ms = info.pronto - aceito
        d.intervalo_consulta_ms = intervalo
      }
      for (const [k, n] of Object.entries(limparNumeros(info))) d[k] = Number(d[k] ?? 0) + n
      d.copia_adiada = info.copia_adiada === true
    },
    pronto(r: string, v: unknown, motor: unknown) {
      if (r !== render || typeof v !== 'string' || !v) return
      video = v
      resposta = Date.now()
      d.motor = motor
      d.ate_resposta_ms = resposta - inicio
    },
    tela(r: string | null, v: string | null, enviar: (nome: string, dados: Record<string, unknown>, path: string) => Promise<unknown>) {
      if (saiu || !video || video !== v || render !== r || !resposta) return
      saiu = true
      const agora = Date.now()
      void Promise.resolve().then(() => enviar(eventoEspera2912, {
        ...limparEspera2912({ ...d, player_ms: agora - resposta, na_tela_ms: agora - inicio }), video_id: video,
      }, '/generate')).catch(() => {})
    },
  }
}

function limparNumeros(t: object) {
  const saida: Tempos = {}
  for (const campo of campos) {
    const k = campo + '_ms', n = (t as Record<string, unknown>)[k]
    if (ms(n)) saida[k] = n
  }
  return saida
}

// A próxima leitura normal desconta o tempo gasto no GET. Nunca sobrepõe
// consultas e nunca acelera a fila de revisão, reconciliação ou erro.
export function intervalo2912(usual: number, fase: unknown, gasto: number) {
  return velocidade2912.entrega && fase === 'composing' && usual === 2500 && gasto > 0
    ? Math.max(1000, usual - gasto) : usual
}
