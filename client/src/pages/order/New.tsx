import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Form, Input, Button, Radio, message, Card } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { useQuery, useMutation } from '@tanstack/react-query'
import api from '../../services/api'
import { useAuthStore } from '../../stores/auth'

export default function NewOrder() {
  const { serviceId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [form] = Form.useForm()

  const { data: serviceData } = useQuery({
    queryKey: ['service', serviceId],
    queryFn: () => api.get(`/services`).then(r => {
      const svc = r.data.services.find((s: any) => s.id === serviceId)
      return { service: svc }
    }),
    enabled: !!serviceId,
  })

  const service = serviceData?.service

  const mutation = useMutation({
    mutationFn: (values: any) => api.post('/orders', { ...values, serviceId }),
    onSuccess: (res: any) => {
      message.success('需求已提交，我们会尽快联系您')
      navigate(`/order/track/${res.data.order.orderNo}`)
    },
    onError: () => message.error('提交失败，请重试'),
  })

  if (!user) {
    navigate('/login')
    return null
  }

  return (
    <div style={{ padding: '2rem 1rem', background: '#F8FAFC' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        {/* 返回按钮 */}
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate(-1)}
          style={{ marginBottom: '1.5rem', color: '#64748B', padding: '0' }}
        >
          返回
        </Button>

        {/* 页面标题 */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#1E293B', marginBottom: '0.5rem' }}>提交需求</h1>
          <p style={{ color: '#64748B', fontSize: '0.9375rem' }}>填写详细信息，我们将为您提供精准报价</p>
        </div>

        {/* 服务信息卡片 */}
        {service && (
          <Card
            style={{
              border: 'none',
              borderRadius: '0.75rem',
              marginBottom: '1.5rem',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.5rem' }}>
              <div
                style={{
                  width: '3.5rem',
                  height: '3.5rem',
                  borderRadius: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                  flexShrink: 0,
                  background: 'rgba(37,99,235,0.1)',
                }}
              >
                {service.icon}
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontWeight: 'bold', fontSize: '1rem', color: '#1E293B', marginBottom: '0.25rem' }}>{service.title}</h3>
                <p style={{ fontSize: '0.8125rem', color: '#64748B' }}>
                  参考价格：<span style={{ color: '#2563EB', fontWeight: 600 }}>¥{service.priceMin}-{service.priceMax}</span>
                  {service.deliveryMin > 0 && <> | {service.deliveryMin}-{service.deliveryMax}小时交付</>}
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* 提交需求表单 */}
        <Card
          style={{ 
            border: 'none', 
            borderRadius: '0.75rem', 
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            background: '#FFFFFF',
          }}
        >
          <div style={{ padding: '1.5rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#1E293B', marginBottom: '0.5rem', textAlign: 'center' }}>填写需求信息</h2>
            <p style={{ fontSize: '0.8125rem', color: '#64748B', marginBottom: '1.5rem', textAlign: 'center' }}>
              请详细描述您的需求，越详细报价越准确
            </p>

            <Form form={form} layout="vertical" onFinish={(v) => mutation.mutate(v)}>
              <Form.Item 
                name="title" 
                label="项目标题" 
                rules={[{ required: true, message: '请输入项目标题' }]}
                labelCol={{ style: { paddingBottom: '0.375rem' } }}
              >
                <Input 
                  placeholder="例：公司年度总结PPT" 
                  style={{ 
                    height: '2.75rem', 
                    borderRadius: '0.5rem',
                    fontSize: '0.9375rem',
                    border: '1px solid #E2E8F0',
                  }} 
                />
              </Form.Item>

              <Form.Item 
                name="description" 
                label="详细描述" 
                rules={[{ required: true, message: '请详细描述您的需求' }]}
                labelCol={{ style: { paddingBottom: '0.375rem' } }}
              >
                <Input.TextArea 
                  rows={6} 
                  placeholder="请描述您的具体需求，包括功能要求、风格偏好、参考样例等"
                  style={{ 
                    borderRadius: '0.5rem',
                    fontSize: '0.9375rem',
                    border: '1px solid #E2E8F0',
                  }} 
                />
              </Form.Item>

              <Form.Item 
                name="budgetRange" 
                label="预算范围"
                labelCol={{ style: { paddingBottom: '0.375rem' } }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {['50-100', '100-200', '200-500', '500+'].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => form.setFieldValue('budgetRange', value)}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '9999px',
                        fontSize: '0.8125rem',
                        fontWeight: '500',
                        border: '1px solid #E2E8F0',
                        background: form.getFieldValue('budgetRange') === value ? '#2563EB' : '#FFFFFF',
                        color: form.getFieldValue('budgetRange') === value ? '#FFFFFF' : '#64748B',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        if (form.getFieldValue('budgetRange') !== value) {
                          e.currentTarget.style.borderColor = '#2563EB'
                          e.currentTarget.style.color = '#2563EB'
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (form.getFieldValue('budgetRange') !== value) {
                          e.currentTarget.style.borderColor = '#E2E8F0'
                          e.currentTarget.style.color = '#64748B'
                        }
                      }}
                    >
                      {value === '50-100' ? '50-100元' : value === '100-200' ? '100-200元' : value === '200-500' ? '200-500元' : '500元以上'}
                    </button>
                  ))}
                </div>
              </Form.Item>

              <Form.Item 
                name="deadlineOption" 
                label="期望交付时间"
                labelCol={{ style: { paddingBottom: '0.375rem' } }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {[
                    { value: 'today', label: '今天' },
                    { value: 'tomorrow', label: '明天' },
                    { value: '3days', label: '3天内' },
                    { value: '1week', label: '1周内' },
                    { value: 'flexible', label: '不急' },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => form.setFieldValue('deadlineOption', item.value)}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '9999px',
                        fontSize: '0.8125rem',
                        fontWeight: '500',
                        border: '1px solid #E2E8F0',
                        background: form.getFieldValue('deadlineOption') === item.value ? '#2563EB' : '#FFFFFF',
                        color: form.getFieldValue('deadlineOption') === item.value ? '#FFFFFF' : '#64748B',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        if (form.getFieldValue('deadlineOption') !== item.value) {
                          e.currentTarget.style.borderColor = '#2563EB'
                          e.currentTarget.style.color = '#2563EB'
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (form.getFieldValue('deadlineOption') !== item.value) {
                          e.currentTarget.style.borderColor = '#E2E8F0'
                          e.currentTarget.style.color = '#64748B'
                        }
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </Form.Item>

              <Form.Item style={{ marginBottom: '0.5rem', marginTop: '1.5rem' }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  loading={mutation.isPending}
                  style={{
                    height: '2.75rem',
                    fontSize: '0.9375rem',
                    fontWeight: '600',
                    borderRadius: '0.5rem',
                    backgroundColor: '#2563EB',
                    borderColor: '#2563EB',
                  }}
                >
                  提交需求，等待报价
                </Button>
              </Form.Item>
              <p style={{ textAlign: 'center', fontSize: '0.75rem', color: '#94A3B8' }}>
                提交后我们会在30分钟内联系您确认需求和报价
              </p>
            </Form>
          </div>
        </Card>
      </div>
    </div>
  )
}
