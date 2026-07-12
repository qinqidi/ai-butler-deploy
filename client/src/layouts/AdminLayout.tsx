import { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Avatar, Space, Dropdown, Button, theme, Badge } from 'antd'
import {
  DashboardOutlined, ShoppingOutlined, UserOutlined,
  TeamOutlined, AppstoreOutlined, DollarOutlined,
  PictureOutlined, LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined,
  HomeOutlined, DownOutlined, SettingOutlined, MessageOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons'
import { useAuthStore } from '../stores/auth'
import { useQuery } from '@tanstack/react-query'
import api from '../services/api'

const { Sider, Header, Content } = Layout

/* === 侧边栏菜单项 === */
const baseMenuItems = [
  { key: '/admin', icon: <DashboardOutlined />, label: '工作台' },
  { key: '/admin/orders', icon: <ShoppingOutlined />, label: '订单管理' },
  { key: '/admin/clients', icon: <TeamOutlined />, label: '客户管理' },
  { key: '/admin/services', icon: <AppstoreOutlined />, label: '服务管理' },
  { key: '/admin/portfolio', icon: <PictureOutlined />, label: '案例管理' },
  { key: '/admin/finance', icon: <DollarOutlined />, label: '财务统计' },
]

const adminMenuItems = [
  { key: '/admin/users', icon: <SafetyCertificateOutlined />, label: '权限管理' },
]

/* === 侧边栏宽度配置 === */
const SIDEBAR_WIDTH = 240
const SIDEBAR_COLLAPSED_WIDTH = 72

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout, isSuperAdmin } = useAuthStore()
  const { token: themeToken } = theme.useToken()

  const menuItems = isSuperAdmin() ? [...baseMenuItems, ...adminMenuItems] : baseMenuItems

  const { data: unreadCountData } = useQuery({
    queryKey: ['unread-count'],
    queryFn: () => api.get('/messages/unread-count').then(r => r.data),
    refetchInterval: 10000,
  })

  const unreadCount = unreadCountData?.count || 0

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const userMenuItems = [
    { key: 'home', icon: <HomeOutlined />, label: '返回前台', onClick: () => navigate('/') },
    { key: 'profile', icon: <SettingOutlined />, label: '个人设置', onClick: () => navigate('/admin') },
    { type: 'divider' as const },
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true, onClick: handleLogout },
  ]

  return (
    <Layout className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
      {/* ====== 侧边栏 ====== */}
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={SIDEBAR_WIDTH}
        collapsedWidth={SIDEBAR_COLLAPSED_WIDTH}
        breakpoint="lg"
        onBreakpoint={(broken) => setCollapsed(broken)}
        style={{
          background: 'var(--bg-card)',
          borderRight: '1px solid var(--border-light)',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          zIndex: 40,
          overflow: 'hidden',
        }}
      >
        {/* Logo 区域 */}
        <div
          className="flex items-center justify-center shrink-0 cursor-pointer"
          style={{
            height: 'var(--header-height)',
            borderBottom: '1px solid var(--border-light)',
            padding: collapsed ? '0 8px' : '0 20px',
            gap: 10,
          }}
          onClick={() => navigate('/')}
        >
          <div
            className="shrink-0 flex items-center justify-center font-bold text-white text-sm"
            style={{
              width: 36,
              height: 36,
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, #2563EB, #3B82F6)',
              boxShadow: '0 2px 8px rgba(37,99,235,0.3)',
            }}
          >
            AI
          </div>
          {!collapsed && (
            <span
              className="font-bold text-base whitespace-nowrap overflow-hidden"
              style={{ color: 'var(--text-heading)' }}
            >
              AI技术管家
            </span>
          )}
        </div>

        {/* 菜单 */}
        <div style={{ padding: '12px 0', flex: 1, overflowY: 'auto' }}>
          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            items={menuItems.map(item => ({
              ...item,
              label: item.key === '/admin/orders' && unreadCount > 0
                ? (
                    <Badge count={unreadCount} color="#DC2626" overflowCount={99}>
                      <span>{item.label}</span>
                    </Badge>
                  )
                : item.label,
            }))}
            onClick={({ key }) => navigate(key)}
            style={{
              border: 'none',
              background: 'transparent',
              padding: '0 8px',
            }}
            className="admin-sidebar-menu"
          />
        </div>

        {/* 底部折叠按钮 */}
        <div
          style={{
            borderTop: '1px solid var(--border-light)',
            padding: '12px 16px',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <Button
            type="text"
            size="small"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ color: 'var(--text-muted)' }}
          />
        </div>
      </Sider>

      {/* ====== 主内容区 ====== */}
      <Layout
        style={{
          marginLeft: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH,
          transition: 'margin-left var(--transition-normal)',
          background: 'var(--bg-base)',
        }}
      >
        {/* ====== 顶栏 ====== */}
        <Header
          style={{
            height: 'var(--header-height)',
            lineHeight: 'var(--header-height)',
            background: 'var(--bg-card)',
            borderBottom: '1px solid var(--border-light)',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 30,
          }}
        >
          {/* 左侧：面包屑/标题 */}
          <div className="flex items-center gap-3">
            <h1
              className="text-base font-semibold m-0"
              style={{ color: 'var(--text-heading)' }}
            >
              {menuItems.find(item => item.key === location.pathname)?.label || '管理后台'}
            </h1>
          </div>

          {/* 右侧：用户信息 */}
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
            <Space
              className="cursor-pointer"
              size={8}
              style={{
                padding: '4px 12px',
                borderRadius: 'var(--radius-full)',
                transition: 'background var(--transition-fast)',
              }}
            >
              <Avatar
                icon={<UserOutlined />}
                src={user?.avatar}
                style={{
                  background: 'linear-gradient(135deg, #2563EB, #3B82F6)',
                  boxShadow: '0 2px 6px rgba(37,99,235,0.2)',
                }}
              />
              <span
                className="hidden sm:inline font-medium text-sm"
                style={{ color: 'var(--text-body)' }}
              >
                {user?.realName || '管理员'}
              </span>
              <DownOutlined style={{ fontSize: 10, color: 'var(--text-muted)' }} />
            </Space>
          </Dropdown>
        </Header>

        {/* ====== 业务内容 ====== */}
        <Content
          style={{
            padding: 24,
            minHeight: 'calc(100vh - var(--header-height))',
            overflowX: 'auto',
          }}
        >
          <Outlet />
        </Content>
      </Layout>

      {/* 侧边栏菜单自定义样式 */}
      <style>{`
        .admin-sidebar-menu .ant-menu-item {
          height: 42px;
          line-height: 42px;
          margin-bottom: 2px;
          border-radius: var(--radius-md) !important;
          color: var(--text-body) !important;
          font-size: 14px;
          position: relative;
          transition: all var(--transition-fast) !important;
        }
        .admin-sidebar-menu .ant-menu-item:hover {
          background: var(--bg-base) !important;
          color: var(--color-primary) !important;
        }
        .admin-sidebar-menu .ant-menu-item-selected {
          background: #EFF6FF !important;
          color: #2563EB !important;
          font-weight: 600;
        }
        .admin-sidebar-menu .ant-menu-item-selected::before {
          content: '';
          position: absolute;
          left: 0;
          top: 8px;
          bottom: 8px;
          width: 3px;
          background: #2563EB;
          border-radius: 0 3px 3px 0;
        }
        .admin-sidebar-menu .ant-menu-item .anticon {
          font-size: 16px;
        }
      `}</style>
    </Layout>
  )
}
