import type { Session } from '../../shared/types/session'
import { SessionList } from './SessionList'

interface SidebarProps {
  sessions: Session[]
  activeSessionId: string | null
  onSelect: (id: string) => void
  onDelete: (id: string) => void
  onCreate: () => void
  onSettingsClick: () => void
}

export function Sidebar({ sessions, activeSessionId, onSelect, onDelete, onCreate, onSettingsClick }: SidebarProps) {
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
      <div className="flex-1 overflow-y-auto">
        <SessionList
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelect={onSelect}
          onDelete={onDelete}
        />
      </div>
      <div className="border-t border-black/10 px-3 py-2">
        <button
          className="w-full rounded px-2 py-1.5 text-left text-xs text-gray-500 hover:bg-white/30"
          onClick={onSettingsClick}
        >
          ⚙ Settings
        </button>
      </div>
    </div>
  )
}
