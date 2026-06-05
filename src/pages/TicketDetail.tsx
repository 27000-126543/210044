import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Send, Star, User } from 'lucide-react'
import { useTicketStore } from '@/stores/ticketStore'
import { useKnowledgeStore } from '@/stores/knowledgeStore'
import PriorityBadge from '@/components/PriorityBadge'
import StatusBadge from '@/components/StatusBadge'
import KnowledgeCard from '@/components/KnowledgeCard'

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { currentTicket, detailLoading, fetchTicket, updateTicket, submitSatisfaction, citeKnowledge } = useTicketStore()
  const { recommendations, fetchRecommendations } = useKnowledgeStore()
  const [reply, setReply] = useState('')
  const [satisfaction, setSatisfaction] = useState(0)

  useEffect(() => {
    if (id) {
      fetchTicket(id)
      fetchRecommendations(id)
    }
  }, [id])

  const handleCite = async (knowledgeId: string) => {
    if (id) await citeKnowledge(id, knowledgeId)
  }

  const handleStatusChange = async (status: string) => {
    if (id) await updateTicket(id, { status: status as any })
  }

  const handleSatisfaction = async () => {
    if (id && satisfaction > 0) await submitSatisfaction(id, satisfaction)
  }

  if (detailLoading || !currentTicket) {
    return <div className="flex items-center justify-center h-full text-slate-400">加载中...</div>
  }

  return (
    <div className="h-full flex flex-col">
      <div className="bg-white shadow-sm px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate('/')} className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          返回
        </button>
        <span className="text-sm text-slate-400">|</span>
        <span className="text-sm font-medium text-slate-600">工单 #{id}</span>
        <div className="flex items-center gap-2 ml-2">
          <PriorityBadge priority={currentTicket.priority} />
          <StatusBadge status={currentTicket.status} />
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-[60%] p-6 overflow-y-auto custom-scrollbar">
          <h1 className="text-xl font-bold text-slate-800 mb-3">{currentTicket.subject}</h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-6 whitespace-pre-wrap">{currentTicket.content}</p>

          <div className="bg-slate-50 rounded-lg p-4 mb-6">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">客户信息</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div><span className="text-slate-400">姓名：</span>{currentTicket.customer_name}</div>
              <div><span className="text-slate-400">邮箱：</span>{currentTicket.customer_email}</div>
              <div className="flex items-center gap-2">
                <span className="text-slate-400">等级：</span>
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-md">{currentTicket.customer_level || '普通'}</span>
              </div>
              <div><span className="text-slate-400">订单号：</span>{currentTicket.order_no || '-'}</div>
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">回复</h3>
            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="输入回复内容..."
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm h-28 resize-none"
            />
            <div className="flex justify-end mt-2">
              <button className="inline-flex items-center gap-2 bg-[#1E3A5F] hover:bg-[#2A5298] text-white px-4 py-2 rounded-md text-sm transition-colors">
                <Send className="w-4 h-4" />
                发送回复
              </button>
            </div>
          </div>

          {currentTicket.status === 'waiting_confirm' && (
            <div className="bg-amber-50 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">客户满意度评价</h3>
              <div className="flex items-center gap-2 mb-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} onClick={() => setSatisfaction(star)}>
                    <Star
                      className={`w-7 h-7 transition-colors ${star <= satisfaction ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                    />
                  </button>
                ))}
                <span className="text-sm text-slate-500 ml-2">{satisfaction}/5</span>
              </div>
              <button
                onClick={handleSatisfaction}
                disabled={satisfaction === 0}
                className="px-4 py-2 rounded-md text-sm bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-50 transition-colors"
              >
                提交评价
              </button>
            </div>
          )}
        </div>

        <div className="w-[40%] p-6 overflow-y-auto border-l border-slate-100 custom-scrollbar">
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">推荐知识</h3>
            <div className="space-y-3">
              {recommendations.map((article) => (
                <KnowledgeCard key={article.id} article={article} matchScore={85} onCite={handleCite} />
              ))}
              {recommendations.length === 0 && (
                <div className="text-xs text-slate-400 text-center py-4">暂无推荐</div>
              )}
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">关联历史工单</h3>
            <div className="space-y-2">
              <div className="text-xs text-slate-400 text-center py-4">暂无关联工单</div>
            </div>
          </div>

          {currentTicket.agent_name && (
            <div className="bg-slate-50 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">处理客服</h3>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#1E3A5F] flex items-center justify-center text-white">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-medium text-slate-800">{currentTicket.agent_name}</div>
                  <div className="text-xs text-slate-400">匹配度 92%</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white border-t border-slate-100 px-6 py-3 flex items-center gap-3">
        {currentTicket.status === 'pending' && (
          <button onClick={() => handleStatusChange('assigned')} className="px-4 py-2 rounded-md text-sm bg-blue-500 text-white hover:bg-blue-600 transition-colors">
            分配工单
          </button>
        )}
        {currentTicket.status === 'assigned' && (
          <button onClick={() => handleStatusChange('processing')} className="px-4 py-2 rounded-md text-sm bg-amber-500 text-white hover:bg-amber-600 transition-colors">
            开始处理
          </button>
        )}
        {currentTicket.status === 'processing' && (
          <button onClick={() => handleStatusChange('waiting_confirm')} className="px-4 py-2 rounded-md text-sm bg-purple-500 text-white hover:bg-purple-600 transition-colors">
            等待确认
          </button>
        )}
        {currentTicket.status === 'waiting_confirm' && (
          <button onClick={() => handleStatusChange('closed')} className="px-4 py-2 rounded-md text-sm bg-emerald-500 text-white hover:bg-emerald-600 transition-colors">
            关闭工单
          </button>
        )}
      </div>
    </div>
  )
}
