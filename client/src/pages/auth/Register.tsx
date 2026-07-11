import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Form, Input, Button, message, Card, Select } from 'antd'
import { UserOutlined, LockOutlined, PhoneOutlined, MailOutlined, CheckCircleOutlined } from '@ant-design/icons'
import api from '../../services/api'
import { useAuthStore } from '../../stores/auth'

export default function Register() {
  const [loading, setLoading] = useState(false)
  const [codeLoading, setCodeLoading] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [verificationType, setVerificationType] = useState<'phone' | 'email'>('phone')
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [form] = Form.useForm()

  const onFinish = async (values: any) => {
    setLoading(true)
    try {
      const verifyRes = await api.post('/auth/verify-code', {
        target: verificationType === 'phone' ? values.phone : values.email,
        type: verificationType,
        code: values.code,
      })

      if (verifyRes.data.message === '验证码验证成功') {
        const res = await api.post('/auth/register', values)
        const { token, user } = res.data
        setAuth(token, user)
        message.success('注册成功')
        navigate('/')
      }
    } catch (err: any) {
      message.error(err.response?.data?.error || '注册失败')
    } finally {
      setLoading(false)
    }
  }

  const handleSendCode = async () => {
    const targetField = verificationType === 'phone' ? 'phone' : 'email'
    await form.validateFields([targetField])
    const target = form.getFieldValue(targetField)

    if (!target) {
      message.warning(`请先填写${verificationType === 'phone' ? '手机号' : '邮箱'}`)
      return
    }

    setCodeLoading(true)
    try {
      await api.post('/auth/send-code', { target, type: verificationType })
      message.success('验证码已发送')
      setCountdown(60)
      const timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (err: any) {
      message.error(err.response?.data?.error || '发送验证码失败')
    } finally {
      setCodeLoading(false)
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md" style={{ border: 'none', boxShadow: '0 8px 32px rgba(37,99,235,0.08), 0 2px 8px rgba(0,0,0,0.04)', borderRadius: 'var(--radius-lg)' }}>
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-xl mx-auto mb-4" style={{ background: 'linear-gradient(135deg, #2563EB, #3B82F6)', boxShadow: '0 4px 12px rgba(37,99,235,0.3)' }}>AI</div>
          <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-heading)' }}>创建账号</h1>
          <p style={{ color: 'var(--text-muted)' }}>免费注册，体验AI技术管家服务</p>
        </div>

        <Form form={form} onFinish={onFinish} size="large">
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input prefix={<UserOutlined style={{ color: 'var(--text-light)' }} />} placeholder="用户名" />
          </Form.Item>

          <Form.Item name="realName" rules={[{ required: true, message: '请输入真实姓名' }]}>
            <Input placeholder="真实姓名" />
          </Form.Item>

          <Form.Item name="phone" rules={[
            { required: verificationType === 'phone', message: '请输入手机号' },
            { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的手机号', validateTrigger: verificationType === 'phone' ? 'onBlur' : 'onChange' },
          ]}>
            <Input prefix={<PhoneOutlined style={{ color: 'var(--text-light)' }} />} placeholder="手机号" />
          </Form.Item>

          <Form.Item name="email" rules={[
            { required: verificationType === 'email', message: '请输入邮箱' },
            { type: 'email', message: '请输入有效的邮箱', validateTrigger: verificationType === 'email' ? 'onBlur' : 'onChange' },
          ]}>
            <Input prefix={<MailOutlined style={{ color: 'var(--text-light)' }} />} placeholder="邮箱" />
          </Form.Item>

          <Form.Item>
            <Select
              value={verificationType}
              onChange={(value) => setVerificationType(value)}
              style={{ width: '100%' }}
              options={[
                { value: 'phone', label: '手机号验证' },
                { value: 'email', label: '邮箱验证' },
              ]}
            />
          </Form.Item>

          <Form.Item name="code" rules={[{ required: true, message: '请输入验证码' }]}>
            <div className="flex gap-2">
              <Input placeholder="验证码" />
              <Button
                type="default"
                onClick={handleSendCode}
                loading={codeLoading}
                disabled={countdown > 0}
                style={{ width: '120px' }}
              >
                {countdown > 0 ? `${countdown}s` : '获取验证码'}
              </Button>
            </div>
          </Form.Item>

          <Form.Item name="password" rules={[
            { required: true, message: '请输入密码' },
            { min: 6, message: '密码至少6位' },
          ]}>
            <Input.Password prefix={<LockOutlined style={{ color: 'var(--text-light)' }} />} placeholder="密码（至少6位）" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading} style={{ height: 44 }}>
              <CheckCircleOutlined style={{ marginRight: '0.5rem' }} />
              注册
            </Button>
          </Form.Item>
        </Form>

        <p className="text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          已有账号？
          <Link to="/login" style={{ color: '#2563EB', fontWeight: 500 }}>立即登录</Link>
        </p>
      </Card>
    </div>
  )
}
