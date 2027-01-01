'use client'
// KINEO-ADMIN-NOVO-2312 — a tela principal (/admin) tem o próprio topo e o menu "Mais"; as outras seguem com o menu lateral.
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

export default function AdminMoldura({ tela, children }: { tela: ReactNode; children: ReactNode }) {
  if (!['/admin', '/admin/denuncias', '/admin/notas'].includes(usePathname())) return <>{children}</>
  return <div className="kineo-admin-theme admin-porcelain adm-solo">{tela}</div>
}
