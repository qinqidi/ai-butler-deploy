import { Card, Button, Modal, Form, Input, message, Empty } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, PictureOutlined } from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import api from '../../services/api'

export default function Portfolio() {
  const queryClient = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form] = Form.useForm()

  const { data, isLoading } = useQuery({ queryKey: ['portfolios'], queryFn: () => api.get('/portfolios').then(r => r.data) })

  const saveMutation = useMutation({
    mutationFn: (values: any) => editing ? api.put(`/portfolios/${editing.id}`, values) : api.post('/portfolios', values),
    onSuccess: () => { message.success(editing ? '更新成功' : '创建成功'); setModalOpen(false); form.resetFields(); setEditing(null); queryClient.invalidateQueries({ queryKey: ['portfolios'] }) },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/portfolios/${id}`),
    onSuccess: () => { message.success('已删除'); queryClient.invalidateQueries({ queryKey: ['portfolios'] }) },
  })

  const portfolios = data?.portfolios || []

  return (
    <div className="space-y-5">
      <Card style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }} styles={{ body: { padding: '16px 20px' } }}>
        <div className="flex items-center justify-between">
          <div className="text-sm" style={{ color: 'var(--text-muted)' }}>共 {portfolios.length} 个案例</div>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); form.resetFields(); setModalOpen(true) }}>新建案例</Button>
        </div>
      </Card>

      {portfolios.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {portfolios.map((p: any) => (
            <Card key={p.id} style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}
              cover={p.coverImage ? (
                <div className="relative h-44 overflow-hidden"><img src={p.coverImage} alt={p.title} className="w-full h-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" /></div>
              ) : (
                <div className="h-44 flex items-center justify-center" style={{ background: '#F1F5F9' }}><PictureOutlined style={{ fontSize: 48, color: '#CBD5E1' }} /></div>
              )} className="card-hover">
              <Card.Meta title={<span style={{ color: 'var(--text-heading)' }}>{p.title}</span>} description={<span className="text-xs px-2 py-0.5 rounded" style={{ background: '#EFF6FF', color: '#2563EB' }}>{p.category || '未分类'}</span>} />
              <div className="flex gap-2 mt-4">
                <Button size="small" icon={<EditOutlined />} onClick={() => { setEditing(p); form.setFieldsValue(p); setModalOpen(true) }}>编辑</Button>
                <Button size="small" danger icon={<DeleteOutlined />} onClick={() => deleteMutation.mutate(p.id)}>删除</Button>
              </div>
            </Card>
          ))}
        </div>
      ) : !isLoading && <Card style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }}><Empty description="暂无案例，点击新建添加" /></Card>}

      <Modal title={editing ? '编辑案例' : '新建案例'} open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()} destroyOnClose width={520}>
        <Form form={form} layout="vertical" onFinish={(v) => saveMutation.mutate(v)} className="mt-4">
          <Form.Item name="title" label="标题" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="description" label="描述" rules={[{ required: true }]}><Input.TextArea rows={3} /></Form.Item>
          <Form.Item name="category" label="分类"><Input placeholder="3d-viz / web-dev / bid-doc / marketing" /></Form.Item>
          <Form.Item name="coverImage" label="封面图URL"><Input /></Form.Item>
          <Form.Item name="clientName" label="客户名称"><Input /></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
