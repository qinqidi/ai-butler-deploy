import { useState, useEffect } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { Layout, Menu, Button, Dropdown, Avatar, Space, Drawer } from 'antd'
import {
  UserOutlined, LogoutOutlined, MenuOutlined,
  ShoppingOutlined, DashboardOutlined, DownOutlined,
  ProfileOutlined,
} from '@ant-design/icons'
import { useAuthStore } from '../stores/auth'

const { Header, Content, Footer } = Layout

export default function ClientLayout() {
  const { user, isAdmin, logout } = useAuthStore()
  const navigate = useNavigate()
  const [drawerOpen, setDrawerOpen] = useState(false)

  /* ====== Header 滚动毛玻璃效果 ====== */
  useEffect(() => {
    const header = document.querySelector('.site-header')
    if (!header) return
    let ticking = false
    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          if (window.scrollY > 20) header.classList.add('header-scrolled')
          else header.classList.remove('header-scrolled')
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const userMenuItems = [
    { key: 'profile', icon: <ProfileOutlined />, label: '个人资料', onClick: () => navigate('/profile') },
    { key: 'orders', icon: <ShoppingOutlined />, label: '我的订单', onClick: () => navigate('/my/orders') },
    ...(isAdmin() ? [{ key: 'admin', icon: <DashboardOutlined />, label: '管理后台', onClick: () => navigate('/admin') }] : []),
    { type: 'divider' as const },
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true, onClick: handleLogout },
  ]

  const navItems = [
    { key: 'home', label: <Link to="/">首页</Link> },
    { key: 'services', label: <Link to="/services">服务大厅</Link> },
    { key: 'portfolio', label: <Link to="/portfolio">成功案例</Link> },
  ]

  const mobileMenuItems = [
    ...navItems,
    ...(user
      ? [
          { key: 'profile', label: '个人资料', icon: <ProfileOutlined /> },
          { key: 'orders', label: '我的订单', icon: <ShoppingOutlined /> },
          ...(isAdmin() ? [{ key: 'admin', label: '管理后台', icon: <DashboardOutlined /> }] : []),
          { key: 'logout', label: '退出登录', icon: <LogoutOutlined /> },
        ]
      : [
          { key: 'login', label: <Link to="/login">登录</Link> },
          { key: 'register', label: <Link to="/register">免费注册</Link> },
        ]),
  ]

  return (
    <Layout className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
      {/* ====== 顶栏导航 ====== */}
      <Header
        className="site-header flex items-center justify-between sticky top-0 z-50"
        style={{
          background: 'var(--bg-card)',
          borderBottom: '1px solid var(--border-light)',
          height: 'var(--header-height)',
          lineHeight: 'var(--header-height)',
          padding: '0 24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          transition: 'background 0.3s ease, box-shadow 0.3s ease, backdrop-filter 0.3s ease',
        }}
      >
        <div className="flex items-center gap-6">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 no-underline">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm"
              style={{
                background: 'linear-gradient(135deg, #2563EB, #3B82F6)',
                boxShadow: '0 2px 8px rgba(37,99,235,0.3)',
              }}
            >
              AI
            </div>
            <span className="text-lg font-bold hidden sm:inline" style={{ color: 'var(--text-heading)' }}>
              AI技术管家
            </span>
          </Link>

          {/* 桌面端导航 */}
          <Menu mode="horizontal" items={navItems} className="hidden md:flex border-none" style={{ lineHeight: 'var(--header-height)' }} />
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
              <Space className="cursor-pointer" size={6} style={{ padding: '4px 10px', borderRadius: 'var(--radius-full)' }}>
                <Avatar
                  icon={<UserOutlined />}
                  src={user.avatar}
                  style={{
                    background: 'linear-gradient(135deg, #2563EB, #3B82F6)',
                    boxShadow: '0 2px 6px rgba(37,99,235,0.2)',
                  }}
                />
                <span className="hidden sm:inline text-sm font-medium" style={{ color: 'var(--text-body)' }}>
                  {user.realName}
                </span>
                <DownOutlined style={{ fontSize: 10, color: 'var(--text-muted)' }} className="hidden sm:inline" />
              </Space>
            </Dropdown>
          ) : (
            <Space>
              <Button type="link" onClick={() => navigate('/login')} style={{ color: 'var(--text-body)' }}>
                登录
              </Button>
              <Button type="primary" onClick={() => navigate('/register')}>
                免费注册
              </Button>
            </Space>
          )}

          {/* 移动端菜单按钮 */}
          <Button
            type="text"
            icon={<MenuOutlined />}
            className="md:hidden"
            onClick={() => setDrawerOpen(true)}
          />
        </div>
      </Header>

      {/* ====== 移动端抽屉 ====== */}
      <Drawer
        placement="right"
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        styles={{ wrapper: { width: 260 } }}
      >
        <Menu
          mode="vertical"
          items={mobileMenuItems}
          onClick={(e) => {
            if (e.key === 'profile') navigate('/profile')
            else if (e.key === 'orders') navigate('/my/orders')
            else if (e.key === 'admin') navigate('/admin')
            else if (e.key === 'logout') handleLogout()
            setDrawerOpen(false)
          }}
        />
      </Drawer>

      {/* ====== 主内容 ====== */}
      <Content>
        <Outlet />
      </Content>

      {/* ====== 页脚 ====== */}
      <div style={{ background: '#1E293B', padding: '2.5rem 1rem', textAlign: 'center' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <div
              style={{
                width: '2rem',
                height: '2rem',
                borderRadius: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                fontWeight: 'bold',
                color: '#FFFFFF',
                background: 'linear-gradient(135deg, #2563EB, #3B82F6)',
              }}
            >
              AI
            </div>
            <span style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: '1rem' }}>AI技术管家</span>
          </div>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>您只需说想法，我负责用AI搞定一切技术问题</p>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.75rem' }}>© {new Date().getFullYear()} AI技术管家 All Rights Reserved</p>
        </div>
      </div>
    </Layout>
  )
}
