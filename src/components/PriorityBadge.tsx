import { cn } from '@/lib/utils'
import type { TicketPriority } from '@/stores/ticketStore'

const config: Record<TicketPriority, { label: string; className: string }> = {
  urgent: { label: '紧急', className: 'bg-red-100 text-red-700' },
  normal: { label: '普通', className: 'bg-amber-100 text-amber-700' },
  inquiry: { label: '咨询', className: 'bg-blue-100 text-blue-700' },
}

interface PriorityBadgeProps {
  priority: TicketPriority
}

export default function PriorityBadge({ priority }: PriorityBadgeProps) {
  const { label, className } = config[priority]
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium', className)}>
      {label}
    </span>
  )
}
