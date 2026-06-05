import { useNavigate, useLocation } from 'react-router-dom'
import { ListTodo, BookOpen, Users, BarChart3, Bell, Search, Ticket } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { path: '/', label: '工单总览', icon: ListTodo },
  { path: '/knowledge', label: '知识库', icon: BookOpen },
  { path: '/agents', label: '客服管理', icon: Users },
  { path: '/dashboard', label: '数据看板', icon: BarChart3 },
  { path: '/alerts', label: '预警中心', icon: Bell },
  { path: '/history', label: '历史查询', icon: Search },
]

export default function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/' || location.pathname.startsWith('/ticket/')
    return location.pathname.startsWith(path)
  }

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-slate-900 text-white flex flex-col z-50">
      <div className="flex items-center gap-3 px-5 py-6 border-b border-slate-700">
        <Ticket className="w-7 h-7 text-blue-400" />
        <span className="font-display text-xl font-bold tracking-wide">SmartTicket</span>
      </div>

      <nav className="flex-1 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.path)
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                'w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors duration-150',
                active
                  ? 'bg-slate-700/60 text-white border-l-[3px] border-blue-400'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white border-l-[3px] border-transparent'
              )}
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="border-t border-slate-700 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center text-sm font-medium">
            客
          </div>
          <div>
            <div className="text-sm font-medium">当前客服</div>
            <div className="text-xs text-slate-400">在线</div>
          </div>
        </div>
      </div>
    </aside>
  )
}
