import { ReactNode } from 'react'

interface SidebarProps {
  children?: ReactNode
  footer?: ReactNode
}

export function Sidebar({ children, footer }: SidebarProps) {
  return (
    <aside className="w-64 h-screen flex flex-col border-r border-neutral-700 bg-neutral-900">
      <div className="p-4 border-b border-neutral-700">
        <h1 className="text-lg font-bold text-neutral-100 tracking-tight">Morph</h1>
      </div>
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
      {footer && (
        <div className="border-t border-neutral-700">
          {footer}
        </div>
      )}
    </aside>
  )
}
