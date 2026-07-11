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
      navigate(user.role === 'admin' ? '/admin' : '/')
    } catch (err: any) {
      message.error(err.response?.data?.error || '登录失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md" style={{ border: 'none', boxShadow: '0 8px 32px rgba(37,99,235,0.08), 0 2px 8px rgba(0,0,0,0.04)', borderRadius: 'var(--radius-lg)' }}>
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-xl mx-auto mb-4" style={{ background: 'linear-gradient(135deg, #2563EB, #3B82F6)', boxShadow: '0 4px 12px rgba(37,99,235,0.3)' }}>AI</div>
          <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-heading)' }}>欢迎回来</h1>
          <p style={{ color: 'var(--text-muted)' }}>登录您的AI技术管家账号</p>
        </div>
        <Form onFinish={onFinish} size="large">
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}><Input prefix={<UserOutlined style={{ color: 'var(--text-light)' }} />} placeholder="用户名" /></Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}><Input.Password prefix={<LockOutlined style={{ color: 'var(--text-light)' }} />} placeholder="密码" /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit" block loading={loading} style={{ height: 44 }}>登录</Button></Form.Item>
        </Form>
        <p className="text-center text-sm" style={{ color: 'var(--text-muted)' }}>还没有账号？<Link to="/register" style={{ color: '#2563EB', fontWeight: 500 }}>立即注册</Link></p>
      </Card>
    </div>
  )
}
