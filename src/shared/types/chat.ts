import type { Message } from './message'

export type ChatStreamEvent =
  | { type: 'stream:start'; sessionId: string }
  | { type: 'stream:text'; sessionId: string; text: string }
  | { type: 'stream:thinking'; sessionId: string; text: string }
  | { type: 'stream:tool_use'; sessionId: string; toolName: string }
  | { type: 'stream:done'; sessionId: string; message: Message }
  | { type: 'stream:error'; sessionId: string; error: string }

export type ChatStatus = 'idle' | 'streaming' | 'error'
