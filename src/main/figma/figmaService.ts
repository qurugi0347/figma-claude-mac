import https from 'node:https'
import { getSetting } from '../db/settingsRepository'

interface FigmaFileResponse {
  name: string
}

export function fetchFigmaFileInfo(fileKey: string): Promise<{ name: string; fileKey: string }> {
  const token = getSetting('figma_access_token')
  if (!token) {
    return Promise.reject(new Error('Figma access token not configured'))
  }

  return new Promise((resolve, reject) => {
    const options: https.RequestOptions = {
      hostname: 'api.figma.com',
      path: `/v1/files/${encodeURIComponent(fileKey)}?depth=0`,
      method: 'GET',
      headers: {
        'X-FIGMA-TOKEN': token,
      },
    }

    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', (chunk: Buffer) => { data += chunk.toString() })
      res.on('end', () => {
        if (res.statusCode !== 200) {
          reject(new Error(`Figma API error: ${res.statusCode} ${data}`))
          return
        }
        try {
          const json = JSON.parse(data) as FigmaFileResponse
          resolve({ name: json.name, fileKey })
        } catch {
          reject(new Error('Failed to parse Figma API response'))
        }
      })
    })

    req.on('error', (err) => {
      reject(new Error(`Figma API request failed: ${err.message}`))
    })

    req.end()
  })
}
