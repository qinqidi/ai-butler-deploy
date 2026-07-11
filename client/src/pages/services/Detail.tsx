import { useParams, useNavigate } from 'react-router-dom'
import { Button, Card } from 'antd'
import { ArrowLeftOutlined, ClockCircleOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'

export default function ServiceDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['service', slug],
    queryFn: () => api.get(`/services/${slug}`).then(r => r.data),
    enabled: !!slug,
  })

  if (isLoading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem 0' }}>
      <div style={{ width: '2rem', height: '2rem', border: '3px solid #2563EB', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
    </div>
  )

  const service = data?.service
  if (!service) return <div style={{ textAlign: 'center', padding: '3rem 0', color: '#64748B' }}>服务不存在</div>

  const features = service.features ? JSON.parse(service.features) : []

  return (
    <div style={{ padding: '1.5rem 1rem 6rem', background: '#FFFFFF' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        {/* 返回按钮 */}
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate(-1)}
          style={{ marginBottom: '1.25rem', color: '#64748B', padding: '0' }}
        >
          返回
        </Button>

        {/* ====== 服务头部卡片 ====== */}
        <Card
          style={{
            border: 'none',
            borderRadius: '0.75rem',
            overflow: 'hidden',
            marginBottom: '1.25rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ padding: '1.5rem', textAlign: 'center' }}>
            {/* 图标 */}
            <div
              style={{
                width: '4rem',
                height: '4rem',
                borderRadius: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2rem',
                margin: '0 auto 1rem',
                background: 'rgba(37,99,235,0.1)',
              }}
            >
              {service.icon}
            </div>

            <h1 style={{ fontSize: '1.75rem', fontWeight: 'bold', marginBottom: '0.5rem', color: '#1E293B', lineHeight: '1.25' }}>
              {service.title}
            </h1>

            <p style={{ fontSize: '0.875rem', marginBottom: '1rem', color: '#64748B', lineHeight: '1.5' }}>
              {service.summary}
            </p>

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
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
                ¥{service.priceMin}-{service.priceMax} {service.priceUnit}
              </span>
              {service.deliveryMin > 0 && (
                <span
                  style={{
                    padding: '0.375rem 0.875rem',
                    borderRadius: '9999px',
                    fontSize: '0.8125rem',
                    background: '#F1F5F9',
                    color: '#64748B',
                  }}
                >
                  <ClockCircleOutlined style={{ marginRight: '0.25rem', fontSize: '0.75rem' }} />
                  {service.deliveryMin}-{service.deliveryMax}小时交付
                </span>
              )}
            </div>
          </div>
        </Card>

        {/* ====== 服务亮点 ====== */}
        {features.length > 0 && (
          <div style={{ marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '0.875rem', color: '#1E293B', textAlign: 'center' }}>服务亮点</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.5rem' }}>
              {features.map((f: string) => (
                <div
                  key={f}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.375rem',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '0.5rem',
                    fontSize: '0.8125rem',
                    background: '#EFF6FF',
                    color: '#334155',
                    justifyContent: 'center',
                  }}
                >
                  <CheckCircleOutlined style={{ color: '#2563EB', fontSize: '0.75rem' }} />
                  {f}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ====== 详细描述 ====== */}
        <Card
          style={{ border: 'none', borderRadius: '0.75rem', marginBottom: '1.25rem', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}
        >
          <div style={{ padding: '1.25rem' }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 'bold', marginBottom: '0.75rem', color: '#1E293B', textAlign: 'center' }}>服务详情</h2>
            <div
              style={{ color: '#334155', lineHeight: '1.6', fontSize: '0.875rem' }}
              dangerouslySetInnerHTML={{ __html: service.description.replace(/\n/g, '<br/>') }}
            />
          </div>
        </Card>
      </div>

      {/* ====== 底部固定CTA ====== */}
      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '0.75rem 1rem', background: '#FFFFFF', boxShadow: '0 -1px 6px rgba(0,0,0,0.04)', zIndex: 1000 }}>
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <Button
            type="primary"
            size="large"
            block
            onClick={() => navigate(`/order/new/${service.id}`)}
            style={{
              height: '2.75rem',
              fontSize: '0.9375rem',
              fontWeight: '600',
              borderRadius: '0.5rem',
              backgroundColor: '#2563EB',
              borderColor: '#2563EB',
            }}
          >
            立即下单
          </Button>
        </div>
      </div>
    </div>
  )
}
