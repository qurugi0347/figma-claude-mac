import { useState, useEffect, useCallback } from 'react'

interface SetupStatus {
  loading: boolean
  claudeInstalled: boolean
  claudeVersion: string | null
  figmaMcpConfigured: boolean
  skillsInstalled: boolean
}

export function useSetup() {
  const [status, setStatus] = useState<SetupStatus>({
    loading: true,
    claudeInstalled: false,
    claudeVersion: null,
    figmaMcpConfigured: false,
    skillsInstalled: false,
  })

  const checkAll = useCallback(async () => {
    setStatus(prev => ({ ...prev, loading: true }))

    const [claudeOk, version, mcp, skills] = await Promise.all([
      window.electronAPI.claudeCheck(),
      window.electronAPI.claudeVersion(),
      window.electronAPI.mcpCheck(),
      window.electronAPI.skillsCheck(),
    ])

    setStatus({
      loading: false,
      claudeInstalled: claudeOk,
      claudeVersion: version,
      figmaMcpConfigured: mcp.figma,
      skillsInstalled: skills.currentVersion !== null,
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

  const authMcp = useCallback(async () => {
    await window.electronAPI.mcpAuth()
    await checkAll()
  }, [checkAll])

  const installSkills = useCallback(async () => {
    await window.electronAPI.skillsUpdate()
    await checkAll()
  }, [checkAll])

  return { status, installClaude, configureMcp, authMcp, installSkills, refresh: checkAll }
}
