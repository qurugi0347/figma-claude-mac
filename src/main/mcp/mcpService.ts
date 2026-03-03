import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { getConfigDir } from '../config/configService'

export function checkFigmaMcp(): Promise<{ figma: boolean }> {
  return new Promise((resolve) => {
    const args = ['mcp', 'list', '-s', 'user']
    console.log(`[MCP] check: claude ${args.join(' ')}`)
    execFile('claude', args, { cwd: getConfigDir() }, (error, stdout, stderr) => {
      if (error) {
        console.error(`[MCP] check failed:`, error.message)
        if (stderr) console.error(`[MCP] check stderr:`, stderr)
        resolve({ figma: false })
        return
      }
      const configured = stdout.includes('figma')
      console.log(`[MCP] check result: figma=${configured}`)
      resolve({ figma: configured })
    })
  })
}

function removeFigmaMcp(): Promise<void> {
  return new Promise((resolve) => {
    const userArgs = ['mcp', 'remove', 'figma', '-s', 'user']
    console.log(`[MCP] remove (user): claude ${userArgs.join(' ')}`)
    execFile('claude', userArgs, { cwd: getConfigDir() }, (error, _stdout, stderr) => {
      if (error) {
        console.warn(`[MCP] remove (user) failed:`, error.message)
        if (stderr) console.warn(`[MCP] remove (user) stderr:`, stderr)
      } else {
        console.log(`[MCP] remove (user) success`)
      }
      const projectArgs = ['mcp', 'remove', 'figma', '-s', 'project']
      console.log(`[MCP] remove (project): claude ${projectArgs.join(' ')}`)
      execFile('claude', projectArgs, { cwd: getConfigDir() }, (error2, _stdout2, stderr2) => {
        if (error2) {
          console.warn(`[MCP] remove (project) failed:`, error2.message)
          if (stderr2) console.warn(`[MCP] remove (project) stderr:`, stderr2)
        } else {
          console.log(`[MCP] remove (project) success`)
        }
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
  // Always remove first (ignore errors if not exists)
  await removeFigmaMcp()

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

    console.log(`[MCP] configure: claude ${args.join(' ')}`)
    execFile('claude', args, { cwd: getConfigDir() }, (error, stdout, stderr) => {
      if (error) {
        console.error(`[MCP] configure failed:`, error.message)
        if (stderr) console.error(`[MCP] configure stderr:`, stderr)
        if (stdout) console.error(`[MCP] configure stdout:`, stdout)
        reject(new Error(`Failed to configure Figma MCP: ${error.message}`))
        return
      }

      console.log(`[MCP] configure success`)
      cleanFigmaAuthCache()
        .then(() => resolve())
        .catch(() => resolve())
    })
  })
}
