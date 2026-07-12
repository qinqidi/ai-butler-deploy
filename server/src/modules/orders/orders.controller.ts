import { Request, Response } from 'express'
import prisma from '../../utils/prisma'
import { AuthRequest, isAdminRole, isSuperAdminRole } from '../../middleware/auth'
import { AppError } from '../../middleware/errorHandler'
import { sendOrderNotification } from '../../utils/email'
import { createOrderSchema, validateBody } from '../../utils/validation'

// 生成订单号: ORD-YYYYMMDD-NNN
async function generateOrderNo(): Promise<string> {
  const today = new Date()
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')
  const prefix = `ORD-${dateStr}-`

  const lastOrder = await prisma.order.findFirst({
    where: { orderNo: { startsWith: prefix } },
    orderBy: { orderNo: 'desc' },
    select: { orderNo: true },
  })

  let seq = 1
  if (lastOrder) {
    const lastSeq = parseInt(lastOrder.orderNo.split('-')[2], 10)
    seq = lastSeq + 1
  }

  return `${prefix}${String(seq).padStart(3, '0')}`
}

// POST /api/orders
export async function createOrder(req: AuthRequest, res: Response) {
  try {
    const { title, description, serviceId, requirements, deadline, deadlineOption } = validateBody(createOrderSchema, req.body)

    const orderNo = await generateOrderNo()

    let deadlineDate: Date | null = null
    if (deadline) {
      deadlineDate = new Date(deadline)
    } else if (deadlineOption === 'today') {
      deadlineDate = new Date()
      deadlineDate.setHours(23, 59, 59, 999)
    } else if (deadlineOption === 'tomorrow') {
      deadlineDate = new Date()
      deadlineDate.setDate(deadlineDate.getDate() + 1)
      deadlineDate.setHours(23, 59, 59, 999)
    } else if (deadlineOption === '3days') {
      deadlineDate = new Date()
      deadlineDate.setDate(deadlineDate.getDate() + 3)
    } else if (deadlineOption === '1week') {
      deadlineDate = new Date()
      deadlineDate.setDate(deadlineDate.getDate() + 7)
    }

    const order = await prisma.order.create({
      data: {
        orderNo,
        title,
        description,
        serviceId: serviceId || null,
        clientId: req.userId!,
        status: 'pending',
        requirements: requirements ? JSON.stringify(requirements) : null,
        deadline: deadlineDate,
      },
      include: {
        service: true,
        client: { select: { id: true, realName: true, phone: true } },
      },
    })

    res.status(201).json({ order })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      console.error('Create order error:', err)
      res.status(500).json({ error: '创建订单失败' })
    }
  }
}

// GET /api/orders
export async function getOrders(req: AuthRequest, res: Response) {
  try {
    const { status, page = '1', pageSize = '20', search } = req.query
    const skip = (parseInt(page as string) - 1) * parseInt(pageSize as string)
    const take = parseInt(pageSize as string)

    const where: any = {}

    // Clients see only their own orders
    if (!isAdminRole(req.userRole)) {
      where.clientId = req.userId
    }

    if (status && status !== 'all') where.status = status
    if (search) {
      where.OR = [
        { orderNo: { contains: search as string } },
        { title: { contains: search as string } },
      ]
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          service: { select: { title: true, icon: true } },
          client: { select: { id: true, realName: true, phone: true } },
          assignee: { select: { id: true, realName: true, avatar: true } },
          _count: { select: { messages: true, files: true } },
        },
      }),
      prisma.order.count({ where }),
    ])

    res.json({ orders, total, page: parseInt(page as string), pageSize: take })
  } catch (err) {
    res.status(500).json({ error: '获取订单列表失败' })
  }
}

// GET /api/orders/:id
export async function getOrderById(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        service: true,
        client: { select: { id: true, realName: true, phone: true, email: true, wechatId: true, company: true } },
        assignee: { select: { id: true, realName: true, avatar: true, role: true, wechatId: true, phone: true } },
        milestones: { orderBy: { sortOrder: 'asc' } },
        files: { orderBy: { createdAt: 'desc' } },
        messages: {
          orderBy: { createdAt: 'asc' },
          include: { sender: { select: { id: true, realName: true, role: true } } },
        },
        payments: { orderBy: { createdAt: 'desc' } },
      },
    })

    if (!order) {
      throw new AppError('订单不存在', 404)
    }

    // Permission check
    if (!isAdminRole(req.userRole) && order.clientId !== req.userId) {
      throw new AppError('无权限访问', 403)
    }

    res.json({ order })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '获取订单详情失败' })
    }
  }
}

// POST /api/orders/:id/quote (admin quotes a price)
export async function quoteOrder(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string
    const { quotedPrice, adminNotes, deadline } = req.body

    const order = await prisma.order.update({
      where: { id },
      data: {
        status: 'quoted',
        quotedPrice,
        totalAmount: quotedPrice,
        adminNotes,
        deadline: deadline ? new Date(deadline) : undefined,
      },
      include: { client: true },
    })

    if (order.client?.email) {
      sendOrderNotification(order.client.email, order.orderNo, 'quoted', order.title)
    }

    res.json({ order })
  } catch (err) {
    res.status(500).json({ error: '报价失败' })
  }
}

async function checkOrderPermission(req: AuthRequest, orderId: string): Promise<void> {
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { clientId: true } })
  if (!order) {
    throw new AppError('订单不存在', 404)
  }
  if (!isAdminRole(req.userRole) && order.clientId !== req.userId) {
    throw new AppError('无权限访问', 403)
  }
}

// POST /api/orders/:id/assign (admin claims the order)
export async function assignOrder(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    const existing = await prisma.order.findUnique({ where: { id }, select: { assigneeId: true, status: true } })
    if (!existing) {
      throw new AppError('订单不存在', 404)
    }
    // 已有接单人时，只有超级管理员可以改派
    if (existing.assigneeId && !isSuperAdminRole(req.userRole)) {
      throw new AppError('该订单已被接单，如需改派请联系超级管理员', 400)
    }

    const order = await prisma.order.update({
      where: { id },
      data: {
        assigneeId: req.userId,
        assignedAt: new Date(),
      },
      include: {
        assignee: { select: { id: true, realName: true, avatar: true, role: true, wechatId: true, phone: true } },
      },
    })

    res.json({ order })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '接单失败' })
    }
  }
}

// POST /api/orders/:id/confirm (client confirms quote)
export async function confirmOrder(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    await checkOrderPermission(req, id)

    const order = await prisma.order.update({
      where: { id },
      data: { status: 'confirmed' },
      include: { client: true },
    })

    if (order.client?.email) {
      sendOrderNotification(order.client.email, order.orderNo, 'confirmed', order.title)
    }

    res.json({ order })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '确认订单失败' })
    }
  }
}

// POST /api/orders/:id/start (admin starts working)
export async function startOrder(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    const order = await prisma.order.update({
      where: { id },
      data: { status: 'in_progress', startedAt: new Date() },
      include: { client: true },
    })

    if (order.client?.email) {
      sendOrderNotification(order.client.email, order.orderNo, 'in_progress', order.title)
    }

    res.json({ order })
  } catch (err) {
    res.status(500).json({ error: '开始订单失败' })
  }
}

// POST /api/orders/:id/deliver (admin delivers)
export async function deliverOrder(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    const order = await prisma.order.update({
      where: { id },
      data: { status: 'review', deliveredAt: new Date() },
      include: { client: true },
    })

    if (order.client?.email) {
      sendOrderNotification(order.client.email, order.orderNo, 'review', order.title)
    }

    res.json({ order })
  } catch (err) {
    res.status(500).json({ error: '提交交付失败' })
  }
}

// POST /api/orders/:id/review (client accepts delivery)
export async function reviewOrder(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    await checkOrderPermission(req, id)

    const order = await prisma.order.update({
      where: { id },
      data: { status: 'delivered' },
      include: { client: true },
    })

    if (order.client?.email) {
      sendOrderNotification(order.client.email, order.orderNo, 'delivered', order.title)
    }

    res.json({ order })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '验收失败' })
    }
  }
}

// POST /api/orders/:id/close
export async function closeOrder(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    await checkOrderPermission(req, id)

    const order = await prisma.order.update({
      where: { id },
      data: { status: 'closed' },
    })

    res.json({ order })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '关闭订单失败' })
    }
  }
}

// POST /api/orders/:id/cancel
export async function cancelOrder(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    await checkOrderPermission(req, id)

    const order = await prisma.order.update({
      where: { id },
      data: { status: 'cancelled' },
    })

    res.json({ order })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '取消订单失败' })
    }
  }
}

// PUT /api/orders/:id
export async function updateOrder(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string
    const { title, description, serviceId, requirements, deadline, adminNotes, clientNotes, quotedPrice, totalAmount, paidAmount, status } = req.body

    const order = await prisma.order.update({
      where: { id },
      data: {
        title,
        description,
        serviceId: serviceId || undefined,
        requirements: requirements ? JSON.stringify(requirements) : undefined,
        deadline: deadline ? new Date(deadline) : undefined,
        adminNotes,
        clientNotes,
        quotedPrice,
        totalAmount,
        paidAmount,
        status,
      },
    })

    res.json({ order })
  } catch (err) {
    res.status(500).json({ error: '更新订单失败' })
  }
}
