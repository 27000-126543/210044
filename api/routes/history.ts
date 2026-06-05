import { Router, type Request, type Response } from 'express'
import { TicketRepo, LogRepo } from '../repositories.js'
import { ExportService as ExportSvc } from '../services.js'

const router = Router()
const exportSvc = new ExportSvc()

router.get('/tickets', async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await TicketRepo.findMany({
      channel: req.query.channel as string,
      agentId: req.query.agentId as string,
      status: req.query.status as string,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 20
    })

    const startDate = req.query.startDate as string
    const endDate = req.query.endDate as string
    if (startDate || endDate) {
      result.data = (result.data as any[]).filter((t: any) => {
        if (startDate && t.created_at < startDate) return false
        if (endDate && t.created_at > endDate + 'T23:59:59') return false
        return true
      })
      result.total = result.data.length
    }

    res.json({ success: true, data: result })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/logs', async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await LogRepo.findMany({
      agentId: req.query.agentId as string,
      action: req.query.action as string,
      startDate: req.query.startDate as string,
      endDate: req.query.endDate as string,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 20
    })
    res.json({ success: true, data: result })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/export', async (req: Request, res: Response): Promise<void> => {
  try {
    const { ticketIds, format } = req.body
    if (!ticketIds || !Array.isArray(ticketIds)) {
      res.status(400).json({ success: false, error: 'ticketIds array is required' })
      return
    }

    const tickets: any[] = []
    for (const id of ticketIds) {
      const ticket = await TicketRepo.findById(id)
      if (ticket) tickets.push(ticket)
    }

    if (format === 'pdf') {
      const buffer = await exportSvc.generatePDF()
      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader('Content-Disposition', 'attachment; filename=tickets-export.pdf')
      res.send(buffer)
    } else {
      const buffer = await exportSvc.generateExcel(undefined, undefined, tickets)
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      res.setHeader('Content-Disposition', 'attachment; filename=tickets-export.xlsx')
      res.send(buffer)
    }
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router
