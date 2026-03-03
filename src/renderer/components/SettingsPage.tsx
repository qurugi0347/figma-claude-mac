import React, { useEffect, useState } from 'react'
import type { SkillsStatus } from '../../shared/ipc'
import { useSetup } from '../hooks/useSetup'

interface SettingsPageProps {
  onBack: () => void
}

export function SettingsPage({ onBack }: SettingsPageProps) {
  const { status, installClaude, configureMcp, authenticateFigma, refresh } = useSetup()
  const [reinstalling, setReinstalling] = useState(false)
  const [reconfiguring, setReconfiguring] = useState(false)
  const [authenticating, setAuthenticating] = useState(false)
  const [skillsStatus, setSkillsStatus] = useState<SkillsStatus | null>(null)
  const [checking, setChecking] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleReinstall = async () => {
    setReinstalling(true)
    try { await installClaude() } finally { setReinstalling(false) }
  }

  const handleReconfigure = async () => {
    setReconfiguring(true)
    setError(null)
    try {
      await configureMcp()
    } catch (err) {
      setError(`MCP 설정 실패: ${err instanceof Error ? err.message : String(err)}`)
      await refresh()
    } finally {
      setReconfiguring(false)
    }
  }

  const handleAuthenticate = async () => {
    setAuthenticating(true)
    try { await authenticateFigma() } finally { setAuthenticating(false) }
  }

  const handleSkillsCheck = async () => {
    setChecking(true)
    try {
      const result = await window.electronAPI.skillsCheck()
      setSkillsStatus(result)
    } finally {
      setChecking(false)
    }
  }

  const handleSkillsUpdate = async () => {
    setUpdating(true)
    try {
      await window.electronAPI.skillsUpdate()
      await handleSkillsCheck()
    } finally {
      setUpdating(false)
    }
  }

  useEffect(() => {
    handleSkillsCheck()
  }, [])

  return (
    <div style={styles.container}>
      <div style={styles.content}>
        <button style={styles.backButton} onClick={onBack}>
          ← Settings
        </button>

        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <h2 style={styles.cardTitle}>Claude CLI</h2>
            {status.claudeInstalled ? (
              <span style={styles.statusOk}>
                ✓ {status.claudeVersion ?? 'Installed'}
              </span>
            ) : (
              <span style={styles.statusError}>Not installed</span>
            )}
          </div>
          <button
            style={{
              ...styles.button,
              ...(reinstalling ? styles.buttonDisabled : {}),
            }}
            onClick={handleReinstall}
            disabled={reinstalling}
          >
            {reinstalling ? 'Reinstalling...' : 'Reinstall'}
          </button>
        </div>

        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <h2 style={styles.cardTitle}>Figma MCP</h2>
            <div style={styles.statusColumn}>
              {status.figmaMcpConfigured ? (
                <span style={styles.statusOk}>✓ Configured</span>
              ) : (
                <span style={styles.statusError}>✗ Not configured</span>
              )}
              {status.figmaMcpConfigured && (
                status.figmaAuthenticated ? (
                  <span style={styles.statusOk}>✓ Authenticated</span>
                ) : (
                  <span style={styles.statusMuted}>✗ Not authenticated</span>
                )
              )}
            </div>
          </div>

          <div style={styles.inputRow}>
            <button
              style={{
                ...styles.button,
                ...(reconfiguring ? styles.buttonDisabled : {}),
              }}
              onClick={handleReconfigure}
              disabled={reconfiguring}
            >
              {reconfiguring ? 'Configuring...' : 'Reconfigure'}
            </button>

            {!status.figmaAuthenticated && (
              <button
                style={{
                  ...styles.button,
                  backgroundColor: '#6366f1',
                  ...(authenticating ? styles.buttonDisabled : {}),
                }}
                onClick={handleAuthenticate}
                disabled={authenticating}
              >
                {authenticating ? 'Authenticating...' : 'Authenticate'}
              </button>
            )}
          </div>
          {error && (
            <div style={styles.errorBox}>{error}</div>
          )}
        </div>

        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <h2 style={styles.cardTitle}>Claude Skills</h2>
            {skillsStatus?.currentVersion ? (
              <span style={styles.statusOk}>
                v{skillsStatus.currentVersion}
              </span>
            ) : (
              <span style={styles.statusError}>미설치</span>
            )}
          </div>

          <div style={styles.inputRow}>
            <button
              style={{
                ...styles.button,
                ...(checking ? styles.buttonDisabled : {}),
              }}
              onClick={handleSkillsCheck}
              disabled={checking}
            >
              {checking ? 'Checking...' : 'Check for Update'}
            </button>

            {skillsStatus?.updateAvailable && (
              <button
                style={{
                  ...styles.button,
                  backgroundColor: '#6366f1',
                  ...(updating ? styles.buttonDisabled : {}),
                }}
                onClick={handleSkillsUpdate}
                disabled={updating}
              >
                {updating
                  ? 'Updating...'
                  : `Update to v${skillsStatus.latestVersion}`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    height: '100vh',
    backgroundColor: '#1e1e1e',
    overflowY: 'auto',
  },
  content: {
    width: 480,
    padding: '40px 20px',
  },
  backButton: {
    background: 'none',
    border: 'none',
    color: '#6366f1',
    fontSize: 14,
    fontWeight: 500,
    cursor: 'pointer',
    padding: '4px 0',
    marginBottom: 24,
  },
  card: {
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    padding: 20,
    marginBottom: 16,
    boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cardTitle: {
    color: '#e0e0e0',
    fontSize: 15,
    fontWeight: 600,
    margin: 0,
  },
  statusColumn: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'flex-end',
    gap: 2,
  },
  statusOk: {
    color: '#4ade80',
    fontSize: 12,
    fontWeight: 500,
  },
  statusError: {
    color: '#f87171',
    fontSize: 12,
    fontWeight: 500,
  },
  statusMuted: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: 500,
  },
  inputRow: {
    display: 'flex',
    gap: 8,
  },
  input: {
    flex: 1,
    padding: '8px 12px',
    backgroundColor: '#444',
    border: '1px solid #555',
    borderRadius: 6,
    color: '#e0e0e0',
    fontSize: 13,
    outline: 'none',
  },
  button: {
    padding: '8px 16px',
    backgroundColor: '#555',
    border: 'none',
    borderRadius: 6,
    color: '#e0e0e0',
    fontSize: 13,
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
  },
  buttonDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
  errorBox: {
    marginTop: 10,
    padding: '8px 12px',
    backgroundColor: 'rgba(248, 113, 113, 0.15)',
    border: '1px solid rgba(248, 113, 113, 0.3)',
    borderRadius: 6,
    color: '#f87171',
    fontSize: 12,
    lineHeight: '1.4',
  },
}
