import { Router, type Request, type Response } from 'express'
import { AlertRepo, TicketRepo, KnowledgeRepo, CitationRepo } from '../repositories.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const alerts = await AlertRepo.findMany(req.query.status as string)
    res.json({ success: true, data: alerts })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.put('/:id/acknowledge', async (req: Request, res: Response): Promise<void> => {
  try {
    const alert = await AlertRepo.acknowledge(req.params.id)
    if (!alert) {
      res.status(404).json({ success: false, error: 'Alert not found' })
      return
    }
    res.json({ success: true, data: alert })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/:id/analysis', async (req: Request, res: Response): Promise<void> => {
  try {
    const alert = await AlertRepo.findById(req.params.id)
    if (!alert) {
      res.status(404).json({ success: false, error: 'Alert not found' })
      return
    }

    const relatedTicketIds: string[] = alert.related_ticket_ids || []
    const relatedTickets: any[] = []
    for (const tid of relatedTicketIds.slice(0, 20)) {
      const ticket = await TicketRepo.findById(tid)
      if (ticket) relatedTickets.push(ticket)
    }

    const ticketSubjects = relatedTickets.map((t: any) => t.subject)
    const commonWords = new Map<string, number>()
    for (const subject of ticketSubjects) {
      const words = subject.split(/[\s,，。！？、；：]+/).filter(w => w.length > 1)
      for (const word of words) {
        commonWords.set(word, (commonWords.get(word) || 0) + 1)
      }
    }
    const topWords = [...commonWords.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)

    const knowledgeRecommendations = await KnowledgeRepo.getRecommendations(
      topWords.map(([w]) => w),
      []
    )

    res.json({
      success: true,
      data: {
        alert,
        relatedTickets,
        topKeywords: topWords,
        recommendedKnowledge: knowledgeRecommendations,
        summary: `检测到 ${alert.actual_count} 个相关工单，超过阈值 ${alert.threshold}。高频关键词：${topWords.map(([w]) => w).join('、')}`
      }
    })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router
