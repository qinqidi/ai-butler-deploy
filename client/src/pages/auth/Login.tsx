import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Form, Input, Button, message, Card } from 'antd'
import { UserOutlined, LockOutlined } from '@ant-design/icons'
import api from '../../services/api'
import { useAuthStore } from '../../stores/auth'

export default function Login() {
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()

  const onFinish = async (values: any) => {
    setLoading(true)
    try {
      const res = await api.post('/auth/login', values)
      const { token, user } = res.data
      setAuth(token, user)
      message.success('登录成功')
      navigate(user.role === 'admin' || user.role === 'super_admin' ? '/admin' : '/')
    } catch (err: any) {
      message.error(err.response?.data?.error || '登录失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem 1rem',
      background: 'linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 100%)',
    }}>
      <Card className="w-full" style={{
        maxWidth: '420px',
        border: 'none',
        borderRadius: '20px',
        boxShadow: '0 20px 60px rgba(37,99,235,0.10), 0 8px 24px rgba(0,0,0,0.04)',
        padding: '2rem 1.75rem',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 700,
            fontSize: '22px',
            margin: '0 auto 1rem',
            background: 'linear-gradient(135deg, #2563EB, #3B82F6)',
            boxShadow: '0 8px 24px rgba(37,99,235,0.35)',
          }}>AI</div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1E293B', margin: '0 0 6px' }}>欢迎回来</h1>
          <p style={{ color: '#64748B', fontSize: '14px', margin: 0 }}>登录您的AI技术管家账号</p>
        </div>

        <Form onFinish={onFinish} size="large" requiredMark={false}>
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input
              prefix={<UserOutlined style={{ color: '#94A3B8' }} />}
              placeholder="用户名"
              style={{ height: '48px', borderRadius: '10px', borderColor: '#E2E8F0' }}
            />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password
              prefix={<LockOutlined style={{ color: '#94A3B8' }} />}
              placeholder="密码"
              style={{ height: '48px', borderRadius: '10px', borderColor: '#E2E8F0' }}
            />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button
              type="primary"
              htmlType="submit"
              block
              loading={loading}
              style={{
                height: '48px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '15px',
                background: 'linear-gradient(135deg, #2563EB, #3B82F6)',
                border: 'none',
                boxShadow: '0 4px 12px rgba(37,99,235,0.25)',
              }}
            >
              登录
            </Button>
          </Form.Item>
        </Form>

        <div style={{
          textAlign: 'center',
          marginTop: '1.5rem',
          fontSize: '14px',
          color: '#64748B',
        }}>
          还没有账号？
          <Link to="/register" style={{ color: '#2563EB', fontWeight: 600, marginLeft: '4px' }}>立即注册</Link>
        </div>
      </Card>
    </div>
  )
}
