import { Clock } from 'lucide-react'
import PriorityBadge from './PriorityBadge'
import ChannelBadge from './ChannelBadge'
import type { Ticket } from '@/stores/ticketStore'

function timeAgo(dateStr: string): string {
  const now = new Date()
  const date = new Date(dateStr)
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (diff < 60) return '刚刚'
  if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`
  if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`
  return `${Math.floor(diff / 86400)}天前`
}

interface TicketCardProps {
  ticket: Ticket
  onClick: (id: string) => void
}

export default function TicketCard({ ticket, onClick }: TicketCardProps) {
  return (
    <div
      onClick={() => onClick(ticket.id)}
      className="bg-white rounded-lg p-3 shadow-sm cursor-pointer hover:shadow-md transition-shadow duration-150 border border-slate-100"
    >
      <div className="flex items-center justify-between mb-2">
        <PriorityBadge priority={ticket.priority} />
        <ChannelBadge channel={ticket.channel} />
      </div>
      <div className="text-sm font-medium text-slate-800 mb-1 truncate">
        {ticket.subject}
      </div>
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{ticket.customer_name}</span>
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {timeAgo(ticket.created_at)}
        </span>
      </div>
    </div>
  )
}
