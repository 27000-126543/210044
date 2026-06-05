import { Router, type Request, type Response } from 'express'
import { KnowledgeRepo } from '../repositories.js'
import { KnowledgeService } from '../services.js'

const router = Router()
const knowledgeService = new KnowledgeService()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await KnowledgeRepo.findMany({
      category: req.query.category as string,
      search: req.query.search as string,
      isFaq: req.query.isFaq !== undefined ? Number(req.query.isFaq) : undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 20
    })
    res.json({ success: true, data: result })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/recommend', async (req: Request, res: Response): Promise<void> => {
  try {
    const ticketId = req.query.ticketId as string
    if (!ticketId) {
      res.status(400).json({ success: false, error: 'ticketId is required' })
      return
    }
    const recommendations = await knowledgeService.recommend(ticketId)
    res.json({ success: true, data: recommendations })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/frequent', async (req: Request, res: Response): Promise<void> => {
  try {
    const articles = await KnowledgeRepo.getFrequent()
    res.json({ success: true, data: articles })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/:id/promote-faq', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    if (!id) {
      res.status(400).json({ success: false, error: 'id is required' })
      return
    }
    const article = await KnowledgeRepo.promoteFaq(id)
    res.json({ success: true, data: article })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const article = await KnowledgeRepo.findById(req.params.id)
    if (!article) {
      res.status(404).json({ success: false, error: 'Knowledge article not found' })
      return
    }
    res.json({ success: true, data: article })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const article = await KnowledgeRepo.create(req.body)
    res.status(201).json({ success: true, data: article })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const article = await KnowledgeRepo.update(req.params.id, req.body)
    if (!article) {
      res.status(404).json({ success: false, error: 'Knowledge article not found' })
      return
    }
    res.json({ success: true, data: article })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    await KnowledgeRepo.delete(req.params.id)
    res.json({ success: true, data: null })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router
