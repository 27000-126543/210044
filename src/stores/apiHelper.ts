import { useUIStore } from './uiStore'

interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
}

export async function apiFetch<T = any>(
  input: RequestInfo,
  init?: RequestInit
): Promise<ApiResponse<T>> {
  try {
    const res = await fetch(input, init)
    const json = await res.json()
    if (!json.success) {
      useUIStore.getState().addToast('error', json.error || '操作失败')
      return { success: false, error: json.error }
    }
    return { success: true, data: json.data }
  } catch (e: any) {
    useUIStore.getState().addToast('error', e.message || '网络错误')
    return { success: false, error: e.message }
  }
}

export async function apiDownload(
  input: RequestInfo,
  filename: string,
  init?: RequestInit
): Promise<boolean> {
  try {
    const res = await fetch(input, init)
    if (!res.ok) {
      const json = await res.json().catch(() => ({ error: '下载失败' }))
      useUIStore.getState().addToast('error', json.error || '下载失败')
      return false
    }
    const blob = await res.blob()
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    window.URL.revokeObjectURL(url)
    useUIStore.getState().addToast('success', '下载成功')
    return true
  } catch (e: any) {
    useUIStore.getState().addToast('error', e.message || '网络错误')
    return false
  }
}
