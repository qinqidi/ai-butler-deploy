import { useNavigate } from 'react-router-dom'
import { Table, Tag, Button, Card, Empty, Badge } from 'antd'
import { ArrowRightOutlined, FolderOutlined, MessageOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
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

export default function MyOrders() {
  const navigate = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => api.get('/orders').then(r => r.data),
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

  const orders = data?.orders || []

  const columns = [
    {
      title: '订单号', dataIndex: 'orderNo', key: 'orderNo',
      width: 120,
      render: (v: string) => <span style={{ fontFamily: 'monospace', fontSize: '0.8125rem', fontWeight: '500', color: '#2563EB' }}>{v}</span>,
    },
    { 
      title: '标题', dataIndex: 'title', key: 'title',
      ellipsis: true,
      render: (v: string) => <span style={{ color: '#1E293B', fontWeight: '500' }}>{v}</span>,
    },
    {
      title: '服务', key: 'service',
      width: 140,
      render: (_: any, r: any) => r.service ? (
        <span style={{ fontSize: '0.8125rem', padding: '0.25rem 0.5rem', borderRadius: '0.375rem', background: '#EFF6FF', color: '#334155' }}>
          {r.service.icon} {r.service.title}
        </span>
      ) : <span style={{ color: '#94A3B8' }}>-</span>,
    },
    {
      title: '状态', dataIndex: 'status', key: 'status',
      width: 80,
      align: 'center' as const,
      render: (v: string) => {
        const s = statusMap[v]
        return s ? (
          <span style={{ display: 'inline-block', padding: '0.25rem 0.625rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: '500', background: s.bg, color: s.color }}>
            {s.label}
          </span>
        ) : v
      },
    },
    {
      title: '创建时间', dataIndex: 'createdAt', key: 'createdAt',
      width: 100,
      render: (v: string) => <span style={{ color: '#64748B', fontSize: '0.8125rem' }}>{dayjs(v).format('MM-DD HH:mm')}</span>,
    },
    {
      title: '操作', key: 'action',
      width: 100,
      render: (_: any, r: any) => {
        const unread = unreadMap[r.id]
        return (
          <Badge count={unread || 0} dot={!!unread} color="#2563EB" offset={[0, 4]}>
            <Button 
              type="link" 
              onClick={() => navigate(`/order/track/${r.orderNo}`)}
              style={{ padding: '0', color: '#2563EB', fontSize: '0.8125rem' }}
            >
              <MessageOutlined style={{ fontSize: '0.75rem', marginRight: 4 }} />
              查看 <ArrowRightOutlined style={{ fontSize: '0.75rem' }} />
            </Button>
          </Badge>
        )
      },
    },
  ]

  return (
    <div style={{ padding: '2rem 1rem', background: '#F8FAFC' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* 页面标题 */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 'bold', color: '#1E293B', marginBottom: '0.5rem' }}>我的订单</h1>
          <p style={{ color: '#64748B', fontSize: '0.9375rem' }}>管理您的所有订单，查看最新状态</p>
        </div>

        {/* 订单卡片 */}
        <Card
          style={{ 
            border: 'none', 
            borderRadius: '0.75rem', 
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            overflow: 'hidden',
          }}
        >
          {isLoading ? (
            <div style={{ padding: '4rem', textAlign: 'center' }}>
              <div style={{ width: '2rem', height: '2rem', border: '3px solid #2563EB', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite', margin: '0 auto' }} />
            </div>
          ) : orders.length === 0 ? (
            <div style={{ padding: '4rem', textAlign: 'center' }}>
              <div style={{ width: '6rem', height: '6rem', borderRadius: '50%', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <FolderOutlined style={{ fontSize: '2rem', color: '#2563EB' }} />
              </div>
              <p style={{ color: '#64748B', fontSize: '0.9375rem' }}>暂无订单记录</p>
              <Button 
                type="primary" 
                onClick={() => navigate('/services')}
                style={{ marginTop: '1rem', borderRadius: '0.5rem' }}
              >
                去选购服务
              </Button>
            </div>
          ) : (
            <Table 
              columns={columns} 
              dataSource={orders} 
              rowKey="id" 
              pagination={{ 
                pageSize: 10,
                showSizeChanger: false,
                style: { padding: '1rem', borderTop: '1px solid #E2E8F0' }
              }}
              style={{ fontSize: '0.875rem' }}
              rowClassName="hover:bg-slate-50"
            />
          )}
        </Card>
      </div>
    </div>
  )
}
