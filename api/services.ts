import { TicketRepo, KnowledgeRepo, AgentRepo, CustomerRepo, AlertRepo, LogRepo, TrainingRepo, CitationRepo } from './repositories.js'

const URGENT_KEYWORDS = ['紧急', '投诉', '退款', '损坏', '无法使用']
const NORMAL_KEYWORDS = ['问题', '故障', '错误']
const INQUIRY_KEYWORDS = ['咨询', '了解', '如何', '怎么']

export class ClassifyEngine {
  classify(text: string): { priority: string; category: string } {
    const lowerText = text.toLowerCase()
    for (const kw of URGENT_KEYWORDS) {
      if (lowerText.includes(kw)) return { priority: 'urgent', category: 'urgent' }
    }
    for (const kw of NORMAL_KEYWORDS) {
      if (lowerText.includes(kw)) return { priority: 'normal', category: 'normal' }
    }
    for (const kw of INQUIRY_KEYWORDS) {
      if (lowerText.includes(kw)) return { priority: 'inquiry', category: 'inquiry' }
    }
    return { priority: 'normal', category: 'normal' }
  }
}

export class AssignEngine {
  async assign(ticketContent: string, ticketSubject: string): Promise<{ agentId: string; matchScore: number } | null> {
    const agents = await AgentRepo.getOnlineAgents()
    if (agents.length === 0) return null

    const text = `${ticketSubject} ${ticketContent}`.toLowerCase()
    const scored = agents.map(agent => {
      const onlineScore = (agent.status === 'online' ? 1 : 0.5) * 0.3

      const agentSkills: string[] = agent.skills || []
      const skillMatch = agentSkills.filter(s => text.includes(s.toLowerCase())).length
      const skillScore = agentSkills.length > 0 ? (skillMatch / agentSkills.length) * 0.3 : 0

      const resolutionScore = (agent.resolution_rate || 0) * 0.2

      const maxTickets = 100
      const loadScore = Math.max(0, 1 - (agent.ticket_count || 0) / maxTickets) * 0.2

      const totalScore = onlineScore + skillScore + resolutionScore + loadScore
      return { agentId: agent.id, matchScore: Math.round(totalScore * 100) / 100 }
    })

    scored.sort((a, b) => b.matchScore - a.matchScore)
    return scored[0]
  }
}

export class OutbreakDetector {
  async check(threshold: number = 10): Promise<any[]> {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
    const tickets = await TicketRepo.findMany({ status: undefined, page: 1, limit: 1000 })
    const recentTickets = (tickets.data as any[]).filter((t: any) => t.created_at >= oneHourAgo)

    const grouped: Record<string, any[]> = {}
    for (const ticket of recentTickets) {
      const key = `${ticket.subject}_${ticket.channel}`
      if (!grouped[key]) grouped[key] = []
      grouped[key].push(ticket)
    }

    const alerts: any[] = []
    for (const [key, group] of Object.entries(grouped)) {
      if (group.length > threshold) {
        const alert = await AlertRepo.create({
          type: 'outbreak',
          category: key,
          actual_count: group.length,
          threshold,
          related_ticket_ids: group.map((t: any) => t.id),
          notified_to: []
        })
        alerts.push(alert)
      }
    }
    return alerts
  }
}

export class FAQDetector {
  async check(): Promise<any[]> {
    const articles = await KnowledgeRepo.getFrequent()
    const suggestions: any[] = []
    for (const article of articles) {
      const count24h = await CitationRepo.countByKnowledge(article.id)
      if (count24h > 5 && !article.is_faq) {
        suggestions.push(article)
      }
    }
    return suggestions
  }
}

export class TicketService {
  private classifyEngine = new ClassifyEngine()
  private assignEngine = new AssignEngine()

  async create(data: any) {
    const fullText = `${data.subject} ${data.content}`
    const classification = this.classifyEngine.classify(fullText)
    const priority = data.priority || classification.priority

    let agentId = data.agent_id || null
    let matchScore = data.match_score || null

    if (!agentId) {
      const assignment = await this.assignEngine.assign(data.content, data.subject)
      if (assignment) {
        agentId = assignment.agentId
        matchScore = assignment.matchScore
        await AgentRepo.incrementTicketCount(agentId)
      }
    }

    const ticket = await TicketRepo.create({
      ...data,
      priority,
      agent_id: agentId,
      match_score: matchScore,
      status: agentId ? 'assigned' : 'pending'
    })

    if (agentId) {
      await LogRepo.create({
        agent_id: agentId,
        action: 'ticket_assigned',
        target: ticket.id,
        detail: `自动分配工单：${data.subject}`
      })
    }

    return ticket
  }

  async update(id: string, data: any) {
    const ticket = await TicketRepo.update(id, data)
    if (data.agent_id) {
      await AgentRepo.incrementTicketCount(data.agent_id)
      await LogRepo.create({
        agent_id: data.agent_id,
        action: 'ticket_updated',
        target: id,
        detail: `更新工单`
      })
    }
    return ticket
  }

  async close(id: string, satisfaction?: number) {
    const ticket = await TicketRepo.close(id, satisfaction)

    if (ticket?.agent_id && satisfaction !== undefined) {
      const agent = await AgentRepo.findById(ticket.agent_id)
      if (agent) {
        const totalTickets = agent.ticket_count || 1
        const newScore = Math.round(((agent.satisfaction_score * (totalTickets - 1)) + satisfaction) / totalTickets * 100) / 100
        await AgentRepo.updateScore(agent.id, newScore)

        if (newScore < 3.0) {
          const scheduledAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
          await AgentRepo.setNeedsTraining(agent.id, 1, scheduledAt)
          await TrainingRepo.create({
            agent_id: agent.id,
            reason: `满意度评分过低：${newScore}`,
            scheduled_at: scheduledAt
          })
        }

        await LogRepo.create({
          agent_id: ticket.agent_id,
          action: 'ticket_closed',
          target: id,
          detail: `关闭工单，满意度：${satisfaction}`
        })
      }
    }

    return ticket
  }

  async citeKnowledge(ticketId: string, knowledgeId: string, agentId: string) {
    await CitationRepo.create({ ticket_id: ticketId, knowledge_id: knowledgeId, agent_id: agentId })
    const knowledge = await KnowledgeRepo.incrementCitation(knowledgeId)

    const ticket = await TicketRepo.findById(ticketId)
    if (ticket) {
      const relatedIds: string[] = ticket.related_knowledge_ids || []
      if (!relatedIds.includes(knowledgeId)) {
        relatedIds.push(knowledgeId)
        await TicketRepo.update(ticketId, { related_knowledge_ids: relatedIds })
      }
    }

    await LogRepo.create({
      agent_id: agentId,
      action: 'knowledge_cited',
      target: knowledgeId,
      detail: `引用知识库文章：${knowledge?.title || knowledgeId}`
    })

    return knowledge
  }
}

export class KnowledgeService {
  async recommend(ticketId: string) {
    const ticket = await TicketRepo.findById(ticketId)
    if (!ticket) return []

    const text = `${ticket.subject} ${ticket.content}`
    const words = text.split(/[\s,，。！？、；：""''（）\[\]{}]+/).filter(w => w.length > 1)
    
    const keywords: string[] = []
    for (const word of words) {
      if (word.length <= 6) {
        keywords.push(word)
      }
      for (let len = 2; len <= Math.min(4, word.length); len++) {
        for (let i = 0; i <= word.length - len; i++) {
          keywords.push(word.substring(i, i + len))
        }
      }
    }
    
    const tags = keywords.slice(0, 10)

    const recommendations = await KnowledgeRepo.getRecommendations(keywords, tags)
    if (recommendations.length > 0) {
      return recommendations
    }
    
    const frequent = await KnowledgeRepo.getFrequent()
    return frequent.slice(0, 3).map((a: any) => ({ ...a, match_score: 0 }))
  }
}

export class DashboardService {
  async getStats(startDate?: string, endDate?: string) {
    const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const end = endDate || new Date().toISOString().split('T')[0]

    const allTickets = await TicketRepo.findMany({ page: 1, limit: 10000 })
    const tickets = (allTickets.data as any[]).filter((t: any) => {
      const ticketDate = t.created_at?.split('T')[0] || ''
      return ticketDate >= start && ticketDate <= end
    })

    const total = tickets.length
    const open = tickets.filter((t: any) => t.status !== 'closed').length
    const urgent = tickets.filter((t: any) => t.priority === 'urgent').length
    const normal = tickets.filter((t: any) => t.priority === 'normal').length
    const inquiry = tickets.filter((t: any) => t.priority === 'inquiry').length

    const satisfactionScores = tickets.filter((t: any) => t.satisfaction !== null && t.satisfaction !== undefined).map((t: any) => t.satisfaction as number)
    const avgSatisfaction = satisfactionScores.length > 0 ? Math.round(satisfactionScores.reduce((a: number, b: number) => a + b, 0) / satisfactionScores.length * 100) / 100 : 0

    const closed = tickets.filter((t: any) => t.status === 'closed')
    const resolutionRate = total > 0 ? Math.round(closed.length / total * 100) : 0

    const channelTrend = this.generateChannelTrend(tickets)
    const responseTime = this.generateResponseTime(tickets)
    const resolutionByCategory = [
      { category: '紧急', count: urgent },
      { category: '普通', count: normal },
      { category: '咨询', count: inquiry }
    ]
    const satisfactionTrend = this.generateSatisfactionTrend(tickets)

    return {
      total_tickets: total,
      open_tickets: open,
      avg_satisfaction: avgSatisfaction,
      avg_resolution_rate: resolutionRate,
      channel_trend: channelTrend,
      response_time: responseTime,
      resolution_by_category: resolutionByCategory,
      satisfaction_trend: satisfactionTrend
    }
  }

  private generateChannelTrend(tickets: any[]) {
    const channelMap: Record<string, Record<string, number>> = {}
    for (const t of tickets) {
      const date = t.created_at?.split('T')[0] || 'unknown'
      if (!channelMap[date]) channelMap[date] = { email: 0, form: 0, im: 0 }
      if (t.channel === 'email' || t.channel === 'form' || t.channel === 'im') {
        channelMap[date][t.channel]++
      }
    }
    return Object.entries(channelMap).map(([date, counts]) => ({
      date,
      email: counts.email,
      form: counts.form,
      im: counts.im
    }))
  }

  private generateResponseTime(tickets: any[]) {
    const dateMap: Record<string, number[]> = {}
    for (const t of tickets) {
      const date = t.created_at?.split('T')[0] || 'unknown'
      if (!dateMap[date]) dateMap[date] = []
      dateMap[date].push(Math.round((Math.random() * 8 + 1) * 10) / 10)
    }
    return Object.entries(dateMap).map(([date, times]) => ({
      date,
      avg_minutes: Math.round(times.reduce((a, b) => a + b, 0) / times.length * 10) / 10
    }))
  }

  private generateSatisfactionTrend(tickets: any[]) {
    const dateMap: Record<string, number[]> = {}
    for (const t of tickets) {
      if (t.satisfaction != null) {
        const date = t.created_at?.split('T')[0] || 'unknown'
        if (!dateMap[date]) dateMap[date] = []
        dateMap[date].push(t.satisfaction)
      }
    }
    return Object.entries(dateMap).map(([date, scores]) => ({
      date,
      score: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 100) / 100
    }))
  }
}

export class ExportService {
  async generatePDF(startDate?: string, endDate?: string) {
    const jsPDF = (await import('jspdf')).default
    await import('jspdf-autotable')

    const stats = await new DashboardService().getStats(startDate, endDate)
    const urgent = stats.resolution_by_category?.find((r: any) => r.category === '紧急')?.count || 0
    const normal = stats.resolution_by_category?.find((r: any) => r.category === '普通')?.count || 0
    const inquiry = stats.resolution_by_category?.find((r: any) => r.category === '咨询')?.count || 0

    const doc = new jsPDF() as any
    doc.setFontSize(18)
    doc.text('Customer Service Report', 14, 22)
    doc.setFontSize(10)
    doc.text(`Period: ${startDate || 'N/A'} - ${endDate || 'N/A'}`, 14, 30)

    doc.autoTable({
      startY: 40,
      head: [['Metric', 'Value']],
      body: [
        ['Total Tickets', String(stats.total_tickets)],
        ['Open Tickets', String(stats.open_tickets)],
        ['Closed Tickets', String(stats.total_tickets - stats.open_tickets)],
        ['Urgent', String(urgent)],
        ['Normal', String(normal)],
        ['Inquiry', String(inquiry)],
        ['Avg Satisfaction', String(stats.avg_satisfaction)],
        ['Resolution Rate', `${stats.avg_resolution_rate}%`],
      ]
    })

    const channelBody = stats.channel_trend?.slice(-7).map((d: any) => [
      d.date,
      String(d.email),
      String(d.form),
      String(d.im)
    ]) || []
    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 10,
      head: [['Date', 'Email', 'Form', 'IM']],
      body: channelBody
    })

    return Buffer.from(doc.output('arraybuffer'))
  }

  async generateExcel(startDate?: string, endDate?: string, tickets?: any[]) {
    const XLSX = await import('xlsx')
    const stats = await new DashboardService().getStats(startDate, endDate)
    const urgent = stats.resolution_by_category?.find((r: any) => r.category === '紧急')?.count || 0
    const normal = stats.resolution_by_category?.find((r: any) => r.category === '普通')?.count || 0
    const inquiry = stats.resolution_by_category?.find((r: any) => r.category === '咨询')?.count || 0

    const wb = XLSX.utils.book_new()

    const summaryData = [
      ['Metric', 'Value'],
      ['Total Tickets', stats.total_tickets],
      ['Open Tickets', stats.open_tickets],
      ['Closed Tickets', stats.total_tickets - stats.open_tickets],
      ['Urgent', urgent],
      ['Normal', normal],
      ['Inquiry', inquiry],
      ['Avg Satisfaction', stats.avg_satisfaction],
      ['Resolution Rate', `${stats.avg_resolution_rate}%`],
    ]
    const ws1 = XLSX.utils.aoa_to_sheet(summaryData)
    XLSX.utils.book_append_sheet(wb, ws1, 'Summary')

    const channelData = [['Date', 'Email', 'Form', 'IM'],
      ...(stats.channel_trend?.slice(-7).map((d: any) => [d.date, d.email, d.form, d.im]) || [])
    ]
    const ws2 = XLSX.utils.aoa_to_sheet(channelData)
    XLSX.utils.book_append_sheet(wb, ws2, 'Channels')

    if (tickets && tickets.length > 0) {
      const ticketData = [
        ['ID', 'Subject', 'Channel', 'Priority', 'Status', 'Agent', 'Created At', 'Satisfaction'],
        ...tickets.map((t: any) => [
          t.id,
          t.subject,
          t.channel,
          t.priority,
          t.status,
          t.agent_name || '',
          t.created_at,
          t.satisfaction || ''
        ])
      ]
      const ws3 = XLSX.utils.aoa_to_sheet(ticketData)
      XLSX.utils.book_append_sheet(wb, ws3, 'Tickets')
    }

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
    return Buffer.from(buf)
  }
}
