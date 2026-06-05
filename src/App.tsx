import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Sidebar from '@/components/Sidebar'
import Toast from '@/components/Toast'
import TicketOverview from '@/pages/TicketOverview'
import TicketDetail from '@/pages/TicketDetail'
import KnowledgePage from '@/pages/KnowledgePage'
import AgentPage from '@/pages/AgentPage'
import DashboardPage from '@/pages/DashboardPage'
import AlertPage from '@/pages/AlertPage'
import HistoryPage from '@/pages/HistoryPage'

export default function App() {
  return (
    <Router>
      <div className="flex h-screen bg-slate-50">
        <Sidebar />
        <main className="flex-1 ml-60 overflow-hidden">
          <Routes>
            <Route path="/" element={<TicketOverview />} />
            <Route path="/ticket/:id" element={<TicketDetail />} />
            <Route path="/knowledge" element={<KnowledgePage />} />
            <Route path="/agents" element={<AgentPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/alerts" element={<AlertPage />} />
            <Route path="/history" element={<HistoryPage />} />
          </Routes>
        </main>
        <Toast />
      </div>
    </Router>
  )
}
