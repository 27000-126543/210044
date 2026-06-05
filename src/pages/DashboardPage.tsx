import { useEffect, useState } from 'react'
import { FileDown, Calendar } from 'lucide-react'
import { useDashboardStore } from '@/stores/dashboardStore'
import StatCard from '@/components/StatCard'
import {
  LineChart, BarChart, PieChart, ResponsiveContainer,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, Line, Bar, Pie, Cell,
} from 'recharts'

const PIE_COLORS = ['#1E3A5F', '#2A5298', '#3B82F6', '#10B981', '#F59E0B', '#EF4444']

export default function DashboardPage() {
  const { stats, loading, fetchStats, exportPDF, exportExcel } = useDashboardStore()
  const today = new Date().toISOString().split('T')[0]
  const [startDate, setStartDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() - 30)
    return d.toISOString().split('T')[0]
  })
  const [endDate, setEndDate] = useState(today)
  const [showExport, setShowExport] = useState(false)

  useEffect(() => {
    fetchStats(startDate, endDate)
  }, [])

  const handleRefresh = () => fetchStats(startDate, endDate)

  return (
    <div className="h-full flex flex-col">
      <div className="bg-white shadow-sm px-6 py-4 flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm"
          />
          <span className="text-slate-400">至</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <button onClick={handleRefresh} className="px-4 py-2 rounded-md text-sm bg-[#1E3A5F] text-white hover:bg-[#2A5298] transition-colors">
          查询
        </button>
        <div className="ml-auto relative">
          <button
            onClick={() => setShowExport(!showExport)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <FileDown className="w-4 h-4" />
            导出
          </button>
          {showExport && (
            <div className="absolute right-0 top-full mt-1 bg-white rounded-md shadow-lg border border-slate-200 py-1 z-10 w-32">
              <button
                onClick={() => { exportPDF(startDate, endDate); setShowExport(false) }}
                className="w-full text-left px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
              >
                导出 PDF
              </button>
              <button
                onClick={() => { exportExcel(startDate, endDate); setShowExport(false) }}
                className="w-full text-left px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
              >
                导出 Excel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
        {loading || !stats ? (
          <div className="flex items-center justify-center h-64 text-slate-400">加载中...</div>
        ) : (
          <>
            <div className="grid grid-cols-4 gap-4 mb-6">
              <StatCard title="总工单量" value={stats.total_tickets} icon={Calendar} color="bg-[#1E3A5F]" />
              <StatCard title="开放工单" value={stats.open_tickets} icon={Calendar} color="bg-amber-500" />
              <StatCard title="平均满意度" value={stats.avg_satisfaction} icon={Calendar} color="bg-emerald-500" />
              <StatCard title="平均解决率" value={`${stats.avg_resolution_rate}%`} icon={Calendar} color="bg-blue-500" />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow-sm p-5">
                <h3 className="text-sm font-semibold text-slate-700 mb-4">渠道工单量趋势</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={stats.channel_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                    <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="email" name="邮件" stroke="#1E3A5F" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="form" name="表单" stroke="#2A5298" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="im" name="即时通讯" stroke="#3B82F6" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-5">
                <h3 className="text-sm font-semibold text-slate-700 mb-4">首次响应时长</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={stats.response_time}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                    <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" unit="分" />
                    <Tooltip />
                    <Bar dataKey="avg_minutes" name="平均响应(分)" fill="#2A5298" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-5">
                <h3 className="text-sm font-semibold text-slate-700 mb-4">问题解决率（按分类）</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={stats.resolution_by_category}
                      dataKey="count"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`}
                    >
                      {stats.resolution_by_category.map((_, index) => (
                        <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-5">
                <h3 className="text-sm font-semibold text-slate-700 mb-4">满意度趋势</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={stats.satisfaction_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                    <YAxis domain={[0, 5]} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" name="满意度" stroke="#10B981" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
