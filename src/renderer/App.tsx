import { useState, useEffect } from 'react'
import type { AppView } from '../shared/types/session'
import { useSessions } from './hooks/useSessions'
import { Sidebar } from './components/Sidebar'
import { ChatArea } from './components/ChatArea'
import { SetupPage } from './components/SetupPage'
import { SettingsPage } from './components/SettingsPage'

const App = () => {
  const { sessions, activeSessionId, setActiveSessionId, createSession, deleteSession } = useSessions()
  const [view, setView] = useState<AppView>('chat')

  useEffect(() => {
    window.electronAPI.setupCheck().then(completed => {
      if (!completed) setView('setup')
    })
  }, [])

  const handleSetupComplete = async () => {
    await window.electronAPI.setupComplete()
    setView('chat')
  }

  const activeSession = sessions.find(s => s.id === activeSessionId)

  if (view === 'setup') {
    return <SetupPage onComplete={handleSetupComplete} />
  }

  if (view === 'settings') {
    return <SettingsPage onBack={() => setView('chat')} />
  }

  return (
    <div className="flex h-screen">
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelect={setActiveSessionId}
        onDelete={deleteSession}
        onCreate={createSession}
        onSettingsClick={() => setView('settings')}
      />
      <ChatArea activeSession={activeSession} />
    </div>
  )
}

export default App
