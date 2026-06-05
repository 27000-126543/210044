import { useEffect, useState } from 'react'
import { Users, Star, TrendingUp, GraduationCap, ChevronDown } from 'lucide-react'
import { useAgentStore } from '@/stores/agentStore'
import type { Agent, AgentStatus } from '@/stores/agentStore'
import StatCard from '@/components/StatCard'

function AgentCard({ agent, onTraining }: { agent: Agent; onTraining: (id: string, reason: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const { updateStatus } = useAgentStore()
  const [trainingReason, setTrainingReason] = useState('')
  const [showTraining, setShowTraining] = useState(false)

  const statusColors: Record<AgentStatus, string> = {
    online: 'bg-emerald-500',
    busy: 'bg-amber-500',
    offline: 'bg-slate-400',
  }

  const statusLabels: Record<AgentStatus, string> = {
    online: '在线',
    busy: '忙碌',
    offline: '离线',
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-100 overflow-hidden">
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-[#1E3A5F] flex items-center justify-center text-white font-medium">
                {agent.name.charAt(0)}
              </div>
              <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${statusColors[agent.status]}`} />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-800">{agent.name}</div>
              <div className="text-xs text-slate-400">{statusLabels[agent.status]}</div>
            </div>
          </div>
          <div className="relative">
            <select
              value={agent.status}
              onChange={(e) => updateStatus(agent.id, e.target.value as AgentStatus)}
              className="appearance-none rounded-md border border-slate-200 px-2 py-1 pr-6 text-xs bg-white cursor-pointer"
            >
              <option value="online">在线</option>
              <option value="busy">忙碌</option>
              <option value="offline">离线</option>
            </select>
            <ChevronDown className="absolute right-1 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" />
          </div>
        </div>

        <div className="flex flex-wrap gap-1 mb-3">
          {agent.skills.map((skill) => (
            <span key={skill} className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-md">{skill}</span>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="flex items-center justify-center gap-1 text-amber-500">
              <Star className="w-3 h-3 fill-amber-400" />
              <span className="text-sm font-semibold">{agent.satisfaction_score?.toFixed(2) || '0'}</span>
            </div>
            <div className="text-xs text-slate-400">满意度</div>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1 text-emerald-500">
              <TrendingUp className="w-3 h-3" />
              <span className="text-sm font-semibold">{agent.resolution_rate}%</span>
            </div>
            <div className="text-xs text-slate-400">解决率</div>
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-800">{agent.ticket_count}</div>
            <div className="text-xs text-slate-400">工单数</div>
          </div>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full text-xs text-blue-500 hover:text-blue-700 mt-3 transition-colors"
        >
          {expanded ? '收起详情' : '展开详情'}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 px-4 py-3 bg-slate-50">
          {agent.needs_training && (
            <div className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded-md mb-2">
              已安排培训{agent.training_reason ? `：${agent.training_reason}` : ''}
            </div>
          )}
          {showTraining ? (
            <div className="space-y-2">
              <input
                type="text"
                value={trainingReason}
                onChange={(e) => setTrainingReason(e.target.value)}
                placeholder="培训原因"
                className="w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => { onTraining(agent.id, trainingReason); setShowTraining(false); setTrainingReason('') }}
                  className="px-3 py-1 rounded-md text-xs bg-amber-500 text-white hover:bg-amber-600 transition-colors"
                >
                  确认安排
                </button>
                <button
                  onClick={() => setShowTraining(false)}
                  className="px-3 py-1 rounded-md text-xs text-slate-500 hover:bg-slate-100 transition-colors"
                >
                  取消
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowTraining(true)}
              className="inline-flex items-center gap-1 text-xs text-amber-600 hover:text-amber-800 transition-colors"
            >
              <GraduationCap className="w-3 h-3" />
              安排培训
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default function AgentPage() {
  const { agents, loading, fetchAgents, scheduleTraining } = useAgentStore()

  useEffect(() => {
    fetchAgents()
  }, [])

  const onlineCount = agents.filter((a) => a.status === 'online').length
  const avgSatisfaction = agents.length ? (agents.reduce((s, a) => s + (a.satisfaction_score || 0), 0) / agents.length).toFixed(1) : '0'
  const avgResolution = agents.length ? Math.round(agents.reduce((s, a) => s + a.resolution_rate, 0) / agents.length) : 0
  const trainingNeeded = agents.filter((a) => a.needs_training).length

  return (
    <div className="h-full flex flex-col">
      <div className="bg-white shadow-sm px-6 py-4">
        <div className="grid grid-cols-4 gap-4">
          <StatCard title="在线客服数" value={onlineCount} icon={Users} color="bg-emerald-500" />
          <StatCard title="平均满意度" value={avgSatisfaction} icon={Star} color="bg-amber-500" />
          <StatCard title="平均解决率" value={`${avgResolution}%`} icon={TrendingUp} color="bg-blue-500" />
          <StatCard title="需培训客服" value={trainingNeeded} icon={GraduationCap} color="bg-red-500" />
        </div>
      </div>

      <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-slate-400">加载中...</div>
        ) : (
          <div className="grid grid-cols-3 gap-4">
            {agents.map((agent) => (
              <AgentCard key={agent.id} agent={agent} onTraining={scheduleTraining} />
            ))}
          </div>
        )}
        {!loading && agents.length === 0 && (
          <div className="text-center py-12 text-slate-400 text-sm">暂无客服数据</div>
        )}
      </div>
    </div>
  )
}
