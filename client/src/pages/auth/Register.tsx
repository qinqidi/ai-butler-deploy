import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Form, Input, Button, message, Card } from 'antd'
import { UserOutlined, LockOutlined, PhoneOutlined, MailOutlined, IdcardOutlined } from '@ant-design/icons'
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

  const inputStyle = { height: '48px', borderRadius: '10px', borderColor: '#E2E8F0' }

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
        maxWidth: '440px',
        border: 'none',
        borderRadius: '20px',
        boxShadow: '0 20px 60px rgba(37,99,235,0.10), 0 8px 24px rgba(0,0,0,0.04)',
        padding: '2rem 1.75rem',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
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
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1E293B', margin: '0 0 6px' }}>创建账号</h1>
          <p style={{ color: '#64748B', fontSize: '14px', margin: 0 }}>免费注册，体验AI技术管家服务</p>
        </div>

        <Form form={form} onFinish={onFinish} size="large" requiredMark={false}>
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input prefix={<UserOutlined style={{ color: '#94A3B8' }} />} placeholder="用户名" style={inputStyle} />
          </Form.Item>

          <Form.Item name="realName" rules={[{ required: true, message: '请输入真实姓名' }]}>
            <Input prefix={<IdcardOutlined style={{ color: '#94A3B8' }} />} placeholder="真实姓名" style={inputStyle} />
          </Form.Item>

          {/* 验证方式切换：胶囊按钮组 */}
          <div style={{
            display: 'flex',
            gap: '8px',
            marginBottom: '16px',
            background: '#F1F5F9',
            padding: '4px',
            borderRadius: '10px',
          }}>
            {(['phone', 'email'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setVerificationType(type)}
                style={{
                  flex: 1,
                  height: '36px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 500,
                  fontSize: '14px',
                  transition: 'all 0.2s',
                  background: verificationType === type ? '#2563EB' : 'transparent',
                  color: verificationType === type ? '#fff' : '#64748B',
                  boxShadow: verificationType === type ? '0 2px 8px rgba(37,99,235,0.25)' : 'none',
                }}
              >
                {type === 'phone' ? '手机号验证' : '邮箱验证'}
              </button>
            ))}
          </div>

          {verificationType === 'phone' ? (
            <Form.Item name="phone" rules={[
              { required: true, message: '请输入手机号' },
              { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的手机号' },
            ]}>
              <Input prefix={<PhoneOutlined style={{ color: '#94A3B8' }} />} placeholder="手机号" style={inputStyle} />
            </Form.Item>
          ) : (
            <Form.Item name="email" rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '请输入有效的邮箱' },
            ]}>
              <Input prefix={<MailOutlined style={{ color: '#94A3B8' }} />} placeholder="邮箱" style={inputStyle} />
            </Form.Item>
          )}

          <Form.Item name="code" rules={[{ required: true, message: '请输入验证码' }]}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Input placeholder="验证码" style={{ ...inputStyle, flex: 1 }} />
              <Button
                type="default"
                onClick={handleSendCode}
                loading={codeLoading}
                disabled={countdown > 0}
                style={{
                  width: '120px',
                  height: '48px',
                  borderRadius: '10px',
                  border: countdown > 0 ? '1px solid #E2E8F0' : '1px solid #2563EB',
                  color: countdown > 0 ? '#94A3B8' : '#2563EB',
                  background: countdown > 0 ? '#F8FAFC' : '#fff',
                  fontWeight: 500,
                }}
              >
                {countdown > 0 ? `${countdown}s` : '获取验证码'}
              </Button>
            </div>
          </Form.Item>

          <Form.Item name="password" rules={[
            { required: true, message: '请输入密码' },
            { min: 6, message: '密码至少6位' },
          ]}>
            <Input.Password prefix={<LockOutlined style={{ color: '#94A3B8' }} />} placeholder="密码（至少6位）" style={inputStyle} />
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
              注册
            </Button>
          </Form.Item>
        </Form>

        <div style={{
          textAlign: 'center',
          marginTop: '1.5rem',
          fontSize: '14px',
          color: '#64748B',
        }}>
          已有账号？
          <Link to="/login" style={{ color: '#2563EB', fontWeight: 600, marginLeft: '4px' }}>立即登录</Link>
        </div>
      </Card>
    </div>
  )
}
