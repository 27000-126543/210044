import { useEffect, useState } from 'react'
import { Search, Download } from 'lucide-react'
import { useHistoryStore } from '@/stores/historyStore'
import type { HistoryFilters } from '@/stores/historyStore'
import PriorityBadge from '@/components/PriorityBadge'
import StatusBadge from '@/components/StatusBadge'

export default function HistoryPage() {
  const { tickets, logs, totalTickets, page, pageSize, loading, searchTickets, searchLogs, exportTickets } = useHistoryStore()
  const [tab, setTab] = useState<'tickets' | 'logs'>('tickets')
  const [filters, setFilters] = useState<HistoryFilters>({ channel: undefined, agent: undefined, startDate: undefined, endDate: undefined, status: undefined })
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (tab === 'tickets') searchTickets(filters)
    else searchLogs(filters)
  }, [])

  const handleSearch = () => {
    if (tab === 'tickets') searchTickets(filters, 1)
    else searchLogs(filters, 1)
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    if (selectedIds.size === tickets.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(tickets.map((t) => t.id)))
    }
  }

  const handleExport = () => {
    if (selectedIds.size > 0) exportTickets(Array.from(selectedIds))
  }

  const totalPages = Math.ceil(totalTickets / pageSize)

  return (
    <div className="h-full flex flex-col">
      <div className="bg-white shadow-sm px-6 py-4 flex items-center gap-4 flex-wrap">
        <div className="flex bg-slate-100 rounded-md p-0.5">
          <button
            onClick={() => setTab('tickets')}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'tickets' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}
          >
            工单查询
          </button>
          <button
            onClick={() => setTab('logs')}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'logs' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}
          >
            操作日志
          </button>
        </div>
        <select
          value={filters.channel || ''}
          onChange={(e) => setFilters({ ...filters, channel: e.target.value || undefined })}
          className="rounded-md border border-slate-200 px-3 py-2 text-sm bg-white"
        >
          <option value="">全部渠道</option>
          <option value="email">邮件</option>
          <option value="form">表单</option>
          <option value="im">即时通讯</option>
        </select>
        <input
          type="text"
          placeholder="客服名称"
          value={filters.agent || ''}
          onChange={(e) => setFilters({ ...filters, agent: e.target.value || undefined })}
          className="rounded-md border border-slate-200 px-3 py-2 text-sm w-32"
        />
        <input
          type="date"
          value={filters.startDate || ''}
          onChange={(e) => setFilters({ ...filters, startDate: e.target.value || undefined })}
          className="rounded-md border border-slate-200 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={filters.endDate || ''}
          onChange={(e) => setFilters({ ...filters, endDate: e.target.value || undefined })}
          className="rounded-md border border-slate-200 px-3 py-2 text-sm"
        />
        {tab === 'tickets' && (
          <select
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm bg-white"
          >
            <option value="">全部状态</option>
            <option value="pending">待分配</option>
            <option value="assigned">已分配</option>
            <option value="processing">处理中</option>
            <option value="waiting_confirm">待确认</option>
            <option value="closed">已关闭</option>
          </select>
        )}
        <button
          onClick={handleSearch}
          className="inline-flex items-center gap-2 bg-[#1E3A5F] hover:bg-[#2A5298] text-white px-4 py-2 rounded-md text-sm transition-colors"
        >
          <Search className="w-4 h-4" />
          查询
        </button>
      </div>

      <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-slate-400">加载中...</div>
        ) : tab === 'tickets' ? (
          <>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-slate-500">共 {totalTickets} 条记录</span>
              <button
                onClick={handleExport}
                disabled={selectedIds.size === 0}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
              >
                <Download className="w-3 h-3" />
                批量导出 ({selectedIds.size})
              </button>
            </div>
            <div className="bg-white rounded-lg shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 w-10">
                      <input type="checkbox" checked={selectedIds.size === tickets.length && tickets.length > 0} onChange={toggleAll} className="rounded" />
                    </th>
                    <th className="text-left px-4 py-3 font-medium text-slate-600">工单ID</th>
                    <th className="text-left px-4 py-3 font-medium text-slate-600">主题</th>
                    <th className="text-left px-4 py-3 font-medium text-slate-600">渠道</th>
                    <th className="text-left px-4 py-3 font-medium text-slate-600">优先级</th>
                    <th className="text-left px-4 py-3 font-medium text-slate-600">状态</th>
                    <th className="text-left px-4 py-3 font-medium text-slate-600">客服</th>
                    <th className="text-left px-4 py-3 font-medium text-slate-600">创建时间</th>
                    <th className="text-left px-4 py-3 font-medium text-slate-600">满意度</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tickets.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <input type="checkbox" checked={selectedIds.has(t.id)} onChange={() => toggleSelect(t.id)} className="rounded" />
                      </td>
                      <td className="px-4 py-3 text-slate-500">#{t.id}</td>
                      <td className="px-4 py-3 text-slate-800 font-medium truncate max-w-[200px]">{t.subject}</td>
                      <td className="px-4 py-3 text-slate-600">{t.channel}</td>
                      <td className="px-4 py-3"><PriorityBadge priority={t.priority as any} /></td>
                      <td className="px-4 py-3"><StatusBadge status={t.status as any} /></td>
                      <td className="px-4 py-3 text-slate-600">{t.agent_name || '-'}</td>
                      <td className="px-4 py-3 text-slate-500">{new Date(t.created_at).toLocaleDateString('zh-CN')}</td>
                      <td className="px-4 py-3 text-slate-600">{t.satisfaction !== null ? `${t.satisfaction}/5` : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {tickets.length === 0 && <div className="text-center py-12 text-slate-400 text-sm">暂无数据</div>}
            </div>
            {tab === 'tickets' && totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-4">
                <button
                  onClick={() => searchTickets(filters, page - 1)}
                  disabled={page <= 1}
                  className="px-3 py-1 rounded-md text-sm border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  上一页
                </button>
                <span className="text-sm text-slate-500">{page} / {totalPages}</span>
                <button
                  onClick={() => searchTickets(filters, page + 1)}
                  disabled={page >= totalPages}
                  className="px-3 py-1 rounded-md text-sm border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  下一页
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">客服</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">操作</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">目标</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">详情</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-800 font-medium">{log.agent_name}</td>
                    <td className="px-4 py-3 text-slate-600">{log.action}</td>
                    <td className="px-4 py-3 text-slate-600">{log.target}</td>
                    <td className="px-4 py-3 text-slate-500 truncate max-w-[200px]">{log.detail}</td>
                    <td className="px-4 py-3 text-slate-500">{new Date(log.timestamp).toLocaleString('zh-CN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {logs.length === 0 && <div className="text-center py-12 text-slate-400 text-sm">暂无日志</div>}
          </div>
        )}
      </div>
    </div>
  )
}
