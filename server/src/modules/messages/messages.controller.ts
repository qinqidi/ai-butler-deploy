import { Response } from 'express'
import prisma from '../../utils/prisma'
import { AuthRequest, isAdminRole } from '../../middleware/auth'
import { AppError } from '../../middleware/errorHandler'
import { sendMessageNotification } from '../../utils/email'

// GET /api/orders/:id/messages
export async function getMessages(req: AuthRequest, res: Response) {
  try {
    const orderId = req.params.id as string

    // Permission check
    const order = await prisma.order.findUnique({ where: { id: orderId }, select: { clientId: true } })
    if (!order) {
      throw new AppError('订单不存在', 404)
    }
    if (!isAdminRole(req.userRole) && order.clientId !== req.userId) {
      throw new AppError('无权限访问', 403)
    }

    const messages = await prisma.message.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
      include: { sender: { select: { id: true, realName: true, role: true } } },
    })

    res.json({ messages })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '获取消息列表失败' })
    }
  }
}

// POST /api/orders/:id/messages
export async function sendMessage(req: AuthRequest, res: Response) {
  try {
    const orderId = req.params.id as string
    const { content, type } = req.body

    if (!content) {
      throw new AppError('消息内容为必填项')
    }

    // Permission check
    const order = await prisma.order.findUnique({ where: { id: orderId }, select: { clientId: true } })
    if (!order) {
      throw new AppError('订单不存在', 404)
    }
    if (!isAdminRole(req.userRole) && order.clientId !== req.userId) {
      throw new AppError('无权限访问', 403)
    }

    const message = await prisma.message.create({
      data: {
        content,
        type: type || 'text',
        senderId: req.userId!,
        orderId,
      },
      include: { sender: { select: { id: true, realName: true, role: true } } },
    })

    const orderWithClient = await prisma.order.findUnique({ 
      where: { id: orderId },
      include: { client: true },
    })

    if (orderWithClient?.client?.email && isAdminRole(req.userRole)) {
      sendMessageNotification(orderWithClient.client.email, orderWithClient.orderNo, message.sender.realName, content)
    }

    const adminUsers = await prisma.user.findMany({
      where: { role: { in: ['admin', 'super_admin'] } },
      select: { email: true },
    })

    if (!isAdminRole(req.userRole)) {
      adminUsers.forEach(admin => {
        if (admin.email) {
          sendMessageNotification(admin.email, orderWithClient?.orderNo || '', message.sender.realName, content)
        }
      })
    }

    res.status(201).json({ message })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '发送消息失败' })
    }
  }
}

// PUT /api/messages/:id/read
export async function markAsRead(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    await prisma.message.update({
      where: { id },
      data: { isRead: true },
    })

    res.json({ message: '已标记为已读' })
  } catch (err) {
    res.status(500).json({ error: '标记已读失败' })
  }
}

// PUT /api/messages/orders/:id/read-all
export async function markOrderMessagesAsRead(req: AuthRequest, res: Response) {
  try {
    const orderId = req.params.id as string

    const order = await prisma.order.findUnique({ where: { id: orderId }, select: { clientId: true } })
    if (!order) {
      throw new AppError('订单不存在', 404)
    }
    if (!isAdminRole(req.userRole) && order.clientId !== req.userId) {
      throw new AppError('无权限访问', 403)
    }

    await prisma.message.updateMany({
      where: {
        orderId,
        isRead: false,
        senderId: { not: req.userId },
      },
      data: { isRead: true },
    })

    res.json({ message: '已全部标记为已读' })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '标记已读失败' })
    }
  }
}

// GET /api/messages/unread-count
export async function getUnreadCount(req: AuthRequest, res: Response) {
  try {
    const orderWhere = isAdminRole(req.userRole)
      ? {}
      : { clientId: req.userId }

    const userOrderIds = await prisma.order.findMany({
      where: orderWhere,
      select: { id: true },
    }).then((orders: { id: string }[]) => orders.map((o: { id: string }) => o.id))

    const count = await prisma.message.count({
      where: {
        isRead: false,
        senderId: { not: req.userId },
        orderId: { in: userOrderIds },
      },
    })

    res.json({ count })
  } catch (err) {
    res.status(500).json({ error: '获取未读消息数失败' })
  }
}

// GET /api/messages/unread-by-order
export async function getUnreadByOrder(req: AuthRequest, res: Response) {
  try {
    const orderWhere = isAdminRole(req.userRole)
      ? {}
      : { clientId: req.userId }

    const userOrders = await prisma.order.findMany({
      where: orderWhere,
      select: { id: true, orderNo: true, title: true },
    })

    const orderIds = userOrders.map(o => o.id)

    const unreadByOrder = await prisma.message.groupBy({
      by: ['orderId'],
      where: {
        isRead: false,
        senderId: { not: req.userId },
        orderId: { in: orderIds },
      },
      _count: {
        id: true,
      },
    })

    const result = unreadByOrder.map(item => {
      const order = userOrders.find(o => o.id === item.orderId)
      return {
        orderId: item.orderId,
        orderNo: order?.orderNo || '',
        orderTitle: order?.title || '',
        unreadCount: item._count.id,
      }
    }).filter(item => item.unreadCount > 0)

    res.json({ unreadByOrder: result })
  } catch (err) {
    res.status(500).json({ error: '获取未读消息列表失败' })
  }
}
