import { create } from 'zustand'
import { apiFetch } from './apiHelper'
import { useUIStore } from './uiStore'

export type TicketPriority = 'urgent' | 'normal' | 'inquiry'
export type TicketStatus = 'pending' | 'assigned' | 'processing' | 'waiting_confirm' | 'closed'
export type TicketChannel = 'email' | 'form' | 'im'

export interface Ticket {
  id: string
  subject: string
  content: string
  channel: TicketChannel
  priority: TicketPriority
  status: TicketStatus
  customer_name: string
  customer_email: string
  customer_level: string
  order_no: string
  agent_id: string | null
  agent_name: string | null
  satisfaction: number | null
  created_at: string
  updated_at: string
}

export interface TicketFilters {
  channel?: TicketChannel
  priority?: TicketPriority
  status?: TicketStatus
  search?: string
}

interface TicketState {
  tickets: Ticket[]
  currentTicket: Ticket | null
  filters: TicketFilters
  loading: boolean
  detailLoading: boolean
  total: number
  fetchTickets: (filters?: TicketFilters) => Promise<void>
  fetchTicket: (id: string) => Promise<void>
  createTicket: (data: Partial<Ticket>) => Promise<void>
  updateTicket: (id: string, data: Partial<Ticket>) => Promise<void>
  assignTicket: (id: string) => Promise<void>
  citeKnowledge: (ticketId: string, knowledgeId: string) => Promise<void>
  submitSatisfaction: (ticketId: string, score: number) => Promise<void>
  setFilters: (filters: TicketFilters) => void
}

const API = '/api/tickets'

export const useTicketStore = create<TicketState>((set, get) => ({
  tickets: [],
  currentTicket: null,
  filters: {},
  loading: false,
  detailLoading: false,
  total: 0,

  fetchTickets: async (filters) => {
    set({ loading: true })
    const params = new URLSearchParams()
    const f = filters || get().filters
    if (f.channel) params.set('channel', f.channel)
    if (f.priority) params.set('priority', f.priority)
    if (f.status) params.set('status', f.status)
    if (f.search) params.set('search', f.search)
    const result = await apiFetch(`${API}?${params.toString()}`)
    if (result.success) {
      const data = result.data as any
      set({ tickets: data?.data || [], total: data?.total || 0, loading: false })
    } else {
      set({ loading: false })
    }
  },

  fetchTicket: async (id) => {
    set({ detailLoading: true })
    const result = await apiFetch(`${API}/${id}`)
    if (result.success) {
      set({ currentTicket: result.data as Ticket, detailLoading: false })
    } else {
      set({ detailLoading: false })
    }
  },

  createTicket: async (data) => {
    const result = await apiFetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (result.success) {
      useUIStore.getState().addToast('success', '工单创建成功')
      set((state) => ({ tickets: [result.data as Ticket, ...state.tickets] }))
      get().fetchTickets()
    }
  },

  updateTicket: async (id, data) => {
    const result = await apiFetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (result.success) {
      const updated = result.data as Ticket
      useUIStore.getState().addToast('success', '工单更新成功')
      set((state) => ({
        tickets: state.tickets.map((t) => (t.id === id ? updated : t)),
        currentTicket: state.currentTicket?.id === id ? updated : state.currentTicket,
      }))
    }
  },

  assignTicket: async (id) => {
    const result = await apiFetch(`${API}/${id}/assign`, { method: 'PUT' })
    if (result.success) {
      const updated = result.data as Ticket
      useUIStore.getState().addToast('success', '工单分配成功')
      set((state) => ({
        tickets: state.tickets.map((t) => (t.id === id ? updated : t)),
        currentTicket: state.currentTicket?.id === id ? updated : state.currentTicket,
      }))
    }
  },

  citeKnowledge: async (ticketId, knowledgeId) => {
    const result = await apiFetch(`${API}/${ticketId}/cite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ knowledgeId, agentId: 'current' }),
    })
    if (result.success) {
      useUIStore.getState().addToast('success', '知识库引用成功')
    }
  },

  submitSatisfaction: async (ticketId, score) => {
    const result = await apiFetch(`${API}/${ticketId}/satisfaction`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ satisfaction: score }),
    })
    if (result.success) {
      const updated = result.data as Ticket
      useUIStore.getState().addToast('success', '满意度提交成功')
      set((state) => ({
        tickets: state.tickets.map((t) => (t.id === ticketId ? updated : t)),
        currentTicket: state.currentTicket?.id === ticketId ? updated : state.currentTicket,
      }))
    }
  },

  setFilters: (filters) => set({ filters }),
}))
