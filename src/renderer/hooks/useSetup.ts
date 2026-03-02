import { useState, useEffect, useCallback } from 'react'

interface SetupStatus {
  loading: boolean
  claudeInstalled: boolean
  claudeVersion: string | null
  figmaMcpConfigured: boolean
}

export function useSetup() {
  const [status, setStatus] = useState<SetupStatus>({
    loading: true,
    claudeInstalled: false,
    claudeVersion: null,
    figmaMcpConfigured: false,
  })

  const checkAll = useCallback(async () => {
    setStatus(prev => ({ ...prev, loading: true }))

    const [claudeOk, version, mcp] = await Promise.all([
      window.electronAPI.claudeCheck(),
      window.electronAPI.claudeVersion(),
      window.electronAPI.mcpCheck(),
    ])

    setStatus({
      loading: false,
      claudeInstalled: claudeOk,
      claudeVersion: version,
      figmaMcpConfigured: mcp.figma,
    })
  }, [])

  useEffect(() => { checkAll() }, [checkAll])

  const installClaude = useCallback(async () => {
    await window.electronAPI.claudeInstall()
    await checkAll()
  }, [checkAll])

  const configureMcp = useCallback(async (token: string) => {
    await window.electronAPI.mcpConfigure(token)
    await checkAll()
  }, [checkAll])

  return { status, installClaude, configureMcp, refresh: checkAll }
}
