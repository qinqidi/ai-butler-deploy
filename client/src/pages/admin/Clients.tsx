import { Table, Tag, Input, Select, Card } from 'antd'
import { SearchOutlined, FilterOutlined, UserOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import api from '../../services/api'

const sourceOptions = [
  { value: '', label: '全部来源' },
  { value: 'xianyu', label: '闲鱼' },
  { value: 'xiaohongshu', label: '小红书' },
  { value: 'referral', label: '转介绍' },
  { value: 'direct', label: '直接访问' },
]

const sourceColorMap: Record<string, { bg: string; color: string }> = {
  xianyu:      { bg: '#EFF6FF', color: '#2563EB' },
  xiaohongshu: { bg: '#FEF2F2', color: '#DC2626' },
  referral:    { bg: '#F0FDF4', color: '#059669' },
  direct:      { bg: '#F1F5F9', color: '#64748B' },
}

export default function Clients() {
  const [search, setSearch] = useState('')
  const [source, setSource] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['clients', search, source],
    queryFn: () => api.get('/clients', {
      params: { search: search || undefined, source: source || undefined },
    }).then(r => r.data),
  })

  const columns = [
    {
      title: '客户', dataIndex: 'realName', key: 'realName',
      render: (v: string) => (
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium shrink-0"
            style={{ background: '#EFF6FF', color: '#2563EB' }}
          >
            <UserOutlined />
          </div>
          <span className="font-medium" style={{ color: 'var(--text-heading)' }}>{v}</span>
        </div>
      ),
    },
    {
      title: '手机号', dataIndex: 'phone', key: 'phone',
      render: (v: string) => <span style={{ color: 'var(--text-muted)' }}>{v || '-'}</span>,
    },
    {
      title: '公司', dataIndex: 'company', key: 'company',
      render: (v: string) => <span style={{ color: 'var(--text-body)' }}>{v || '-'}</span>,
    },
    {
      title: '订单数', dataIndex: 'orderCount', key: 'orderCount',
      render: (v: number) => (
        <span className="font-semibold" style={{ color: 'var(--text-heading)' }}>{v || 0}</span>
      ),
    },
    {
      title: '消费额', key: 'spending',
      render: (_: any, r: any) => (
        <span className="font-semibold" style={{ color: '#2563EB' }}>¥{r.totalSpending || 0}</span>
      ),
    },
    {
      title: '来源', dataIndex: 'source', key: 'source',
      render: (v: string) => {
        if (!v) return <span style={{ color: 'var(--text-light)' }}>-</span>
        const c = sourceColorMap[v] || { bg: '#F1F5F9', color: '#64748B' }
        return <Tag style={{ background: c.bg, color: c.color, border: 'none' }}>{v}</Tag>
      },
    },
  ]

  return (
    <div className="space-y-5">
      {/* ====== 筛选栏 ====== */}
      <Card
        style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }}
        styles={{ body: { padding: '16px 20px' } }}
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <Input.Search
            placeholder="搜索客户名称..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ flex: 1, maxWidth: 320 }}
            allowClear
            prefix={<SearchOutlined style={{ color: 'var(--text-light)' }} />}
          />
          <Select
            options={sourceOptions}
            value={source}
            onChange={setSource}
            style={{ width: 160 }}
            suffixIcon={<FilterOutlined />}
          />
        </div>
      </Card>

      {/* ====== 数据表格 ====== */}
      <Card
        style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }}
        styles={{ body: { padding: 0 } }}
      >
        <Table
          columns={columns}
          dataSource={data?.clients || []}
          rowKey="id"
          loading={isLoading}
          pagination={{ pageSize: 20, showSizeChanger: false }}
        />
      </Card>
    </div>
  )
}
