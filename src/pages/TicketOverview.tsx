import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { useTicketStore } from '@/stores/ticketStore'
import TicketCard from '@/components/TicketCard'
import type { TicketFilters, TicketChannel, TicketPriority, TicketStatus, Ticket } from '@/stores/ticketStore'

const columns: { status: TicketStatus | 'closed'; label: string }[] = [
  { status: 'pending', label: '待分配' },
  { status: 'assigned', label: '已分配' },
  { status: 'processing', label: '处理中' },
  { status: 'closed', label: '待确认/已关闭' },
]

export default function TicketOverview() {
  const navigate = useNavigate()
  const { tickets, filters, loading, fetchTickets, createTicket, setFilters } = useTicketStore()
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({
    channel: 'email' as TicketChannel,
    subject: '',
    content: '',
    customer_name: '',
    customer_email: '',
    order_no: '',
  })

  useEffect(() => {
    fetchTickets(filters)
  }, [filters])

  const getTicketsByStatus = (status: string): Ticket[] => {
    if (status === 'closed') {
      return tickets.filter((t) => t.status === 'waiting_confirm' || t.status === 'closed')
    }
    return tickets.filter((t) => t.status === status)
  }

  const handleCreate = async () => {
    await createTicket(form)
    setShowModal(false)
    setForm({ channel: 'email', subject: '', content: '', customer_name: '', customer_email: '', order_no: '' })
    fetchTickets(filters)
  }

  return (
    <div className="h-full flex flex-col">
      <div className="bg-white shadow-sm px-6 py-4 flex items-center gap-4 flex-wrap">
        <select
          value={filters.channel || ''}
          onChange={(e) => setFilters({ ...filters, channel: (e.target.value || undefined) as TicketChannel | undefined })}
          className="rounded-md border border-slate-200 px-3 py-2 text-sm bg-white"
        >
          <option value="">全部渠道</option>
          <option value="email">邮件</option>
          <option value="form">表单</option>
          <option value="im">即时通讯</option>
        </select>
        <select
          value={filters.priority || ''}
          onChange={(e) => setFilters({ ...filters, priority: (e.target.value || undefined) as TicketPriority | undefined })}
          className="rounded-md border border-slate-200 px-3 py-2 text-sm bg-white"
        >
          <option value="">全部优先级</option>
          <option value="urgent">紧急</option>
          <option value="normal">普通</option>
          <option value="inquiry">咨询</option>
        </select>
        <select
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as TicketStatus | undefined })}
          className="rounded-md border border-slate-200 px-3 py-2 text-sm bg-white"
        >
          <option value="">全部状态</option>
          <option value="pending">待分配</option>
          <option value="assigned">已分配</option>
          <option value="processing">处理中</option>
          <option value="waiting_confirm">待确认</option>
          <option value="closed">已关闭</option>
        </select>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="搜索工单..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
            className="w-full pl-9 pr-3 py-2 rounded-md border border-slate-200 text-sm"
          />
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="ml-auto inline-flex items-center gap-2 bg-[#1E3A5F] hover:bg-[#2A5298] text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          新建工单
        </button>
      </div>

      <div className="flex-1 p-6 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-full text-slate-400">加载中...</div>
        ) : (
          <div className="grid grid-cols-4 gap-4 h-full">
            {columns.map((col) => (
              <div key={col.status} className="flex flex-col min-h-0">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-slate-700">{col.label}</h3>
                  <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                    {getTicketsByStatus(col.status).length}
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                  {getTicketsByStatus(col.status).map((ticket) => (
                    <TicketCard
                      key={ticket.id}
                      ticket={ticket}
                      onClick={(id) => navigate(`/ticket/${id}`)}
                    />
                  ))}
                  {getTicketsByStatus(col.status).length === 0 && (
                    <div className="text-xs text-slate-400 text-center py-8">暂无工单</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">新建工单</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-slate-600 mb-1">渠道</label>
                <select
                  value={form.channel}
                  onChange={(e) => setForm({ ...form, channel: e.target.value as TicketChannel })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="email">邮件</option>
                  <option value="form">表单</option>
                  <option value="im">即时通讯</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">主题</label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                  placeholder="工单主题"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">内容</label>
                <textarea
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm h-24 resize-none"
                  placeholder="工单详情"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-slate-600 mb-1">客户姓名</label>
                  <input
                    type="text"
                    value={form.customer_name}
                    onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-600 mb-1">客户邮箱</label>
                  <input
                    type="email"
                    value={form.customer_email}
                    onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">订单号</label>
                <input
                  type="text"
                  value={form.order_no}
                  onChange={(e) => setForm({ ...form, order_no: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-5">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-md text-sm text-slate-600 hover:bg-slate-100 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleCreate}
                className="px-4 py-2 rounded-md text-sm bg-[#1E3A5F] text-white hover:bg-[#2A5298] transition-colors"
              >
                提交
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
