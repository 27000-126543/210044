import { useEffect, useState } from 'react'
import { Search, Plus, Edit2, Trash2, AlertTriangle } from 'lucide-react'
import { useKnowledgeStore } from '@/stores/knowledgeStore'
import type { KnowledgeArticle, KnowledgeFilters } from '@/stores/knowledgeStore'

export default function KnowledgePage() {
  const { articles, frequentArticles, loading, fetchArticles, fetchFrequent, createArticle, updateArticle, deleteArticle, promoteFaq } = useKnowledgeStore()
  const [filters, setFilters] = useState<KnowledgeFilters>({})
  const [showModal, setShowModal] = useState(false)
  const [editingArticle, setEditingArticle] = useState<KnowledgeArticle | null>(null)
  const [form, setForm] = useState({ title: '', category: '', content: '', tags: '' })

  useEffect(() => {
    fetchArticles(filters)
    fetchFrequent()
  }, [])

  const handleSave = async () => {
    const data = { ...form, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) }
    if (editingArticle) {
      await updateArticle(editingArticle.id, data)
    } else {
      await createArticle(data)
    }
    setShowModal(false)
    setEditingArticle(null)
    setForm({ title: '', category: '', content: '', tags: '' })
    fetchArticles(filters)
  }

  const handleEdit = (article: KnowledgeArticle) => {
    setEditingArticle(article)
    setForm({ title: article.title, category: article.category, content: article.content, tags: article.tags.join(', ') })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    await deleteArticle(id)
    fetchArticles(filters)
  }

  const handlePromoteFaq = async (id: string) => {
    await promoteFaq(id)
    fetchFrequent()
    fetchArticles(filters)
  }

  return (
    <div className="h-full flex flex-col">
      <div className="bg-white shadow-sm px-6 py-4 flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="搜索知识条目..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="w-full pl-9 pr-3 py-2 rounded-md border border-slate-200 text-sm"
          />
        </div>
        <select
          value={filters.category || ''}
          onChange={(e) => setFilters({ ...filters, category: e.target.value || undefined })}
          className="rounded-md border border-slate-200 px-3 py-2 text-sm bg-white"
        >
          <option value="">全部分类</option>
          <option value="产品">产品</option>
          <option value="流程">流程</option>
          <option value="政策">政策</option>
          <option value="技术">技术</option>
        </select>
        <button
          onClick={() => { setEditingArticle(null); setForm({ title: '', category: '', content: '', tags: '' }); setShowModal(true) }}
          className="ml-auto inline-flex items-center gap-2 bg-[#1E3A5F] hover:bg-[#2A5298] text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          新建条目
        </button>
      </div>

      <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
        {frequentArticles.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
            <span className="text-sm text-amber-800">
              {frequentArticles.length}个知识条目被频繁引用，建议升级为FAQ
            </span>
            <div className="ml-auto flex gap-2">
              {frequentArticles.slice(0, 3).map((a) => (
                <button
                  key={a.id}
                  onClick={() => handlePromoteFaq(a.id)}
                  className="text-xs bg-amber-500 text-white px-2 py-1 rounded-md hover:bg-amber-600 transition-colors"
                >
                  升级FAQ: {a.title.slice(0, 8)}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center h-64 text-slate-400">加载中...</div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">标题</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">分类</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">标签</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">引用次数</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">FAQ</th>
                  <th className="text-right px-4 py-3 font-medium text-slate-600">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {articles.map((article) => (
                  <tr key={article.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-800">{article.title}</td>
                    <td className="px-4 py-3"><span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">{article.category}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 flex-wrap">
                        {article.tags.map((tag) => (
                          <span key={tag} className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-md">{tag}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{article.citation_count}</td>
                    <td className="px-4 py-3">
                      {article.is_faq ? <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-md">FAQ</span> : '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleEdit(article)} className="text-slate-400 hover:text-blue-500 mr-3 transition-colors"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(article.id)} className="text-slate-400 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {articles.length === 0 && (
              <div className="text-center py-12 text-slate-400 text-sm">暂无知识条目</div>
            )}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">{editingArticle ? '编辑条目' : '新建条目'}</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-slate-600 mb-1">标题</label>
                <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">分类</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm">
                  <option value="">选择分类</option>
                  <option value="产品">产品</option>
                  <option value="流程">流程</option>
                  <option value="政策">政策</option>
                  <option value="技术">技术</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">内容</label>
                <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm h-32 resize-none" />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">标签（逗号分隔）</label>
                <input type="text" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" placeholder="标签1, 标签2" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => { setShowModal(false); setEditingArticle(null) }} className="px-4 py-2 rounded-md text-sm text-slate-600 hover:bg-slate-100 transition-colors">取消</button>
              <button onClick={handleSave} className="px-4 py-2 rounded-md text-sm bg-[#1E3A5F] text-white hover:bg-[#2A5298] transition-colors">保存</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
