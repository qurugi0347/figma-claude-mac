import type { Session } from '../../shared/types/session'
import { SessionList } from './SessionList'

interface SidebarProps {
  sessions: Session[]
  activeSessionId: string | null
  onSelect: (id: string) => void
  onDelete: (id: string) => void
  onCreate: () => void
}

export function Sidebar({ sessions, activeSessionId, onSelect, onDelete, onCreate }: SidebarProps) {
  return (
    <div className="flex w-[260px] min-w-[200px] flex-col border-r border-black/10 bg-transparent">
      <div
        className="flex items-center justify-between px-3 pb-2 pt-[52px]"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <h1 className="text-xs font-semibold text-gray-500 uppercase">
          Sessions
        </h1>
        <button
          className="rounded px-2 py-0.5 text-xs text-gray-600 hover:bg-white/30"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          onClick={onCreate}
        >
          + New
        </button>
      </div>
      <SessionList
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelect={onSelect}
        onDelete={onDelete}
      />
    </div>
  )
}
