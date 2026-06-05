import { cn } from '@/lib/utils'
import type { TicketStatus } from '@/stores/ticketStore'

const config: Record<TicketStatus, { label: string; className: string }> = {
  pending: { label: '待分配', className: 'bg-gray-100 text-gray-700' },
  assigned: { label: '已分配', className: 'bg-blue-100 text-blue-700' },
  processing: { label: '处理中', className: 'bg-amber-100 text-amber-700' },
  waiting_confirm: { label: '待确认', className: 'bg-purple-100 text-purple-700' },
  closed: { label: '已关闭', className: 'bg-emerald-100 text-emerald-700' },
}

interface StatusBadgeProps {
  status: TicketStatus
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const { label, className } = config[status]
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium', className)}>
      {label}
    </span>
  )
}
