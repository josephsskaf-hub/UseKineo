'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'

const tipos = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/aac', 'audio/ogg']
type Estado = 'oculto' | 'pronto' | 'pedindo' | 'gravando' | 'escrevendo'
const soltar = (stream: MediaStream) => stream.getTracks().forEach(track => track.stop())

export async function formatoDisponivel() {
  if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) return
  const tipo = tipos.find(t => MediaRecorder.isTypeSupported(t))
  if (!tipo) return
  // Antes da permissão alguns aparelhos devolvem a lista vazia: só some com lista que não tem microfone.
  const aparelhos = await navigator.mediaDevices.enumerateDevices().catch(() => [])
  return !aparelhos.length || aparelhos.some(a => a.kind === 'audioinput') ? tipo : undefined
}

export function erroMicrofone(erro: unknown) {
  const nome = (erro as { name?: string })?.name
  if (nome === 'NotFoundError') return ''
  return nome === 'NotAllowedError' || nome === 'SecurityError'
    ? 'O microfone está bloqueado. Toque no símbolo ao lado do endereço e libere nas permissões deste site.'
    : 'Não consegui gravar. Tente de novo.'
}

export function useVozNota(player: RefObject<HTMLVideoElement>, incluir: (texto: string) => void) {
  const [estado, mudar] = useState<Estado>('oculto')
  const [segundos, contar] = useState(0)
  const [mensagem, avisar] = useState('')
  const tipo = useRef('')
  const parar = useRef<(() => void) | null>(null)
  const ativo = useRef<AbortController | null>(null)
  useEffect(() => {
    const controle = new AbortController()
    ativo.current = controle
    formatoDisponivel().then(mime => {
      if (!controle.signal.aborted && mime) { tipo.current = mime; mudar('pronto') }
    }).catch(() => {})
    return () => { controle.abort(); parar.current?.() }
  }, [])

  async function toque() {
    if (estado === 'gravando') { parar.current?.(); return }
    if (estado !== 'pronto' || !ativo.current || ativo.current.signal.aborted) return
    const { signal } = ativo.current
    avisar('')
    mudar('pedindo')
    const video = player.current
    const tocando = video && !video.paused
    if (tocando) video.pause()
    const retomar = () => { if (tocando && !signal.aborted) video.play().catch(() => {}) }
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (signal.aborted) { soltar(stream); return }
      const gravador = new MediaRecorder(stream, { mimeType: tipo.current, audioBitsPerSecond: 64000 })
      const partes: Blob[] = []
      let falhou = false
      gravador.ondataavailable = e => { if (e.data.size) partes.push(e.data) }
      gravador.start()
      const inicio = performance.now()
      let fim = 0
      const intervalo = setInterval(() => contar(Math.floor((performance.now() - inicio) / 1000)), 250)
      // Reservar o último quadro para o fechamento do codificador.
      const limite = setTimeout(encerrar, 59900)
      function encerrar() {
        if (fim) return
        fim = performance.now()
        clearInterval(intervalo)
        clearTimeout(limite)
        parar.current = null
        if (gravador.state !== 'inactive') gravador.stop()
        soltar(gravador.stream)
        if (!signal.aborted) { mudar('escrevendo'); retomar() }
      }
      parar.current = encerrar
      gravador.onerror = () => { falhou = true; encerrar() }
      gravador.onstop = async () => {
        encerrar()
        if (signal.aborted) return
        try {
          const audio = new Blob(partes, { type: gravador.mimeType || tipo.current })
          if (falhou || !audio.size) throw Error()
          const dados = new FormData()
          dados.set('audio', audio, 'voz')
          dados.set('segundos', String((fim - inicio) / 1000))
          const resposta = await fetch('/api/admin/notas/voz', { method: 'POST', body: dados, cache: 'no-store', signal })
          if (!resposta.ok) throw Error()
          const { texto } = await resposta.json()
          if (!signal.aborted) {
            if (texto) incluir(texto)
            else avisar('não ouvi, tenta de novo')
          }
        } catch {
          if (!signal.aborted) avisar('Não consegui transcrever. Tente de novo.')
        } finally {
          if (!signal.aborted) mudar('pronto')
        }
      }
      contar(0)
      mudar('gravando')
    } catch (erro) {
      if (stream) soltar(stream)
      if (signal.aborted) return
      retomar()
      const mensagem = erroMicrofone(erro)
      avisar(mensagem)
      mudar(mensagem ? 'pronto' : 'oculto')
    }
  }
  const gravando = estado === 'gravando'
  const esperando = estado === 'pedindo' || estado === 'escrevendo'
  return { visivel: estado !== 'oculto', gravando, esperando, bloquearFilme: gravando || estado === 'pedindo', ocupado: gravando || esperando, segundos, toque,
    mensagem: estado === 'escrevendo' ? 'escrevendo…' : estado === 'pedindo' ? 'Aguardando o microfone…' : mensagem }
}
