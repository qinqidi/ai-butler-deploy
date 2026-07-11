import { useParams } from 'react-router-dom'
import { useEffect } from 'react'
import { Card, Tabs, Button, Input, InputNumber, message, Spin, Empty } from 'antd'
import {
  ClockCircleOutlined, CheckCircleOutlined, FileTextOutlined,
  DollarOutlined, SendOutlined, ArrowRightOutlined,
  PlayCircleOutlined, StopOutlined, UploadOutlined,
} from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import api from '../../services/api'
import dayjs from 'dayjs'

const statusMap: Record<string, { color: string; bg: string; label: string; icon: React.ReactNode }> = {
  pending:     { color: '#D97706', bg: '#FFFBEB', label: '待处理', icon: <ClockCircleOutlined /> },
  quoted:      { color: '#2563EB', bg: '#EFF6FF', label: '已报价', icon: <DollarOutlined /> },
  confirmed:   { color: '#0891B2', bg: '#ECFEFF', label: '已确认', icon: <CheckCircleOutlined /> },
  in_progress: { color: '#2563EB', bg: '#EFF6FF', label: '进行中', icon: <PlayCircleOutlined /> },
  review:      { color: '#7C3AED', bg: '#F5F3FF', label: '待验收', icon: <ClockCircleOutlined /> },
  delivered:   { color: '#059669', bg: '#F0FDF4', label: '已完成', icon: <CheckCircleOutlined /> },
  closed:      { color: '#64748B', bg: '#F1F5F9', label: '已关闭', icon: <StopOutlined /> },
  cancelled:   { color: '#DC2626', bg: '#FEF2F2', label: '已取消', icon: <StopOutlined /> },
}

export default function OrderDetail() {
  const { id } = useParams()
  const queryClient = useQueryClient()
  const [msg, setMsg] = useState('')
  const [quotePrice, setQuotePrice] = useState<number | null>(null)
  const [adminNotes, setAdminNotes] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['admin-order', id],
    queryFn: () => api.get(`/orders/${id}`).then(r => r.data),
    enabled: !!id,
  })

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin-order', id] })

  const quoteMutation = useMutation({
    mutationFn: () => api.post(`/orders/${data?.order.id}/quote`, { quotedPrice: quotePrice, adminNotes }),
    onSuccess: () => { message.success('报价成功'); invalidate() },
  })

  const startMutation = useMutation({
    mutationFn: () => api.post(`/orders/${data?.order.id}/start`),
    onSuccess: () => { message.success('已开始'); invalidate() },
  })

  const deliverMutation = useMutation({
    mutationFn: () => api.post(`/orders/${data?.order.id}/deliver`),
    onSuccess: () => { message.success('已提交交付'); invalidate() },
  })

  const closeMutation = useMutation({
    mutationFn: () => api.post(`/orders/${data?.order.id}/close`),
    onSuccess: () => { message.success('已关闭'); invalidate() },
  })

  const sendMsgMutation = useMutation({
    mutationFn: (content: string) => api.post(`/messages/orders/${data?.order.id}`, { content }),
    onSuccess: () => { setMsg(''); invalidate() },
    onError: (err: any) => { 
      const errMsg = err?.response?.data?.error || err?.message || '发送失败，请重试'
      message.error(errMsg)
    },
  })

  const markReadMutation = useMutation({
    mutationFn: (orderId: string) => api.put(`/messages/orders/${orderId}/read-all`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['unread-by-order'] })
      queryClient.invalidateQueries({ queryKey: ['unread-count'] })
    },
  })

  useEffect(() => {
    if (data?.order?.id && !isLoading) {
      markReadMutation.mutate(data.order.id)
    }
  }, [data?.order?.id, isLoading, markReadMutation])

  const handleSendMsg = () => {
    const trimmed = msg.trim()
    if (!trimmed || !data?.order?.id) return
    sendMsgMutation.mutate(trimmed)
  }

  if (isLoading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '5rem 0', background: '#F8FAFC' }}>
      <div style={{ width: '2rem', height: '2rem', border: '3px solid #2563EB', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
    </div>
  )

  const order = data?.order
  if (!order) return <div style={{ textAlign: 'center', padding: '5rem 0', color: '#64748B', background: '#F8FAFC' }}>订单不存在</div>

  const tag = statusMap[order.status] || { color: '#64748B', bg: '#F1F5F9', label: order.status, icon: null }

  const infoTab = (
    <div style={{ padding: '1rem 0' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: '500', color: '#94A3B8' }}>订单标题</span>
          <span style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#1E293B' }}>{order.title}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: '500', color: '#94A3B8' }}>客户信息</span>
          <span style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#1E293B' }}>
            {order.client?.realName}
            <span style={{ fontWeight: '400', color: '#64748B', marginLeft: '0.5rem' }}>
              {order.client?.phone || order.client?.wechatId || ''}
            </span>
          </span>
        </div>
        <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: '500', color: '#94A3B8' }}>需求描述</span>
          <div style={{ padding: '1rem', borderRadius: '0.5rem', background: '#F8FAFC', color: '#334155', fontSize: '0.875rem', lineHeight: '1.5' }}>
            {order.description || '暂无描述'}
          </div>
        </div>
        {order.deadline && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: '500', color: '#94A3B8' }}>期望交付</span>
            <span style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#1E293B' }}>
              {dayjs(order.deadline).format('YYYY-MM-DD')}
            </span>
          </div>
        )}
        {order.quotedPrice && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: '500', color: '#94A3B8' }}>报价金额</span>
            <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#2563EB' }}>¥{order.quotedPrice}</span>
          </div>
        )}
      </div>
    </div>
  )

  const messagesTab = (
    <div>
      <div style={{ maxHeight: '24rem', overflowY: 'auto', marginBottom: '1rem', scrollbarWidth: 'thin' }}>
        {order.messages?.map((m: any) => {
          const isAdmin = m.sender.role === 'admin'
          return (
            <div key={m.id} style={{ display: 'flex', justifyContent: isAdmin ? 'flex-end' : 'flex-start', marginBottom: '1rem' }}>
              <div
                style={{
                  maxWidth: '75%',
                  padding: '0.75rem 1rem',
                  borderRadius: '0.75rem',
                  fontSize: '0.875rem',
                  background: isAdmin ? '#EFF6FF' : '#F8FAFC',
                  border: '1px solid',
                  borderColor: isAdmin ? '#BFDBFE' : '#E2E8F0',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: '500', color: isAdmin ? '#2563EB' : '#1E293B' }}>
                    {m.sender.realName}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                    {dayjs(m.createdAt).format('MM-DD HH:mm')}
                  </span>
                </div>
                <div style={{ color: '#334155', lineHeight: '1.5' }}>{m.content}</div>
              </div>
            </div>
          )
        })}
        {(!order.messages || order.messages.length === 0) && (
          <div style={{ textAlign: 'center', padding: '3rem 0' }}>
            <p style={{ color: '#94A3B8', fontSize: '0.875rem' }}>暂无沟通记录</p>
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <Input
          value={msg}
          onChange={e => setMsg(e.target.value)}
          placeholder="输入消息..."
          onPressEnter={handleSendMsg}
          style={{ 
            flex: 1,
            height: '2.75rem',
            borderRadius: '0.5rem',
            fontSize: '0.9375rem',
            border: '1px solid #E2E8F0',
          }}
        />
        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={handleSendMsg}
          loading={sendMsgMutation.isPending}
          style={{
            height: '2.75rem',
            borderRadius: '0.5rem',
            backgroundColor: '#2563EB',
            borderColor: '#2563EB',
          }}
        >
          发送
        </Button>
      </div>
    </div>
  )

  const filesTab = (
    <div style={{ padding: '1rem 0' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {order.files?.map((f: any) => (
          <div key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderRadius: '0.5rem', background: '#F8FAFC' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <FileTextOutlined style={{ fontSize: '1.125rem', color: '#2563EB' }} />
              <span style={{ fontSize: '0.875rem', color: '#334155' }}>{f.fileName}</span>
              <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>({(f.fileSize / 1024).toFixed(1)}KB)</span>
            </div>
            <a 
              href={f.fileUrl} 
              target="_blank" 
              style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#2563EB', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
            >
              下载 <ArrowRightOutlined style={{ fontSize: '0.75rem' }} />
            </a>
          </div>
        ))}
        {(!order.files || order.files.length === 0) && (
          <div style={{ textAlign: 'center', padding: '3rem 0' }}>
            <p style={{ color: '#94A3B8', fontSize: '0.875rem' }}>暂无文件</p>
          </div>
        )}
      </div>
    </div>
  )

  const paymentsTab = (
    <div style={{ padding: '1rem 0' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {order.payments?.map((p: any) => (
          <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderRadius: '0.5rem', background: '#F8FAFC' }}>
            <div>
              <span style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#1E293B' }}>¥{p.amount}</span>
              <span style={{ fontSize: '0.75rem', color: '#94A3B8', marginLeft: '0.5rem' }}>· {p.phase} · {p.method}</span>
            </div>
            <span
              style={{
                padding: '0.25rem 0.75rem',
                borderRadius: '9999px',
                fontSize: '0.75rem',
                fontWeight: '500',
                background: p.status === 'completed' ? '#F0FDF4' : '#FFFBEB',
                color: p.status === 'completed' ? '#059669' : '#D97706',
              }}
            >
              {p.status === 'completed' ? '已支付' : '待支付'}
            </span>
          </div>
        ))}
        {(!order.payments || order.payments.length === 0) && (
          <div style={{ textAlign: 'center', padding: '3rem 0' }}>
            <p style={{ color: '#94A3B8', fontSize: '0.875rem' }}>暂无支付记录</p>
          </div>
        )}
      </div>
    </div>
  )

  const tabItems = [
    { key: 'info', label: '需求信息', children: infoTab },
    { key: 'messages', label: `沟通 (${order.messages?.length || 0})`, children: messagesTab },
    { key: 'files', label: `文件 (${order.files?.length || 0})`, children: filesTab },
    { key: 'payments', label: '支付记录', children: paymentsTab },
  ]

  const actionButtons: { key: string; label: string; icon: React.ReactNode; type: 'primary' | 'default'; danger?: boolean; loading: boolean; onClick: () => void }[] = []
  if (order.status === 'pending') {
    actionButtons.push(
      { key: 'quote', label: '发送报价', icon: <DollarOutlined />, type: 'primary', loading: quoteMutation.isPending, onClick: () => quoteMutation.mutate() },
      { key: 'reject', label: '拒绝订单', icon: <StopOutlined />, type: 'default', danger: true, loading: closeMutation.isPending, onClick: () => closeMutation.mutate() },
    )
  }
  if (order.status === 'confirmed') {
    actionButtons.push(
      { key: 'start', label: '开始执行', icon: <PlayCircleOutlined />, type: 'primary', loading: startMutation.isPending, onClick: () => startMutation.mutate() },
    )
  }
  if (order.status === 'in_progress') {
    actionButtons.push(
      { key: 'deliver', label: '提交交付', icon: <UploadOutlined />, type: 'primary', loading: deliverMutation.isPending, onClick: () => deliverMutation.mutate() },
    )
  }
  if (['delivered', 'review'].includes(order.status)) {
    actionButtons.push(
      { key: 'close', label: '关闭订单', icon: <StopOutlined />, type: 'default', loading: closeMutation.isPending, onClick: () => closeMutation.mutate() },
    )
  }

  return (
    <div style={{ padding: '2rem', background: '#F8FAFC', minHeight: '100vh' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <Card
          style={{ 
            border: 'none', 
            borderRadius: '0.75rem', 
            marginBottom: '1.5rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            background: '#FFFFFF',
          }}
        >
          <div style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#2563EB', margin: '0' }}>
                #{order.orderNo}
              </h1>
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  padding: '0.375rem 0.875rem',
                  borderRadius: '9999px',
                  fontSize: '0.8125rem',
                  fontWeight: '500',
                  background: tag.bg,
                  color: tag.color,
                }}
              >
                {tag.icon} {tag.label}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.9375rem', color: '#64748B' }}>{order.title}</span>
              {order.service && (
                <span style={{ padding: '0.25rem 0.5rem', borderRadius: '0.375rem', fontSize: '0.75rem', background: '#EFF6FF', color: '#64748B' }}>
                  {order.service.icon} {order.service.title}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
              <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                创建时间：{dayjs(order.createdAt).format('YYYY-MM-DD HH:mm')}
              </span>
            </div>
          </div>
        </Card>

        <Card
          style={{ 
            border: 'none', 
            borderRadius: '0.75rem', 
            marginBottom: '1.5rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            background: '#FFFFFF',
          }}
        >
          <div style={{ padding: '0 1.5rem' }}>
            <Tabs items={tabItems} />
          </div>
        </Card>

        {order.status === 'pending' && (
          <Card
            style={{ 
              border: 'none', 
              borderRadius: '0.75rem', 
              marginBottom: '1.5rem',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ padding: '1.5rem' }}>
              <h2 style={{ fontSize: '1.125rem', fontWeight: 'bold', color: '#1E293B', marginBottom: '1.25rem' }}>报价设置</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#64748B', marginBottom: '0.5rem' }}>报价金额</label>
                  <InputNumber
                    prefix="¥"
                    value={quotePrice}
                    onChange={(v) => setQuotePrice(v)}
                    style={{ 
                      width: '12.5rem',
                      height: '2.75rem',
                      borderRadius: '0.5rem',
                      fontSize: '0.9375rem',
                      border: '1px solid #E2E8F0',
                    }}
                    placeholder="请输入金额"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#64748B', marginBottom: '0.5rem' }}>报价说明 / 备注</label>
                  <Input.TextArea
                    placeholder="向客户说明报价依据..."
                    value={adminNotes}
                    onChange={e => setAdminNotes(e.target.value)}
                    rows={3}
                    style={{ 
                      borderRadius: '0.5rem',
                      fontSize: '0.9375rem',
                      border: '1px solid #E2E8F0',
                    }}
                  />
                </div>
              </div>
            </div>
          </Card>
        )}

        {actionButtons.length > 0 && (
          <Card
            style={{ 
              border: 'none', 
              borderRadius: '0.75rem',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ padding: '1.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {actionButtons.map(btn => (
                <Button
                  key={btn.key}
                  type={btn.type}
                  danger={btn.danger}
                  icon={btn.icon}
                  loading={btn.loading}
                  onClick={btn.onClick}
                  style={{
                    height: '2.75rem',
                    borderRadius: '0.5rem',
                    fontSize: '0.9375rem',
                    fontWeight: '500',
                    backgroundColor: btn.type === 'primary' ? '#2563EB' : undefined,
                    borderColor: btn.type === 'primary' ? '#2563EB' : undefined,
                  }}
                >
                  {btn.label}
                </Button>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
