import { execFile } from 'node:child_process'
import { setSetting } from '../db/settingsRepository'

export function checkFigmaMcp(): Promise<{ figma: boolean }> {
  return new Promise((resolve) => {
    execFile('claude', ['mcp', 'list'], (err, stdout) => {
      if (err) {
        resolve({ figma: false })
        return
      }
      const hasFigma = stdout.toLowerCase().includes('figma')
      resolve({ figma: hasFigma })
    })
  })
}

export function configureFigmaMcp(token: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const args = [
      'mcp', 'add',
      '--transport', 'stdio',
      '-e', `FIGMA_API_KEY=${token}`,
      'figma',
      '--',
      'npx', '-y', '@anthropic/figma-mcp-server',
    ]
    execFile('claude', args, (err) => {
      if (err) {
        reject(new Error(`Failed to configure Figma MCP: ${err.message}`))
      } else {
        setSetting('figma_access_token', token)
        resolve()
      }
    })
  })
}
