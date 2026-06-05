import { Router, type Request, type Response } from 'express'
import { ClassifyEngine, OutbreakDetector, FAQDetector } from '../services.js'

const router = Router()
const classifyEngine = new ClassifyEngine()
const outbreakDetector = new OutbreakDetector()
const faqDetector = new FAQDetector()

router.post('/classify', async (req: Request, res: Response): Promise<void> => {
  try {
    const { text } = req.body
    if (!text) {
      res.status(400).json({ success: false, error: 'text is required' })
      return
    }
    const result = classifyEngine.classify(text)
    res.json({ success: true, data: result })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/check-outbreak', async (req: Request, res: Response): Promise<void> => {
  try {
    const { threshold } = req.body
    const alerts = await outbreakDetector.check(threshold || 10)
    res.json({ success: true, data: alerts })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/check-faq', async (req: Request, res: Response): Promise<void> => {
  try {
    const suggestions = await faqDetector.check()
    res.json({ success: true, data: suggestions })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router
