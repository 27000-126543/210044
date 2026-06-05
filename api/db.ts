import initSqlJs, { type Database } from 'sql.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { v4 as uuidv4 } from 'uuid'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DB_DIR = path.join(__dirname, '..', 'data')
const DB_PATH = path.join(DB_DIR, 'database.sqlite')

let dbInstance: Database | null = null
let initPromise: Promise<Database> | null = null

const SCHEMA = `
CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    level TEXT DEFAULT 'normal',
    order_no TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    skills TEXT DEFAULT '[]',
    status TEXT DEFAULT 'offline',
    satisfaction_score REAL DEFAULT 5.0,
    resolution_rate REAL DEFAULT 0.0,
    avg_response_time REAL DEFAULT 0.0,
    ticket_count INTEGER DEFAULT 0,
    needs_training INTEGER DEFAULT 0,
    training_scheduled TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    channel TEXT NOT NULL,
    subject TEXT NOT NULL,
    content TEXT NOT NULL,
    priority TEXT DEFAULT 'normal',
    status TEXT DEFAULT 'pending',
    customer_id TEXT NOT NULL,
    customer_level TEXT DEFAULT 'normal',
    customer_name TEXT,
    order_no TEXT,
    agent_id TEXT,
    match_score REAL,
    related_ticket_ids TEXT DEFAULT '[]',
    related_knowledge_ids TEXT DEFAULT '[]',
    satisfaction INTEGER,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    closed_at TEXT
);
CREATE TABLE IF NOT EXISTS knowledge_articles (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT NOT NULL,
    tags TEXT DEFAULT '[]',
    citation_count INTEGER DEFAULT 0,
    is_faq INTEGER DEFAULT 0,
    suggested_from_tickets TEXT DEFAULT '[]',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS citation_records (
    id TEXT PRIMARY KEY,
    ticket_id TEXT NOT NULL,
    knowledge_id TEXT NOT NULL,
    agent_id TEXT NOT NULL,
    cited_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS operation_logs (
    id TEXT PRIMARY KEY,
    agent_id TEXT,
    action TEXT NOT NULL,
    target TEXT,
    detail TEXT,
    timestamp TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS alerts (
    id TEXT PRIMARY KEY,
    type TEXT DEFAULT 'outbreak',
    category TEXT NOT NULL,
    product TEXT,
    threshold INTEGER DEFAULT 10,
    actual_count INTEGER NOT NULL,
    time_window TEXT DEFAULT '1h',
    related_ticket_ids TEXT DEFAULT '[]',
    notified_to TEXT DEFAULT '[]',
    status TEXT DEFAULT 'active',
    created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS training_records (
    id TEXT PRIMARY KEY,
    agent_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    scheduled_at TEXT NOT NULL,
    status TEXT DEFAULT 'scheduled',
    created_at TEXT DEFAULT (datetime('now'))
);
`

function saveDbToFile(db: Database) {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true })
  }
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(DB_PATH, buffer)
}

function loadDbFromFile(): Uint8Array | null {
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH)
    return new Uint8Array(buffer)
  }
  return null
}

function seedData(db: Database) {
  const count = db.exec('SELECT COUNT(*) as cnt FROM customers')
  if (count[0]?.values[0]?.[0] as number > 0) return

  const now = new Date().toISOString()

  const customers = [
    { id: uuidv4(), name: '张三', email: 'zhangsan@example.com', phone: '13800001111', level: 'vip', order_no: 'ORD-2024-001' },
    { id: uuidv4(), name: '李四', email: 'lisi@example.com', phone: '13800002222', level: 'normal', order_no: 'ORD-2024-002' },
    { id: uuidv4(), name: '王五', email: 'wangwu@example.com', phone: '13800003333', level: 'normal', order_no: 'ORD-2024-003' },
    { id: uuidv4(), name: '赵六', email: 'zhaoliu@example.com', phone: '13800004444', level: 'vip', order_no: 'ORD-2024-004' },
    { id: uuidv4(), name: '孙七', email: 'sunqi@example.com', phone: '13800005555', level: 'normal', order_no: 'ORD-2024-005' },
  ]

  const agentIds = [uuidv4(), uuidv4(), uuidv4(), uuidv4(), uuidv4(), uuidv4()]
  const agents = [
    { id: agentIds[0], name: '陈客服', email: 'chen@cs.com', skills: JSON.stringify(['退货', '退款', '投诉']), status: 'online', satisfaction_score: 4.8, resolution_rate: 0.92, avg_response_time: 3.5, ticket_count: 45, needs_training: 0, training_scheduled: null },
    { id: agentIds[1], name: '林客服', email: 'lin@cs.com', skills: JSON.stringify(['安装', '故障', '维修']), status: 'online', satisfaction_score: 4.5, resolution_rate: 0.88, avg_response_time: 5.2, ticket_count: 38, needs_training: 0, training_scheduled: null },
    { id: agentIds[2], name: '黄客服', email: 'huang@cs.com', skills: JSON.stringify(['账户', '登录', '密码']), status: 'online', satisfaction_score: 4.6, resolution_rate: 0.90, avg_response_time: 4.1, ticket_count: 42, needs_training: 0, training_scheduled: null },
    { id: agentIds[3], name: '周客服', email: 'zhou@cs.com', skills: JSON.stringify(['物流', '配送', '快递']), status: 'busy', satisfaction_score: 4.2, resolution_rate: 0.85, avg_response_time: 6.8, ticket_count: 55, needs_training: 0, training_scheduled: null },
    { id: agentIds[4], name: '吴客服', email: 'wu@cs.com', skills: JSON.stringify(['产品咨询', '功能', '使用']), status: 'online', satisfaction_score: 4.7, resolution_rate: 0.91, avg_response_time: 3.8, ticket_count: 40, needs_training: 0, training_scheduled: null },
    { id: agentIds[5], name: '郑客服', email: 'zheng@cs.com', skills: JSON.stringify(['退款', '账户', '投诉']), status: 'offline', satisfaction_score: 3.8, resolution_rate: 0.72, avg_response_time: 8.5, ticket_count: 30, needs_training: 1, training_scheduled: now },
  ]

  const tickets = [
    { id: uuidv4(), channel: 'email', subject: '紧急退款请求', content: '我购买的订单需要紧急退款，产品已经损坏无法使用', priority: 'urgent', status: 'assigned', customer_id: customers[0].id, customer_level: 'vip', customer_name: '张三', order_no: 'ORD-2024-001', agent_id: agentIds[0], match_score: 0.92, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: null, created_at: now, updated_at: now, closed_at: null },
    { id: uuidv4(), channel: 'im', subject: '产品使用咨询', content: '我想了解这个产品的功能和使用方法', priority: 'inquiry', status: 'assigned', customer_id: customers[1].id, customer_level: 'normal', customer_name: '李四', order_no: null, agent_id: agentIds[4], match_score: 0.85, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: null, created_at: now, updated_at: now, closed_at: null },
    { id: uuidv4(), channel: 'form', subject: '投诉物流配送慢', content: '我的订单已经过了预计配送时间还没收到，非常不满', priority: 'urgent', status: 'assigned', customer_id: customers[2].id, customer_level: 'normal', customer_name: '王五', order_no: 'ORD-2024-003', agent_id: agentIds[3], match_score: 0.78, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: null, created_at: now, updated_at: now, closed_at: null },
    { id: uuidv4(), channel: 'email', subject: '账户登录问题', content: '我无法登录我的账户，密码重置也失败了', priority: 'normal', status: 'assigned', customer_id: customers[3].id, customer_level: 'vip', customer_name: '赵六', order_no: null, agent_id: agentIds[2], match_score: 0.88, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: null, created_at: now, updated_at: now, closed_at: null },
    { id: uuidv4(), channel: 'im', subject: '产品安装故障', content: '产品安装时出现故障，错误代码E1002', priority: 'normal', status: 'pending', customer_id: customers[4].id, customer_level: 'normal', customer_name: '孙七', order_no: 'ORD-2024-005', agent_id: null, match_score: null, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: null, created_at: now, updated_at: now, closed_at: null },
    { id: uuidv4(), channel: 'email', subject: '退货申请', content: '产品不满意，要求退货退款', priority: 'normal', status: 'waiting_confirm', customer_id: customers[0].id, customer_level: 'vip', customer_name: '张三', order_no: 'ORD-2024-001', agent_id: agentIds[0], match_score: 0.90, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: null, created_at: now, updated_at: now, closed_at: null },
    { id: uuidv4(), channel: 'form', subject: '如何使用优惠券', content: '咨询如何使用优惠券和积分兑换', priority: 'inquiry', status: 'closed', customer_id: customers[1].id, customer_level: 'normal', customer_name: '李四', order_no: null, agent_id: agentIds[4], match_score: 0.75, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: 4, created_at: now, updated_at: now, closed_at: now },
    { id: uuidv4(), channel: 'im', subject: '紧急投诉产品质量', content: '产品质量严重不合格，要求赔偿', priority: 'urgent', status: 'processing', customer_id: customers[3].id, customer_level: 'vip', customer_name: '赵六', order_no: 'ORD-2024-004', agent_id: agentIds[0], match_score: 0.95, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: null, created_at: now, updated_at: now, closed_at: null },
    { id: uuidv4(), channel: 'email', subject: '配送地址修改', content: '我的配送地址需要修改，订单还没发货', priority: 'inquiry', status: 'closed', customer_id: customers[2].id, customer_level: 'normal', customer_name: '王五', order_no: 'ORD-2024-003', agent_id: agentIds[3], match_score: 0.70, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: 3, created_at: now, updated_at: now, closed_at: now },
    { id: uuidv4(), channel: 'im', subject: '产品功能咨询', content: '想了解产品的高级功能怎么用', priority: 'inquiry', status: 'closed', customer_id: customers[4].id, customer_level: 'normal', customer_name: '孙七', order_no: null, agent_id: agentIds[4], match_score: 0.68, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: 4, created_at: now, updated_at: now, closed_at: now },
    { id: uuidv4(), channel: 'form', subject: '退款进度查询', content: '退款申请已经提交3天了还没到账', priority: 'normal', status: 'processing', customer_id: customers[0].id, customer_level: 'vip', customer_name: '张三', order_no: 'ORD-2024-001', agent_id: agentIds[0], match_score: 0.82, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: null, created_at: now, updated_at: now, closed_at: null },
    { id: uuidv4(), channel: 'email', subject: '密码无法重置', content: '密码重置邮件收不到，账户登录错误', priority: 'normal', status: 'assigned', customer_id: customers[1].id, customer_level: 'normal', customer_name: '李四', order_no: null, agent_id: agentIds[2], match_score: 0.80, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: null, created_at: now, updated_at: now, closed_at: null },
    { id: uuidv4(), channel: 'im', subject: '维修服务咨询', content: '产品损坏需要维修，怎么申请维修服务', priority: 'inquiry', status: 'pending', customer_id: customers[3].id, customer_level: 'vip', customer_name: '赵六', order_no: 'ORD-2024-004', agent_id: null, match_score: null, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: null, created_at: now, updated_at: now, closed_at: null },
    { id: uuidv4(), channel: 'form', subject: '快递丢失投诉', content: '我的快递显示已签收但实际没有收到，投诉物流', priority: 'urgent', status: 'processing', customer_id: customers[2].id, customer_level: 'normal', customer_name: '王五', order_no: 'ORD-2024-003', agent_id: agentIds[3], match_score: 0.87, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: null, created_at: now, updated_at: now, closed_at: null },
    { id: uuidv4(), channel: 'email', subject: '订单取消问题', content: '订单取消后退款什么时候到账', priority: 'normal', status: 'closed', customer_id: customers[4].id, customer_level: 'normal', customer_name: '孙七', order_no: 'ORD-2024-005', agent_id: agentIds[0], match_score: 0.76, related_ticket_ids: '[]', related_knowledge_ids: '[]', satisfaction: 4, created_at: now, updated_at: now, closed_at: now },
  ]

  const knowledgeArticles = [
    { id: uuidv4(), title: '退款流程指南', content: '1. 进入订单详情 2. 点击申请退款 3. 选择退款原因 4. 等待审核 5. 退款到账', category: '退款', tags: JSON.stringify(['退款', '退货', '退款流程']), citation_count: 12, is_faq: 1, suggested_from_tickets: '[]' },
    { id: uuidv4(), title: '账户登录问题排查', content: '1. 检查用户名和密码 2. 清除浏览器缓存 3. 尝试密码重置 4. 联系客服', category: '账户', tags: JSON.stringify(['登录', '密码', '账户']), citation_count: 8, is_faq: 1, suggested_from_tickets: '[]' },
    { id: uuidv4(), title: '产品安装教程', content: '1. 下载安装包 2. 运行安装程序 3. 按向导完成安装 4. 激活许可证', category: '安装', tags: JSON.stringify(['安装', '教程', '激活']), citation_count: 5, is_faq: 0, suggested_from_tickets: '[]' },
    { id: uuidv4(), title: '物流配送说明', content: '标准配送3-5个工作日，加急配送1-2个工作日。配送范围覆盖全国。', category: '物流', tags: JSON.stringify(['物流', '配送', '快递']), citation_count: 6, is_faq: 0, suggested_from_tickets: '[]' },
    { id: uuidv4(), title: '产品使用手册', content: '详细介绍产品各功能模块的使用方法，包括基础功能和高级功能。', category: '产品', tags: JSON.stringify(['使用', '功能', '教程']), citation_count: 10, is_faq: 1, suggested_from_tickets: '[]' },
    { id: uuidv4(), title: '投诉处理流程', content: '1. 记录投诉内容 2. 分类投诉类型 3. 分配处理人员 4. 跟进处理进度 5. 回访确认', category: '投诉', tags: JSON.stringify(['投诉', '处理', '流程']), citation_count: 7, is_faq: 0, suggested_from_tickets: '[]' },
    { id: uuidv4(), title: '维修服务申请', content: '1. 提交维修申请 2. 客服确认 3. 寄回产品 4. 维修处理 5. 寄回客户', category: '维修', tags: JSON.stringify(['维修', '损坏', '售后']), citation_count: 4, is_faq: 0, suggested_from_tickets: '[]' },
    { id: uuidv4(), title: '优惠券使用说明', content: '1. 领取优惠券 2. 下单时选择优惠券 3. 确认抵扣金额 4. 完成支付', category: '优惠', tags: JSON.stringify(['优惠券', '积分', '兑换']), citation_count: 3, is_faq: 1, suggested_from_tickets: '[]' },
    { id: uuidv4(), title: '订单取消与修改', content: '未发货订单可直接取消，已发货订单需等收货后退货。地址修改需联系客服。', category: '订单', tags: JSON.stringify(['订单', '取消', '修改']), citation_count: 9, is_faq: 0, suggested_from_tickets: '[]' },
    { id: uuidv4(), title: 'VIP客户专属服务', content: 'VIP客户享有优先处理、专属客服、免费加急配送等特权。', category: 'VIP', tags: JSON.stringify(['VIP', '专属', '优先']), citation_count: 2, is_faq: 0, suggested_from_tickets: '[]' },
  ]

  const insertCustomer = db.prepare('INSERT INTO customers VALUES (?, ?, ?, ?, ?, ?, ?)')
  for (const c of customers) {
    insertCustomer.run([c.id, c.name, c.email, c.phone, c.level, c.order_no, now])
  }
  insertCustomer.free()

  const insertAgent = db.prepare('INSERT INTO agents VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
  for (const a of agents) {
    insertAgent.run([a.id, a.name, a.email, a.skills, a.status, a.satisfaction_score, a.resolution_rate, a.avg_response_time, a.ticket_count, a.needs_training, a.training_scheduled, now])
  }
  insertAgent.free()

  const insertTicket = db.prepare('INSERT INTO tickets VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
  for (const t of tickets) {
    insertTicket.run([t.id, t.channel, t.subject, t.content, t.priority, t.status, t.customer_id, t.customer_level, t.customer_name, t.order_no, t.agent_id, t.match_score, t.related_ticket_ids, t.related_knowledge_ids, t.satisfaction, t.created_at, t.updated_at, t.closed_at])
  }
  insertTicket.free()

  const insertKnowledge = db.prepare('INSERT INTO knowledge_articles VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
  for (const k of knowledgeArticles) {
    insertKnowledge.run([k.id, k.title, k.content, k.category, k.tags, k.citation_count, k.is_faq, k.suggested_from_tickets, now, now])
  }
  insertKnowledge.free()

  const citationRecords = [
    { id: uuidv4(), ticket_id: tickets[0].id, knowledge_id: knowledgeArticles[0].id, agent_id: agentIds[0] },
    { id: uuidv4(), ticket_id: tickets[3].id, knowledge_id: knowledgeArticles[1].id, agent_id: agentIds[2] },
    { id: uuidv4(), ticket_id: tickets[5].id, knowledge_id: knowledgeArticles[0].id, agent_id: agentIds[0] },
    { id: uuidv4(), ticket_id: tickets[7].id, knowledge_id: knowledgeArticles[5].id, agent_id: agentIds[0] },
    { id: uuidv4(), ticket_id: tickets[10].id, knowledge_id: knowledgeArticles[0].id, agent_id: agentIds[0] },
    { id: uuidv4(), ticket_id: tickets[6].id, knowledge_id: knowledgeArticles[7].id, agent_id: agentIds[4] },
  ]

  const insertCitation = db.prepare('INSERT INTO citation_records VALUES (?, ?, ?, ?, ?)')
  for (const c of citationRecords) {
    insertCitation.run([c.id, c.ticket_id, c.knowledge_id, c.agent_id, now])
  }
  insertCitation.free()

  const operationLogs = [
    { id: uuidv4(), agent_id: agentIds[0], action: 'ticket_assigned', target: tickets[0].id, detail: '分配工单：紧急退款请求' },
    { id: uuidv4(), agent_id: agentIds[4], action: 'ticket_assigned', target: tickets[1].id, detail: '分配工单：产品使用咨询' },
    { id: uuidv4(), agent_id: agentIds[3], action: 'ticket_assigned', target: tickets[2].id, detail: '分配工单：投诉物流配送慢' },
    { id: uuidv4(), agent_id: agentIds[2], action: 'ticket_assigned', target: tickets[3].id, detail: '分配工单：账户登录问题' },
    { id: uuidv4(), agent_id: agentIds[0], action: 'ticket_resolved', target: tickets[5].id, detail: '解决工单：退货申请' },
    { id: uuidv4(), agent_id: agentIds[4], action: 'ticket_closed', target: tickets[6].id, detail: '关闭工单：如何使用优惠券' },
    { id: uuidv4(), agent_id: agentIds[0], action: 'knowledge_cited', target: knowledgeArticles[0].id, detail: '引用知识库文章：退款流程指南' },
    { id: uuidv4(), agent_id: agentIds[2], action: 'knowledge_cited', target: knowledgeArticles[1].id, detail: '引用知识库文章：账户登录问题排查' },
  ]

  const insertLog = db.prepare('INSERT INTO operation_logs VALUES (?, ?, ?, ?, ?, ?)')
  for (const l of operationLogs) {
    insertLog.run([l.id, l.agent_id, l.action, l.target, l.detail, now])
  }
  insertLog.free()

  saveDbToFile(db)
}

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance
  if (initPromise) return initPromise

  initPromise = (async () => {
    const SQL = await initSqlJs()
    const fileData = loadDbFromFile()
    dbInstance = fileData ? new SQL.Database(fileData) : new SQL.Database()

    dbInstance.run(SCHEMA)
    seedData(dbInstance)
    saveDbToFile(dbInstance)

    const saveInterval = setInterval(() => {
      if (dbInstance) {
        try {
          saveDbToFile(dbInstance)
        } catch {
          clearInterval(saveInterval)
        }
      }
    }, 30000)

    return dbInstance
  })()

  return initPromise
}

export { saveDbToFile }
