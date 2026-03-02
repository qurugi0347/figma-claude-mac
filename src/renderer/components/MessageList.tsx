import { useEffect, useRef } from 'react'
import type { Message } from '../../shared/types/message'
import { MessageBubble } from './MessageBubble'
import { StreamingBubble } from './StreamingBubble'

interface MessageListProps {
  messages: Message[]
  streamingText: string
  isStreaming: boolean
}

export function MessageList({ messages, streamingText, isStreaming }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingText])

  if (messages.length === 0 && !isStreaming) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-gray-400">
          Send a message to start chatting
        </p>
      </div>
    )
  }

  return (
    <div className="select-text flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
      {(isStreaming || streamingText) && <StreamingBubble text={streamingText} />}
      <div ref={bottomRef} />
    </div>
  )
}
