import type { ReactNode } from 'react'

export default function AdminFunnelTable({children}: { children: ReactNode }) {
  return <table className="text-xs w-full" style={{ borderCollapse: 'collapse', color: 'var(--text)' }}>{children}</table>
}
