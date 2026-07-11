import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Card, Tag, Button, Spin } from 'antd'
import { ArrowLeftOutlined, FolderOpenOutlined } from '@ant-design/icons'
import api from '../../services/api'

const categoryColors: Record<string, string> = {
  'AI开发': '#2563EB',
  '网站开发': '#0891B2',
  'APP开发': '#7C3AED',
  '数据分析': '#059669',
  '系统集成': '#D97706',
}

export default function PortfolioDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['portfolio', id],
    queryFn: () => api.get(`/portfolios/${id}`).then(r => r.data),
    enabled: !!id,
  })

  const item = data?.portfolio

  if (isLoading) {
    return (
      <div style={{ padding: '2rem 1rem', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <Spin size="large" />
      </div>
    )
  }

  if (!item) {
    return (
      <div style={{ padding: '2rem 1rem', background: '#F8FAFC' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center', padding: '5rem' }}>
          <div style={{ width: '8rem', height: '8rem', borderRadius: '50%', background: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
            <FolderOpenOutlined style={{ fontSize: '3rem', color: '#DC2626' }} />
          </div>
          <p style={{ color: '#64748B', fontSize: '1rem' }}>案例不存在</p>
          <Button type="primary" onClick={() => navigate('/portfolio')} style={{ marginTop: '1rem', borderRadius: '0.5rem' }}>
            返回案例列表
          </Button>
        </div>
      </div>
    )
  }

  const images = typeof item.images === 'string' ? JSON.parse(item.images) : item.images || []
  const tags = typeof item.tags === 'string' ? JSON.parse(item.tags) : item.tags || []

  return (
    <div style={{ padding: '2rem 1rem', background: '#F8FAFC' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <Button 
          type="link" 
          onClick={() => navigate('/portfolio')}
          style={{ marginBottom: '2rem', color: '#2563EB', fontSize: '0.875rem' }}
        >
          <ArrowLeftOutlined style={{ marginRight: '0.25rem' }} /> 返回案例列表
        </Button>

        <Card style={{ border: 'none', borderRadius: '0.75rem', overflow: 'hidden', marginBottom: '1.5rem' }}>
          <div style={{ height: '280px', background: 'linear-gradient(135deg, #EFF6FF, #F1F5F9)', overflow: 'hidden' }}>
            {item.coverImage ? (
              <img src={item.coverImage} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FolderOpenOutlined style={{ fontSize: '5rem', color: '#94A3B8' }} />
              </div>
            )}
          </div>
        </Card>

        <Card style={{ border: 'none', borderRadius: '0.75rem', marginBottom: '1.5rem' }}>
          <div style={{ marginBottom: '1rem' }}>
            <Tag style={{ background: `${categoryColors[item.category] || '#2563EB'}15`, color: categoryColors[item.category] || '#2563EB', border: 'none', fontSize: '0.875rem', padding: '0.375rem 0.875rem' }}>
              {item.category}
            </Tag>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#1E293B', marginBottom: '0.75rem' }}>{item.title}</h1>
          {item.clientName && (
            <p style={{ fontSize: '0.9375rem', color: '#64748B', marginBottom: '1.5rem' }}>客户：{item.clientName}</p>
          )}
          <div style={{ fontSize: '1rem', color: '#334155', lineHeight: '1.8' }}>
            {item.description}
          </div>
        </Card>

        {tags.length > 0 && (
          <Card title="标签" style={{ border: 'none', borderRadius: '0.75rem', marginBottom: '1.5rem' }} headStyle={{ borderBottom: '1px solid #E2E8F0', fontWeight: 600, color: '#1E293B' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {tags.map((tag: string, idx: number) => (
                <Tag key={idx} style={{ background: '#F1F5F9', color: '#64748B', border: 'none' }}>
                  {tag}
                </Tag>
              ))}
            </div>
          </Card>
        )}

        {images.length > 0 && (
          <Card title="案例图片" style={{ border: 'none', borderRadius: '0.75rem' }} headStyle={{ borderBottom: '1px solid #E2E8F0', fontWeight: 600, color: '#1E293B' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
              {images.map((img: string, idx: number) => (
                <div key={idx} style={{ height: '140px', borderRadius: '0.5rem', overflow: 'hidden', background: '#F1F5F9' }}>
                  <img src={img} alt={`案例图片 ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ))}
            </div>
          </Card>
        )}

        <div style={{ textAlign: 'center', marginTop: '2rem' }}>
          <Button type="primary" onClick={() => navigate('/services')} style={{ borderRadius: '0.5rem', height: '2.5rem', fontSize: '1rem' }}>
            获取类似服务
          </Button>
        </div>
      </div>
    </div>
  )
}
