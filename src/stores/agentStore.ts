import { create } from 'zustand'
import { apiFetch } from './apiHelper'
import { useUIStore } from './uiStore'

export type AgentStatus = 'online' | 'busy' | 'offline'

export interface Agent {
  id: string
  name: string
  status: AgentStatus
  skills: string[]
  satisfaction_score: number
  resolution_rate: number
  ticket_count: number
  needs_training: number
  training_reason: string | null
}

interface AgentState {
  agents: Agent[]
  loading: boolean
  fetchAgents: () => Promise<void>
  updateStatus: (id: string, status: AgentStatus) => Promise<void>
  updateSkills: (id: string, skills: string[]) => Promise<void>
  scheduleTraining: (id: string, reason: string) => Promise<void>
}

const API = '/api/agents'

export const useAgentStore = create<AgentState>((set) => ({
  agents: [],
  loading: false,

  fetchAgents: async () => {
    set({ loading: true })
    const result = await apiFetch(API)
    if (result.success) {
      set({ agents: (result.data as Agent[]) || [], loading: false })
    } else {
      set({ loading: false })
    }
  },

  updateStatus: async (id, status) => {
    const result = await apiFetch(`${API}/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    if (result.success) {
      const updated = result.data as Agent
      useUIStore.getState().addToast('success', '状态更新成功')
      set((state) => ({
        agents: state.agents.map((a) => (a.id === id ? { ...a, ...updated } : a)),
      }))
    }
  },

  updateSkills: async (id, skills) => {
    const result = await apiFetch(`${API}/${id}/skills`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skills }),
    })
    if (result.success) {
      const updated = result.data as Agent
      useUIStore.getState().addToast('success', '技能更新成功')
      set((state) => ({
        agents: state.agents.map((a) => (a.id === id ? { ...a, ...updated } : a)),
      }))
    }
  },

  scheduleTraining: async (id, reason) => {
    const scheduled_at = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    const result = await apiFetch(`${API}/${id}/training`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason, scheduled_at }),
    })
    if (result.success) {
      useUIStore.getState().addToast('success', '培训已安排')
      set((state) => ({
        agents: state.agents.map((a) =>
          a.id === id ? { ...a, needs_training: 1, training_reason: reason } : a
        ),
      }))
    }
  },
}))
