import { useQuery } from '@tanstack/react-query'
import { Card, Tag, Empty } from 'antd'
import { FolderOpenOutlined, ArrowRightOutlined } from '@ant-design/icons'
import api from '../../services/api'
import { useNavigate } from 'react-router-dom'

const categoryColors: Record<string, string> = {
  'AI开发': '#2563EB',
  '网站开发': '#0891B2',
  'APP开发': '#7C3AED',
  '数据分析': '#059669',
  '系统集成': '#D97706',
}

export default function Portfolio() {
  const navigate = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['portfolios'],
    queryFn: () => api.get('/portfolios').then(r => r.data),
  })

  const portfolios = data?.portfolios || []
  const categories = [...new Set(portfolios.map((p: any) => p.category))]

  if (isLoading) {
    return (
      <div style={{ padding: '2rem 1rem', background: '#F8FAFC' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', textAlign: 'center', padding: '5rem' }}>
          <div style={{ width: '2rem', height: '2rem', border: '3px solid #2563EB', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite', margin: '0 auto' }} />
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: '2rem 1rem', background: '#F8FAFC' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#1E293B', marginBottom: '0.75rem' }}>成功案例</h1>
          <p style={{ color: '#64748B', fontSize: '1.125rem' }}>我们帮助众多客户实现数字化转型，以下是部分精彩案例</p>
        </div>

        {categories.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'center', marginBottom: '2rem' }}>
            <button
              onClick={() => navigate('/portfolio')}
              style={{ padding: '0.5rem 1.25rem', borderRadius: '9999px', border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: '0.875rem', fontWeight: '500', cursor: 'pointer' }}
            >
              全部
            </button>
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => navigate(`/portfolio?category=${encodeURIComponent(cat)}`)}
                style={{ padding: '0.5rem 1.25rem', borderRadius: '9999px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontSize: '0.875rem', fontWeight: '500', cursor: 'pointer', transition: 'all 0.2s', hover: { borderColor: '#2563EB', color: '#2563EB' } }}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {portfolios.length === 0 ? (
          <div style={{ padding: '6rem 2rem', textAlign: 'center' }}>
            <div style={{ width: '8rem', height: '8rem', borderRadius: '50%', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
              <FolderOpenOutlined style={{ fontSize: '3rem', color: '#2563EB' }} />
            </div>
            <p style={{ color: '#64748B', fontSize: '1rem', marginBottom: '0.5rem' }}>暂无公开案例</p>
            <p style={{ color: '#94A3B8', fontSize: '0.875rem' }}>我们正在努力打造更多精彩案例</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {portfolios.map((item: any) => (
              <Card
                key={item.id}
                hoverable
                onClick={() => navigate(`/portfolio/${item.id}`)}
                style={{ border: 'none', borderRadius: '0.75rem', overflow: 'hidden', cursor: 'pointer', transition: 'transform 0.2s, box-shadow 0.2s' }}
                cover={
                  <div style={{ height: '160px', background: 'linear-gradient(135deg, #EFF6FF, #F1F5F9)', overflow: 'hidden' }}>
                    {item.coverImage ? (
                      <img src={item.coverImage} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <FolderOpenOutlined style={{ fontSize: '3rem', color: '#94A3B8' }} />
                      </div>
                    )}
                  </div>
                }
              >
                <div style={{ marginBottom: '0.75rem' }}>
                  <Tag style={{ background: `${categoryColors[item.category] || '#2563EB'}15`, color: categoryColors[item.category] || '#2563EB', border: 'none', fontSize: '0.75rem' }}>
                    {item.category}
                  </Tag>
                </div>
                <h3 style={{ marginBottom: '0.5rem', fontWeight: '600', color: '#1E293B' }}>{item.title}</h3>
                <p style={{ fontSize: '0.875rem', color: '#64748B', lineHeight: '1.5', marginBottom: '1rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {item.description}
                </p>
                {item.clientName && (
                  <p style={{ fontSize: '0.8125rem', color: '#94A3B8' }}>客户：{item.clientName}</p>
                )}
                <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', color: '#2563EB', fontSize: '0.875rem', fontWeight: '500' }}>
                  查看详情 <ArrowRightOutlined style={{ fontSize: '0.75rem', marginLeft: '0.25rem' }} />
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
