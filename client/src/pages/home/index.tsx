import { useNavigate } from 'react-router-dom'
import { Button, Card, Skeleton, Result } from 'antd'
import { ArrowRightOutlined, ThunderboltOutlined, WalletOutlined, CustomerServiceOutlined, SafetyCertificateOutlined, RocketOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { Helmet } from 'react-helmet-async'
import api from '../../services/api'

const stats = [
  { value: '200+', label: '已服务客户' },
  { value: '500+', label: '交付项目' },
  { value: '99%', label: '客户好评' },
  { value: '24h', label: '平均响应' },
]

export default function Home() {
  const navigate = useNavigate()

  const { data: servicesData, isLoading, isError, refetch } = useQuery({
    queryKey: ['services'],
    queryFn: () => api.get('/services').then((r) => r.data),
  })

  const services = servicesData?.services || []

  const advantages = [
    { icon: <ThunderboltOutlined style={{ fontSize: 28, color: '#2563EB' }} />, title: '效率10倍', desc: 'AI赋能全流程，从需求到交付极速响应', bg: '#F0F9FF' },
    { icon: <WalletOutlined style={{ fontSize: 28, color: '#D97706' }} />, title: '成本省60%', desc: '比雇佣全职技术团队更具性价比', bg: '#FFFBEB' },
    { icon: <CustomerServiceOutlined style={{ fontSize: 28, color: '#059669' }} />, title: '全程管家', desc: '一个对接人搞定所有技术问题', bg: '#F0FDF4' },
    { icon: <SafetyCertificateOutlined style={{ fontSize: 28, color: '#7C3AED' }} />, title: '品质保障', desc: '多重审核机制，AI辅助+人工精修', bg: '#F5F3FF' },
    { icon: <RocketOutlined style={{ fontSize: 28, color: '#DC2626' }} />, title: '快速交付', desc: '标准化流程+AI加速，紧急需求当天出稿', bg: '#FEF2F2' },
    { icon: <CustomerServiceOutlined style={{ fontSize: 28, color: '#0891B2' }} />, title: '售后无忧', desc: '交付后免费维护期，随时响应调整', bg: '#ECFEFF' },
  ]

  return (
    <div>
      <Helmet>
        <title>AI技术管家 - 您只需说想法，我负责用AI搞定一切技术问题</title>
        <meta name="description" content="AI技术管家提供PPT生成、标书编写、3D可视化、Web/App开发等AI技术服务" />
      </Helmet>

      <section style={{ minHeight: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 50%, #2563EB 100%)', padding: '6rem 1rem 4rem', textAlign: 'center' }}>
        <div style={{ maxWidth: '48rem', margin: '0 auto' }}>
          <div style={{ display: 'inline-block', marginBottom: '1.5rem', padding: '0.5rem 1.25rem', borderRadius: '9999px', fontSize: '0.875rem', fontWeight: '500', background: 'rgba(255,255,255,0.15)', color: '#FFFFFF' }}>
            AI + 人工精修，专业技术服务平台
          </div>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '1.5rem', lineHeight: '1.2', color: '#FFFFFF', letterSpacing: '-0.02em' }}>
            您只需说想法
            <br />
            <span style={{ color: 'rgba(255,255,255,0.8)' }}>我负责用AI搞定一切技术问题</span>
          </h1>

          <p style={{ fontSize: '1rem', color: 'rgba(255,255,255,0.7)', marginBottom: '2.5rem', maxWidth: '32rem', marginLeft: 'auto', marginRight: 'auto', lineHeight: '1.6' }}>
            从PPT到标书，从3D可视化到系统开发，一站式AI技术服务，快速交付、品质保障
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center', marginBottom: '3rem' }}>
            <Button type="primary" size="large" onClick={() => navigate('/services')} style={{ backgroundColor: '#FFFFFF', color: '#1D4ED8', borderColor: '#FFFFFF', height: '3rem', padding: '0 2rem', fontSize: '1rem', fontWeight: '600', borderRadius: '0.5rem' }}>
              查看全部服务
            </Button>
            <Button size="large" ghost onClick={() => navigate('/login')} style={{ color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.4)', borderWidth: '2px', height: '3rem', padding: '0 2rem', fontSize: '1rem', fontWeight: '600', borderRadius: '0.5rem' }}>
              立即咨询
            </Button>
          </div>

          <div style={{ display: 'flex', gap: '2rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            {stats.map((s) => (
              <div key={s.label} style={{ textAlign: 'center', minWidth: '5.5rem' }}>
                <div style={{ fontSize: '1.75rem', fontWeight: 'bold', marginBottom: '0.25rem', color: '#FFFFFF' }}>{s.value}</div>
                <div style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.6)' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '4rem 1rem', background: '#F8FAFC' }}>
        <div style={{ maxWidth: '48rem', margin: '0 auto 3.5rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '0.75rem', color: '#1E293B' }}>我们的服务</h2>
          <p style={{ fontSize: '1rem', color: '#64748B' }}>从文档到系统，从创意到落地，AI赋能全栈开发</p>
        </div>

        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          {isLoading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', justifyItems: 'center' }}>
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} style={{ borderRadius: '0.75rem' }}>
                  <Skeleton active paragraph={{ rows: 3 }} />
                </Card>
              ))}
            </div>
          ) : isError ? (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <Result status="warning" title="服务加载失败" subTitle="无法获取服务列表，请稍后重试" extra={<Button type="primary" onClick={() => refetch()}>重新加载</Button>} />
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', justifyItems: 'center' }}>
              {services.slice(0, 6).map((s: any) => (
                <Card key={s.id} hoverable onClick={() => navigate(`/services/${s.slug}`)} style={{ border: 'none', borderRadius: '0.75rem', overflow: 'hidden' }}>
                  <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <div style={{ width: '3rem', height: '3rem', borderRadius: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', marginBottom: '1.25rem', background: '#EFF6FF' }}>
                      {s.icon}
                    </div>
                    <h3 style={{ fontWeight: 'bold', fontSize: '1.125rem', marginBottom: '0.5rem', color: '#1E293B' }}>{s.title}</h3>
                    <p style={{ fontSize: '0.875rem', marginBottom: '1.25rem', flex: 1, color: '#64748B', lineHeight: '1.6' }}>{s.summary}</p>
                    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem' }}>
                        <span style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2563EB' }}>¥{s.priceMin}</span>
                        {s.priceMax > s.priceMin && <span style={{ fontSize: '0.875rem', color: '#64748B' }}>-{s.priceMax}</span>}
                        <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{s.priceUnit || '元'}起</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.875rem', fontWeight: '500', color: '#2563EB', cursor: 'pointer' }}>
                        了解详情 <ArrowRightOutlined />
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: '3rem' }}>
            <Button type="primary" size="large" ghost onClick={() => navigate('/services')} style={{ borderRadius: '0.5rem', height: '2.75rem', padding: '0 2rem' }}>
              查看全部服务 <ArrowRightOutlined />
            </Button>
          </div>
        </div>
      </section>

      <section style={{ padding: '4rem 1rem', background: '#FFFFFF' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '0.75rem', color: '#1E293B' }}>为什么选择AI技术管家？</h2>
            <p style={{ fontSize: '1rem', color: '#64748B', maxWidth: '32rem', margin: '0 auto' }}>不只是技术外包，更是您的长期技术伙伴</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', justifyItems: 'center' }}>
            {advantages.map((a) => (
              <div key={a.title} style={{ textAlign: 'center', padding: '2rem', borderRadius: '1rem', background: a.bg }}>
                <div style={{ width: '4rem', height: '4rem', borderRadius: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', background: 'rgba(255,255,255,0.8)' }}>
                  {a.icon}
                </div>
                <h3 style={{ fontWeight: 'bold', fontSize: '1.25rem', marginBottom: '0.75rem', color: '#1E293B' }}>{a.title}</h3>
                <p style={{ fontSize: '0.875rem', color: '#334155', lineHeight: '1.6' }}>{a.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '4rem 1rem', background: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 50%, #2563EB 100%)', textAlign: 'center' }}>
        <div style={{ maxWidth: '36rem', margin: '0 auto' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '1rem', color: '#FFFFFF', lineHeight: '1.25' }}>准备好开始了吗？</h2>
          <p style={{ fontSize: '1.125rem', color: 'rgba(255,255,255,0.7)', marginBottom: '2.5rem', lineHeight: '1.6' }}>无论您的需求多复杂，我们都能帮您搞定。免费注册，即刻体验AI技术服务的效率革命。</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
            <Button size="large" onClick={() => navigate('/register')} style={{ backgroundColor: '#FFFFFF', color: '#1D4ED8', borderColor: '#FFFFFF', height: '3rem', padding: '0 2rem', fontSize: '1rem', fontWeight: '600', borderRadius: '0.5rem' }}>
              免费注册，立即体验
            </Button>
            <Button size="large" ghost onClick={() => navigate('/services')} style={{ color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.4)', borderWidth: '2px', height: '3rem', padding: '0 2rem', fontSize: '1rem', fontWeight: '600', borderRadius: '0.5rem' }}>
              浏览服务
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
