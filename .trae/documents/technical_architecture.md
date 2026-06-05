## 1. 架构设计

```mermaid
graph TB
    subgraph 前端["前端 React + Vite"]
        A["工单总览页"]
        B["工单处理页"]
        C["知识库管理页"]
        D["客服管理页"]
        E["数据看板页"]
        F["预警中心页"]
        G["历史查询页"]
    end

    subgraph 后端["后端 Express + TypeScript"]
        H["工单服务"]
        I["分类引擎"]
        J["分配引擎"]
        K["知识库服务"]
        L["客服管理服务"]
        M["统计服务"]
        N["预警服务"]
        O["导出服务"]
    end

    subgraph 数据层["数据层 SQLite"]
        P["工单表"]
        Q["知识库表"]
        R["客服表"]
        S["客户表"]
        T["操作日志表"]
        U["预警记录表"]
    end

    A --> H
    B --> H
    B --> K
    C --> K
    D --> L
    E --> M
    F --> N
    G --> H

    H --> I
    H --> J
    H --> P
    K --> Q
    L --> R
    M --> P
    N --> U
    O --> P

    H --> T
    K --> T
    L --> T
```

## 2. 技术说明

- **前端**：React@18 + TailwindCSS@3 + Vite + Zustand + Recharts（图表）+ React Router
- **初始化工具**：vite-init（react-express-ts模板）
- **后端**：Express@4 + TypeScript（ESM）
- **数据库**：SQLite（better-sqlite3），轻量级本地存储
- **图表**：Recharts（数据看板可视化）
- **导出**：jsPDF（PDF导出）+ xlsx（Excel导出）
- **调度**：node-cron（凌晨定时任务）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 工单总览页，默认首页，展示看板视图和工单列表 |
| /ticket/:id | 工单处理页，工单详情+知识库联动 |
| /knowledge | 知识库管理页，知识条目列表和管理 |
| /knowledge/new | 新建知识条目 |
| /knowledge/:id/edit | 编辑知识条目 |
| /agents | 客服管理页，在线状态和绩效 |
| /dashboard | 数据看板页，统计图表和导出 |
| /alerts | 预警中心页，预警列表和汇总 |
| /history | 历史查询页，组合查询和导出 |

## 4. API定义

### 4.1 工单相关

```typescript
interface Ticket {
  id: string
  channel: "email" | "form" | "im"
  subject: string
  content: string
  priority: "urgent" | "normal" | "inquiry"
  status: "pending" | "assigned" | "processing" | "waiting_confirm" | "closed"
  customerId: string
  customerName: string
  customerLevel: "vip" | "normal" | "new"
  orderNo: string | null
  assignedAgentId: string | null
  matchScore: number | null
  relatedTicketIds: string[]
  relatedKnowledgeIds: string[]
  satisfaction: number | null
  createdAt: string
  updatedAt: string
  closedAt: string | null
}

// GET /api/tickets - 获取工单列表（支持筛选）
// GET /api/tickets/:id - 获取工单详情
// POST /api/tickets - 创建工单（多渠道接入）
// PUT /api/tickets/:id - 更新工单
// PUT /api/tickets/:id/assign - 分配工单
// POST /api/tickets/:id/cite - 引用知识库
// POST /api/tickets/:id/satisfaction - 提交满意度
```

### 4.2 知识库相关

```typescript
interface KnowledgeArticle {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  citationCount: number
  isFaq: boolean
  suggestedFromTickets: string[]
  createdAt: string
  updatedAt: string
}

// GET /api/knowledge - 获取知识库列表
// GET /api/knowledge/:id - 获取知识详情
// POST /api/knowledge - 创建知识条目
// PUT /api/knowledge/:id - 更新知识条目
// DELETE /api/knowledge/:id - 删除知识条目
// GET /api/knowledge/recommend?ticketId=xxx - 根据工单推荐知识
// GET /api/knowledge/frequent - 获取高频引用知识
// POST /api/knowledge/promote-faq - 升级为FAQ
```

### 4.3 客服相关

```typescript
interface Agent {
  id: string
  name: string
  email: string
  skills: string[]
  status: "online" | "busy" | "offline"
  satisfactionScore: number
  resolutionRate: number
  avgResponseTime: number
  ticketCount: number
  needsTraining: boolean
  trainingScheduled: string | null
}

// GET /api/agents - 获取客服列表
// GET /api/agents/:id - 获取客服详情
// PUT /api/agents/:id/status - 更新在线状态
// PUT /api/agents/:id/skills - 更新技能标签
// POST /api/agents/:id/training - 安排培训
// GET /api/agents/performance - 获取绩效概览
```

### 4.4 统计与看板

```typescript
interface DashboardStats {
  ticketCountByChannel: { channel: string; count: number; date: string }[]
  avgFirstResponseTime: { date: string; avgMinutes: number }[]
  resolutionRateByCategory: { category: string; rate: number }[]
  satisfactionTrend: { date: string; score: number }[]
  totalTickets: number
  openTickets: number
  avgSatisfaction: number
  avgResolutionRate: number
}

// GET /api/dashboard/stats - 获取看板统计数据
// GET /api/dashboard/export/pdf - 导出PDF
// GET /api/dashboard/export/excel - 导出Excel
```

### 4.5 预警相关

```typescript
interface Alert {
  id: string
  type: "outbreak"
  category: string
  product: string
  threshold: number
  actualCount: number
  timeWindow: string
  relatedTicketIds: string[]
  notifiedTo: string[]
  status: "active" | "acknowledged" | "resolved"
  createdAt: string
}

// GET /api/alerts - 获取预警列表
// PUT /api/alerts/:id/acknowledge - 确认预警
// GET /api/alerts/:id/analysis - 获取预警汇总分析
```

### 4.6 历史查询与日志

```typescript
interface OperationLog {
  id: string
  agentId: string
  action: string
  target: string
  detail: string
  timestamp: string
}

// GET /api/history/tickets - 组合查询工单
// GET /api/history/logs - 查询操作日志
// POST /api/history/export - 批量导出工单
```

### 4.7 智能引擎

```typescript
// POST /api/engine/classify - 智能分类
// POST /api/engine/assign - 智能分配
// POST /api/engine/check-outbreak - 检查是否触发预警
// POST /api/engine/check-faq - 检查是否需要升级FAQ
```

## 5. 服务端架构图

```mermaid
graph LR
    A["Controller层"] --> B["Service层"]
    B --> C["Repository层"]
    C --> D["SQLite数据库"]
    
    subgraph Controller
        A1["TicketController"]
        A2["KnowledgeController"]
        A3["AgentController"]
        A4["DashboardController"]
        A5["AlertController"]
        A6["EngineController"]
    end

    subgraph Service
        B1["TicketService"]
        B2["KnowledgeService"]
        B3["AgentService"]
        B4["DashboardService"]
        B5["AlertService"]
        B6["ClassifyEngine"]
        B7["AssignEngine"]
        B8["OutbreakDetector"]
    end

    subgraph Repository
        C1["TicketRepo"]
        C2["KnowledgeRepo"]
        C3["AgentRepo"]
        C4["LogRepo"]
        C5["AlertRepo"]
    end
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    Customer ||--o{ Ticket : "提交"
    Ticket }o--|| Agent : "分配"
    Ticket }o--o| KnowledgeArticle : "关联"
    Agent ||--o{ OperationLog : "操作"
    Agent ||--o{ TrainingRecord : "培训"
    Alert ||--o{ Ticket : "关联"
    KnowledgeArticle ||--o{ CitationRecord : "引用"

    Customer {
        string id PK
        string name
        string email
        string phone
        string level
        string orderNo
    }

    Ticket {
        string id PK
        string channel
        string subject
        string content
        string priority
        string status
        string customerId FK
        string agentId FK
        number matchScore
        number satisfaction
        datetime createdAt
        datetime closedAt
    }

    KnowledgeArticle {
        string id PK
        string title
        string content
        string category
        boolean isFaq
        number citationCount
        datetime createdAt
    }

    Agent {
        string id PK
        string name
        string skills
        string status
        number satisfactionScore
        number resolutionRate
        number avgResponseTime
        boolean needsTraining
    }

    CitationRecord {
        string id PK
        string ticketId FK
        string knowledgeId FK
        string agentId FK
        datetime citedAt
    }

    OperationLog {
        string id PK
        string agentId FK
        string action
        string target
        string detail
        datetime timestamp
    }

    Alert {
        string id PK
        string type
        string category
        number threshold
        number actualCount
        string status
        datetime createdAt
    }

    TrainingRecord {
        string id PK
        string agentId FK
        string reason
        string scheduledAt
        string status
    }
```

### 6.2 数据定义语言

```sql
CREATE TABLE customers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    level TEXT DEFAULT 'normal' CHECK(level IN ('vip', 'normal', 'new')),
    order_no TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE agents (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    skills TEXT DEFAULT '[]',
    status TEXT DEFAULT 'offline' CHECK(status IN ('online', 'busy', 'offline')),
    satisfaction_score REAL DEFAULT 5.0,
    resolution_rate REAL DEFAULT 0.0,
    avg_response_time REAL DEFAULT 0.0,
    ticket_count INTEGER DEFAULT 0,
    needs_training INTEGER DEFAULT 0,
    training_scheduled TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE tickets (
    id TEXT PRIMARY KEY,
    channel TEXT NOT NULL CHECK(channel IN ('email', 'form', 'im')),
    subject TEXT NOT NULL,
    content TEXT NOT NULL,
    priority TEXT DEFAULT 'normal' CHECK(priority IN ('urgent', 'normal', 'inquiry')),
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'assigned', 'processing', 'waiting_confirm', 'closed')),
    customer_id TEXT NOT NULL REFERENCES customers(id),
    customer_level TEXT DEFAULT 'normal',
    order_no TEXT,
    agent_id TEXT REFERENCES agents(id),
    match_score REAL,
    related_ticket_ids TEXT DEFAULT '[]',
    related_knowledge_ids TEXT DEFAULT '[]',
    satisfaction INTEGER CHECK(satisfaction IS NULL OR (satisfaction >= 1 AND satisfaction <= 5)),
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    closed_at TEXT
);

CREATE INDEX idx_tickets_status ON tickets(status);
CREATE INDEX idx_tickets_channel ON tickets(channel);
CREATE INDEX idx_tickets_priority ON tickets(priority);
CREATE INDEX idx_tickets_agent ON tickets(agent_id);
CREATE INDEX idx_tickets_created ON tickets(created_at);

CREATE TABLE knowledge_articles (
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

CREATE INDEX idx_knowledge_category ON knowledge_articles(category);
CREATE INDEX idx_knowledge_faq ON knowledge_articles(is_faq);

CREATE TABLE citation_records (
    id TEXT PRIMARY KEY,
    ticket_id TEXT NOT NULL REFERENCES tickets(id),
    knowledge_id TEXT NOT NULL REFERENCES knowledge_articles(id),
    agent_id TEXT NOT NULL REFERENCES agents(id),
    cited_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_citations_knowledge ON citation_records(knowledge_id);
CREATE INDEX idx_citations_ticket ON citation_records(ticket_id);

CREATE TABLE operation_logs (
    id TEXT PRIMARY KEY,
    agent_id TEXT REFERENCES agents(id),
    action TEXT NOT NULL,
    target TEXT,
    detail TEXT,
    timestamp TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_logs_agent ON operation_logs(agent_id);
CREATE INDEX idx_logs_timestamp ON operation_logs(timestamp);

CREATE TABLE alerts (
    id TEXT PRIMARY KEY,
    type TEXT DEFAULT 'outbreak',
    category TEXT NOT NULL,
    product TEXT,
    threshold INTEGER DEFAULT 10,
    actual_count INTEGER NOT NULL,
    time_window TEXT DEFAULT '1h',
    related_ticket_ids TEXT DEFAULT '[]',
    notified_to TEXT DEFAULT '[]',
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'acknowledged', 'resolved')),
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE training_records (
    id TEXT PRIMARY KEY,
    agent_id TEXT NOT NULL REFERENCES agents(id),
    reason TEXT NOT NULL,
    scheduled_at TEXT NOT NULL,
    status TEXT DEFAULT 'scheduled' CHECK(status IN ('scheduled', 'completed', 'cancelled')),
    created_at TEXT DEFAULT (datetime('now'))
);
```
