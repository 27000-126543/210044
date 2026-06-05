import { Router, type Request, type Response } from 'express'
import { TicketService } from '../services.js'
import { TicketRepo } from '../repositories.js'

const router = Router()
const ticketService = new TicketService()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await TicketRepo.findMany({
      status: req.query.status as string,
      channel: req.query.channel as string,
      priority: req.query.priority as string,
      agentId: req.query.agentId as string,
      search: req.query.search as string,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 20
    })
    res.json({ success: true, data: result })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const ticket = await TicketRepo.findById(req.params.id)
    if (!ticket) {
      res.status(404).json({ success: false, error: 'Ticket not found' })
      return
    }
    res.json({ success: true, data: ticket })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const ticket = await ticketService.create(req.body)
    res.status(201).json({ success: true, data: ticket })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const ticket = await ticketService.update(req.params.id, req.body)
    if (!ticket) {
      res.status(404).json({ success: false, error: 'Ticket not found' })
      return
    }
    res.json({ success: true, data: ticket })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.put('/:id/assign', async (req: Request, res: Response): Promise<void> => {
  try {
    const ticket = await ticketService.update(req.params.id, { agent_id: req.body.agent_id })
    if (!ticket) {
      res.status(404).json({ success: false, error: 'Ticket not found' })
      return
    }
    res.json({ success: true, data: ticket })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/:id/cite', async (req: Request, res: Response): Promise<void> => {
  try {
    const { knowledgeId, agentId } = req.body
    const knowledge = await ticketService.citeKnowledge(req.params.id, knowledgeId, agentId)
    res.json({ success: true, data: knowledge })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/:id/satisfaction', async (req: Request, res: Response): Promise<void> => {
  try {
    const { satisfaction } = req.body
    const ticket = await ticketService.close(req.params.id, satisfaction)
    if (!ticket) {
      res.status(404).json({ success: false, error: 'Ticket not found' })
      return
    }
    res.json({ success: true, data: ticket })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router
