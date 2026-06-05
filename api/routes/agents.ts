import { Router, type Request, type Response } from 'express'
import { AgentRepo, TrainingRepo, LogRepo } from '../repositories.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const agents = await AgentRepo.findMany()
    res.json({ success: true, data: agents })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/performance', async (req: Request, res: Response): Promise<void> => {
  try {
    const performance = await AgentRepo.getPerformance()
    res.json({ success: true, data: performance })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const agent = await AgentRepo.findById(req.params.id)
    if (!agent) {
      res.status(404).json({ success: false, error: 'Agent not found' })
      return
    }
    res.json({ success: true, data: agent })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.put('/:id/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const { status } = req.body
    if (!status) {
      res.status(400).json({ success: false, error: 'status is required' })
      return
    }
    const agent = await AgentRepo.updateStatus(req.params.id, status)
    if (!agent) {
      res.status(404).json({ success: false, error: 'Agent not found' })
      return
    }
    await LogRepo.create({ agent_id: req.params.id, action: 'status_change', detail: `状态变更为 ${status}` })
    res.json({ success: true, data: agent })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.put('/:id/skills', async (req: Request, res: Response): Promise<void> => {
  try {
    const { skills } = req.body
    if (!skills || !Array.isArray(skills)) {
      res.status(400).json({ success: false, error: 'skills array is required' })
      return
    }
    const agent = await AgentRepo.updateSkills(req.params.id, skills)
    if (!agent) {
      res.status(404).json({ success: false, error: 'Agent not found' })
      return
    }
    await LogRepo.create({ agent_id: req.params.id, action: 'skills_update', detail: `技能更新为 ${skills.join(', ')}` })
    res.json({ success: true, data: agent })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/:id/training', async (req: Request, res: Response): Promise<void> => {
  try {
    const { reason, scheduled_at } = req.body
    if (!reason || !scheduled_at) {
      res.status(400).json({ success: false, error: 'reason and scheduled_at are required' })
      return
    }
    const training = await TrainingRepo.create({
      agent_id: req.params.id,
      reason,
      scheduled_at
    })
    await AgentRepo.setNeedsTraining(req.params.id, 1, scheduled_at)
    await LogRepo.create({ agent_id: req.params.id, action: 'training_scheduled', detail: `培训安排：${reason}` })
    res.status(201).json({ success: true, data: training })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router
