import { BookOpen, Quote } from 'lucide-react'
import type { KnowledgeArticle } from '@/stores/knowledgeStore'

interface KnowledgeCardProps {
  article: KnowledgeArticle
  matchScore?: number
  onCite: (articleId: string) => void
}

export default function KnowledgeCard({ article, matchScore, onCite }: KnowledgeCardProps) {
  return (
    <div className="bg-white rounded-lg p-3 shadow-sm border border-slate-100">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-4 h-4 text-blue-500 shrink-0" />
          <span className="text-sm font-medium text-slate-800 truncate">{article.title}</span>
        </div>
        {matchScore !== undefined && (
          <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md shrink-0">
            {matchScore}% 匹配
          </span>
        )}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
          {article.category}
        </span>
        <button
          onClick={() => onCite(article.id)}
          className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors"
        >
          <Quote className="w-3 h-3" />
          引用
        </button>
      </div>
    </div>
  )
}
