import type { Session } from '../../shared/types/session'
import { useChat } from '../hooks/useChat'
import { MessageList } from './MessageList'
import { ChatInput } from './ChatInput'

interface ChatAreaProps {
  activeSession: Session | undefined
}

export function ChatArea({ activeSession }: ChatAreaProps) {
  const { messages, status, streamingText, sendMessage, stopStreaming } = useChat(
    activeSession?.id ?? null,
  )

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
      <div className="border-b border-black/5 px-4 py-3" style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}>
        <h2 className="text-sm font-medium text-gray-800">
          {activeSession.title}
        </h2>
      </div>
      <MessageList
        messages={messages}
        streamingText={streamingText}
        isStreaming={status === 'streaming'}
      />
      <ChatInput
        status={status}
        onSend={sendMessage}
        onStop={stopStreaming}
      />
    </div>
  )
}
