import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'

export interface McpServerConfig {
  type: string
  command: string
  args: string[]
  env?: Record<string, string>
}

export interface ClaudeSettings {
  permissions?: {
    allow?: string[]
  }
  mcpServers?: Record<string, McpServerConfig>
}

export function getConfigDir(): string {
  return path.join(os.homedir(), '.figma-claude-mac')
}

export function getClaudeDir(): string {
  return path.join(getConfigDir(), '.claude')
}

export function getClaudeSettingsPath(): string {
  return path.join(getClaudeDir(), 'settings.json')
}

export function ensureConfigDir(): void {
  fs.mkdirSync(getClaudeDir(), { recursive: true })
}

export function readClaudeSettings(): ClaudeSettings {
  const settingsPath = getClaudeSettingsPath()
  try {
    const data = fs.readFileSync(settingsPath, 'utf-8')
    return JSON.parse(data) as ClaudeSettings
  } catch {
    return {}
  }
}

export function writeClaudeSettings(settings: ClaudeSettings): void {
  ensureConfigDir()
  fs.writeFileSync(getClaudeSettingsPath(), JSON.stringify(settings, null, 2))
}

export function getMcpJsonPath(): string {
  return path.join(getConfigDir(), '.mcp.json')
}

export interface McpJson {
  mcpServers?: Record<string, { type: string; url?: string; command?: string; args?: string[]; env?: Record<string, string> }>
}

export function readMcpJson(): McpJson {
  const filePath = getMcpJsonPath()
  try {
    const content = fs.readFileSync(filePath, 'utf-8')
    return JSON.parse(content) as McpJson
  } catch {
    return {}
  }
}

export function readClaudeUserConfig(): Record<string, unknown> {
  const filePath = path.join(os.homedir(), '.claude.json')
  try {
    const content = fs.readFileSync(filePath, 'utf-8')
    return JSON.parse(content) as Record<string, unknown>
  } catch {
    return {}
  }
}
