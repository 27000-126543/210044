import { create } from 'zustand'
import { apiFetch } from './apiHelper'
import { useUIStore } from './uiStore'

export interface KnowledgeArticle {
  id: string
  title: string
  category: string
  content: string
  tags: string[]
  citation_count: number
  is_faq: boolean
  created_at: string
  updated_at: string
}

export interface KnowledgeFilters {
  search?: string
  category?: string
}

interface KnowledgeState {
  articles: KnowledgeArticle[]
  currentArticle: KnowledgeArticle | null
  recommendations: KnowledgeArticle[]
  frequentArticles: KnowledgeArticle[]
  loading: boolean
  total: number
  fetchArticles: (filters?: KnowledgeFilters) => Promise<void>
  fetchArticle: (id: string) => Promise<void>
  createArticle: (data: Partial<KnowledgeArticle>) => Promise<void>
  updateArticle: (id: string, data: Partial<KnowledgeArticle>) => Promise<void>
  deleteArticle: (id: string) => Promise<void>
  fetchRecommendations: (ticketId: string) => Promise<void>
  fetchFrequent: () => Promise<void>
  promoteFaq: (id: string) => Promise<void>
}

const API = '/api/knowledge'

export const useKnowledgeStore = create<KnowledgeState>((set, get) => ({
  articles: [],
  currentArticle: null,
  recommendations: [],
  frequentArticles: [],
  loading: false,
  total: 0,

  fetchArticles: async (filters) => {
    set({ loading: true })
    const params = new URLSearchParams()
    const f = filters || {}
    if (f.search) params.set('search', f.search)
    if (f.category) params.set('category', f.category)
    const result = await apiFetch(`${API}?${params.toString()}`)
    if (result.success) {
      const data = result.data as any
      set({ articles: data?.data || [], total: data?.total || 0, loading: false })
    } else {
      set({ loading: false })
    }
  },

  fetchArticle: async (id) => {
    const result = await apiFetch(`${API}/${id}`)
    if (result.success) {
      set({ currentArticle: result.data as KnowledgeArticle })
    }
  },

  createArticle: async (data) => {
    const result = await apiFetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (result.success) {
      useUIStore.getState().addToast('success', '文章创建成功')
      set((state) => ({ articles: [result.data as KnowledgeArticle, ...state.articles] }))
      get().fetchArticles()
    }
  },

  updateArticle: async (id, data) => {
    const result = await apiFetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (result.success) {
      const updated = result.data as KnowledgeArticle
      useUIStore.getState().addToast('success', '文章更新成功')
      set((state) => ({
        articles: state.articles.map((a) => (a.id === id ? updated : a)),
      }))
    }
  },

  deleteArticle: async (id) => {
    const result = await apiFetch(`${API}/${id}`, { method: 'DELETE' })
    if (result.success) {
      useUIStore.getState().addToast('success', '文章删除成功')
      set((state) => ({
        articles: state.articles.filter((a) => a.id !== id),
      }))
    }
  },

  fetchRecommendations: async (ticketId) => {
    const result = await apiFetch(`${API}/recommend?ticketId=${ticketId}`)
    if (result.success) {
      set({ recommendations: (result.data as KnowledgeArticle[]) || [] })
    } else {
      set({ recommendations: [] })
    }
  },

  fetchFrequent: async () => {
    const result = await apiFetch(`${API}/frequent`)
    if (result.success) {
      set({ frequentArticles: (result.data as KnowledgeArticle[]) || [] })
    } else {
      set({ frequentArticles: [] })
    }
  },

  promoteFaq: async (id) => {
    const result = await apiFetch(`${API}/${id}/promote-faq`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (result.success) {
      const updated = result.data as KnowledgeArticle
      useUIStore.getState().addToast('success', '已升级为FAQ')
      set((state) => ({
        articles: state.articles.map((a) => (a.id === id ? updated : a)),
        frequentArticles: state.frequentArticles.map((a) => (a.id === id ? updated : a)),
      }))
    }
  },
}))
