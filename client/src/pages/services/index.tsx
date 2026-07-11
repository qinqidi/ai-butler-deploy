import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Tag, Skeleton, Empty } from 'antd'
import { ArrowRightOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'

const categories = [
  { key: '', label: '全部服务' },
  { key: 'ai-task', label: 'AI代做' },
  { key: 'project', label: '项目定制' },
  { key: 'subscription', label: '订阅服务' },
]

export default function Services() {
  const navigate = useNavigate()
  const [activeCategory, setActiveCategory] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['services', activeCategory],
    queryFn: () => api.get('/services', { params: { category: activeCategory || undefined } }).then(r => r.data),
  })

  const services = data?.services || []

  return (
    <div style={{ padding: '3rem 1rem 4rem', background: '#F8FAFC' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '0.75rem', color: '#1E293B' }}>全部服务</h1>
          <p style={{ fontSize: '1.125rem', color: '#64748B', maxWidth: '32rem', margin: '0 auto' }}>找到适合您的AI技术服务，快速下单</p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginBottom: '3.5rem', flexWrap: 'wrap' }}>
          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setActiveCategory(cat.key)}
              style={{
                padding: '0.75rem 1.5rem',
                borderRadius: '9999px',
                border: 'none',
                fontSize: '0.875rem',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.25s ease',
                background: activeCategory === cat.key ? '#2563EB' : '#FFFFFF',
                color: activeCategory === cat.key ? '#FFFFFF' : '#64748B',
                boxShadow: activeCategory === cat.key ? '0 2px 8px rgba(37, 99, 235, 0.3)' : '0 1px 3px rgba(0, 0, 0, 0.04)',
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} style={{ borderRadius: '0.75rem', border: 'none', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                <Skeleton active paragraph={{ rows: 2 }} />
              </Card>
            ))}
          </div>
        ) : services.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '6rem 0' }}>
            <Empty description="暂无服务" />
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {services.map((s: any) => (
              <Card
                key={s.id}
                hoverable
                onClick={() => navigate(`/services/${s.slug}`)}
                style={{
                  border: 'none',
                  borderRadius: '0.75rem',
                  overflow: 'hidden',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                  transition: 'transform 0.25s ease, boxShadow 0.25s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.04)'
                }}
              >
                <div style={{ padding: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
                    <div style={{ width: '3.5rem', height: '3.5rem', borderRadius: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem', background: '#EFF6FF', flexShrink: 0 }}>
                      {s.icon}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h3 style={{ fontWeight: 'bold', fontSize: '1.125rem', marginBottom: '0.25rem', color: '#1E293B' }}>{s.title}</h3>
                      <p style={{ fontSize: '0.875rem', color: '#64748B', lineHeight: '1.5' }}>{s.summary}</p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                    <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#2563EB' }}>¥{s.priceMin}-{s.priceMax}</span>
                    <span style={{ fontSize: '0.75rem', padding: '0.25rem 0.75rem', borderRadius: '9999px', background: '#F1F5F9', color: '#64748B' }}>
                      {s.deliveryMin > 0 ? `${s.deliveryMin}-${s.deliveryMax}小时交付` : '持续服务'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '1rem', borderTop: '1px solid #E2E8F0' }}>
                    <span style={{ fontSize: '0.875rem', fontWeight: '500', color: '#2563EB' }}>查看详情</span>
                    <ArrowRightOutlined style={{ fontSize: '1rem', color: '#2563EB' }} />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
