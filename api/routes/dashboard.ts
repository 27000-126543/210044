import { Router, type Request, type Response } from 'express'
import { DashboardService, ExportService } from '../services.js'

const router = Router()
const dashboardService = new DashboardService()
const exportService = new ExportService()

router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const stats = await dashboardService.getStats(
      req.query.startDate as string,
      req.query.endDate as string
    )
    res.json({ success: true, data: stats })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/export/pdf', async (req: Request, res: Response): Promise<void> => {
  try {
    const buffer = await exportService.generatePDF(
      req.query.startDate as string,
      req.query.endDate as string
    )
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', 'attachment; filename=report.pdf')
    res.send(buffer)
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/export/excel', async (req: Request, res: Response): Promise<void> => {
  try {
    const buffer = await exportService.generateExcel(
      req.query.startDate as string,
      req.query.endDate as string
    )
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', 'attachment; filename=report.xlsx')
    res.send(buffer)
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router
