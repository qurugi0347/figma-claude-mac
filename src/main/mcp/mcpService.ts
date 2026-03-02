import { setSetting } from '../db/settingsRepository'
import { readClaudeSettings, writeClaudeSettings } from '../config/configService'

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
