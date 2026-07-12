import { useParams } from 'react-router-dom'
import { useEffect } from 'react'
import { Card, Tabs, Button, Input, InputNumber, message, Spin, Empty, Modal, Checkbox } from 'antd'
import {
  ClockCircleOutlined, CheckCircleOutlined, FileTextOutlined,
  DollarOutlined, SendOutlined, ArrowRightOutlined,
  PlayCircleOutlined, StopOutlined, UploadOutlined, DeleteOutlined,
  ExportOutlined, CopyOutlined, UserOutlined, WechatOutlined,
} from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useRef } from 'react'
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
  const [selectedMessageIds, setSelectedMessageIds] = useState<string[]>([])
  const [exportModalOpen, setExportModalOpen] = useState(false)
  const [msgType, setMsgType] = useState<'text' | 'wechat_work'>('text')
  const fileInputRef = useRef<HTMLInputElement>(null)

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

  const assignMutation = useMutation({
    mutationFn: () => api.post(`/orders/${data?.order.id}/assign`),
    onSuccess: () => { message.success('接单成功'); invalidate() },
    onError: (err: any) => {
      const errMsg = err?.response?.data?.error || err?.message || '接单失败'
      message.error(errMsg)
    },
  })

  // 文件上传：调用 /files/upload，附带 orderId
  const handleFileUpload = async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('orderId', id!)
    formData.append('type', 'delivery')
    try {
      await api.post('/files/upload', formData)
      message.success('文件上传成功')
      invalidate()
    } catch (err: any) {
      const errMsg = err?.response?.data?.error || '上传失败'
      message.error(errMsg)
    }
  }

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    Array.from(files).forEach(handleFileUpload)
    // 清空 input，允许重复选择同一文件
    e.target.value = ''
  }

  const handleDeleteFile = (fileId: string, fileName: string) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除文件「${fileName}」吗？`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await api.delete(`/files/${fileId}`)
          message.success('文件已删除')
          invalidate()
        } catch (err: any) {
          const errMsg = err?.response?.data?.error || '删除失败'
          message.error(errMsg)
        }
      },
    })
  }

  const sendMsgMutation = useMutation({
    mutationFn: (content: string) => api.post(`/messages/orders/${data?.order.id}`, { content, type: msgType }),
    onSuccess: () => { setMsg(''); setMsgType('text'); invalidate() },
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.order?.id, isLoading])

  const handleSendMsg = () => {
    const trimmed = msg.trim()
    if (!trimmed || !data?.order?.id) return
    sendMsgMutation.mutate(trimmed)
  }

  const toggleMessage = (msgId: string) => {
    setSelectedMessageIds(prev =>
      prev.includes(msgId) ? prev.filter(x => x !== msgId) : [...prev, msgId]
    )
  }

  const toggleAllMessages = () => {
    const allIds = data?.order?.messages?.map((m: any) => m.id) || []
    if (!allIds.length) return
    setSelectedMessageIds(prev =>
      prev.length === allIds.length ? [] : allIds
    )
  }

  const buildExportText = () => {
    const o = data?.order
    if (!o) return ''
    const selected = (o.messages || []).filter((m: any) => selectedMessageIds.includes(m.id))
    const lines: string[] = []
    lines.push('【订单沟通记录整理】')
    lines.push(`订单号：${o.orderNo}`)
    lines.push(`订单标题：${o.title}`)
    if (o.client?.realName) lines.push(`客户：${o.client.realName}`)
    lines.push(`整理时间：${dayjs().format('YYYY-MM-DD HH:mm')}`)
    lines.push(`选中消息数：${selected.length} 条`)
    lines.push('')
    lines.push('---')
    lines.push('')
    selected.forEach((m: any) => {
      const role = m.sender?.role === 'admin' || m.sender?.role === 'super_admin' ? '管家' : '客户'
      const name = m.sender?.realName || '未知'
      const time = dayjs(m.createdAt).format('YYYY-MM-DD HH:mm')
      const channel = m.type === 'wechat_work' ? ' [企业微信]' : ''
      lines.push(`[${role}] ${name} · ${time}${channel}`)
      lines.push(m.content)
      lines.push('')
    })
    lines.push('---')
    return lines.join('\n')
  }

  const handleCopyExport = async () => {
    const text = buildExportText()
    // 优先使用 Clipboard API（需 HTTPS 或 localhost）
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text)
        message.success('已复制到剪贴板')
        return
      } catch {
        // 降级到 execCommand
      }
    }
    // 降级方案：临时 textarea + execCommand('copy')
    try {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.top = '-9999px'
      textarea.style.left = '-9999px'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.focus()
      textarea.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(textarea)
      if (ok) {
        message.success('已复制到剪贴板')
      } else {
        message.error('复制失败，请手动选择文本复制')
      }
    } catch {
      message.error('复制失败，请手动选择文本复制')
    }
  }

  const handleOpenExport = () => {
    if (selectedMessageIds.length === 0) {
      message.warning('请先勾选需要整理的消息')
      return
    }
    setExportModalOpen(true)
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
      {/* 企业微信联系方式 */}
      {order.assignee && (order.assignee.wechatId || order.assignee.phone) && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '0.75rem 1rem',
          marginBottom: '0.75rem',
          borderRadius: '0.5rem',
          background: 'linear-gradient(135deg, #F0FDF4, #ECFDF5)',
          border: '1px solid #BBF7D0',
        }}>
          <div style={{
            width: '2rem', height: '2rem', borderRadius: '0.375rem',
            background: '#10B981', color: '#FFFFFF',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.125rem', flexShrink: 0,
          }}>
            <WechatOutlined />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#065F46' }}>
              企业微信沟通
            </div>
            <div style={{ fontSize: '0.75rem', color: '#059669', marginTop: '0.125rem' }}>
              {order.assignee.realName}
              {order.assignee.wechatId && <span style={{ marginLeft: '0.5rem' }}>微信：{order.assignee.wechatId}</span>}
              {order.assignee.phone && <span style={{ marginLeft: '0.5rem' }}>电话：{order.assignee.phone}</span>}
            </div>
          </div>
          <span style={{ fontSize: '0.6875rem', color: '#10B981', fontStyle: 'italic' }}>
            可添加企业微信进行沟通
          </span>
        </div>
      )}

      {/* 顶部工具栏：全选 + 整理输出 */}
      {order.messages && order.messages.length > 0 && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.5rem 0.75rem',
          marginBottom: '0.75rem',
          background: '#F8FAFC',
          borderRadius: '0.5rem',
          border: '1px solid #E2E8F0',
        }}>
          <Checkbox
            checked={selectedMessageIds.length === order.messages.length}
            indeterminate={selectedMessageIds.length > 0 && selectedMessageIds.length < order.messages.length}
            onChange={toggleAllMessages}
            style={{ fontSize: '0.8125rem', color: '#64748B' }}
          >
            全选 ({selectedMessageIds.length}/{order.messages.length})
          </Checkbox>
          <Button
            size="small"
            icon={<ExportOutlined />}
            onClick={handleOpenExport}
            disabled={selectedMessageIds.length === 0}
            style={{
              borderRadius: '0.375rem',
              fontSize: '0.8125rem',
              borderColor: selectedMessageIds.length > 0 ? '#2563EB' : '#E2E8F0',
              color: selectedMessageIds.length > 0 ? '#2563EB' : '#94A3B8',
            }}
          >
            整理输出 {selectedMessageIds.length > 0 && `(${selectedMessageIds.length})`}
          </Button>
        </div>
      )}

      <div style={{ maxHeight: '24rem', overflowY: 'auto', marginBottom: '1rem', scrollbarWidth: 'thin' }}>
        {order.messages?.map((m: any) => {
          const isAdmin = m.sender.role === 'admin' || m.sender.role === 'super_admin'
          const checked = selectedMessageIds.includes(m.id)
          const isWechat = m.type === 'wechat_work'
          const bg = checked ? '#FEF3C7' : isWechat ? '#F0FDF4' : (isAdmin ? '#EFF6FF' : '#F8FAFC')
          const border = checked ? '#FCD34D' : isWechat ? '#BBF7D0' : (isAdmin ? '#BFDBFE' : '#E2E8F0')
          return (
            <div key={m.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '1rem' }}>
              <Checkbox
                checked={checked}
                onChange={() => toggleMessage(m.id)}
                style={{ marginTop: '0.5rem', flexShrink: 0 }}
              />
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  justifyContent: isAdmin ? 'flex-end' : 'flex-start',
                }}
              >
                <div
                  style={{
                    maxWidth: '85%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.75rem',
                    fontSize: '0.875rem',
                    background: bg,
                    border: '1px solid',
                    borderColor: border,
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    {isWechat && <WechatOutlined style={{ fontSize: '0.75rem', color: '#10B981' }} />}
                    <span style={{ fontSize: '0.75rem', fontWeight: '500', color: isWechat ? '#059669' : (isAdmin ? '#2563EB' : '#1E293B') }}>
                      {m.sender.realName}
                    </span>
                    {isWechat && (
                      <span style={{ fontSize: '0.625rem', padding: '0.0625rem 0.375rem', borderRadius: '0.25rem', background: '#D1FAE5', color: '#059669' }}>
                        企业微信
                      </span>
                    )}
                    <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                      {dayjs(m.createdAt).format('MM-DD HH:mm')}
                    </span>
                  </div>
                  <div style={{ color: '#334155', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>{m.content}</div>
                </div>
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

      {/* 消息类型切换 */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <button
          onClick={() => setMsgType('text')}
          style={{
            padding: '0.25rem 0.75rem',
            borderRadius: '9999px',
            fontSize: '0.75rem',
            fontWeight: '500',
            background: msgType === 'text' ? '#2563EB' : '#F8FAFC',
            color: msgType === 'text' ? '#FFFFFF' : '#64748B',
            border: '1px solid ' + (msgType === 'text' ? '#2563EB' : '#E2E8F0'),
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          站内消息
        </button>
        <button
          onClick={() => setMsgType('wechat_work')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem',
            padding: '0.25rem 0.75rem',
            borderRadius: '9999px',
            fontSize: '0.75rem',
            fontWeight: '500',
            background: msgType === 'wechat_work' ? '#10B981' : '#F8FAFC',
            color: msgType === 'wechat_work' ? '#FFFFFF' : '#64748B',
            border: '1px solid ' + (msgType === 'wechat_work' ? '#10B981' : '#E2E8F0'),
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <WechatOutlined /> 记录企业微信沟通
        </button>
      </div>

      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <Input
          value={msg}
          onChange={e => setMsg(e.target.value)}
          placeholder={msgType === 'wechat_work' ? '记录通过企业微信沟通的重要内容...' : '输入消息...'}
          onPressEnter={handleSendMsg}
          style={{
            flex: 1,
            height: '2.75rem',
            borderRadius: '0.5rem',
            fontSize: '0.9375rem',
            border: '1px solid ' + (msgType === 'wechat_work' ? '#BBF7D0' : '#E2E8F0'),
            background: msgType === 'wechat_work' ? '#F0FDF4' : '#FFFFFF',
          }}
        />
        <Button
          type="primary"
          icon={msgType === 'wechat_work' ? <WechatOutlined /> : <SendOutlined />}
          onClick={handleSendMsg}
          loading={sendMsgMutation.isPending}
          style={{
            height: '2.75rem',
            borderRadius: '0.5rem',
            backgroundColor: msgType === 'wechat_work' ? '#10B981' : '#2563EB',
            borderColor: msgType === 'wechat_work' ? '#10B981' : '#2563EB',
          }}
        >
          {msgType === 'wechat_work' ? '记录' : '发送'}
        </Button>
      </div>
    </div>
  )

  const filesTab = (
    <div style={{ padding: '1rem 0' }}>
      {/* 上传区域 - 原生 file input，避免 antd Upload 兼容性问题 */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        onChange={onFileChange}
      />
      <Button
        icon={<UploadOutlined />}
        style={{ marginBottom: '1rem', borderRadius: '0.5rem' }}
        onClick={() => fileInputRef.current?.click()}
      >
        上传交付文件
      </Button>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {order.files?.map((f: any) => (
          <div key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderRadius: '0.5rem', background: '#F8FAFC' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: 0 }}>
              <FileTextOutlined style={{ fontSize: '1.125rem', color: '#2563EB', flexShrink: 0 }} />
              <span style={{ fontSize: '0.875rem', color: '#334155', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.fileName}</span>
              <span style={{ fontSize: '0.75rem', color: '#94A3B8', flexShrink: 0 }}>({(f.fileSize / 1024).toFixed(1)}KB)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexShrink: 0 }}>
              <a
                href={f.fileUrl}
                target="_blank"
                style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#2563EB', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
              >
                下载 <ArrowRightOutlined style={{ fontSize: '0.75rem' }} />
              </a>
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
                onClick={() => handleDeleteFile(f.id, f.fileName)}
              />
            </div>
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

  // 接单按钮：未关闭/取消的订单，且当前用户是管理员
  if (!['cancelled', 'closed'].includes(order.status)) {
    if (!order.assigneeId) {
      actionButtons.push({
        key: 'assign',
        label: '接单',
        icon: <UserOutlined />,
        type: 'default',
        loading: assignMutation.isPending,
        onClick: () => assignMutation.mutate(),
      })
    }
  }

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
              {order.assignee && (
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.375rem',
                    padding: '0.375rem 0.875rem',
                    borderRadius: '9999px',
                    fontSize: '0.8125rem',
                    fontWeight: '500',
                    background: '#F0FDF4',
                    color: '#059669',
                  }}
                >
                  <UserOutlined /> {order.assignee.realName}
                </span>
              )}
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

      {/* 整理输出 Modal */}
      <Modal
        title="沟通记录整理"
        open={exportModalOpen}
        onCancel={() => setExportModalOpen(false)}
        width={640}
        footer={[
          <Button key="close" onClick={() => setExportModalOpen(false)}>关闭</Button>,
          <Button
            key="copy"
            type="primary"
            icon={<CopyOutlined />}
            onClick={handleCopyExport}
            style={{ backgroundColor: '#2563EB', borderColor: '#2563EB', borderRadius: '0.375rem' }}
          >
            复制全部
          </Button>,
        ]}
      >
        <div style={{
          maxHeight: 'calc(100vh - 280px)',
          overflowY: 'auto',
          padding: '1rem',
          background: '#F8FAFC',
          borderRadius: '0.5rem',
          border: '1px solid #E2E8F0',
        }}>
          <pre style={{
            margin: 0,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: '0.8125rem',
            lineHeight: '1.6',
            color: '#334155',
          }}>
            {buildExportText()}
          </pre>
        </div>
        <div style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: '#94A3B8' }}>
          提示：复制后可粘贴到 AI 工具中整理方案
        </div>
      </Modal>
    </div>
  )
}
