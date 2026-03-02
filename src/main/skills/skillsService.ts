import https from 'node:https'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { getClaudeDir, readClaudeSettings, writeClaudeSettings } from '../config/configService'
import { getSetting, setSetting } from '../db/settingsRepository'
import type { SkillsStatus } from '../../shared/ipc'

export type { SkillsStatus }

export interface GitHubRelease {
  tag_name: string
  tarball_url: string
}

const REPO_API_URL = 'https://api.github.com/repos/qurugi0347/figma-claude-mac/releases/latest'
const USER_AGENT = 'figma-claude-mac'

export function fetchLatestRelease(): Promise<GitHubRelease> {
  return new Promise((resolve, reject) => {
    https.get(REPO_API_URL, { headers: { 'User-Agent': USER_AGENT } }, (res) => {
      let data = ''
      res.on('data', (chunk: Buffer) => { data += chunk.toString() })
      res.on('end', () => {
        if (res.statusCode !== 200) {
          reject(new Error(`GitHub API error: ${res.statusCode} ${data}`))
          return
        }
        try {
          const json = JSON.parse(data) as GitHubRelease
          resolve(json)
        } catch {
          reject(new Error('Failed to parse GitHub API response'))
        }
      })
    }).on('error', (err) => {
      reject(new Error(`GitHub API request failed: ${err.message}`))
    })
  })
}

export async function checkSkillsUpdate(): Promise<SkillsStatus> {
  const currentVersion = getSetting('skills_version')

  try {
    const release = await fetchLatestRelease()
    return {
      currentVersion,
      latestVersion: release.tag_name,
      updateAvailable: currentVersion !== release.tag_name,
    }
  } catch {
    return {
      currentVersion,
      latestVersion: null,
      updateAvailable: false,
    }
  }
}

function downloadFile(url: string, dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const makeRequest = (requestUrl: string) => {
      https.get(requestUrl, { headers: { 'User-Agent': USER_AGENT } }, (res) => {
        if (res.statusCode === 302 || res.statusCode === 301) {
          makeRequest(res.headers.location!)
          return
        }
        if (res.statusCode !== 200) {
          reject(new Error(`Download failed: ${res.statusCode}`))
          return
        }
        const fileStream = fs.createWriteStream(dest)
        res.pipe(fileStream)
        fileStream.on('finish', () => { fileStream.close(); resolve() })
        fileStream.on('error', reject)
      }).on('error', reject)
    }
    makeRequest(url)
  })
}

function extractTarball(tarballPath: string, destDir: string): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile('tar', ['xzf', tarballPath, '-C', destDir], (error) => {
      if (error) {
        reject(new Error(`Failed to extract tarball: ${error.message}`))
        return
      }
      resolve()
    })
  })
}

function findClaudeDirInExtracted(extractedDir: string): string | null {
  const entries = fs.readdirSync(extractedDir)
  for (const entry of entries) {
    const candidatePath = path.join(extractedDir, entry, '.claude')
    if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isDirectory()) {
      return candidatePath
    }
  }
  return null
}

function clearClaudeDirExceptSettings(claudeDir: string): void {
  if (!fs.existsSync(claudeDir)) return

  const entries = fs.readdirSync(claudeDir)
  for (const entry of entries) {
    if (entry === 'settings.json') continue
    const entryPath = path.join(claudeDir, entry)
    fs.rmSync(entryPath, { recursive: true, force: true })
  }
}

export async function downloadAndInstallSkills(): Promise<void> {
  // Step 1: Backup settings.json
  const settingsBackup = readClaudeSettings()

  // Step 2: Fetch latest release
  const release = await fetchLatestRelease()

  // Step 3-4: Download tarball to temp directory
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'figma-claude-skills-'))
  const tarballPath = path.join(tmpDir, 'release.tar.gz')

  try {
    await downloadFile(release.tarball_url, tarballPath)

    // Step 5: Extract tarball
    await extractTarball(tarballPath, tmpDir)

    // Step 6: Find .claude/ directory in extracted content
    const srcClaudeDir = findClaudeDirInExtracted(tmpDir)
    if (!srcClaudeDir) {
      throw new Error('.claude/ directory not found in release tarball')
    }

    // Step 7: Clear existing .claude/ (except settings.json) and copy new content
    const destClaudeDir = getClaudeDir()
    clearClaudeDirExceptSettings(destClaudeDir)
    fs.cpSync(srcClaudeDir, destClaudeDir, {
      recursive: true,
      filter: (src) => path.basename(src) !== 'settings.json',
    })

    // Step 8: Restore settings.json
    writeClaudeSettings(settingsBackup)

    // Step 9: Cleanup temp directory
    fs.rmSync(tmpDir, { recursive: true, force: true })

    // Step 10: Save version to DB
    setSetting('skills_version', release.tag_name)
  } catch (error) {
    // Cleanup temp directory on failure
    fs.rmSync(tmpDir, { recursive: true, force: true })
    throw error
  }
}
