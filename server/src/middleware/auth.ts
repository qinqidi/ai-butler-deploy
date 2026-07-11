import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

export interface AuthRequest extends Request {
  userId?: string
  userRole?: string
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '')

  if (!token) {
    return res.status(401).json({ error: '未登录，请先登录' })
  }

  const jwtSecret = process.env.JWT_SECRET
  if (!jwtSecret) {
    return res.status(500).json({ error: '服务器配置错误' })
  }

  try {
    const decoded = jwt.verify(token, jwtSecret) as { userId: string; role: string }
    req.userId = decoded.userId
    req.userRole = decoded.role
    next()
  } catch {
    return res.status(401).json({ error: '登录已过期，请重新登录' })
  }
}

export const adminOnly = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.userRole !== 'admin') {
    return res.status(403).json({ error: '无权限访问' })
  }
  next()
}

export const optionalAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (token) {
    const jwtSecret = process.env.JWT_SECRET
    if (jwtSecret) {
      try {
        const decoded = jwt.verify(token, jwtSecret) as { userId: string; role: string }
        req.userId = decoded.userId
        req.userRole = decoded.role
      } catch {
        // Ignore invalid token for optional auth
      }
    }
  }
  next()
}
