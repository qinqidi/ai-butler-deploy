import { Card, Row, Col, Table, Tag } from 'antd'
import { DollarOutlined, WalletOutlined, CreditCardOutlined, RiseOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import api from '../../services/api'

const COLORS = ['#2563EB', '#059669', '#D97706', '#DC2626', '#7C3AED', '#EC4899']

export default function Finance() {
  const { data: paymentsData } = useQuery({ queryKey: ['payments'], queryFn: () => api.get('/payments', { params: { pageSize: 100 } }).then(r => r.data) })
  const { data: statsData } = useQuery({ queryKey: ['dashboard-stats'], queryFn: () => api.get('/dashboard/stats').then(r => r.data) })

  const payments = paymentsData?.payments || []
  const stats = statsData?.stats || {}
  const completedPayments = payments.filter((p: any) => p.status === 'completed')
  const totalRevenue = completedPayments.reduce((sum: number, p: any) => sum + p.amount, 0)
  const avgPrice = completedPayments.length ? Math.round(totalRevenue / completedPayments.length) : 0

  const phaseData: Record<string, number> = {}
  completedPayments.forEach((p: any) => { phaseData[p.phase] = (phaseData[p.phase] || 0) + p.amount })
  const pieData = Object.entries(phaseData).map(([name, value]) => ({ name, value }))

  const statCards = [
    { title: '总收入', value: totalRevenue, prefix: '¥', icon: <DollarOutlined />, color: '#059669', bg: '#F0FDF4' },
    { title: '本月收入', value: stats.monthRevenue || 0, prefix: '¥', icon: <WalletOutlined />, color: '#2563EB', bg: '#EFF6FF' },
    { title: '支付笔数', value: completedPayments.length, icon: <CreditCardOutlined />, color: '#D97706', bg: '#FFFBEB' },
    { title: '平均客单价', value: avgPrice, prefix: '¥', icon: <RiseOutlined />, color: '#7C3AED', bg: '#F5F3FF' },
  ]

  const columns = [
    { title: '订单', key: 'order', render: (_: any, r: any) => <span className="font-mono text-xs font-medium" style={{ color: '#2563EB' }}>{r.order?.orderNo || '-'}</span> },
    { title: '金额', key: 'amount', render: (_: any, r: any) => <span className="font-semibold" style={{ color: 'var(--text-heading)' }}>¥{r.amount}</span> },
    { title: '方式', dataIndex: 'method', key: 'method', render: (v: string) => <Tag style={{ background: '#F1F5F9', color: '#64748B', border: 'none' }}>{v}</Tag> },
    { title: '阶段', dataIndex: 'phase', key: 'phase' },
    { title: '状态', dataIndex: 'status', key: 'status', render: (v: string) => <Tag style={{ background: v === 'completed' ? '#F0FDF4' : '#FFFBEB', color: v === 'completed' ? '#059669' : '#D97706', border: 'none' }}>{v === 'completed' ? '已完成' : '待支付'}</Tag> },
  ]

  return (
    <div className="space-y-6">
      <Row gutter={[16, 16]}>
        {statCards.map((card, i) => (
          <Col xs={12} sm={12} md={6} key={i}>
            <Card style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }} styles={{ body: { padding: '20px 24px' } }}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>{card.title}</div>
                  <div className="text-2xl font-bold" style={{ color: 'var(--text-heading)' }}>{card.prefix || ''}{card.value}</div>
                </div>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center text-lg" style={{ background: card.bg, color: card.color }}>{card.icon}</div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {pieData.length > 0 && (
        <Card title="收入分布" style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }} headStyle={{ borderBottom: '1px solid var(--border-light)', fontWeight: 600, color: 'var(--text-heading)' }}>
          <ResponsiveContainer width="100%" height={320}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={110} innerRadius={60} label>
                {pieData.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      )}

      <Card title="支付记录" style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }} headStyle={{ borderBottom: '1px solid var(--border-light)', fontWeight: 600, color: 'var(--text-heading)' }} styles={{ body: { padding: 0 } }}>
        <Table columns={columns} dataSource={payments} rowKey="id" pagination={{ pageSize: 20 }} />
      </Card>
    </div>
  )
}
