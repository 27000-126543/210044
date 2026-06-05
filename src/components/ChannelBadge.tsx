import { Mail, FileText, MessageCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { TicketChannel } from '@/stores/ticketStore'

const config: Record<TicketChannel, { label: string; icon: typeof Mail; className: string }> = {
  email: { label: '邮件', icon: Mail, className: 'bg-indigo-50 text-indigo-600' },
  form: { label: '表单', icon: FileText, className: 'bg-teal-50 text-teal-600' },
  im: { label: '即时通讯', icon: MessageCircle, className: 'bg-orange-50 text-orange-600' },
}

interface ChannelBadgeProps {
  channel: TicketChannel
}

export default function ChannelBadge({ channel }: ChannelBadgeProps) {
  const { label, icon: Icon, className } = config[channel]
  return (
    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium', className)}>
      <Icon className="w-3 h-3" />
      {label}
    </span>
  )
}
