import { Table, Button, Tag, Modal, Form, Input, InputNumber, message, Card, Switch, Upload, Select } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, UploadOutlined } from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import api from '../../services/api'

const categories = [
  { value: 'ai-task', label: 'AI任务' },
  { value: 'project', label: '项目开发' },
  { value: 'subscription', label: '订阅服务' },
]

const tiers = [
  { value: 'lead', label: '引流' },
  { value: 'profit', label: '盈利' },
  { value: 'retain', label: '留存' },
]

export default function Services() {
  const queryClient = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingService, setEditingService] = useState<any>(null)
  const [form] = Form.useForm()
  const [featureList, setFeatureList] = useState<string[]>([])
  const [faqList, setFaqList] = useState<{ q: string; a: string }[]>([])

  const { data, isLoading } = useQuery({ 
    queryKey: ['admin-services'], 
    queryFn: () => api.get('/services', { params: { isActive: undefined } }).then(r => r.data) 
  })

  const saveMutation = useMutation({
    mutationFn: (values: any) => {
      const payload = {
        ...values,
        features: featureList.length > 0 ? JSON.stringify(featureList) : null,
        faq: faqList.length > 0 ? JSON.stringify(faqList) : null,
      }
      return editingService ? api.put(`/services/${editingService.id}`, payload) : api.post('/services', payload)
    },
    onSuccess: () => { 
      message.success(editingService ? '更新成功' : '创建成功')
      setModalOpen(false) 
      form.resetFields() 
      setEditingService(null)
      setFeatureList([])
      setFaqList([])
      queryClient.invalidateQueries({ queryKey: ['admin-services'] }) 
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/services/${id}`),
    onSuccess: () => { message.success('已删除'); queryClient.invalidateQueries({ queryKey: ['admin-services'] }) },
  })

  useEffect(() => {
    if (editingService) {
      form.setFieldsValue(editingService)
      if (editingService.features) {
        try {
          setFeatureList(typeof editingService.features === 'string' ? JSON.parse(editingService.features) : editingService.features)
        } catch {
          setFeatureList([])
        }
      }
      if (editingService.faq) {
        try {
          setFaqList(typeof editingService.faq === 'string' ? JSON.parse(editingService.faq) : editingService.faq)
        } catch {
          setFaqList([])
        }
      }
    } else {
      setFeatureList([])
      setFaqList([])
    }
  }, [editingService, form])

  const handleEdit = (service: any) => { 
    setEditingService(service) 
    setModalOpen(true) 
  }

  const handleCreate = () => { 
    setEditingService(null) 
    form.resetFields() 
    setFeatureList([])
    setFaqList([])
    setModalOpen(true) 
  }

  const handleAddFeature = () => setFeatureList([...featureList, ''])
  const handleUpdateFeature = (index: number, value: string) => {
    const newList = [...featureList]
    newList[index] = value
    setFeatureList(newList)
  }
  const handleRemoveFeature = (index: number) => setFeatureList(featureList.filter((_, i) => i !== index))

  const handleAddFaq = () => setFaqList([...faqList, { q: '', a: '' }])
  const handleUpdateFaq = (index: number, field: 'q' | 'a', value: string) => {
    const newList = [...faqList]
    newList[index][field] = value
    setFaqList(newList)
  }
  const handleRemoveFaq = (index: number) => setFaqList(faqList.filter((_, i) => i !== index))

  const handleUpload = async (file: any) => {
    const formData = new FormData()
    formData.append('file', file)
    try {
      const res = await api.post('/files/upload', formData)
      message.success('上传成功')
      form.setFieldsValue({ coverImage: res.data.url })
    } catch {
      message.error('上传失败')
    }
    return false
  }

  const columns = [
    { title: '图标', dataIndex: 'icon', key: 'icon', width: 64, render: (v: string) => <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: '#EFF6FF' }}>{v}</div> },
    { title: '标题', dataIndex: 'title', key: 'title', render: (v: string) => <span className="font-medium" style={{ color: 'var(--text-heading)' }}>{v}</span> },
    { title: '分类', dataIndex: 'category', key: 'category', render: (v: string) => <Tag style={{ background: '#F1F5F9', color: '#64748B', border: 'none' }}>{categories.find(c => c.value === v)?.label || v}</Tag> },
    { title: '层级', dataIndex: 'tier', key: 'tier', render: (v: string) => <Tag style={{ background: '#FEFCE8', color: '#D97706', border: 'none' }}>{tiers.find(t => t.value === v)?.label || v}</Tag> },
    { title: '价格', key: 'price', render: (_: any, r: any) => <span className="font-semibold" style={{ color: '#2563EB' }}>¥{r.priceMin}-{r.priceMax}</span> },
    { title: '交付', key: 'delivery', render: (_: any, r: any) => <span>{r.deliveryMin}-{r.deliveryMax}小时</span> },
    { title: '排序', dataIndex: 'sortOrder', key: 'sortOrder', width: 60 },
    { 
      title: '状态', 
      key: 'active', 
      render: (_: any, r: any) => (
        <Switch 
          checked={r.isActive} 
          onChange={(checked) => {
            api.put(`/services/${r.id}`, { isActive: checked }).then(() => {
              queryClient.invalidateQueries({ queryKey: ['admin-services'] })
              message.success(checked ? '已启用' : '已停用')
            })
          }}
        />
      ) 
    },
    { 
      title: '操作', 
      key: 'action', 
      width: 140, 
      render: (_: any, r: any) => (
        <div className="flex gap-1">
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => handleEdit(r)} style={{ color: '#2563EB' }} />
          <Button type="text" size="small" icon={<DeleteOutlined />} danger onClick={() => deleteMutation.mutate(r.id)} />
        </div>
      ) 
    },
  ]

  return (
    <div className="space-y-5">
      <Card style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }} styles={{ body: { padding: '16px 20px' } }}>
        <div className="flex items-center justify-between">
          <div className="text-sm" style={{ color: 'var(--text-muted)' }}>共 {data?.services?.length || 0} 项服务</div>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>新建服务</Button>
        </div>
      </Card>
      <Card style={{ border: 'none', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-lg)' }} styles={{ body: { padding: 0 } }}>
        <Table columns={columns} dataSource={data?.services || []} rowKey="id" loading={isLoading} />
      </Card>
      <Modal 
        title={editingService ? '编辑服务' : '新建服务'} 
        open={modalOpen} 
        onCancel={() => setModalOpen(false)} 
        onOk={() => form.submit()} 
        destroyOnClose 
        width={720}
        okButtonProps={{ loading: saveMutation.isPending }}
        styles={{ body: { maxHeight: 'calc(100vh - 180px)', overflowY: 'auto' } }}
      >
        <Form form={form} layout="vertical" onFinish={(v) => saveMutation.mutate(v)} className="mt-4">
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="title" label="标题" rules={[{ required: true, message: '请输入服务标题' }]}>
              <Input placeholder="请输入服务标题" />
            </Form.Item>
            <Form.Item name="slug" label="Slug" rules={[{ required: true, message: '请输入Slug' }]}>
              <Input placeholder="英文标识，用于URL" />
            </Form.Item>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="category" label="分类" rules={[{ required: true, message: '请选择分类' }]}>
              <Select options={categories} placeholder="选择分类" />
            </Form.Item>
            <Form.Item name="tier" label="层级" rules={[{ required: true, message: '请选择层级' }]}>
              <Select options={tiers} placeholder="选择层级" />
            </Form.Item>
          </div>
          <Form.Item name="summary" label="一句话简介">
            <Input placeholder="简洁描述服务核心价值" />
          </Form.Item>
          <Form.Item name="description" label="详细描述">
            <Input.TextArea rows={4} placeholder="详细描述服务内容和优势" />
          </Form.Item>
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="icon" label="图标">
              <Input placeholder="输入emoji图标，如 🤖" />
            </Form.Item>
            <Form.Item name="priceUnit" label="价格单位">
              <Input defaultValue="元" />
            </Form.Item>
          </div>
          <div className="grid grid-cols-4 gap-4">
            <Form.Item name="priceMin" label="最低价" rules={[{ required: true, message: '请输入最低价' }]}>
              <InputNumber min={0} style={{ width: '100%' }} placeholder="0" />
            </Form.Item>
            <Form.Item name="priceMax" label="最高价" rules={[{ required: true, message: '请输入最高价' }]}>
              <InputNumber min={0} style={{ width: '100%' }} placeholder="0" />
            </Form.Item>
            <Form.Item name="deliveryMin" label="最短交付(小时)">
              <InputNumber min={0} style={{ width: '100%' }} placeholder="0" />
            </Form.Item>
            <Form.Item name="deliveryMax" label="最长交付(小时)">
              <InputNumber min={0} style={{ width: '100%' }} placeholder="0" />
            </Form.Item>
          </div>
          <Form.Item name="coverImage" label="封面图">
            <Upload 
              accept="image/*" 
              showUploadList={false}
              beforeUpload={handleUpload}
            >
              <Button icon={<UploadOutlined />}>上传封面图</Button>
            </Upload>
          </Form.Item>
          <div className="border-t pt-4 mt-4">
            <div className="flex items-center justify-between mb-3">
              <span className="font-medium">特色功能</span>
              <Button type="text" size="small" onClick={handleAddFeature}>+ 添加功能</Button>
            </div>
            <div className="space-y-2">
              {featureList.map((feature, index) => (
                <div key={index} className="flex gap-2">
                  <Input 
                    value={feature}
                    onChange={(e) => handleUpdateFeature(index, e.target.value)}
                    placeholder={`功能 ${index + 1}`}
                  />
                  <Button type="text" danger size="small" onClick={() => handleRemoveFeature(index)}>删除</Button>
                </div>
              ))}
            </div>
          </div>
          <div className="border-t pt-4 mt-4">
            <div className="flex items-center justify-between mb-3">
              <span className="font-medium">常见问题</span>
              <Button type="text" size="small" onClick={handleAddFaq}>+ 添加问题</Button>
            </div>
            <div className="space-y-3">
              {faqList.map((faq, index) => (
                <div key={index} className="border rounded-lg p-3 space-y-2">
                  <Input 
                    value={faq.q}
                    onChange={(e) => handleUpdateFaq(index, 'q', e.target.value)}
                    placeholder="问题"
                  />
                  <Input.TextArea 
                    value={faq.a}
                    onChange={(e) => handleUpdateFaq(index, 'a', e.target.value)}
                    rows={2}
                    placeholder="答案"
                  />
                  <Button type="text" danger size="small" onClick={() => handleRemoveFaq(index)}>删除</Button>
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <Form.Item name="sortOrder" label="排序号">
              <InputNumber min={0} style={{ width: '100%' }} defaultValue={0} />
            </Form.Item>
            <Form.Item name="isActive" label="状态">
              <Switch defaultChecked />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  )
}
