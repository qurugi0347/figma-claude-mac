import { useState, useCallback, useRef, type KeyboardEvent } from 'react'
import type { ChatStatus } from '../../shared/types/chat'

interface ChatInputProps {
  status: ChatStatus
  onSend: (text: string) => void
  onStop: () => void
}

export function ChatInput({ status, onSend, onStop }: ChatInputProps) {
  const [text, setText] = useState('')
  const isComposing = useRef(false)

  const handleSend = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed || status === 'streaming') return
    onSend(trimmed)
    setText('')
  }, [text, status, onSend])

  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing.current) {
      e.preventDefault()
      handleSend()
    }
  }, [handleSend])

  const isStreaming = status === 'streaming'

  return (
    <div className="border-t border-black/5 px-4 py-3">
      <div className="flex items-end gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          onCompositionStart={() => { isComposing.current = true }}
          onCompositionEnd={() => { isComposing.current = false }}
          placeholder="Type a message..."
          rows={1}
          disabled={isStreaming}
          className="flex-1 resize-none rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-blue-400 disabled:opacity-50"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        />
        {isStreaming ? (
          <button
            onClick={onStop}
            className="rounded-xl bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 active:bg-red-700"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            Stop
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={!text.trim()}
            className="rounded-xl bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 active:bg-blue-700 disabled:opacity-40"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            Send
          </button>
        )}
      </div>
    </div>
  )
}
