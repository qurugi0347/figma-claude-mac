import { useState, useEffect, useCallback, useRef } from 'react'
import type { Message } from '../../shared/types/message'
import type { ChatStatus } from '../../shared/types/chat'

interface UseChatReturn {
  messages: Message[]
  status: ChatStatus
  streamingText: string
  sendMessage: (text: string) => void
  stopStreaming: () => void
}

export function useChat(sessionId: string | null): UseChatReturn {
  const [messages, setMessages] = useState<Message[]>([])
  const [status, setStatus] = useState<ChatStatus>('idle')
  const [streamingText, setStreamingText] = useState('')
  const currentSessionId = useRef(sessionId)

  // Keep ref in sync
  currentSessionId.current = sessionId

  // Load messages when session changes
  useEffect(() => {
    if (!sessionId) {
      setMessages([])
      setStatus('idle')
      setStreamingText('')
      return
    }

    window.electronAPI.chatMessages(sessionId)
      .then(setMessages)
      .catch(console.error)
  }, [sessionId])

  // Listen for stream events
  useEffect(() => {
    const cleanup = window.electronAPI.onChatStream((event) => {
      console.log(`[Chat] stream event:`, event.type, event.sessionId)
      if (event.sessionId !== currentSessionId.current) {
        console.log(`[Chat] ignored: expected=${currentSessionId.current}, got=${event.sessionId}`)
        return
      }

      switch (event.type) {
        case 'stream:start':
          setStatus('streaming')
          setStreamingText('')
          break
        case 'stream:text':
          setStreamingText(prev => prev + event.text)
          break
        case 'stream:thinking':
          setStreamingText(prev => prev + event.text)
          break
        case 'stream:tool_use':
          setStreamingText(prev => prev + `\n[Tool: ${event.toolName}]\n`)
          break
        case 'stream:done':
          setMessages(prev => [...prev, event.message])
          setStreamingText('')
          setStatus('idle')
          break
        case 'stream:error':
          console.error(`[Chat] stream error:`, event.error)
          setStreamingText(`Error: ${event.error}`)
          setStatus('error')
          break
      }
    })

    return cleanup
  }, [])

  const sendMessage = useCallback((text: string) => {
    if (!sessionId || status === 'streaming') return

    // Optimistic UI: add user message immediately
    const tempMessage: Message = {
      id: `temp-${Date.now()}`,
      sessionId,
      role: 'user',
      content: text,
      costUsd: null,
      durationMs: null,
      model: null,
      createdAt: new Date().toISOString(),
    }
    setMessages(prev => [...prev, tempMessage])

    window.electronAPI.chatSend(sessionId, text).catch(console.error)
  }, [sessionId, status])

  const stopStreaming = useCallback(() => {
    if (!sessionId) return
    window.electronAPI.chatStop(sessionId).catch(console.error)
  }, [sessionId])

  return {
    messages,
    status,
    streamingText,
    sendMessage,
    stopStreaming,
  }
}
