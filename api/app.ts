import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import cron from 'node-cron'
import authRoutes from './routes/auth.js'
import ticketRoutes from './routes/tickets.js'
import knowledgeRoutes from './routes/knowledge.js'
import agentRoutes from './routes/agents.js'
import dashboardRoutes from './routes/dashboard.js'
import alertRoutes from './routes/alerts.js'
import historyRoutes from './routes/history.js'
import engineRoutes from './routes/engine.js'
import { OutbreakDetector, FAQDetector } from './services.js'
import { getDb } from './db.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.use('/api/auth', authRoutes)
app.use('/api/tickets', ticketRoutes)
app.use('/api/knowledge', knowledgeRoutes)
app.use('/api/agents', agentRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/alerts', alertRoutes)
app.use('/api/history', historyRoutes)
app.use('/api/engine', engineRoutes)

app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

const outbreakDetector = new OutbreakDetector()
const faqDetector = new FAQDetector()

cron.schedule('0 0 * * *', async () => {
  try {
    await getDb()
    await outbreakDetector.check()
    await faqDetector.check()
    console.log('[Cron] Daily outbreak and FAQ check completed')
  } catch (error) {
    console.error('[Cron] Daily check failed:', error)
  }
})

export default app
