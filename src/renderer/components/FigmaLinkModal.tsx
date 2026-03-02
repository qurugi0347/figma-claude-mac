import { useState, useCallback } from 'react'

interface FigmaLinkModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (title: string, figmaFileKey: string) => void
  onNavigateToSettings?: () => void
}

interface ParsedFigmaUrl {
  fileKey: string
  fallbackName: string
}

function parseFigmaUrl(url: string): ParsedFigmaUrl | null {
  // Branch URL: figma.com/design/{fileKey}/branch/{branchKey}/{fileName}
  const branchMatch = url.match(
    /figma\.com\/design\/[^/]+\/branch\/([^/]+)\/([^?/]+)/
  )
  if (branchMatch) {
    const fallbackName = decodeURIComponent(branchMatch[2]).replace(/-/g, ' ')
    return { fileKey: branchMatch[1], fallbackName }
  }

  // Standard URL: figma.com/design/{fileKey}/{fileName}?...
  const standardMatch = url.match(
    /figma\.com\/design\/([^/]+)\/([^?/]+)/
  )
  if (standardMatch) {
    const fallbackName = decodeURIComponent(standardMatch[2]).replace(/-/g, ' ')
    return { fileKey: standardMatch[1], fallbackName }
  }

  return null
}

export function FigmaLinkModal({ isOpen, onClose, onConfirm, onNavigateToSettings }: FigmaLinkModalProps) {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const parsed = url.trim() ? parseFigmaUrl(url.trim()) : null
  const isValidUrl = url.trim() !== '' && parsed !== null
  const showError = url.trim() !== '' && parsed === null

  const resetState = useCallback(() => {
    setUrl('')
    setLoading(false)
    setError('')
  }, [])

  const handleClose = useCallback(() => {
    resetState()
    onClose()
  }, [resetState, onClose])

  const handleCreate = useCallback(async () => {
    if (!parsed) return

    setLoading(true)
    setError('')

    try {
      const info = await window.electronAPI.figmaFetchFileInfo(parsed.fileKey)
      onConfirm(info.name, parsed.fileKey)
      resetState()
    } catch (err) {
      const message = (err as Error).message ?? ''
      if (message.includes('access token')) {
        setError('Figma 인증이 필요합니다. Settings에서 인증해주세요.')
        setLoading(false)
        setTimeout(() => {
          onNavigateToSettings?.()
          handleClose()
        }, 2000)
        return
      }
      onConfirm(parsed.fallbackName, parsed.fileKey)
      resetState()
    }
  }, [parsed, onConfirm, resetState, onNavigateToSettings, handleClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={handleClose}
    >
      <div
        className="bg-[#2a2a2a] rounded-xl p-6 w-[480px] max-w-[90vw]"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-white text-lg font-semibold mb-4">
          Link Figma File
        </h2>

        <input
          className="w-full bg-[#1e1e1e] text-white border border-[#444] rounded-lg px-4 py-3 focus:border-blue-500 focus:outline-none"
          type="text"
          placeholder="Paste Figma URL..."
          value={url}
          onChange={e => {
            setUrl(e.target.value)
            setError('')
          }}
          autoFocus
        />

        {isValidUrl && (
          <p className="text-sm text-gray-400 mt-2">
            File key: {parsed.fileKey}
          </p>
        )}

        {showError && (
          <p className="text-sm text-red-400 mt-2">
            Invalid Figma URL
          </p>
        )}

        {error && (
          <p className="text-sm text-red-400 mt-2">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 mt-6">
          <button
            className="px-4 py-2 text-gray-400 hover:text-white"
            onClick={handleClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            onClick={handleCreate}
            disabled={!isValidUrl || loading}
          >
            {loading ? 'Creating...' : 'Create Session'}
          </button>
        </div>
      </div>
    </div>
  )
}
