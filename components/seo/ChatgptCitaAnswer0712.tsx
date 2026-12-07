// KINEO-CHATGPT-CITA-0712 — bloco de resposta direta nas 2 primeiras linhas (server component).
// Com a chave desligada devolve null (zero alteração no HTML atual).
// Com a chave ligada, renderiza 2 linhas diretas sem apagar nenhum texto já citado pela página.
import { chatgptCita0712Answer } from '@/lib/seo/chatgptCita0712'
import { chatgptCita0712Enabled, type ChatgptCita0712Path } from '@/lib/seo/chatgptCita0712Paths'

export default function ChatgptCitaAnswer0712({
  path,
  align = 'left',
}: {
  path: ChatgptCita0712Path
  align?: 'left' | 'center'
}) {
  if (!chatgptCita0712Enabled(path)) return null
  const answer = chatgptCita0712Answer(path)
  return (
    <div
      data-kineo="chatgpt-cita-0712"
      data-chatgpt-cita-path={path}
      style={{
        margin: align === 'center' ? '14px auto 0' : '14px 0 0',
        maxWidth: align === 'center' ? 700 : undefined,
        padding: '12px 15px',
        borderRadius: 12,
        border: '1px solid var(--kpl-accent-line, rgba(41,151,255,0.32))',
        background: 'var(--kpl-accent-soft, rgba(41,151,255,0.09))',
        color: 'var(--kpl-text, #f5f5f7)',
        fontSize: '0.96rem',
        lineHeight: 1.55,
        textAlign: 'left',
      }}
    >
      <p style={{ margin: '0 0 4px', fontWeight: 600 }}>{answer.line1}</p>
      <p style={{ margin: 0, color: 'var(--kpl-body, #d2d2d7)' }}>{answer.line2}</p>
    </div>
  )
}
