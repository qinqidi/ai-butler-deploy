import { Table, Tag, Input, Select, Card, Button, Dropdown, message, Modal } from 'antd'
import { SearchOutlined, FilterOutlined, UserOutlined, SafetyCertificateOutlined, DownOutlined } from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import api from '../../services/api'
import { useAuthStore } from '../../stores/auth'
import dayjs from 'dayjs'

const roleOptions = [
  { value: 'all', label: '全部角色' },
  { value: 'super_admin', label: '超级管理员' },
  { value: 'admin', label: '管理员' },
  { value: 'client', label: '客户' },
]

const roleTagMap: Record<string, { bg: string; color: string; label: string }> = {
  super_admin: { bg: '#FEF2F2', color: '#DC2626', label: '超级管理员' },
  admin:       { bg: '#EFF6FF', color: '#2563EB', label: '管理员' },
  client:      { bg: '#F1F5F9', color: '#64748B', label: '客户' },
}

export default function Users() {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('all')
  const queryClient = useQueryClient()
  const { user: currentUser, isSuperAdmin } = useAuthStore()

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', search, role],
    queryFn: () => api.get('/users', {
      params: { search: search || undefined, role: role !== 'all' ? role : undefined },
    }).then(r => r.data),
  })

  const roleMutation = useMutation({
    mutationFn: ({ userId, newRole }: { userId: string; newRole: string }) =>
      api.put(`/users/${userId}/role`, { role: newRole }),
    onSuccess: () => {
      message.success('角色已更新')
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    },
    onError: (err: any) => {
      const errMsg = err?.response?.data?.error || err?.message || '操作失败'
      message.error(errMsg)
    },
  })

  const handleRoleChange = (userId: string, realName: string, newRole: string) => {
    const roleLabel = roleTagMap[newRole]?.label || newRole
    Modal.confirm({
      title: '确认修改角色',
      content: `确定将「${realName}」的角色修改为「${roleLabel}」吗？`,
      okText: '确认',
      cancelText: '取消',
      onOk: () => roleMutation.mutate({ userId, newRole }),
    })
  }

  const columns = [
    {
      title: '用户', dataIndex: 'realName', key: 'realName',
      render: (v: string, r: any) => (
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium shrink-0"
            style={{ background: r.role === 'super_admin' ? '#FEF2F2' : r.role === 'admin' ? '#EFF6FF' : '#F1F5F9', color: r.role === 'super_admin' ? '#DC2626' : r.role === 'admin' ? '#2563EB' : '#64748B' }}
          >
            <UserOutlined />
          </div>
          <div className="flex flex-col">
            <span className="font-medium" style={{ color: 'var(--text-heading)' }}>{v}</span>
            <span className="text-xs" style={{ color: 'var(--text-light)' }}>@{r.username}</span>
          </div>
        </div>
      ),
    },
    {
      title: '角色', dataIndex: 'role', key: 'role',
      render: (v: string) => {
        const c = roleTagMap[v] || { bg: '#F1F5F9', color: '#64748B', label: v }
        return <Tag style={{ background: c.bg, color: c.color, border: 'none', fontWeight: 500 }}>{c.label}</Tag>
      },
    },
    {
      title: '联系方式', key: 'contact',
      render: (_: any, r: any) => (
        <div className="flex flex-col text-xs" style={{ color: 'var(--text-muted)' }}>
          <span>{r.phone || '-'}</span>
          <span>{r.email || '-'}</span>
        </div>
      ),
    },
    {
      title: '公司', dataIndex: 'company', key: 'company',
      render: (v: string) => <span style={{ color: 'var(--text-body)' }}>{v || '-'}</span>,
    },
    {
      title: '接单数', key: 'assignedCount',
      render: (_: any, r: any) => (
        <span className="font-semibold" style={{ color: r._count?.assignedOrders > 0 ? '#2563EB' : 'var(--text-light)' }}>
          {r._count?.assignedOrders || 0}
        </span>
      ),
    },
    {
      title: '注册时间', dataIndex: 'createdAt', key: 'createdAt',
      render: (v: string) => <span style={{ color: 'var(--text-muted)' }}>{dayjs(v).format('YYYY-MM-DD')}</span>,
    },
    {
      title: '操作', key: 'action', width: 120,
      render: (_: any, r: any) => {
        if (!isSuperAdmin()) return <span style={{ color: 'var(--text-light)' }}>-</span>
        if (r.id === currentUser?.id) return <span style={{ color: 'var(--text-light)' }}>当前账号</span>

        const menuItems = []
        if (r.role !== 'admin') {
          menuItems.push({ key: 'admin', label: '设为管理员' })
        }
        if (r.role !== 'super_admin') {
          menuItems.push({ key: 'super_admin', label: '设为超级管理员' })
        }
        if (r.role !== 'client') {
          menuItems.push({ key: 'client', label: '撤销管理员', danger: true })
        }

        if (menuItems.length === 0) return <span style={{ color: 'var(--text-light)' }}>-</span>

        return (
          <Dropdown
            menu={{
              items: menuItems,
              onClick: ({ key }) => handleRoleChange(r.id, r.realName, key),
            }}
            trigger={['click']}
          >
            <Button size="small" icon={<SafetyCertificateOutlined />}>
              角色 <DownOutlined style={{ fontSize: 10 }} />
            </Button>
          </Dropdown>
        )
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
            placeholder="搜索用户名、姓名、电话..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ flex: 1, maxWidth: 320 }}
            allowClear
            prefix={<SearchOutlined style={{ color: 'var(--text-light)' }} />}
          />
          <Select
            options={roleOptions}
            value={role}
            onChange={setRole}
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
          dataSource={data?.users || []}
          rowKey="id"
          loading={isLoading}
          pagination={{ pageSize: 20, showSizeChanger: false }}
        />
      </Card>
    </div>
  )
}
