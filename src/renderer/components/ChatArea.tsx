import type { Session } from '../../shared/types/session'

interface ChatAreaProps {
  activeSession: Session | undefined
}

export function ChatArea({ activeSession }: ChatAreaProps) {
  if (!activeSession) {
    return (
      <div className="flex flex-1 items-center justify-center bg-white/80">
        <p className="text-sm text-gray-500">
          Select or create a session
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col bg-white/80">
      <div className="border-b border-black/5 px-4 py-3">
        <h2 className="text-sm font-medium text-gray-800">
          {activeSession.title}
        </h2>
      </div>
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-gray-400">
          Messages will appear here
        </p>
      </div>
    </div>
  )
}
