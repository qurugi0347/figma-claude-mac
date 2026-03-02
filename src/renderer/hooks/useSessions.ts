import { useState, useEffect, useCallback } from 'react'
import type { Session } from '../../shared/types/session'

interface UseSessionsReturn {
  sessions: Session[]
  activeSessionId: string | null
  setActiveSessionId: (id: string | null) => void
  createSession: (title: string, figmaFileKey: string) => void
  deleteSession: (id: string) => void
  isModalOpen: boolean
  openModal: () => void
  closeModal: () => void
}

export function useSessions(): UseSessionsReturn {
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const openModal = useCallback(() => setIsModalOpen(true), [])
  const closeModal = useCallback(() => setIsModalOpen(false), [])

  const loadSessions = useCallback(() => {
    window.electronAPI.listSessions()
      .then(setSessions)
      .catch(console.error)
  }, [])

  useEffect(() => {
    loadSessions()
  }, [loadSessions])

  const createSession = useCallback((title: string, figmaFileKey: string) => {
    window.electronAPI.createSession(title, figmaFileKey)
      .then((newSession) => {
        setSessions(prev => [newSession, ...prev])
        setActiveSessionId(newSession.id)
      })
      .catch(console.error)
  }, [])

  const deleteSession = useCallback((id: string) => {
    window.electronAPI.deleteSession(id)
      .then(() => {
        setSessions(prev => prev.filter(s => s.id !== id))
        if (activeSessionId === id) {
          setActiveSessionId(null)
        }
      })
      .catch(console.error)
  }, [activeSessionId])

  return {
    sessions,
    activeSessionId,
    setActiveSessionId,
    createSession,
    deleteSession,
    isModalOpen,
    openModal,
    closeModal,
  }
}
