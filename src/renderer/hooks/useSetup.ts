import { useState, useEffect, useCallback } from 'react'

interface SetupStatus {
  loading: boolean
  claudeInstalled: boolean
  claudeVersion: string | null
  figmaMcpConfigured: boolean
  figmaAuthenticated: boolean
  skillsInstalled: boolean
}

export function useSetup() {
  const [status, setStatus] = useState<SetupStatus>({
    loading: true,
    claudeInstalled: false,
    claudeVersion: null,
    figmaMcpConfigured: false,
    figmaAuthenticated: false,
    skillsInstalled: false,
  })

  const checkAll = useCallback(async () => {
    setStatus(prev => ({ ...prev, loading: true }))

    const [claudeOk, version, mcp, skills, authOk] = await Promise.all([
      window.electronAPI.claudeCheck(),
      window.electronAPI.claudeVersion(),
      window.electronAPI.mcpCheck(),
      window.electronAPI.skillsCheck(),
      window.electronAPI.mcpAuthCheck(),
    ])

    setStatus({
      loading: false,
      claudeInstalled: claudeOk,
      claudeVersion: version,
      figmaMcpConfigured: mcp.figma,
      figmaAuthenticated: authOk.authenticated,
      skillsInstalled: skills.currentVersion !== null,
    })
  }, [])

  useEffect(() => { checkAll() }, [checkAll])

  const installClaude = useCallback(async () => {
    await window.electronAPI.claudeInstall()
    await checkAll()
  }, [checkAll])

  const configureMcp = useCallback(async () => {
    await window.electronAPI.mcpConfigure()
    await checkAll()
  }, [checkAll])

  const installSkills = useCallback(async () => {
    await window.electronAPI.skillsUpdate()
    await checkAll()
  }, [checkAll])

  const authenticateFigma = useCallback(async () => {
    await window.electronAPI.mcpAuthenticate()
    await checkAll()
  }, [checkAll])

  return { status, installClaude, configureMcp, installSkills, authenticateFigma, refresh: checkAll }
}
