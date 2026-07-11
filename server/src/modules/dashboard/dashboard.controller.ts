import { Response } from 'express'
import prisma from '../../utils/prisma'
import { AuthRequest } from '../../middleware/auth'

// GET /api/dashboard/stats
export async function getStats(_req: AuthRequest, res: Response) {
  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const [totalOrders, pendingOrders, inProgressOrders, todayOrders, monthRevenue, monthOrders] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: 'pending' } }),
      prisma.order.count({ where: { status: { in: ['quoted', 'confirmed', 'in_progress', 'review'] } } }),
      prisma.order.count({ where: { createdAt: { gte: today } } }),
      prisma.payment.aggregate({
        _sum: { amount: true },
        where: {
          status: 'completed',
          paidAt: { gte: new Date(today.getFullYear(), today.getMonth(), 1) },
        },
      }),
      prisma.order.count({
        where: { createdAt: { gte: new Date(today.getFullYear(), today.getMonth(), 1) } },
      }),
    ])

    res.json({
      stats: {
        totalOrders,
        pendingOrders,
        inProgressOrders,
        todayOrders,
        monthRevenue: monthRevenue._sum.amount || 0,
        monthOrders,
      },
    })
  } catch (err) {
    res.status(500).json({ error: '获取统计数据失败' })
  }
}

// GET /api/dashboard/orders-by-status
export async function getOrdersByStatus(_req: AuthRequest, res: Response) {
  try {
    const statuses = ['pending', 'quoted', 'confirmed', 'in_progress', 'review', 'delivered', 'closed', 'cancelled']
    const counts: Record<string, number> = {}

    for (const status of statuses) {
      counts[status] = await prisma.order.count({ where: { status } })
    }

    res.json({ counts })
  } catch (err) {
    res.status(500).json({ error: '获取订单状态分布失败' })
  }
}

// GET /api/dashboard/top-services
export async function getTopServices(_req: AuthRequest, res: Response) {
  try {
    const services = await prisma.service.findMany({
      where: { isActive: true },
      include: { _count: { select: { orders: true } } },
      orderBy: { orders: { _count: 'desc' } },
      take: 5,
    })

    res.json({ services })
  } catch (err) {
    res.status(500).json({ error: '获取热门服务失败' })
  }
}

// GET /api/dashboard/revenue
export async function getRevenue(req: AuthRequest, res: Response) {
  try {
    const { range = '30' } = req.query
    const days = parseInt(range as string)
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    const payments = await prisma.payment.findMany({
      where: { status: 'completed', paidAt: { gte: startDate } },
      orderBy: { paidAt: 'asc' },
      select: { amount: true, paidAt: true },
    })

    // Group by date
    const revenueByDate: Record<string, number> = {}
    payments.forEach((p: { amount: number; paidAt: Date | null }) => {
      const date = p.paidAt!.toISOString().slice(0, 10)
      revenueByDate[date] = (revenueByDate[date] || 0) + p.amount
    })

    res.json({ revenue: revenueByDate })
  } catch (err) {
    res.status(500).json({ error: '获取收入趋势失败' })
  }
}
