import { TrendingUp, TrendingDown } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  trend?: 'up' | 'down'
  trendValue?: string
  color: string
}

export default function StatCard({ title, value, icon: Icon, trend, trendValue, color }: StatCardProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm p-5 flex items-center gap-4">
      <div
        className={cn('w-12 h-12 rounded-lg flex items-center justify-center', color)}
      >
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-slate-500 truncate">{title}</div>
        <div className="text-2xl font-bold text-slate-800 font-display">{value}</div>
      </div>
      {trend && trendValue && (
        <div
          className={cn(
            'flex items-center gap-1 text-xs font-medium',
            trend === 'up' ? 'text-emerald-600' : 'text-red-500'
          )}
        >
          {trend === 'up' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          {trendValue}
        </div>
      )}
    </div>
  )
}
