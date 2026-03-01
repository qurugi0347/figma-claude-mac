import type { Session } from '../../shared/types/session'
import { SessionItem } from './SessionItem'

interface SessionListProps {
  sessions: Session[]
  activeSessionId: string | null
  onSelect: (id: string) => void
  onDelete: (id: string) => void
}

export function SessionList({ sessions, activeSessionId, onSelect, onDelete }: SessionListProps) {
  if (sessions.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center px-3">
        <p className="text-xs text-gray-500">
          No sessions yet
        </p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {sessions.map(session => (
        <SessionItem
          key={session.id}
          session={session}
          isActive={session.id === activeSessionId}
          onSelect={onSelect}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}
