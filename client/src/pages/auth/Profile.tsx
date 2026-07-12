import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Form, Input, Button, message, Card } from 'antd'
import { UserOutlined, PhoneOutlined, MailOutlined, WechatOutlined, BankOutlined } from '@ant-design/icons'
import api from '../../services/api'
import { useAuthStore } from '../../stores/auth'

export default function Profile() {
  const [form] = Form.useForm()
  const navigate = useNavigate()
  const { user, updateUser } = useAuthStore()

  useEffect(() => {
    api.get('/auth/me').then(res => {
      const u = res.data.user
      form.setFieldsValue({
        realName: u.realName,
        phone: u.phone,
        email: u.email,
        wechatId: u.wechatId,
        company: u.company,
      })
    }).catch(() => {
      message.error('获取用户信息失败')
    })
  }, [form])

  const onFinish = async (values: any) => {
    try {
      const res = await api.put('/auth/profile', values)
      updateUser(res.data.user)
      message.success('保存成功')
    } catch (err: any) {
      message.error(err.response?.data?.error || '保存失败')
    }
  }

  return (
    <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem 1rem', background: '#F8FAFC' }}>
      <Card
        style={{
          width: '100%',
          maxWidth: '520px',
          border: 'none',
          boxShadow: '0 8px 32px rgba(37,99,235,0.08), 0 2px 8px rgba(0,0,0,0.04)',
          borderRadius: '0.75rem',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div
            style={{
              width: '3.5rem',
              height: '3.5rem',
              borderRadius: '1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontWeight: 'bold',
              fontSize: '1.25rem',
              margin: '0 auto 1rem',
              background: 'linear-gradient(135deg, #2563EB, #3B82F6)',
              boxShadow: '0 4px 12px rgba(37,99,235,0.3)',
            }}
          >
            AI
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.25rem', color: '#1E293B' }}>个人资料</h1>
          <p style={{ color: '#64748B', fontSize: '0.875rem' }}>更新您的个人信息</p>
        </div>

        <Form form={form} onFinish={onFinish} size="large" layout="vertical">
          <Form.Item label="用户名">
            <Input value={user?.username} disabled style={{ borderRadius: '0.5rem' }} />
          </Form.Item>

          <Form.Item
            name="realName"
            label="真实姓名"
            rules={[{ required: true, message: '请输入真实姓名' }]}
          >
            <Input prefix={<UserOutlined style={{ color: '#94A3B8' }} />} placeholder="真实姓名" style={{ borderRadius: '0.5rem' }} />
          </Form.Item>

          <Form.Item name="phone" label="手机号">
            <Input prefix={<PhoneOutlined style={{ color: '#94A3B8' }} />} placeholder="手机号" style={{ borderRadius: '0.5rem' }} />
          </Form.Item>

          <Form.Item name="email" label="邮箱">
            <Input prefix={<MailOutlined style={{ color: '#94A3B8' }} />} placeholder="邮箱" style={{ borderRadius: '0.5rem' }} />
          </Form.Item>

          <Form.Item name="wechatId" label="微信号">
            <Input prefix={<WechatOutlined style={{ color: '#94A3B8' }} />} placeholder="微信号" style={{ borderRadius: '0.5rem' }} />
          </Form.Item>

          <Form.Item name="company" label="公司">
            <Input prefix={<BankOutlined style={{ color: '#94A3B8' }} />} placeholder="公司名称" style={{ borderRadius: '0.5rem' }} />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: '1.5rem' }}>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <Button
                onClick={() => navigate(-1)}
                style={{
                  flex: 1,
                  height: '2.75rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #E2E8F0',
                }}
              >
                返回
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                style={{
                  flex: 2,
                  height: '2.75rem',
                  borderRadius: '0.5rem',
                  backgroundColor: '#2563EB',
                  borderColor: '#2563EB',
                  fontWeight: 600,
                }}
              >
                保存
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}
