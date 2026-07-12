import { useParams } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import { Card, Steps, Spin, Input, Button, message, Empty, Image, Tag } from 'antd'
import { SendOutlined, FileTextOutlined, ArrowRightOutlined, MessageOutlined, QrcodeOutlined, CheckCircleOutlined, UploadOutlined } from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import api from '../../services/api'
import { useAuthStore } from '../../stores/auth'
import dayjs from 'dayjs'

const phaseLabels: Record<string, string> = {
  prepay: '预付款',
  milestone: '里程碑款',
  final: '尾款',
}

const methodLabels: Record<string, string> = {
  wechat: '微信支付',
  alipay: '支付宝',
  bank: '银行转账',
}

const statusSteps = [
  { key: 'pending', title: '已提交' },
  { key: 'quoted', title: '已报价' },
  { key: 'in_progress', title: '进行中' },
  { key: 'review', title: '待验收' },
  { key: 'delivered', title: '已完成' },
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

export default function TrackOrder() {
  const { orderNo } = useParams()
  const queryClient = useQueryClient()
  const { user } = useAuthStore()
  const [messageText, setMessageText] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['order', orderNo],
    queryFn: () => {
      return api.get('/orders').then(r => {
        const order = r.data.orders.find((o: any) => o.orderNo === orderNo)
        if (order) return api.get(`/orders/${order.id}`).then(res => res.data)
        return null
      })
    },
    enabled: !!orderNo,
    refetchInterval: 10000,
  })

  const sendMutation = useMutation({
    mutationFn: (content: string) => api.post(`/messages/orders/${data?.order.id}`, { content }),
    onSuccess: () => {
      setMessageText('')
      queryClient.invalidateQueries({ queryKey: ['order', orderNo] })
    },
  })

  const confirmMutation = useMutation({
    mutationFn: () => api.post(`/orders/${data?.order.id}/confirm`),
    onSuccess: () => {
      message.success('已确认报价')
      queryClient.invalidateQueries({ queryKey: ['order', orderNo] })
    },
  })

  const reviewMutation = useMutation({
    mutationFn: () => api.post(`/orders/${data?.order.id}/review`),
    onSuccess: () => {
      message.success('验收成功，订单已完成')
      queryClient.invalidateQueries({ queryKey: ['order', orderNo] })
    },
    onError: () => {
      message.error('验收失败，请稍后重试')
    },
  })

  const markReadMutation = useMutation({
    mutationFn: (orderId: string) => api.put(`/messages/orders/${orderId}/read-all`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['unread-by-order'] })
      queryClient.invalidateQueries({ queryKey: ['unread-count'] })
    },
  })

  // 付款相关
  const orderId = data?.order?.id
  const { data: paymentsData } = useQuery({
    queryKey: ['order-payments', orderId],
    queryFn: () => api.get(`/payments/order/${orderId}`).then(r => r.data),
    enabled: !!orderId,
  })
  const { data: paymentConfigData } = useQuery({
    queryKey: ['payment-config'],
    queryFn: () => api.get('/payments/config').then(r => r.data),
  })
  const paymentConfig = paymentConfigData?.config || {}
  const payments = paymentsData?.payments || []

  const proofInputRef = useRef<HTMLInputElement>(null)
  const [activePaymentId, setActivePaymentId] = useState<string | null>(null)

  const uploadProofMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => {
      const formData = new FormData()
      formData.append('file', file)
      return api.post(`/payments/${id}/upload-proof`, formData)
    },
    onSuccess: () => {
      message.success('凭证已上传，等待管理员确认')
      queryClient.invalidateQueries({ queryKey: ['order-payments', orderId] })
    },
    onError: (err: any) => message.error(err?.response?.data?.error || '上传失败'),
  })

  useEffect(() => {
    if (data?.order?.id && !isLoading) {
      markReadMutation.mutate(data.order.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.order?.id, isLoading])

  if (isLoading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '5rem 0', background: '#F8FAFC' }}>
      <div style={{ width: '2rem', height: '2rem', border: '3px solid #2563EB', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
    </div>
  )

  const order = data?.order
  if (!order) return <div style={{ textAlign: 'center', padding: '5rem 0', color: '#64748B', background: '#F8FAFC' }}>订单不存在</div>

  const currentStep = statusSteps.findIndex(s => s.key === order.status)
  const tag = statusMap[order.status] || { color: '#64748B', bg: '#F1F5F9', label: order.status }

  return (
    <div style={{ padding: '2rem 1rem 4rem', background: '#F8FAFC' }}>
      <div style={{ maxWidth: '720px', margin: '0 auto' }}>
        {/* 订单头部 */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#1E293B', marginBottom: '0.5rem' }}>
            订单 <span style={{ color: '#2563EB' }}>#{order.orderNo}</span>
          </h1>
          <p style={{ color: '#64748B', fontSize: '0.9375rem' }}>{order.title}</p>
        </div>

        {/* 进度条 */}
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
            <Steps 
              current={currentStep >= 0 ? currentStep : 0} 
              items={statusSteps.map(s => ({ title: s.title }))}
              style={{ marginBottom: '1.25rem' }}
              labelPlacement="horizontal"
            />
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <span
                style={{
                  padding: '0.375rem 0.875rem',
                  borderRadius: '9999px',
                  fontSize: '0.8125rem',
                  fontWeight: '500',
                  background: tag.bg,
                  color: tag.color,
                }}
              >
                {tag.label}
              </span>
              {order.quotedPrice && (
                <span
                  style={{
                    padding: '0.375rem 0.875rem',
                    borderRadius: '9999px',
                    fontSize: '0.8125rem',
                    fontWeight: '600',
                    background: '#EFF6FF',
                    color: '#2563EB',
                  }}
                >
                  报价：¥{order.quotedPrice}
                </span>
              )}
              {order.deadline && (
                <span
                  style={{
                    padding: '0.375rem 0.875rem',
                    borderRadius: '9999px',
                    fontSize: '0.8125rem',
                    background: '#F1F5F9',
                    color: '#64748B',
                  }}
                >
                  期望交付：{dayjs(order.deadline).format('M月D日')}
                </span>
              )}
            </div>
          </div>
        </Card>

        {/* 报价确认 */}
        {order.quotedPrice && order.status === 'quoted' && (
          <Card
            style={{
              border: 'none',
              borderRadius: '0.75rem',
              marginBottom: '1.5rem',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ padding: '1.5rem', textAlign: 'center' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#1E293B', marginBottom: '0.5rem' }}>报价详情</h2>
              <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#2563EB', marginBottom: '0.5rem' }}>¥{order.quotedPrice}</p>
              {order.adminNotes && <p style={{ color: '#334155', lineHeight: '1.6', fontSize: '0.9375rem', marginBottom: '1.5rem' }}>{order.adminNotes}</p>}
              <Button
                type="primary"
                size="large"
                onClick={() => confirmMutation.mutate()}
                loading={confirmMutation.isPending}
                style={{
                  height: '2.75rem',
                  fontSize: '0.9375rem',
                  fontWeight: '600',
                  borderRadius: '0.5rem',
                  backgroundColor: '#2563EB',
                  borderColor: '#2563EB',
                }}
              >
                确认报价，开始执行
              </Button>
            </div>
          </Card>
        )}

        {/* 验收确认 */}
        {order.status === 'review' && (
          <Card
            style={{
              border: 'none',
              borderRadius: '0.75rem',
              marginBottom: '1.5rem',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ padding: '1.5rem', textAlign: 'center' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#1E293B', marginBottom: '0.5rem' }}>待验收</h2>
              <p style={{ color: '#64748B', fontSize: '0.9375rem', marginBottom: '1.5rem' }}>
                管理员已提交交付成果，请确认验收。验收后订单将标记为已完成。
              </p>
              <Button
                type="primary"
                size="large"
                onClick={() => reviewMutation.mutate()}
                loading={reviewMutation.isPending}
                style={{
                  height: '2.75rem',
                  fontSize: '0.9375rem',
                  fontWeight: '600',
                  borderRadius: '0.5rem',
                  backgroundColor: '#7C3AED',
                  borderColor: '#7C3AED',
                }}
              >
                确认验收
              </Button>
            </div>
          </Card>
        )}

        {/* 沟通记录 */}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <MessageOutlined style={{ fontSize: '1.25rem', color: '#2563EB' }} />
              <h2 style={{ fontSize: '1.125rem', fontWeight: 'bold', color: '#1E293B' }}>沟通记录</h2>
            </div>

            <div style={{ maxHeight: '24rem', overflowY: 'auto', marginBottom: '1rem', scrollbarWidth: 'thin' }}>
              {order.messages?.map((m: any) => {
                const isMe = m.senderId === user?.id
                return (
                  <div key={m.id} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', marginBottom: '1rem' }}>
                    <div
                      style={{
                        maxWidth: '75%',
                        borderRadius: '0.75rem',
                        padding: '0.75rem 1rem',
                        fontSize: '0.875rem',
                        background: isMe ? '#2563EB' : '#F1F5F9',
                        color: isMe ? '#FFFFFF' : '#334155',
                      }}
                    >
                      <div style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.25rem' }}>
                        {m.sender.realName} · {dayjs(m.createdAt).format('MM-DD HH:mm')}
                      </div>
                      <div style={{ lineHeight: '1.5' }}>{m.content}</div>
                    </div>
                  </div>
                )
              })}
              {(!order.messages || order.messages.length === 0) && (
                <div style={{ textAlign: 'center', padding: '3rem 0' }}>
                  <div style={{ width: '4rem', height: '4rem', borderRadius: '50%', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem' }}>
                    <MessageOutlined style={{ fontSize: '1.5rem', color: '#2563EB' }} />
                  </div>
                  <p style={{ color: '#94A3B8', fontSize: '0.875rem' }}>暂无消息，快来发起沟通吧</p>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <Input
                value={messageText}
                onChange={e => setMessageText(e.target.value)}
                placeholder="输入消息..."
                onPressEnter={() => messageText && sendMutation.mutate(messageText)}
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
                onClick={() => messageText && sendMutation.mutate(messageText)}
                loading={sendMutation.isPending}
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
        </Card>

        {/* 文件交付 */}
        {order.files && order.files.length > 0 && (
          <Card
            style={{
              border: 'none',
              borderRadius: '0.75rem',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <FileTextOutlined style={{ fontSize: '1.25rem', color: '#2563EB' }} />
                <h2 style={{ fontSize: '1.125rem', fontWeight: 'bold', color: '#1E293B' }}>文件交付</h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {order.files.map((f: any) => (
                  <div key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderRadius: '0.5rem', background: '#F8FAFC' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <FileTextOutlined style={{ fontSize: '1.125rem', color: '#2563EB' }} />
                      <span style={{ fontSize: '0.875rem', color: '#334155' }}>{f.fileName}</span>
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
              </div>
            </div>
          </Card>
        )}

        {/* 付款区域 */}
        {payments.length > 0 && (
          <Card
            style={{
              border: 'none',
              borderRadius: '0.75rem',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <QrcodeOutlined style={{ fontSize: '1.25rem', color: '#2563EB' }} />
                <h2 style={{ fontSize: '1.125rem', fontWeight: 'bold', color: '#1E293B' }}>付款</h2>
              </div>

              {/* 隐藏的文件上传 input */}
              <input
                ref={proofInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={e => {
                  const f = e.target.files?.[0]
                  if (f && activePaymentId) {
                    uploadProofMutation.mutate({ id: activePaymentId, file: f })
                  }
                  e.target.value = ''
                }}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {payments.map((p: any) => {
                  const isCompleted = p.status === 'completed'
                  const isWechat = p.method === 'wechat'
                  const qrUrl = isWechat ? paymentConfig.payment_wechat_qr : paymentConfig.payment_alipay_qr
                  const qrName = isWechat ? paymentConfig.payment_wechat_name : paymentConfig.payment_alipay_name
                  const accentColor = isWechat ? '#059669' : '#2563EB'
                  const bgColor = isWechat ? '#F0FDF4' : '#EFF6FF'
                  const borderColor = isWechat ? '#DCFCE7' : '#DBEAFE'

                  return (
                    <div key={p.id} style={{ borderRadius: '0.75rem', background: bgColor, border: `1px solid ${borderColor}`, padding: '1rem', textAlign: 'center' }}>
                      {/* 金额和阶段 */}
                      <div style={{ marginBottom: '0.75rem' }}>
                        <span style={{ fontSize: '1.5rem', fontWeight: 700, color: accentColor }}>¥{p.amount}</span>
                        <Tag style={{ marginLeft: '0.5rem', background: '#FFFFFF', color: accentColor, border: `1px solid ${borderColor}` }}>{phaseLabels[p.phase] || p.phase}</Tag>
                        <Tag style={{ background: '#FFFFFF', color: '#64748B', border: 'none' }}>{methodLabels[p.method] || p.method}</Tag>
                      </div>

                      {isCompleted ? (
                        /* 已完成 */
                        <div style={{ padding: '1rem 0' }}>
                          <CheckCircleOutlined style={{ fontSize: '2rem', color: '#059669' }} />
                          <p style={{ marginTop: '0.5rem', color: '#059669', fontSize: '0.875rem', fontWeight: 500 }}>已完成 {p.paidAt && dayjs(p.paidAt).format('YYYY-MM-DD HH:mm')}</p>
                        </div>
                      ) : p.paymentProof ? (
                        /* 已上传凭证，待确认 */
                        <div style={{ padding: '0.5rem 0' }}>
                          <Image src={p.paymentProof} alt="付款凭证" style={{ width: 120, height: 120, borderRadius: '0.5rem', objectFit: 'cover' }} />
                          <p style={{ marginTop: '0.5rem', color: '#D97706', fontSize: '0.8125rem' }}>凭证已上传，等待管理员确认</p>
                          <Button size="small" style={{ marginTop: '0.5rem', borderRadius: '0.375rem' }} onClick={() => proofInputRef.current?.click()}>重新上传</Button>
                        </div>
                      ) : (
                        /* 待付款 - 显示二维码 */
                        <div style={{ padding: '0.5rem 0' }}>
                          {qrUrl ? (
                            <>
                              <Image src={qrUrl} alt={`${methodLabels[p.method] || ''}收款码`} style={{ width: 140, height: 140, borderRadius: '0.5rem', objectFit: 'cover', background: '#FFFFFF' }} />
                              <p style={{ marginTop: '0.5rem', fontSize: '0.8125rem', color: '#64748B' }}>
                                请扫码支付{qrName ? `（收款人：${qrName}）` : ''}
                              </p>
                            </>
                          ) : (
                            <p style={{ padding: '1rem 0', color: '#94A3B8', fontSize: '0.8125rem' }}>管理员尚未上传{methodLabels[p.method] || ''}收款码，请联系管理员</p>
                          )}
                          <Button
                            type="primary"
                            icon={<UploadOutlined />}
                            style={{ marginTop: '0.5rem', borderRadius: '0.375rem', backgroundColor: accentColor, borderColor: accentColor }}
                            onClick={() => {
                              setActivePaymentId(p.id)
                              proofInputRef.current?.click()
                            }}
                            loading={uploadProofMutation.isPending}
                          >
                            上传付款截图
                          </Button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
