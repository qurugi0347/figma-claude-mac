import { execFile } from 'node:child_process'
import { getConfigDir } from '../config/configService'
import { readMcpJson } from '../config/configService'

export function checkFigmaMcp(): Promise<{ figma: boolean }> {
  return new Promise((resolve) => {
    try {
      const mcpJson = readMcpJson()
      const hasFigma = !!mcpJson.mcpServers?.figma
      resolve({ figma: hasFigma })
    } catch {
      resolve({ figma: false })
    }
  })
}

export function configureFigmaMcp(): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile('claude', [
      'mcp', 'add',
      '--transport', 'http',
      'figma', 'https://mcp.figma.com/mcp',
      '-s', 'project'
    ], { cwd: getConfigDir(), shell: true }, (error) => {
      if (error) {
        reject(new Error(`Failed to configure Figma MCP: ${error.message}`))
        return
      }
      resolve()
    })
  })
}
