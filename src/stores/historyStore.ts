import { create } from 'zustand'
import { apiFetch, apiDownload } from './apiHelper'
import { useUIStore } from './uiStore'

export interface HistoryTicket {
  id: string
  subject: string
  channel: string
  priority: string
  status: string
  agent_name: string | null
  created_at: string
  satisfaction: number | null
}

export interface HistoryLog {
  id: string
  agent_name: string
  action: string
  target: string
  detail: string
  timestamp: string
}

export interface HistoryFilters {
  channel?: string
  agent?: string
  startDate?: string
  endDate?: string
  status?: string
}

interface HistoryState {
  tickets: HistoryTicket[]
  logs: HistoryLog[]
  totalTickets: number
  totalLogs: number
  page: number
  pageSize: number
  loading: boolean
  searchTickets: (filters: HistoryFilters, page?: number) => Promise<void>
  searchLogs: (filters: HistoryFilters, page?: number) => Promise<void>
  exportTickets: (ids: string[], format?: 'xlsx' | 'pdf') => Promise<void>
}

const API = '/api/history'

export const useHistoryStore = create<HistoryState>((set) => ({
  tickets: [],
  logs: [],
  totalTickets: 0,
  totalLogs: 0,
  page: 1,
  pageSize: 20,
  loading: false,

  searchTickets: async (filters, page = 1) => {
    set({ loading: true })
    const params = new URLSearchParams()
    params.set('page', String(page))
    params.set('page_size', '20')
    if (filters.channel) params.set('channel', filters.channel)
    if (filters.agent) params.set('agentId', filters.agent)
    if (filters.startDate) params.set('startDate', filters.startDate)
    if (filters.endDate) params.set('endDate', filters.endDate)
    if (filters.status) params.set('status', filters.status)
    const result = await apiFetch(`${API}/tickets?${params.toString()}`)
    if (result.success) {
      const data = result.data as any
      set({
        tickets: data?.data || [],
        totalTickets: data?.total || 0,
        page,
        loading: false,
      })
    } else {
      set({ loading: false })
    }
  },

  searchLogs: async (filters, page = 1) => {
    set({ loading: true })
    const params = new URLSearchParams()
    params.set('page', String(page))
    params.set('page_size', '20')
    if (filters.agent) params.set('agentId', filters.agent)
    if (filters.startDate) params.set('startDate', filters.startDate)
    if (filters.endDate) params.set('endDate', filters.endDate)
    const result = await apiFetch(`${API}/logs?${params.toString()}`)
    if (result.success) {
      const data = result.data as any
      set({
        logs: data?.data || [],
        totalLogs: data?.total || 0,
        page,
        loading: false,
      })
    } else {
      set({ loading: false })
    }
  },

  exportTickets: async (ids, format = 'xlsx') => {
    const filename = `tickets-export-${new Date().toISOString().split('T')[0]}.${format}`
    const success = await apiDownload(
      `${API}/export`,
      filename,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketIds: ids, format }),
      }
    )
    if (success) {
      useUIStore.getState().addToast('success', '导出成功')
    }
  },
}))
