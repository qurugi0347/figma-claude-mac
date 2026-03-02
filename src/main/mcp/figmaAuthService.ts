import crypto from 'node:crypto'
import http from 'node:http'
import https from 'node:https'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { shell } from 'electron'

// Types

interface FigmaOAuthEntry {
  serverName: string
  serverUrl: string
  accessToken: string
  expiresAt: number
  clientId: string
  clientSecret: string
  stepUpScope: string
  refreshToken?: string
  discoveryState: Record<string, unknown>
}

interface CredentialsJson {
  mcpOAuth?: Record<string, FigmaOAuthEntry>
}

interface ClientRegistrationResponse {
  clientId: string
  clientSecret: string
}

// Internal helpers

function getCredentialsPath(): string {
  return path.join(os.homedir(), '.claude', '.credentials.json')
}

function getAuthCachePath(): string {
  return path.join(os.homedir(), '.claude', 'mcp-needs-auth-cache.json')
}

function readCredentials(): Promise<CredentialsJson> {
  return fs.readFile(getCredentialsPath(), 'utf-8')
    .then((data) => JSON.parse(data) as CredentialsJson)
    .catch(() => ({}))
}

function writeCredentials(creds: CredentialsJson): Promise<void> {
  return fs.writeFile(getCredentialsPath(), JSON.stringify(creds, null, 2), { mode: 0o600 })
}

function findFigmaEntry(creds: CredentialsJson): { key: string; entry: FigmaOAuthEntry } | null {
  if (!creds.mcpOAuth) return null

  for (const [key, entry] of Object.entries(creds.mcpOAuth)) {
    if (entry.serverName === 'figma') {
      return { key, entry }
    }
  }

  return null
}

function httpsPost(hostname: string, reqPath: string, body: string, headers: Record<string, string>): Promise<{ statusCode: number; data: string }> {
  return new Promise((resolve, reject) => {
    const options: https.RequestOptions = {
      hostname,
      path: reqPath,
      method: 'POST',
      headers: {
        'Content-Type': headers['Content-Type'] ?? 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body),
        ...headers,
      },
    }

    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', (chunk: Buffer) => { data += chunk.toString() })
      res.on('end', () => {
        resolve({ statusCode: res.statusCode ?? 0, data })
      })
    })

    req.on('error', (err) => {
      reject(new Error(`HTTPS request failed: ${err.message}`))
    })

    req.write(body)
    req.end()
  })
}

function registerClient(redirectUri: string): Promise<ClientRegistrationResponse> {
  const body = JSON.stringify({
    client_name: 'Figma Claude Mac',
    redirect_uris: [redirectUri],
    grant_types: ['authorization_code'],
    response_types: ['code'],
    token_endpoint_auth_method: 'client_secret_post',
  })

  return httpsPost('api.figma.com', '/v1/oauth/mcp/register', body, {
    'Content-Type': 'application/json',
  })
    .then(({ statusCode, data }) => {
      if (statusCode !== 200 && statusCode !== 201) {
        throw new Error(`Client registration failed: ${statusCode} ${data}`)
      }

      const json = JSON.parse(data) as Record<string, string>
      return {
        clientId: json.client_id,
        clientSecret: json.client_secret,
      }
    })
}

function generatePkce(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = crypto.randomBytes(32).toString('base64url')
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url')
  return { codeVerifier, codeChallenge }
}

function removeAuthCache(): Promise<void> {
  return fs.readFile(getAuthCachePath(), 'utf-8')
    .then((data) => {
      const cache = JSON.parse(data) as Record<string, unknown>
      delete cache['figma']

      return fs.writeFile(getAuthCachePath(), JSON.stringify(cache, null, 2))
    })
    .catch(() => {
      // File doesn't exist or parse error - ignore
    })
}

function exchangeToken(
  code: string,
  redirectUri: string,
  codeVerifier: string,
  clientId: string,
  clientSecret: string,
): Promise<{ accessToken: string; refreshToken?: string; expiresIn: number }> {
  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    code_verifier: codeVerifier,
    client_id: clientId,
    client_secret: clientSecret,
  })

  return httpsPost('api.figma.com', '/v1/oauth/token', params.toString(), {
    'Content-Type': 'application/x-www-form-urlencoded',
  })
    .then(({ statusCode, data }) => {
      if (statusCode !== 200) {
        throw new Error(`Token exchange failed: ${statusCode} ${data}`)
      }

      const json = JSON.parse(data) as Record<string, unknown>
      return {
        accessToken: json.access_token as string,
        refreshToken: json.refresh_token as string | undefined,
        expiresIn: json.expires_in as number,
      }
    })
}

// Exported functions

export function getFigmaAccessToken(): Promise<string | null> {
  return readCredentials()
    .then((creds) => {
      const found = findFigmaEntry(creds)
      if (!found) return null

      const { entry } = found
      const hasToken = !!entry.accessToken
      const notExpired = entry.expiresAt > Date.now()

      return hasToken && notExpired ? entry.accessToken : null
    })
}

export function checkFigmaAuth(): Promise<{ authenticated: boolean }> {
  return readCredentials()
    .then((creds) => {
      const found = findFigmaEntry(creds)
      if (!found) return { authenticated: false }

      const { entry } = found
      const hasToken = !!entry.accessToken
      const notExpired = entry.expiresAt > Date.now()

      return { authenticated: hasToken && notExpired }
    })
}

export function authenticateFigma(): Promise<void> {
  const { codeVerifier, codeChallenge } = generatePkce()
  const state = crypto.randomBytes(32).toString('base64url')

  return readCredentials()
    .then((creds) => {
      const found = findFigmaEntry(creds)
      const existingClientId = found?.entry.clientId
      const existingClientSecret = found?.entry.clientSecret

      // Start callback server first to get the port
      return startCallbackServer(state)
        .then(({ port, waitForCode, close }) => {
          const redirectUri = `http://localhost:${port}/callback`

          // Register client if needed, then open browser
          const clientPromise = existingClientId && existingClientSecret
            ? Promise.resolve({ clientId: existingClientId, clientSecret: existingClientSecret })
            : registerClient(redirectUri)
              .then(({ clientId, clientSecret }) => {
                // Save client registration to credentials
                if (!creds.mcpOAuth) creds.mcpOAuth = {}
                const entryKey = found?.key ?? `https://mcp.figma.com/mcp`
                const existingEntry = creds.mcpOAuth[entryKey] ?? {
                  serverName: 'figma',
                  serverUrl: 'https://mcp.figma.com/mcp',
                  accessToken: '',
                  expiresAt: 0,
                  stepUpScope: 'mcp:connect',
                  discoveryState: {},
                } as FigmaOAuthEntry

                creds.mcpOAuth[entryKey] = {
                  ...existingEntry,
                  clientId,
                  clientSecret,
                }

                return writeCredentials(creds)
                  .then(() => ({ clientId, clientSecret }))
              })

          return clientPromise
            .then(({ clientId, clientSecret }) => {
              const authUrl = buildAuthUrl(clientId, codeChallenge, redirectUri, state)

              shell.openExternal(authUrl)

              return waitForCode()
                .then((code) => exchangeToken(code, redirectUri, codeVerifier, clientId, clientSecret))
                .then((tokenResult) => {
                  // Save tokens to credentials
                  return readCredentials()
                    .then((latestCreds) => {
                      if (!latestCreds.mcpOAuth) latestCreds.mcpOAuth = {}
                      const entryKey = found?.key ?? `https://mcp.figma.com/mcp`
                      const existingEntry = latestCreds.mcpOAuth[entryKey] ?? {
                        serverName: 'figma',
                        serverUrl: 'https://mcp.figma.com/mcp',
                        stepUpScope: 'mcp:connect',
                        discoveryState: {},
                      } as FigmaOAuthEntry

                      latestCreds.mcpOAuth[entryKey] = {
                        ...existingEntry,
                        accessToken: tokenResult.accessToken,
                        refreshToken: tokenResult.refreshToken,
                        expiresAt: Date.now() + tokenResult.expiresIn * 1000,
                      }

                      return writeCredentials(latestCreds)
                    })
                })
                .then(() => removeAuthCache())
                .finally(() => { close() })
            })
        })
    })
}

// Internal: callback server

function buildAuthUrl(clientId: string, codeChallenge: string, redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    redirect_uri: redirectUri,
    state,
    scope: 'mcp:connect',
    resource: 'https://mcp.figma.com/mcp',
  })

  return `https://www.figma.com/oauth/mcp?${params.toString()}`
}

function startCallbackServer(expectedState: string): Promise<{
  port: number
  waitForCode: () => Promise<string>
  close: () => void
}> {
  return new Promise((resolve, reject) => {
    let codeResolve: (code: string) => void
    let codeReject: (err: Error) => void

    const codePromise = new Promise<string>((res, rej) => {
      codeResolve = res
      codeReject = rej
    })

    const server = http.createServer((req, res) => {
      const url = new URL(req.url ?? '', `http://localhost`)
      if (url.pathname !== '/callback') {
        res.writeHead(404)
        res.end()
        return
      }

      const code = url.searchParams.get('code')
      const state = url.searchParams.get('state')
      const error = url.searchParams.get('error')

      if (error || !code) {
        res.writeHead(200, { 'Content-Type': 'text/html' })
        res.end('<html><body><h1>Authentication failed.</h1></body></html>')
        codeReject(new Error(error ?? 'No authorization code received'))
        return
      }

      if (state !== expectedState) {
        res.writeHead(200, { 'Content-Type': 'text/html' })
        res.end('<html><body><h1>Authentication failed.</h1></body></html>')
        codeReject(new Error('State mismatch'))
        return
      }

      res.writeHead(200, { 'Content-Type': 'text/html' })
      res.end('<html><body><h1>Authentication successful! You can close this window.</h1></body></html>')
      codeResolve(code)
    })

    // 120 second timeout
    const timeout = setTimeout(() => {
      server.close()
      codeReject(new Error('Authentication timed out (120s)'))
    }, 120_000)

    server.listen(0, () => {
      const addr = server.address()
      if (!addr || typeof addr === 'string') {
        reject(new Error('Failed to start callback server'))
        return
      }

      resolve({
        port: addr.port,
        waitForCode: () => codePromise,
        close: () => {
          clearTimeout(timeout)
          server.close()
        },
      })
    })

    server.on('error', (err) => {
      reject(new Error(`Callback server error: ${err.message}`))
    })
  })
}
