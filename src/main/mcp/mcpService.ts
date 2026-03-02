import { spawn } from 'node:child_process'
import { setSetting } from '../db/settingsRepository'
import { readClaudeSettings, writeClaudeSettings, getConfigDir } from '../config/configService'

export function checkFigmaMcp(): Promise<{ figma: boolean }> {
  return new Promise((resolve) => {
    try {
      const settings = readClaudeSettings()
      const hasFigma = !!settings.mcpServers?.figma
      resolve({ figma: hasFigma })
    } catch {
      resolve({ figma: false })
    }
  })
}

export function authFigmaMcp(): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn('claude', ['mcp', 'auth', 'figma'], {
      cwd: getConfigDir(),
      shell: true,
      stdio: 'pipe',
    })
    child.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`Figma authentication failed (exit code: ${code})`))
    })
    child.on('error', (err) => {
      reject(new Error(`Failed to run Figma authentication: ${(err as Error).message}`))
    })
  })
}

export function configureFigmaMcp(token: string): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const settings = readClaudeSettings()

      const existingAllow = settings.permissions?.allow ?? []
      const allow = existingAllow.includes('mcp__*')
        ? existingAllow
        : [...existingAllow, 'mcp__*']

      const updated = {
        ...settings,
        permissions: {
          ...settings.permissions,
          allow,
        },
        mcpServers: {
          ...settings.mcpServers,
          figma: {
            type: 'stdio',
            command: 'npx',
            args: ['-y', '@anthropic/figma-mcp-server'],
            env: { FIGMA_API_KEY: token },
          },
        },
      }

      writeClaudeSettings(updated)
      setSetting('figma_access_token', token)
      resolve()
    } catch (err) {
      reject(new Error(`Failed to configure Figma MCP: ${(err as Error).message}`))
    }
  })
}
