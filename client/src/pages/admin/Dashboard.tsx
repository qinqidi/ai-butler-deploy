import { Card, Row, Col, Table, Tag, Button } from 'antd'
import {
  ShoppingOutlined, ClockCircleOutlined, DollarOutlined,
  FileTextOutlined, ArrowRightOutlined,
} from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Area, AreaChart } from 'recharts'
import api from '../../services/api'
import dayjs from 'dayjs'

const statusMap: Record<string, { color: string; bg: string; label: string }> = {
  pending:     { color: '#D97706', bg: '#FFFBEB', label: '待处理' },
  quoted:      { color: '#2563EB', bg: '#EFF6FF', label: '已报价' },
  confirmed:   { color: '#0891B2', bg: '#ECFEFF', label: '已确认' },
  in_progress: { color: '#2563EB', bg: '#EFF6FF', label: '进行中' },
  review:      { color: '#7C3AED', bg: '#F5F3FF', label: '待验收' },
  delivered:   { color: '#059669', bg: '#F0FDF4', label: '已完成' },
  closed:      { color: '#64748B', bg: '#F1F5F9', label: '已关闭' },
  cancelled:   { color: '#DC2626', bg: '#FEF2F2', label: '已取消' },
}

const statCards = [
  { key: 'todayOrders', title: '今日新单', icon: <FileTextOutlined />, color: '#2563EB', bg: '#EFF6FF' },
  { key: 'pendingOrders', title: '待处理', icon: <ClockCircleOutlined />, color: '#D97706', bg: '#FFFBEB' },
  { key: 'monthRevenue', title: '本月收入', icon: <DollarOutlined />, color: '#059669', bg: '#F0FDF4', prefix: '¥' },
  { key: 'monthOrders', title: '本月订单', icon: <ShoppingOutlined />, color: '#7C3AED', bg: '#F5F3FF', suffix: '单' },
]

export default function Dashboard() {
  const navigate = useNavigate()

  const { data: statsData } = useQuery({ queryKey: ['dashboard-stats'], queryFn: () => api.get('/dashboard/stats').then(r => r.data) })
  const { data: revenueData } = useQuery({ queryKey: ['dashboard-revenue'], queryFn: () => api.get('/dashboard/revenue').then(r => r.data) })
  const { data: ordersData } = useQuery({ queryKey: ['admin-orders'], queryFn: () => api.get('/orders', { params: { pageSize: 5 } }).then(r => r.data) })

  const stats = statsData?.stats || {}
  const revenueEntries = Object.entries(revenueData?.revenue || {}).map(([date, amount]) => ({ date, amount }))

  const orderColumns = [
    { title: '订单号', dataIndex: 'orderNo', key: 'orderNo', render: (v: string) => <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{v}</span> },
    { title: '标题', dataIndex: 'title', key: 'title' },
    { title: '金额', key: 'amount', render: (_: any, r: any) => r.quotedPrice ? <span className="font-semibold" style={{ color: '#2563EB' }}>¥{r.quotedPrice}</span> : <span style={{ color: 'var(--text-light)' }}>-</span> },
    { title: '状态', dataIndex: 'status', key: 'status', render: (v: string) => { const s = statusMap[v]; return s ? <Tag style={{ background: s.bg, color: s.color, border: 'none' }}>{s.label}</Tag> : v } },
    { title: '时间', dataIndex: 'createdAt', key: 'createdAt', render: (v: string) => <span style={{ color: 'var(--text-muted)' }}>{dayjs(v).format('MM-DD HH:mm')}</span> },
    { title: '操作', key: 'action', render: (_: any, r: any) => <Button type="link" size="small" onClick={() => navigate(`/admin/orders/${r.id}`)}>管理 <ArrowRightOutlined /></Button> },
  ]

  const pendingOrders = ordersData?.orders?.filter((o: any) => ['pending', 'quoted', 'in_progress'].includes(o.status)) || []

  return (
    <div className="space-y-6">
      <Row gutter={[16, 16]}>
        {statCards.map(card => (
          <Col xs={12} sm={12} md={6} key={card.key}>
            <Card style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }} styles={{ body: { padding: '20px 24px' } }}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>{card.title}</div>
                  <div className="text-2xl font-bold" style={{ color: 'var(--text-heading)' }}>{card.prefix || ''}{stats[card.key] || 0}{card.suffix || ''}</div>
                </div>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center text-lg" style={{ background: card.bg, color: card.color }}>{card.icon}</div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Card title="待处理订单" style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }} headStyle={{ borderBottom: '1px solid var(--border-light)', fontWeight: 600, color: 'var(--text-heading)' }} extra={<Button type="link" onClick={() => navigate('/admin/orders')}>查看全部 <ArrowRightOutlined /></Button>}>
        <Table columns={orderColumns} dataSource={pendingOrders} rowKey="id" pagination={false} size="middle" locale={{ emptyText: '暂无待处理订单' }} />
      </Card>

      {revenueEntries.length > 0 && (
        <Card title="收入趋势（最近30天）" style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }} headStyle={{ borderBottom: '1px solid var(--border-light)', fontWeight: 600, color: 'var(--text-heading)' }}>
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={revenueEntries}>
              <defs><linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2563EB" stopOpacity={0.15} /><stop offset="95%" stopColor="#2563EB" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
              <Area type="monotone" dataKey="amount" stroke="#2563EB" strokeWidth={2} fill="url(#colorAmount)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  )
}
