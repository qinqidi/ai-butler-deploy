import { Response } from 'express'
import prisma from '../../utils/prisma'
import { AuthRequest } from '../../middleware/auth'
import { AppError } from '../../middleware/errorHandler'
import { updateUserRoleSchema, validateBody } from '../../utils/validation'

// GET /api/users - 获取用户列表（super_admin 专属）
export async function getUsers(req: AuthRequest, res: Response) {
  try {
    const { search, role, page = '1', pageSize = '20' } = req.query
    const skip = (parseInt(page as string) - 1) * parseInt(pageSize as string)
    const take = parseInt(pageSize as string)

    const where: any = {}

    if (role && role !== 'all') {
      where.role = role
    }

    if (search) {
      where.OR = [
        { realName: { contains: search as string } },
        { username: { contains: search as string } },
        { phone: { contains: search as string } },
        { email: { contains: search as string } },
        { company: { contains: search as string } },
      ]
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          username: true,
          realName: true,
          phone: true,
          email: true,
          emailVerified: true,
          role: true,
          avatar: true,
          company: true,
          createdAt: true,
          _count: {
            select: {
              assignedOrders: true,
              orders: true,
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ])

    res.json({ users, total, page: parseInt(page as string), pageSize: take })
  } catch (err) {
    res.status(500).json({ error: '获取用户列表失败' })
  }
}

// PUT /api/users/:id/role - 修改用户角色（super_admin 专属）
export async function updateUserRole(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string
    const { role } = validateBody(updateUserRoleSchema, req.body)

    const target = await prisma.user.findUnique({ where: { id } })
    if (!target) {
      throw new AppError('用户不存在', 404)
    }

    // 不允许修改自己的角色（防止超级管理员误操作锁死自己）
    if (id === req.userId) {
      throw new AppError('不能修改自己的角色', 400)
    }

    // 不允许撤销最后一个超级管理员
    if (target.role === 'super_admin' && role !== 'super_admin') {
      const superAdminCount = await prisma.user.count({ where: { role: 'super_admin' } })
      if (superAdminCount <= 1) {
        throw new AppError('系统至少需要保留一个超级管理员', 400)
      }
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        username: true,
        realName: true,
        role: true,
        phone: true,
        email: true,
        avatar: true,
        company: true,
      },
    })

    res.json({ user: updated })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '修改角色失败' })
    }
  }
}
