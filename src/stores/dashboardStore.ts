import { create } from 'zustand'
import { apiFetch, apiDownload } from './apiHelper'
import { useUIStore } from './uiStore'

export interface DashboardStats {
  total_tickets: number
  open_tickets: number
  avg_satisfaction: number
  avg_resolution_rate: number
  channel_trend: { date: string; email: number; form: number; im: number }[]
  response_time: { date: string; avg_minutes: number }[]
  resolution_by_category: { category: string; count: number }[]
  satisfaction_trend: { date: string; score: number }[]
}

interface DashboardState {
  stats: DashboardStats | null
  loading: boolean
  fetchStats: (startDate: string, endDate: string) => Promise<void>
  exportPDF: (startDate: string, endDate: string) => Promise<void>
  exportExcel: (startDate: string, endDate: string) => Promise<void>
}

const API = '/api/dashboard'

export const useDashboardStore = create<DashboardState>((set) => ({
  stats: null,
  loading: false,

  fetchStats: async (startDate, endDate) => {
    set({ loading: true })
    const params = new URLSearchParams()
    params.set('startDate', startDate)
    params.set('endDate', endDate)
    const result = await apiFetch(`${API}/stats?${params.toString()}`)
    if (result.success) {
      set({ stats: result.data as DashboardStats, loading: false })
    } else {
      set({ loading: false })
    }
  },

  exportPDF: async (startDate, endDate) => {
    const params = new URLSearchParams()
    params.set('startDate', startDate)
    params.set('endDate', endDate)
    const filename = `dashboard-${startDate}-${endDate}.pdf`
    const success = await apiDownload(`${API}/export/pdf?${params.toString()}`, filename)
    if (success) {
      useUIStore.getState().addToast('success', 'PDF导出成功')
    }
  },

  exportExcel: async (startDate, endDate) => {
    const params = new URLSearchParams()
    params.set('startDate', startDate)
    params.set('endDate', endDate)
    const filename = `dashboard-${startDate}-${endDate}.xlsx`
    const success = await apiDownload(`${API}/export/excel?${params.toString()}`, filename)
    if (success) {
      useUIStore.getState().addToast('success', 'Excel导出成功')
    }
  },
}))
