import { getDb, saveDbToFile } from './db.js'
import { v4 as uuidv4 } from 'uuid'
import type Database from 'sql.js'

function parseRow(row: any, jsonFields: string[] = []) {
  if (!row) return row
  const result = { ...row }
  for (const field of jsonFields) {
    if (result[field] && typeof result[field] === 'string') {
      try { result[field] = JSON.parse(result[field]) } catch { result[field] = [] }
    }
  }
  return result
}

function queryAll(stmt: string, params: any[] = [], jsonFields: string[] = []): any[] {
  return []
}

async function runQuery(sql: string, params: any[] = [], jsonFields: string[] = []): Promise<any[]> {
  const db = await getDb()
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const results: any[] = []
  while (stmt.step()) {
    const row = stmt.getAsObject()
    results.push(parseRow(row, jsonFields))
  }
  stmt.free()
  return results
}

async function runOne(sql: string, params: any[] = [], jsonFields: string[] = []): Promise<any | null> {
  const results = await runQuery(sql, params, jsonFields)
  return results[0] || null
}

async function runExec(sql: string, params: any[] = []): Promise<void> {
  const db = await getDb()
  db.run(sql, params)
  saveDbToFile(db)
}

export const TicketRepo = {
  async create(data: any) {
    const id = uuidv4()
    const now = new Date().toISOString()
    await runExec(
      'INSERT INTO tickets (id, channel, subject, content, priority, status, customer_id, customer_level, customer_name, order_no, agent_id, match_score, related_ticket_ids, related_knowledge_ids, satisfaction, created_at, updated_at, closed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, data.channel, data.subject, data.content, data.priority || 'normal', data.status || 'pending', data.customer_id, data.customer_level || 'normal', data.customer_name || null, data.order_no || null, data.agent_id || null, data.match_score || null, JSON.stringify(data.related_ticket_ids || []), JSON.stringify(data.related_knowledge_ids || []), data.satisfaction || null, now, now, null]
    )
    return runOne('SELECT * FROM tickets WHERE id = ?', [id], ['related_ticket_ids', 'related_knowledge_ids'])
  },

  async findById(id: string) {
    return runOne('SELECT * FROM tickets WHERE id = ?', [id], ['related_ticket_ids', 'related_knowledge_ids'])
  },

  async update(id: string, data: any) {
    const fields: string[] = []
    const values: any[] = []
    const allowedFields = ['channel', 'subject', 'content', 'priority', 'status', 'customer_id', 'customer_level', 'customer_name', 'order_no', 'agent_id', 'match_score', 'satisfaction', 'closed_at']
    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        fields.push(`${field} = ?`)
        values.push(data[field])
      }
    }
    if (data.related_ticket_ids !== undefined) {
      fields.push('related_ticket_ids = ?')
      values.push(JSON.stringify(data.related_ticket_ids))
    }
    if (data.related_knowledge_ids !== undefined) {
      fields.push('related_knowledge_ids = ?')
      values.push(JSON.stringify(data.related_knowledge_ids))
    }
    if (fields.length === 0) return this.findById(id)
    fields.push('updated_at = ?')
    values.push(new Date().toISOString())
    values.push(id)
    await runExec(`UPDATE tickets SET ${fields.join(', ')} WHERE id = ?`, values)
    return this.findById(id)
  },

  async findMany(filters: { status?: string; channel?: string; priority?: string; agentId?: string; search?: string; page?: number; limit?: number }) {
    const conditions: string[] = []
    const params: any[] = []
    if (filters.status) { conditions.push('status = ?'); params.push(filters.status) }
    if (filters.channel) { conditions.push('channel = ?'); params.push(filters.channel) }
    if (filters.priority) { conditions.push('priority = ?'); params.push(filters.priority) }
    if (filters.agentId) { conditions.push('agent_id = ?'); params.push(filters.agentId) }
    if (filters.search) { conditions.push('(subject LIKE ? OR content LIKE ?)'); params.push(`%${filters.search}%`, `%${filters.search}%`) }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    const page = filters.page || 1
    const limit = filters.limit || 20
    const offset = (page - 1) * limit

    const totalResult = await runOne(`SELECT COUNT(*) as count FROM tickets ${where}`, params)
    const total = totalResult?.count || 0
    const rows = await runQuery(`SELECT * FROM tickets ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, limit, offset], ['related_ticket_ids', 'related_knowledge_ids'])

    return { data: rows, total, page, limit }
  },

  async countByCategory(since: string) {
    return runQuery('SELECT subject, content, COUNT(*) as count FROM tickets WHERE created_at >= ? GROUP BY subject, content', [since])
  },

  async close(id: string, satisfaction?: number) {
    const now = new Date().toISOString()
    const updateData: any = { status: 'closed', closed_at: now }
    if (satisfaction !== undefined) updateData.satisfaction = satisfaction
    return this.update(id, updateData)
  }
}

export const KnowledgeRepo = {
  async create(data: any) {
    const id = uuidv4()
    const now = new Date().toISOString()
    await runExec(
      'INSERT INTO knowledge_articles (id, title, content, category, tags, citation_count, is_faq, suggested_from_tickets, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, data.title, data.content, data.category, JSON.stringify(data.tags || []), data.citation_count || 0, data.is_faq || 0, JSON.stringify(data.suggested_from_tickets || []), now, now]
    )
    return runOne('SELECT * FROM knowledge_articles WHERE id = ?', [id], ['tags', 'suggested_from_tickets'])
  },

  async findById(id: string) {
    return runOne('SELECT * FROM knowledge_articles WHERE id = ?', [id], ['tags', 'suggested_from_tickets'])
  },

  async update(id: string, data: any) {
    const fields: string[] = []
    const values: any[] = []
    const allowedFields = ['title', 'content', 'category', 'citation_count', 'is_faq']
    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        fields.push(`${field} = ?`)
        values.push(data[field])
      }
    }
    if (data.tags !== undefined) {
      fields.push('tags = ?')
      values.push(JSON.stringify(data.tags))
    }
    if (data.suggested_from_tickets !== undefined) {
      fields.push('suggested_from_tickets = ?')
      values.push(JSON.stringify(data.suggested_from_tickets))
    }
    if (fields.length === 0) return this.findById(id)
    fields.push('updated_at = ?')
    values.push(new Date().toISOString())
    values.push(id)
    await runExec(`UPDATE knowledge_articles SET ${fields.join(', ')} WHERE id = ?`, values)
    return this.findById(id)
  },

  async delete(id: string) {
    await runExec('DELETE FROM knowledge_articles WHERE id = ?', [id])
  },

  async findMany(filters: { category?: string; search?: string; isFaq?: number; page?: number; limit?: number }) {
    const conditions: string[] = []
    const params: any[] = []
    if (filters.category) { conditions.push('category = ?'); params.push(filters.category) }
    if (filters.search) { conditions.push('(title LIKE ? OR content LIKE ?)'); params.push(`%${filters.search}%`, `%${filters.search}%`) }
    if (filters.isFaq !== undefined) { conditions.push('is_faq = ?'); params.push(filters.isFaq) }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    const page = filters.page || 1
    const limit = filters.limit || 20
    const offset = (page - 1) * limit

    const totalResult = await runOne(`SELECT COUNT(*) as count FROM knowledge_articles ${where}`, params)
    const total = totalResult?.count || 0
    const rows = await runQuery(`SELECT * FROM knowledge_articles ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, limit, offset], ['tags', 'suggested_from_tickets'])

    return { data: rows, total, page, limit }
  },

  async getRecommendations(keywords: string[], tags: string[]) {
    const db = await getDb()
    const allArticles = await runQuery('SELECT * FROM knowledge_articles', [], ['tags', 'suggested_from_tickets'])
    const scored = allArticles.map(article => {
      let score = 0
      const lowerTitle = article.title.toLowerCase()
      const lowerContent = article.content.toLowerCase()
      for (const kw of keywords) {
        if (lowerTitle.includes(kw.toLowerCase())) score += 3
        if (lowerContent.includes(kw.toLowerCase())) score += 1
      }
      const articleTags: string[] = article.tags || []
      for (const tag of tags) {
        if (articleTags.some(t => t.toLowerCase() === tag.toLowerCase())) score += 2
      }
      return { ...article, match_score: score }
    })
    return scored.filter(a => a.match_score > 0).sort((a, b) => b.match_score - a.match_score).slice(0, 5)
  },

  async getFrequent() {
    return runQuery('SELECT * FROM knowledge_articles WHERE citation_count > 0 ORDER BY citation_count DESC LIMIT 10', [], ['tags', 'suggested_from_tickets'])
  },

  async incrementCitation(id: string) {
    await runExec('UPDATE knowledge_articles SET citation_count = citation_count + 1, updated_at = ? WHERE id = ?', [new Date().toISOString(), id])
    return this.findById(id)
  },

  async promoteFaq(id: string) {
    await runExec('UPDATE knowledge_articles SET is_faq = 1, updated_at = ? WHERE id = ?', [new Date().toISOString(), id])
    return this.findById(id)
  }
}

export const AgentRepo = {
  async findById(id: string) {
    return runOne('SELECT * FROM agents WHERE id = ?', [id], ['skills'])
  },

  async findMany() {
    return runQuery('SELECT * FROM agents ORDER BY name', [], ['skills'])
  },

  async create(data: any) {
    const id = uuidv4()
    const now = new Date().toISOString()
    await runExec(
      'INSERT INTO agents (id, name, email, skills, status, satisfaction_score, resolution_rate, avg_response_time, ticket_count, needs_training, training_scheduled, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, data.name, data.email, JSON.stringify(data.skills || []), data.status || 'offline', data.satisfaction_score || 5.0, data.resolution_rate || 0.0, data.avg_response_time || 0.0, data.ticket_count || 0, data.needs_training || 0, data.training_scheduled || null, now]
    )
    return runOne('SELECT * FROM agents WHERE id = ?', [id], ['skills'])
  },

  async updateStatus(id: string, status: string) {
    await runExec('UPDATE agents SET status = ? WHERE id = ?', [status, id])
    return this.findById(id)
  },

  async updateSkills(id: string, skills: string[]) {
    await runExec('UPDATE agents SET skills = ? WHERE id = ?', [JSON.stringify(skills), id])
    return this.findById(id)
  },

  async updateScore(id: string, satisfactionScore: number) {
    await runExec('UPDATE agents SET satisfaction_score = ? WHERE id = ?', [satisfactionScore, id])
    return this.findById(id)
  },

  async incrementTicketCount(id: string) {
    await runExec('UPDATE agents SET ticket_count = ticket_count + 1 WHERE id = ?', [id])
  },

  async updateResolutionRate(id: string, rate: number) {
    await runExec('UPDATE agents SET resolution_rate = ? WHERE id = ?', [rate, id])
  },

  async setNeedsTraining(id: string, needsTraining: number, scheduledAt?: string) {
    await runExec('UPDATE agents SET needs_training = ?, training_scheduled = ? WHERE id = ?', [needsTraining, scheduledAt || null, id])
  },

  async getOnlineAgents() {
    return runQuery("SELECT * FROM agents WHERE status IN ('online', 'busy')", [], ['skills'])
  },

  async getBySkills(skills: string[]) {
    const agents = await runQuery("SELECT * FROM agents WHERE status IN ('online', 'busy')", [], ['skills'])
    return agents.filter(agent => {
      const agentSkills: string[] = agent.skills || []
      return skills.some(s => agentSkills.some(as => as.includes(s)))
    })
  },

  async getPerformance() {
    return runQuery('SELECT id, name, satisfaction_score, resolution_rate, avg_response_time, ticket_count, needs_training FROM agents ORDER BY satisfaction_score DESC', [])
  }
}

export const CustomerRepo = {
  async findById(id: string) {
    return runOne('SELECT * FROM customers WHERE id = ?', [id])
  },

  async findByEmail(email: string) {
    return runOne('SELECT * FROM customers WHERE email = ?', [email])
  },

  async findByOrderNo(orderNo: string) {
    return runOne('SELECT * FROM customers WHERE order_no = ?', [orderNo])
  },

  async findMany() {
    return runQuery('SELECT * FROM customers ORDER BY created_at DESC')
  },

  async create(data: any) {
    const id = uuidv4()
    const now = new Date().toISOString()
    await runExec(
      'INSERT INTO customers (id, name, email, phone, level, order_no, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, data.name, data.email || null, data.phone || null, data.level || 'normal', data.order_no || null, now]
    )
    return runOne('SELECT * FROM customers WHERE id = ?', [id])
  },

  async update(id: string, data: any) {
    const fields: string[] = []
    const values: any[] = []
    const allowedFields = ['name', 'email', 'phone', 'level', 'order_no']
    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        fields.push(`${field} = ?`)
        values.push(data[field])
      }
    }
    if (fields.length === 0) return this.findById(id)
    values.push(id)
    await runExec(`UPDATE customers SET ${fields.join(', ')} WHERE id = ?`, values)
    return this.findById(id)
  }
}

export const AlertRepo = {
  async create(data: any) {
    const id = uuidv4()
    const now = new Date().toISOString()
    await runExec(
      'INSERT INTO alerts (id, type, category, product, threshold, actual_count, time_window, related_ticket_ids, notified_to, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, data.type || 'outbreak', data.category, data.product || null, data.threshold || 10, data.actual_count, data.time_window || '1h', JSON.stringify(data.related_ticket_ids || []), JSON.stringify(data.notified_to || []), data.status || 'active', now]
    )
    return runOne('SELECT * FROM alerts WHERE id = ?', [id], ['related_ticket_ids', 'notified_to'])
  },

  async findById(id: string) {
    return runOne('SELECT * FROM alerts WHERE id = ?', [id], ['related_ticket_ids', 'notified_to'])
  },

  async findMany(status?: string) {
    const conditions: string[] = []
    const params: any[] = []
    if (status) { conditions.push('status = ?'); params.push(status) }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    return runQuery(`SELECT * FROM alerts ${where} ORDER BY created_at DESC`, params, ['related_ticket_ids', 'notified_to'])
  },

  async acknowledge(id: string) {
    await runExec('UPDATE alerts SET status = ? WHERE id = ?', ['acknowledged', id])
    return this.findById(id)
  }
}

export const LogRepo = {
  async create(data: { agent_id?: string; action: string; target?: string; detail?: string }) {
    const id = uuidv4()
    const now = new Date().toISOString()
    await runExec(
      'INSERT INTO operation_logs (id, agent_id, action, target, detail, timestamp) VALUES (?, ?, ?, ?, ?, ?)',
      [id, data.agent_id || null, data.action, data.target || null, data.detail || null, now]
    )
    return runOne('SELECT * FROM operation_logs WHERE id = ?', [id])
  },

  async findMany(filters: { agentId?: string; action?: string; startDate?: string; endDate?: string; page?: number; limit?: number }) {
    const conditions: string[] = []
    const params: any[] = []
    if (filters.agentId) { conditions.push('agent_id = ?'); params.push(filters.agentId) }
    if (filters.action) { conditions.push('action = ?'); params.push(filters.action) }
    if (filters.startDate) { conditions.push('timestamp >= ?'); params.push(filters.startDate) }
    if (filters.endDate) { conditions.push('timestamp <= ?'); params.push(filters.endDate) }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    const page = filters.page || 1
    const limit = filters.limit || 20
    const offset = (page - 1) * limit

    const totalResult = await runOne(`SELECT COUNT(*) as count FROM operation_logs ${where}`, params)
    const total = totalResult?.count || 0
    const rows = await runQuery(`SELECT * FROM operation_logs ${where} ORDER BY timestamp DESC LIMIT ? OFFSET ?`, [...params, limit, offset])

    return { data: rows, total, page, limit }
  }
}

export const TrainingRepo = {
  async create(data: { agent_id: string; reason: string; scheduled_at: string }) {
    const id = uuidv4()
    const now = new Date().toISOString()
    await runExec(
      'INSERT INTO training_records (id, agent_id, reason, scheduled_at, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, data.agent_id, data.reason, data.scheduled_at, 'scheduled', now]
    )
    return runOne('SELECT * FROM training_records WHERE id = ?', [id])
  },

  async findByAgent(agentId: string) {
    return runQuery('SELECT * FROM training_records WHERE agent_id = ? ORDER BY scheduled_at DESC', [agentId])
  }
}

export const CitationRepo = {
  async create(data: { ticket_id: string; knowledge_id: string; agent_id: string }) {
    const id = uuidv4()
    const now = new Date().toISOString()
    await runExec(
      'INSERT INTO citation_records (id, ticket_id, knowledge_id, agent_id, cited_at) VALUES (?, ?, ?, ?, ?)',
      [id, data.ticket_id, data.knowledge_id, data.agent_id, now]
    )
    return runOne('SELECT * FROM citation_records WHERE id = ?', [id])
  },

  async countByKnowledge(knowledgeId: string, since?: string) {
    const sinceDate = since || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const result = await runOne('SELECT COUNT(*) as count FROM citation_records WHERE knowledge_id = ? AND cited_at >= ?', [knowledgeId, sinceDate])
    return result?.count || 0
  }
}
