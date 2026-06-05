import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle, Eye } from 'lucide-react'
import { useAlertStore } from '@/stores/alertStore'
import type { AlertStatus } from '@/stores/alertStore'

export default function AlertPage() {
  const { alerts, loading, fetchAlerts, acknowledgeAlert, fetchAnalysis } = useAlertStore()
  const [tab, setTab] = useState<'active' | 'history'>('active')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    fetchAlerts(tab === 'active' ? 'active' : undefined)
  }, [tab])

  const statusConfig: Record<string, { label: string; className: string }> = {
    active: { label: '活跃', className: 'bg-red-100 text-red-700' },
    acknowledged: { label: '已确认', className: 'bg-amber-100 text-amber-700' },
    resolved: { label: '已解决', className: 'bg-emerald-100 text-emerald-700' },
  }

  return (
    <div className="h-full flex flex-col">
      <div className="bg-white shadow-sm px-6 py-4 flex items-center gap-4">
        <div className="flex bg-slate-100 rounded-md p-0.5">
          <button
            onClick={() => setTab('active')}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'active' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}
          >
            活跃预警
          </button>
          <button
            onClick={() => setTab('history')}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'history' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}
          >
            历史预警
          </button>
        </div>
      </div>

      <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-slate-400">加载中...</div>
        ) : alerts.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">暂无预警</div>
        ) : (
          <div className="space-y-4">
            {alerts.map((alert) => (
              <div key={alert.id} className="bg-white rounded-lg shadow-sm border border-slate-100 overflow-hidden">
                <div
                  className="p-4 cursor-pointer hover:bg-slate-50 transition-colors"
                  onClick={() => setExpandedId(expandedId === alert.id ? null : alert.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-800">{alert.category}</span>
                          <span className="text-xs text-slate-400">· {alert.product}</span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          实际值 {alert.actual_count} / 阈值 {alert.threshold}
                          <span className="ml-3">{new Date(alert.created_at).toLocaleString('zh-CN')}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-md ${statusConfig[alert.status]?.className}`}>
                        {statusConfig[alert.status]?.label}
                      </span>
                    </div>
                  </div>
                </div>

                {expandedId === alert.id && (
                  <div className="border-t border-slate-100 px-4 py-3 bg-slate-50">
                    {alert.related_tickets.length > 0 && (
                      <div className="mb-3">
                        <h4 className="text-xs font-semibold text-slate-600 mb-2">关联工单</h4>
                        <div className="space-y-1">
                          {alert.related_tickets.map((t) => (
                            <div key={t.id} className="text-xs text-slate-500 flex items-center gap-2">
                              <span className="bg-white px-2 py-0.5 rounded-md border border-slate-200">#{t.id}</span>
                              {t.subject}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {alert.analysis && (
                      <div className="mb-3">
                        <h4 className="text-xs font-semibold text-slate-600 mb-1">分析结果</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">{alert.analysis}</p>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {alert.status === 'active' && (
                        <button
                          onClick={() => acknowledgeAlert(alert.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs bg-amber-500 text-white hover:bg-amber-600 transition-colors"
                        >
                          <CheckCircle className="w-3 h-3" />
                          确认预警
                        </button>
                      )}
                      <button
                        onClick={() => fetchAnalysis(alert.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
                      >
                        <Eye className="w-3 h-3" />
                        查看分析
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
