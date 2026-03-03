import { spawn, execFile, type ChildProcess } from 'node:child_process'
import { app, type WebContents } from 'electron'
import type { ChatStreamEvent } from '../../shared/types/chat'
import type { Message } from '../../shared/types/message'
import { insertMessage } from '../db/messageRepository'
import { IPC_CHANNELS } from '../../shared/ipc'
import { getConfigDir, ensureConfigDir } from '../config/configService'

const processes = new Map<string, ChildProcess>()

export function checkClaude(): Promise<boolean> {
  return new Promise((resolve) => {
    execFile('which', ['claude'], (err) => {
      resolve(!err)
    })
  })
}

export function installClaude(): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn('brew', ['install', 'claude'], { stdio: 'pipe' })
    proc.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`brew install claude exited with code ${code}`))
    })
    proc.on('error', reject)
  })
}

export function sendChat(
  sessionId: string,
  userMessage: string,
  isResume: boolean,
  webContents: WebContents,
  figmaFileKey?: string | null,
): void {
  // Kill existing process for this session if any
  stopChat(sessionId)

  const args = [
    '-p', userMessage,
    '--output-format', 'stream-json',
    '--verbose',
    '--model', 'claude-opus-4-6',
    // GUI 앱에서는 CLI permission prompt에 응답 불가하므로 모든 권한 자동 허용
    '--permission-mode', 'bypassPermissions',
  ]

  if (isResume) {
    args.push('--resume', sessionId)
  } else {
    args.push('--session-id', sessionId)
  }

  if (figmaFileKey) {
    const figmaUrl = `https://www.figma.com/design/${figmaFileKey}`
    args.push(
      '--append-system-prompt',
      `This session is linked to a Figma file. File key: ${figmaFileKey}, URL: ${figmaUrl}. When the user says "this Figma" or asks about the design, use this file key with Figma MCP tools. Available Figma MCP tools include both READ (get_design_context, get_metadata, get_screenshot, get_variable_defs) and WRITE (generate_figma_design, generate_diagram, add_code_connect_map) capabilities. Do NOT assume Figma MCP is read-only. Do NOT ask the user for the Figma file URL.`,
    )
  }

  ensureConfigDir()

  const proc = spawn('claude', args, {
    cwd: getConfigDir(),
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, FORCE_COLOR: '0', CLAUDECODE: '' },
  })

  processes.set(sessionId, proc)
  console.log(`[Claude] spawn: claude ${args.join(' ')}`)
  console.log(`[Claude] cwd: ${getConfigDir()}, pid: ${proc.pid}`)
  console.log(`[Claude] CLAUDECODE env: "${process.env.CLAUDECODE ?? '(unset)'}" → child: ""`)
  console.log(`[Claude] PATH includes claude: ${(process.env.PATH ?? '').includes('.local/bin')}`)

  const send = (event: ChatStreamEvent) => {
    if (!webContents.isDestroyed()) {
      console.log(`[Claude] IPC send: ${event.type}`)
      webContents.send(IPC_CHANNELS.CHAT_STREAM, event)
    }
  }

  send({ type: 'stream:start', sessionId })

  let fullContent = ''
  let stderrContent = ''
  let costUsd: number | undefined
  let durationMs: number | undefined
  let model: string | undefined
  let buffer = ''

  proc.stdout?.on('data', (chunk: Buffer) => {
    console.log(`[Claude] stdout chunk (${chunk.length} bytes)`)
    buffer += chunk.toString()
    const lines = buffer.split('\n')
    // Keep incomplete last line in buffer
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      if (!line.trim()) continue

      try {
        const parsed = JSON.parse(line)
        console.log(`[Claude] parsed event: ${parsed.type}`, JSON.stringify(parsed).slice(0, 200))
        handleStreamLine(parsed, sessionId, send, (text) => {
          fullContent += text
        }, (c) => { costUsd = c }, (d) => { durationMs = d }, (m) => { model = m })
      } catch {
        console.warn(`[Claude] JSON parse failed:`, line.slice(0, 200))
      }
    }
  })

  proc.stderr?.on('data', (chunk: Buffer) => {
    const text = chunk.toString()
    stderrContent += text
    console.log(`[Claude] stderr:`, text.slice(0, 500))
  })

  proc.on('close', (code) => {
    console.log(`[Claude] process closed: code=${code}, contentLength=${fullContent.length}`)
    processes.delete(sessionId)

    // Process remaining buffer
    if (buffer.trim()) {
      try {
        const parsed = JSON.parse(buffer)
        handleStreamLine(parsed, sessionId, send, (text) => {
          fullContent += text
        }, (c) => { costUsd = c }, (d) => { durationMs = d }, (m) => { model = m })
      } catch {
        console.warn(`[Claude] JSON parse failed (buffer):`, buffer.slice(0, 200))
      }
    }

    if (code !== null && code !== 0 && code !== 143 && !fullContent) {
      const errorDetail = stderrContent.trim() || `exit code ${code}`
      send({ type: 'stream:error', sessionId, error: `Claude CLI failed: ${errorDetail}` })
      return
    }

    // Save assistant message to DB
    const assistantMessage = insertMessage(sessionId, 'assistant', fullContent, {
      costUsd,
      durationMs,
      model,
    })

    send({ type: 'stream:done', sessionId, message: assistantMessage })
  })

  proc.on('error', (err) => {
    processes.delete(sessionId)
    send({ type: 'stream:error', sessionId, error: err.message })
  })
}

function handleStreamLine(
  parsed: Record<string, unknown>,
  sessionId: string,
  send: (event: ChatStreamEvent) => void,
  appendContent: (text: string) => void,
  setCost: (cost: number) => void,
  setDuration: (duration: number) => void,
  setModel: (model: string) => void,
): void {
  const type = parsed.type as string | undefined

  if (type === 'assistant' && parsed.message) {
    const msg = parsed.message as Record<string, unknown>
    if (msg.model) setModel(msg.model as string)

    const content = msg.content as Array<Record<string, unknown>> | undefined
    if (Array.isArray(content)) {
      for (const block of content) {
        if (block.type === 'text') {
          const text = block.text as string
          appendContent(text)
          send({ type: 'stream:text', sessionId, text })
        } else if (block.type === 'tool_use') {
          send({ type: 'stream:tool_use', sessionId, toolName: block.name as string })
        }
      }
    }
  } else if (type === 'content_block_delta') {
    const delta = parsed.delta as Record<string, unknown> | undefined
    if (delta?.type === 'text_delta') {
      const text = delta.text as string
      appendContent(text)
      send({ type: 'stream:text', sessionId, text })
    } else if (delta?.type === 'thinking_delta') {
      send({ type: 'stream:thinking', sessionId, text: delta.thinking as string })
    }
  } else if (type === 'result') {
    if (parsed.cost_usd != null) setCost(parsed.cost_usd as number)
    if (parsed.duration_ms != null) setDuration(parsed.duration_ms as number)

    // Result may contain final text
    const resultContent = parsed.result as string | undefined
    if (resultContent && typeof resultContent === 'string') {
      appendContent(resultContent)
      send({ type: 'stream:text', sessionId, text: resultContent })
    }
  }
}

export function stopChat(sessionId: string): void {
  const proc = processes.get(sessionId)
  if (proc) {
    proc.kill('SIGTERM')
    processes.delete(sessionId)
  }
}

export function stopAll(): void {
  for (const [sessionId, proc] of processes) {
    proc.kill('SIGTERM')
    processes.delete(sessionId)
  }
}

export function claudeVersion(): Promise<string | null> {
  return new Promise((resolve) => {
    execFile('claude', ['--version'], (err, stdout) => {
      if (err) resolve(null)
      else resolve(stdout.trim())
    })
  })
}
