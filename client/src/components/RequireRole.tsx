import { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../stores/auth'

interface RequireRoleProps {
  children: ReactNode
  /** 需要的角色：'admin' 表示 admin 或 super_admin，'super_admin' 表示仅 super_admin */
  role: 'admin' | 'super_admin'
}

/**
 * 路由守卫：根据角色控制访问
 * - 未登录 → 跳转 /login（携带来源路径）
 * - 角色不足 → 跳转 /（前台首页）
 */
export default function RequireRole({ children, role }: RequireRoleProps) {
  const { token, user, isAdmin, isSuperAdmin } = useAuthStore()
  const location = useLocation()

  // 未登录
  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  // 角色校验
  const authorized = role === 'super_admin' ? isSuperAdmin() : isAdmin()
  if (!authorized) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
