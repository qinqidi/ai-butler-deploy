import { Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import prisma from '../../utils/prisma'
import { AppError } from '../../middleware/errorHandler'
import { AuthRequest } from '../../middleware/auth'
import { sendVerificationCode, verifyCode } from './verification.service'

function getClientIp(req: Request): string | undefined {
  return (
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.headers['x-real-ip'] as string ||
    req.socket?.remoteAddress
  )
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

function generateToken(userId: string, role: string) {
  return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN as any })
}

// POST /api/auth/register
export async function register(req: Request, res: Response) {
  try {
    const { username, password, realName, phone, email, wechatId, company } = req.body

    if (!username || !password || !realName) {
      throw new AppError('用户名、密码和真实姓名为必填项')
    }

    const existingUser = await prisma.user.findUnique({ where: { username } })
    if (existingUser) {
      throw new AppError('用户名已存在')
    }

    const passwordHash = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: {
        username,
        passwordHash,
        realName,
        phone,
        email,
        emailVerified: !!email,
        wechatId,
        company,
        role: 'client',
      },
    })

    const token = generateToken(user.id, user.role)

    res.status(201).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        realName: user.realName,
        role: user.role,
        phone: user.phone,
        email: user.email,
        emailVerified: user.emailVerified,
      },
    })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      console.error('Register error:', err)
      res.status(500).json({ error: '注册失败，请稍后重试' })
    }
  }
}

// POST /api/auth/login
export async function login(req: Request, res: Response) {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      throw new AppError('用户名和密码为必填项')
    }

    const user = await prisma.user.findUnique({ where: { username } })
    if (!user) {
      throw new AppError('用户名或密码错误', 401)
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash)
    if (!isPasswordValid) {
      throw new AppError('用户名或密码错误', 401)
    }

    const token = generateToken(user.id, user.role)

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        realName: user.realName,
        role: user.role,
        phone: user.phone,
        email: user.email,
        emailVerified: user.emailVerified,
        avatar: user.avatar,
      },
    })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      console.error('Login error:', err)
      res.status(500).json({ error: '登录失败，请稍后重试' })
    }
  }
}

// GET /api/auth/me
export async function getMe(req: AuthRequest, res: Response) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        username: true,
        realName: true,
        phone: true,
        email: true,
        emailVerified: true,
        wechatId: true,
        role: true,
        avatar: true,
        company: true,
        createdAt: true,
      },
    })

    if (!user) {
      throw new AppError('用户不存在', 404)
    }

    res.json({ user })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '获取用户信息失败' })
    }
  }
}

// PUT /api/auth/profile
export async function updateProfile(req: AuthRequest, res: Response) {
  try {
    const { realName, phone, email, wechatId, company } = req.body

    const user = await prisma.user.update({
      where: { id: req.userId },
      data: { realName, phone, email, wechatId, company },
      select: {
        id: true,
        username: true,
        realName: true,
        phone: true,
        email: true,
        wechatId: true,
        role: true,
        avatar: true,
        company: true,
      },
    })

    res.json({ user })
  } catch (err) {
    res.status(500).json({ error: '更新个人资料失败' })
  }
}

// POST /api/auth/send-code
export async function sendCode(req: Request, res: Response) {
  try {
    const { target, type } = req.body

    if (!target || !type) {
      throw new AppError('请提供目标手机号或邮箱', 400)
    }

    if (type !== 'phone' && type !== 'email') {
      throw new AppError('类型只能是 phone 或 email', 400)
    }

    const phoneRegex = /^1[3-9]\d{9}$/
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (type === 'phone' && !phoneRegex.test(target)) {
      throw new AppError('请输入有效的手机号', 400)
    }

    if (type === 'email' && !emailRegex.test(target)) {
      throw new AppError('请输入有效的邮箱地址', 400)
    }

    const ip = getClientIp(req)
    const result = await sendVerificationCode(target, type as 'phone' | 'email', ip)

    if (!result.success) {
      throw new AppError(result.message || '发送验证码失败')
    }

    res.json({ message: '验证码已发送，5分钟内有效' })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '发送验证码失败' })
    }
  }
}

// POST /api/auth/resend-code
export async function resendCode(req: Request, res: Response) {
  try {
    const { target, type } = req.body

    if (!target || !type) {
      throw new AppError('请提供目标手机号或邮箱', 400)
    }

    if (type !== 'phone' && type !== 'email') {
      throw new AppError('类型只能是 phone 或 email', 400)
    }

    const phoneRegex = /^1[3-9]\d{9}$/
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (type === 'phone' && !phoneRegex.test(target)) {
      throw new AppError('请输入有效的手机号', 400)
    }

    if (type === 'email' && !emailRegex.test(target)) {
      throw new AppError('请输入有效的邮箱地址', 400)
    }

    const ip = getClientIp(req)
    const result = await sendVerificationCode(target, type as 'phone' | 'email', ip)

    if (!result.success) {
      throw new AppError(result.message || '发送验证码失败')
    }

    res.json({ message: '验证码已重新发送，5分钟内有效' })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '发送验证码失败' })
    }
  }
}

// POST /api/auth/verify-code
export async function verifyCodeEndpoint(req: Request, res: Response) {
  try {
    const { target, type, code } = req.body

    if (!target || !type || !code) {
      throw new AppError('请提供目标、类型和验证码', 400)
    }

    if (type !== 'phone' && type !== 'email') {
      throw new AppError('类型只能是 phone 或 email', 400)
    }

    const isValid = verifyCode(target, type as 'phone' | 'email', code)

    if (!isValid) {
      throw new AppError('验证码无效或已过期', 400)
    }

    if (type === 'email') {
      await prisma.user.updateMany({
        where: { email: target, emailVerified: false },
        data: { emailVerified: true },
      })
    }

    res.json({ message: '验证码验证成功' })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '验证失败' })
    }
  }
}
