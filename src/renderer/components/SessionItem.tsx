import type { Session } from '../../shared/types/session'

interface SessionItemProps {
  session: Session
  isActive: boolean
  onSelect: (id: string) => void
  onDelete: (id: string) => void
}

function formatRelativeTime(dateString: string): string {
  const now = Date.now()
  const date = new Date(dateString).getTime()
  const diffMs = now - date
  const diffMinutes = Math.floor(diffMs / 60_000)
  const diffHours = Math.floor(diffMs / 3_600_000)
  const diffDays = Math.floor(diffMs / 86_400_000)

  if (diffMinutes < 1) return '방금'
  if (diffMinutes < 60) return `${diffMinutes}분 전`
  if (diffHours < 24) return `${diffHours}시간 전`
  return `${diffDays}일 전`
}

export function SessionItem({ session, isActive, onSelect, onDelete }: SessionItemProps) {
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    onDelete(session.id)
  }

  return (
    <div
      className={`group flex cursor-pointer items-center justify-between px-3 py-2 ${
        isActive ? 'bg-white/30' : 'hover:bg-white/20'
      }`}
      onClick={() => onSelect(session.id)}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-gray-800">
          {session.title}
        </p>
        <p className="text-xs text-gray-500">
          {formatRelativeTime(session.updatedAt)}
        </p>
      </div>
      <button
        className="ml-2 hidden shrink-0 text-gray-400 hover:text-gray-600 group-hover:block"
        onClick={handleDelete}
      >
        &times;
      </button>
    </div>
  )
}
