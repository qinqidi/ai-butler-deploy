import { useNavigate } from 'react-router-dom'
import { Table, Tag, Input, Select, Button, Card, Badge } from 'antd'
import { SearchOutlined, ArrowRightOutlined, FilterOutlined, MessageOutlined, UserOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import api from '../../services/api'
import dayjs from 'dayjs'

const statusOptions = [
  { value: '', label: '全部状态' },
  { value: 'pending', label: '待处理' },
  { value: 'quoted', label: '已报价' },
  { value: 'confirmed', label: '已确认' },
  { value: 'in_progress', label: '进行中' },
  { value: 'review', label: '待验收' },
  { value: 'delivered', label: '已完成' },
  { value: 'closed', label: '已关闭' },
]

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

export default function Orders() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', search, status],
    queryFn: () => api.get('/orders', { params: { search: search || undefined, status: status || undefined, pageSize: 50 } }).then(r => r.data),
  })

  const { data: unreadData } = useQuery({
    queryKey: ['unread-by-order'],
    queryFn: () => api.get('/messages/unread-by-order').then(r => r.data),
    refetchInterval: 10000,
  })

  const unreadMap = unreadData?.unreadByOrder?.reduce((acc: Record<string, number>, item: any) => {
    acc[item.orderId] = item.unreadCount
    return acc
  }, {}) || {}

  const columns = [
    { title: '订单号', dataIndex: 'orderNo', key: 'orderNo', render: (v: string) => <span className="font-mono text-xs font-medium" style={{ color: '#2563EB' }}>{v}</span> },
    { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
    { title: '客户', key: 'client', render: (_: any, r: any) => <span style={{ color: 'var(--text-body)' }}>{r.client?.realName || '-'}</span> },
    { title: '接单人', key: 'assignee', render: (_: any, r: any) => r.assignee ? (
      <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full" style={{ background: '#F0FDF4', color: '#059669' }}>
        <UserOutlined style={{ fontSize: 10 }} /> {r.assignee.realName}
      </span>
    ) : <span style={{ color: 'var(--text-light)' }}>未接单</span> },
    { title: '服务', key: 'service', render: (_: any, r: any) => r.service ? <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'var(--bg-base)', color: 'var(--text-muted)' }}>{r.service.icon} {r.service.title}</span> : <span style={{ color: 'var(--text-light)' }}>-</span> },
    { title: '报价', key: 'price', render: (_: any, r: any) => r.quotedPrice ? <span className="font-semibold" style={{ color: '#2563EB' }}>¥{r.quotedPrice}</span> : <span style={{ color: 'var(--text-light)' }}>-</span> },
    { title: '状态', dataIndex: 'status', key: 'status', render: (v: string) => { const s = statusMap[v]; return s ? <Tag style={{ background: s.bg, color: s.color, border: 'none' }}>{s.label}</Tag> : v } },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', render: (v: string) => <span style={{ color: 'var(--text-muted)' }}>{dayjs(v).format('MM-DD HH:mm')}</span> },
    { 
      title: '操作', key: 'action', width: 120, 
      render: (_: any, r: any) => {
        const unread = unreadMap[r.id]
        return (
          <Badge count={unread || 0} dot={!!unread} color="#DC2626" offset={[0, 4]}>
            <Button type="link" size="small" onClick={() => navigate(`/admin/orders/${r.id}`)}>
              <MessageOutlined style={{ marginRight: 4 }} />
              管理 <ArrowRightOutlined />
            </Button>
          </Badge>
        )
      } 
    },
  ]

  return (
    <div className="space-y-5">
      <Card style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }} styles={{ body: { padding: '16px 20px' } }}>
        <div className="flex flex-col sm:flex-row gap-3">
          <Input.Search placeholder="搜索订单号或标题..." value={search} onChange={e => setSearch(e.target.value)} onSearch={() => {}} style={{ flex: 1, maxWidth: 320 }} allowClear prefix={<SearchOutlined style={{ color: 'var(--text-light)' }} />} />
          <Select options={statusOptions} value={status} onChange={setStatus} style={{ width: 160 }} suffixIcon={<FilterOutlined />} />
        </div>
      </Card>
      <Card style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }} styles={{ body: { padding: 0 } }}>
        <Table columns={columns} dataSource={data?.orders || []} rowKey="id" loading={isLoading} pagination={{ pageSize: 20, showSizeChanger: false }} />
      </Card>
    </div>
  )
}
