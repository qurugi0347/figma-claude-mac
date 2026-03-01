import { useSessions } from './hooks/useSessions'
import { Sidebar } from './components/Sidebar'
import { ChatArea } from './components/ChatArea'

const App = () => {
  const { sessions, activeSessionId, setActiveSessionId, createSession, deleteSession } = useSessions()

  const activeSession = sessions.find(s => s.id === activeSessionId)

  return (
    <div className="flex h-screen">
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelect={setActiveSessionId}
        onDelete={deleteSession}
        onCreate={createSession}
      />
      <ChatArea activeSession={activeSession} />
    </div>
  )
}

export default App
