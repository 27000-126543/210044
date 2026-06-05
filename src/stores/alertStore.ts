import { create } from 'zustand'
import { apiFetch } from './apiHelper'
import { useUIStore } from './uiStore'

export type AlertStatus = 'active' | 'acknowledged' | 'resolved'

export interface Alert {
  id: string
  category: string
  product: string
  actual_count: number
  threshold: number
  status: AlertStatus
  created_at: string
  related_ticket_ids: string[]
  related_tickets: { id: string; subject: string }[]
  analysis: string | null
  analysis_data?: {
    alert: Alert
    relatedTickets: any[]
    topKeywords: [string, number][]
    recommendedKnowledge: any[]
    summary: string
  } | null
}

interface AlertState {
  alerts: Alert[]
  loading: boolean
  fetchAlerts: (status?: AlertStatus) => Promise<void>
  acknowledgeAlert: (id: string) => Promise<void>
  fetchAnalysis: (id: string) => Promise<void>
}

const API = '/api/alerts'

export const useAlertStore = create<AlertState>((set) => ({
  alerts: [],
  loading: false,

  fetchAlerts: async (status) => {
    set({ loading: true })
    const params = new URLSearchParams()
    if (status) params.set('status', status)
    const result = await apiFetch(`${API}?${params.toString()}`)
    if (result.success) {
      const alerts = (result.data as Alert[] || []).map((a) => ({
        ...a,
        related_tickets: (a.related_ticket_ids || []).map((id: string) => ({ id, subject: '...' })),
      }))
      set({ alerts, loading: false })
    } else {
      set({ loading: false })
    }
  },

  acknowledgeAlert: async (id) => {
    const result = await apiFetch(`${API}/${id}/acknowledge`, { method: 'PUT' })
    if (result.success) {
      const updated = result.data as Alert
      useUIStore.getState().addToast('success', '预警已确认')
      set((state) => ({
        alerts: state.alerts.map((a) => (a.id === id ? { ...a, ...updated } : a)),
      }))
    }
  },

  fetchAnalysis: async (id) => {
    const result = await apiFetch(`${API}/${id}/analysis`)
    if (result.success) {
      const data = result.data as any
      const summary = data?.summary || '分析完成'
      const relatedTickets = data?.relatedTickets || []
      set((state) => ({
        alerts: state.alerts.map((a) =>
          a.id === id
            ? {
                ...a,
                analysis: summary,
                related_tickets: relatedTickets.map((t: any) => ({
                  id: t.id,
                  subject: t.subject,
                })),
                analysis_data: data,
              }
            : a
        ),
      }))
      useUIStore.getState().addToast('success', '分析完成')
    }
  },
}))
