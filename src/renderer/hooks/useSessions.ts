import { useState, useEffect, useCallback } from 'react'
import type { Session } from '../../shared/types/session'

interface UseSessionsReturn {
  sessions: Session[]
  activeSessionId: string | null
  setActiveSessionId: (id: string | null) => void
  createSession: () => void
  deleteSession: (id: string) => void
}

export function useSessions(): UseSessionsReturn {
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)

  const loadSessions = useCallback(() => {
    window.electronAPI.listSessions()
      .then(setSessions)
      .catch(console.error)
  }, [])

  useEffect(() => {
    loadSessions()
  }, [loadSessions])

  const createSession = useCallback(() => {
    const title = `Chat ${sessions.length + 1}`
    window.electronAPI.createSession(title)
      .then((newSession) => {
        setSessions(prev => [newSession, ...prev])
        setActiveSessionId(newSession.id)
      })
      .catch(console.error)
  }, [sessions.length])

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
  }
}
