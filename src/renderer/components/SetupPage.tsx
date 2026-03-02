import React, { useState } from 'react'
import { useSetup } from '../hooks/useSetup'

interface SetupPageProps {
  onComplete: () => void
}

export function SetupPage({ onComplete }: SetupPageProps) {
  const { status, installClaude, configureMcp, installSkills } = useSetup()
  const [token, setToken] = useState('')
  const [installing, setInstalling] = useState(false)
  const [configuring, setConfiguring] = useState(false)
  const [downloadingSkills, setDownloadingSkills] = useState(false)

  const handleInstall = async () => {
    setInstalling(true)
    try { await installClaude() } finally { setInstalling(false) }
  }

  const handleConfigure = async () => {
    if (!token.trim()) return
    setConfiguring(true)
    try { await configureMcp(token.trim()) } finally { setConfiguring(false) }
  }

  const handleDownloadSkills = async () => {
    setDownloadingSkills(true)
    try { await installSkills() } finally { setDownloadingSkills(false) }
  }

  const canProceed = status.claudeInstalled && status.figmaMcpConfigured && status.skillsInstalled

  if (status.loading) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <p style={styles.loadingText}>Checking environment...</p>
        </div>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>Welcome to Figma Claude</h1>
        <p style={styles.subtitle}>Let's set up your environment</p>

        <div style={styles.step}>
          <div style={styles.stepHeader}>
            <span style={styles.stepNumber}>1</span>
            <span style={styles.stepTitle}>Claude CLI</span>
            {status.claudeInstalled && (
              <span style={styles.checkBadge}>
                ✓ {status.claudeVersion ?? 'Installed'}
              </span>
            )}
          </div>
          {!status.claudeInstalled && (
            <button
              style={{
                ...styles.button,
                ...(installing ? styles.buttonDisabled : {}),
              }}
              onClick={handleInstall}
              disabled={installing}
            >
              {installing ? 'Installing...' : 'Install Claude CLI'}
            </button>
          )}
        </div>

        <div style={styles.step}>
          <div style={styles.stepHeader}>
            <span style={styles.stepNumber}>2</span>
            <span style={styles.stepTitle}>Figma MCP</span>
            {status.figmaMcpConfigured && (
              <span style={styles.checkBadge}>✓ Configured</span>
            )}
          </div>
          {!status.figmaMcpConfigured && (
            <div style={styles.inputRow}>
              <input
                style={styles.input}
                type="password"
                placeholder="Figma Access Token"
                value={token}
                onChange={e => setToken(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleConfigure()}
              />
              <button
                style={{
                  ...styles.button,
                  ...(configuring || !token.trim() ? styles.buttonDisabled : {}),
                }}
                onClick={handleConfigure}
                disabled={configuring || !token.trim()}
              >
                {configuring ? 'Configuring...' : 'Configure'}
              </button>
            </div>
          )}
        </div>

        <div style={styles.step}>
          <div style={styles.stepHeader}>
            <span style={styles.stepNumber}>3</span>
            <span style={styles.stepTitle}>Claude Skills</span>
            {status.skillsInstalled && (
              <span style={styles.checkBadge}>✓ Installed</span>
            )}
          </div>
          <p style={styles.stepDescription}>
            Claude에게 프로젝트 규칙을 알려주는 Skills를 다운로드합니다.
          </p>
          {!status.skillsInstalled && (
            <button
              style={{
                ...styles.button,
                ...(downloadingSkills || !status.figmaMcpConfigured ? styles.buttonDisabled : {}),
              }}
              onClick={handleDownloadSkills}
              disabled={downloadingSkills || !status.figmaMcpConfigured}
            >
              {downloadingSkills ? 'Downloading...' : 'Download Skills'}
            </button>
          )}
        </div>

        <button
          style={{
            ...styles.primaryButton,
            ...(canProceed ? {} : styles.buttonDisabled),
          }}
          onClick={onComplete}
          disabled={!canProceed}
        >
          Get Started
        </button>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    backgroundColor: '#1e1e1e',
  },
  card: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 40,
    width: 420,
    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
  },
  title: {
    color: '#e0e0e0',
    fontSize: 22,
    fontWeight: 600,
    margin: 0,
    marginBottom: 6,
  },
  subtitle: {
    color: '#888',
    fontSize: 14,
    margin: 0,
    marginBottom: 32,
  },
  loadingText: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center' as const,
  },
  step: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#333',
    borderRadius: 8,
  },
  stepHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  stepNumber: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#555',
    color: '#ccc',
    fontSize: 12,
    fontWeight: 600,
    flexShrink: 0,
  },
  stepTitle: {
    color: '#e0e0e0',
    fontSize: 14,
    fontWeight: 500,
    flex: 1,
  },
  checkBadge: {
    color: '#4ade80',
    fontSize: 12,
    fontWeight: 500,
  },
  stepDescription: {
    color: '#888',
    fontSize: 12,
    margin: '4px 0 0 0',
  },
  inputRow: {
    display: 'flex',
    gap: 8,
    marginTop: 12,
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
  primaryButton: {
    width: '100%',
    padding: '12px 16px',
    backgroundColor: '#6366f1',
    border: 'none',
    borderRadius: 8,
    color: '#fff',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: 8,
  },
}
