import { Response } from 'express'
import prisma from '../../utils/prisma'
import { AuthRequest } from '../../middleware/auth'
import { AppError } from '../../middleware/errorHandler'

// GET /api/clients
export async function getClients(req: AuthRequest, res: Response) {
  try {
    const { search, source, page = '1', pageSize = '20' } = req.query
    const skip = (parseInt(page as string) - 1) * parseInt(pageSize as string)
    const take = parseInt(pageSize as string)

    const where: any = { role: 'client' }

    if (search) {
      where.OR = [
        { realName: { contains: search as string } },
        { username: { contains: search as string } },
        { phone: { contains: search as string } },
        { company: { contains: search as string } },
      ]
    }
    if (source) where.source = source

    const [clients, total] = await Promise.all([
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
          company: true,
          source: true,
          tags: true,
          notes: true,
          createdAt: true,
          _count: { select: { orders: true } },
          orders: {
            select: { totalAmount: true, status: true },
            where: { status: { notIn: ['cancelled'] } },
          },
        },
      }),
      prisma.user.count({ where }),
    ])

    // Calculate total spending
    const clientsWithSpending = clients.map((c: any) => ({
      ...c,
      totalSpending: c.orders.reduce((sum: number, o: any) => sum + o.totalAmount, 0),
      orderCount: c._count.orders,
      orders: undefined,
      _count: undefined,
    }))

    res.json({ clients: clientsWithSpending, total, page: parseInt(page as string), pageSize: take })
  } catch (err) {
    res.status(500).json({ error: '获取客户列表失败' })
  }
}

// GET /api/clients/:id
export async function getClientById(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    const client = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        realName: true,
        phone: true,
        email: true,
        wechatId: true,
        company: true,
        source: true,
        tags: true,
        notes: true,
        avatar: true,
        createdAt: true,
        orders: {
          orderBy: { createdAt: 'desc' },
          include: { service: { select: { title: true, icon: true } } },
        },
      },
    })

    if (!client) {
      throw new AppError('客户不存在', 404)
    }

    res.json({ client })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '获取客户详情失败' })
    }
  }
}

// PUT /api/clients/:id
export async function updateClient(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string
    const { source, tags, notes } = req.body

    const client = await prisma.user.update({
      where: { id },
      data: {
        source,
        tags: tags ? JSON.stringify(tags) : undefined,
        notes,
      },
    })

    res.json({ client })
  } catch (err) {
    res.status(500).json({ error: '更新客户信息失败' })
  }
}
