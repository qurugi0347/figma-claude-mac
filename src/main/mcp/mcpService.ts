import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { getConfigDir, readMcpJson, readClaudeUserConfig } from '../config/configService'

export function checkFigmaMcp(): Promise<{ figma: boolean }> {
  return new Promise((resolve) => {
    try {
      // Check project scope (.figma-claude-mac/.mcp.json)
      const mcpJson = readMcpJson()
      if (mcpJson.mcpServers?.figma) {
        resolve({ figma: true })
        return
      }
      // Check user scope (~/.claude.json)
      const userConfig = readClaudeUserConfig() as { mcpServers?: Record<string, unknown> }
      if (userConfig.mcpServers?.figma) {
        resolve({ figma: true })
        return
      }
      resolve({ figma: false })
    } catch {
      resolve({ figma: false })
    }
  })
}

function removeFigmaMcp(): Promise<void> {
  return new Promise((resolve) => {
    // Remove from user scope
    execFile('claude', [
      'mcp', 'remove', 'figma', '-s', 'user'
    ], { cwd: getConfigDir(), shell: true }, () => {
      // Also remove from project scope (backward compatibility)
      execFile('claude', [
        'mcp', 'remove', 'figma', '-s', 'project'
      ], { cwd: getConfigDir(), shell: true }, () => {
        resolve()
      })
    })
  })
}

function cleanFigmaAuthCache(): Promise<void> {
  const cachePath = path.join(os.homedir(), '.claude', 'mcp-needs-auth-cache.json')
  return fs.readFile(cachePath, 'utf-8')
    .then((data) => {
      const cache = JSON.parse(data) as Record<string, unknown>
      delete cache['figma']
      return fs.writeFile(cachePath, JSON.stringify(cache, null, 2))
    })
    .catch(() => {
      // File doesn't exist or parse error - ignore
    })
}

export async function configureFigmaMcp(accessToken?: string | null): Promise<void> {
  const { figma } = await checkFigmaMcp()
  if (figma) {
    await removeFigmaMcp()
  }

  return new Promise((resolve, reject) => {
    const args = [
      'mcp', 'add',
      '--transport', 'http',
      'figma', 'https://mcp.figma.com/mcp',
      '-s', 'user',
    ]

    if (accessToken) {
      args.push('--header', `Authorization: Bearer ${accessToken}`)
    }

    execFile('claude', args, { cwd: getConfigDir(), shell: true }, (error) => {
      if (error) {
        reject(new Error(`Failed to configure Figma MCP: ${error.message}`))
        return
      }

      cleanFigmaAuthCache()
        .then(() => resolve())
        .catch(() => resolve())
    })
  })
}
