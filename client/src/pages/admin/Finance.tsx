import { Card, Row, Col, Table, Tag, Button, Modal, Input, message, Image, Select, InputNumber } from 'antd'
import { DollarOutlined, WalletOutlined, CreditCardOutlined, RiseOutlined, QrcodeOutlined, CheckOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { useRef, useState } from 'react'
import api from '../../services/api'

const COLORS = ['#2563EB', '#059669', '#D97706', '#DC2626', '#7C3AED', '#EC4899']

const phaseLabels: Record<string, string> = {
  prepay: '预付款',
  milestone: '里程碑',
  final: '尾款',
}

const methodLabels: Record<string, string> = {
  wechat: '微信支付',
  alipay: '支付宝',
  bank: '银行转账',
}

const phaseOptions = [
  { label: '预付款', value: 'prepay' },
  { label: '里程碑款', value: 'milestone' },
  { label: '尾款', value: 'final' },
]

const methodOptions = [
  { label: '微信支付', value: 'wechat' },
  { label: '支付宝', value: 'alipay' },
  { label: '银行转账', value: 'bank' },
]

export default function Finance() {
  const queryClient = useQueryClient()
  const wechatQrRef = useRef<HTMLInputElement>(null)
  const alipayQrRef = useRef<HTMLInputElement>(null)
  const [proofModal, setProofModal] = useState<string | null>(null)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [newPayment, setNewPayment] = useState({ orderId: '', amount: 0, method: 'wechat', phase: 'prepay', note: '' })

  const { data: paymentsData } = useQuery({ queryKey: ['payments'], queryFn: () => api.get('/payments', { params: { pageSize: 100 } }).then(r => r.data) })
  const { data: statsData } = useQuery({ queryKey: ['dashboard-stats'], queryFn: () => api.get('/dashboard/stats').then(r => r.data) })
  const { data: configData } = useQuery({ queryKey: ['payment-config'], queryFn: () => api.get('/payments/config').then(r => r.data) })
  const { data: ordersData } = useQuery({ queryKey: ['orders-all'], queryFn: () => api.get('/orders', { params: { pageSize: 200 } }).then(r => r.data) })

  const payments = paymentsData?.payments || []
  const stats = statsData?.stats || {}
  const config = configData?.config || {}
  const orders = ordersData?.orders || []
  const completedPayments = payments.filter((p: any) => p.status === 'completed')
  const totalRevenue = completedPayments.reduce((sum: number, p: any) => sum + p.amount, 0)
  const avgPrice = completedPayments.length ? Math.round(totalRevenue / completedPayments.length) : 0

  const phaseData: Record<string, number> = {}
  completedPayments.forEach((p: any) => { phaseData[p.phase] = (phaseData[p.phase] || 0) + p.amount })
  const pieData = Object.entries(phaseData).map(([name, value]) => ({ name: phaseLabels[name] || name, value }))

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['payments'] })
    queryClient.invalidateQueries({ queryKey: ['payment-config'] })
  }

  // 上传收款码
  const uploadQrCode = async (file: File, type: 'wechat' | 'alipay') => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('qrType', type)
    try {
      await api.post('/payments/upload-qr', formData)
      message.success('收款码已更新')
      invalidate()
    } catch (err: any) {
      message.error(err?.response?.data?.error || '上传失败')
    }
  }

  // 确认收款
  const completeMutation = useMutation({
    mutationFn: (id: string) => api.post(`/payments/${id}/complete`),
    onSuccess: () => { message.success('已确认收款'); invalidate() },
    onError: (err: any) => message.error(err?.response?.data?.error || '操作失败'),
  })

  // 创建支付单
  const createMutation = useMutation({
    mutationFn: (data: typeof newPayment) => api.post('/payments/create', data),
    onSuccess: () => {
      message.success('支付单已创建，客户可在订单追踪页扫码付款')
      setCreateModalOpen(false)
      setNewPayment({ orderId: '', amount: 0, method: 'wechat', phase: 'prepay', note: '' })
      invalidate()
    },
    onError: (err: any) => message.error(err?.response?.data?.error || '创建失败'),
  })

  const statCards = [
    { title: '总收入', value: totalRevenue, prefix: '¥', icon: <DollarOutlined />, color: '#059669', bg: '#F0FDF4' },
    { title: '本月收入', value: stats.monthRevenue || 0, prefix: '¥', icon: <WalletOutlined />, color: '#2563EB', bg: '#EFF6FF' },
    { title: '支付笔数', value: completedPayments.length, icon: <CreditCardOutlined />, color: '#D97706', bg: '#FFFBEB' },
    { title: '平均客单价', value: avgPrice, prefix: '¥', icon: <RiseOutlined />, color: '#7C3AED', bg: '#F5F3FF' },
  ]

  const columns = [
    { title: '订单', key: 'order', render: (_: any, r: any) => <span className="font-mono text-xs font-medium" style={{ color: '#2563EB' }}>{r.order?.orderNo || '-'}</span> },
    { title: '金额', key: 'amount', render: (_: any, r: any) => <span className="font-semibold" style={{ color: 'var(--text-heading)' }}>¥{r.amount}</span> },
    { title: '方式', dataIndex: 'method', key: 'method', render: (v: string) => <Tag style={{ background: '#F1F5F9', color: '#64748B', border: 'none' }}>{methodLabels[v] || v}</Tag> },
    { title: '阶段', dataIndex: 'phase', key: 'phase', render: (v: string) => phaseLabels[v] || v },
    {
      title: '凭证', key: 'proof', width: 80,
      render: (_: any, r: any) => r.paymentProof
        ? <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setProofModal(r.paymentProof)}>查看</Button>
        : <span style={{ color: '#CBD5E1', fontSize: '0.75rem' }}>-</span>
    },
    {
      title: '状态', dataIndex: 'status', key: 'status', width: 90,
      render: (v: string) => <Tag style={{ background: v === 'completed' ? '#F0FDF4' : '#FFFBEB', color: v === 'completed' ? '#059669' : '#D97706', border: 'none' }}>{v === 'completed' ? '已完成' : '待付款'}</Tag>
    },
    {
      title: '操作', key: 'action', width: 100,
      render: (_: any, r: any) => r.status !== 'completed'
        ? <Button size="small" type="primary" icon={<CheckOutlined />} loading={completeMutation.isPending} onClick={() => completeMutation.mutate(r.id)}>确认收款</Button>
        : <span style={{ color: '#CBD5E1', fontSize: '0.75rem' }}>已完成</span>
    },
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

      {/* 收款码管理 */}
      <Card title={<span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><QrcodeOutlined /> 收款码管理</span>} style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }} headStyle={{ borderBottom: '1px solid var(--border-light)', fontWeight: 600, color: 'var(--text-heading)' }}>
        <Row gutter={[24, 24]}>
          {/* 微信收款码 */}
          <Col xs={24} md={12}>
            <div style={{ textAlign: 'center', padding: '1rem', borderRadius: '0.75rem', background: '#F0FDF4', border: '1px solid #DCFCE7' }}>
              <h3 style={{ color: '#059669', fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>微信收款码</h3>
              {config.payment_wechat_qr ? (
                <Image src={config.payment_wechat_qr} alt="微信收款码" style={{ width: 160, height: 160, borderRadius: '0.5rem', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: 160, height: 160, margin: '0 auto', borderRadius: '0.5rem', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px dashed #BBF7D0' }}>
                  <span style={{ color: '#86EFAC', fontSize: '0.875rem' }}>未上传</span>
                </div>
              )}
              <input ref={wechatQrRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) uploadQrCode(f, 'wechat'); e.target.value = '' }} />
              <Button style={{ marginTop: '1rem', borderColor: '#059669', color: '#059669', borderRadius: '0.5rem' }} onClick={() => wechatQrRef.current?.click()}>更换微信收款码</Button>
            </div>
          </Col>
          {/* 支付宝收款码 */}
          <Col xs={24} md={12}>
            <div style={{ textAlign: 'center', padding: '1rem', borderRadius: '0.75rem', background: '#EFF6FF', border: '1px solid #DBEAFE' }}>
              <h3 style={{ color: '#2563EB', fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>支付宝收款码</h3>
              {config.payment_alipay_qr ? (
                <Image src={config.payment_alipay_qr} alt="支付宝收款码" style={{ width: 160, height: 160, borderRadius: '0.5rem', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: 160, height: 160, margin: '0 auto', borderRadius: '0.5rem', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px dashed #BFDBFE' }}>
                  <span style={{ color: '#93C5FD', fontSize: '0.875rem' }}>未上传</span>
                </div>
              )}
              <input ref={alipayQrRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) uploadQrCode(f, 'alipay'); e.target.value = '' }} />
              <Button style={{ marginTop: '1rem', borderColor: '#2563EB', color: '#2563EB', borderRadius: '0.5rem' }} onClick={() => alipayQrRef.current?.click()}>更换支付宝收款码</Button>
            </div>
          </Col>
        </Row>
      </Card>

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

      <Card
        title="支付记录"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateModalOpen(true)}>创建支付单</Button>}
        style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }}
        headStyle={{ borderBottom: '1px solid var(--border-light)', fontWeight: 600, color: 'var(--text-heading)' }}
        styles={{ body: { padding: 0 } }}
      >
        <Table columns={columns} dataSource={payments} rowKey="id" pagination={{ pageSize: 20 }} scroll={{ x: 700 }} />
      </Card>

      {/* 创建支付单弹窗 */}
      <Modal
        title="创建支付单"
        open={createModalOpen}
        onCancel={() => setCreateModalOpen(false)}
        onOk={() => createMutation.mutate(newPayment)}
        confirmLoading={createMutation.isPending}
        okText="创建"
        cancelText="取消"
        destroyOnClose
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.375rem', fontSize: '0.875rem', fontWeight: 500, color: '#334155' }}>选择订单</label>
            <Select
              showSearch
              placeholder="搜索订单号或标题"
              value={newPayment.orderId || undefined}
              onChange={v => setNewPayment(p => ({ ...p, orderId: v }))}
              filterOption={(input, option) => (option?.label as string || '').toLowerCase().includes(input.toLowerCase())}
              options={orders.map((o: any) => ({ label: `${o.orderNo} - ${o.title}`, value: o.id }))}
              style={{ width: '100%' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.375rem', fontSize: '0.875rem', fontWeight: 500, color: '#334155' }}>金额</label>
            <InputNumber
              value={newPayment.amount || undefined}
              onChange={v => setNewPayment(p => ({ ...p, amount: v || 0 }))}
              min={0.01}
              step={100}
              precision={2}
              prefix="¥"
              placeholder="输入金额"
              style={{ width: '100%' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.375rem', fontSize: '0.875rem', fontWeight: 500, color: '#334155' }}>支付方式</label>
            <Select
              value={newPayment.method}
              onChange={v => setNewPayment(p => ({ ...p, method: v }))}
              options={methodOptions}
              style={{ width: '100%' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.375rem', fontSize: '0.875rem', fontWeight: 500, color: '#334155' }}>付款阶段</label>
            <Select
              value={newPayment.phase}
              onChange={v => setNewPayment(p => ({ ...p, phase: v }))}
              options={phaseOptions}
              style={{ width: '100%' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.375rem', fontSize: '0.875rem', fontWeight: 500, color: '#334155' }}>备注（可选）</label>
            <Input.TextArea
              value={newPayment.note}
              onChange={e => setNewPayment(p => ({ ...p, note: e.target.value }))}
              placeholder="如：请于3天内完成支付"
              rows={2}
            />
          </div>
        </div>
      </Modal>

      {/* 凭证预览弹窗 */}
      <Modal open={!!proofModal} title="付款凭证" footer={null} onCancel={() => setProofModal(null)} width={400}>
        {proofModal && <Image src={proofModal} alt="付款凭证" style={{ width: '100%', borderRadius: '0.5rem' }} />}
      </Modal>
    </div>
  )
}
