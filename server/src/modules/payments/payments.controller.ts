import { Response } from 'express'
import prisma from '../../utils/prisma'
import { AuthRequest } from '../../middleware/auth'
import { adminOnly } from '../../middleware/auth'

// POST /api/payments/create
export async function createPayment(req: AuthRequest, res: Response) {
  try {
    const { orderId, amount, method, phase, milestoneId, note } = req.body

    const payment = await prisma.payment.create({
      data: {
        amount,
        method: method || 'wechat',
        phase: phase || 'prepay',
        status: 'pending',
        note,
        orderId,
        milestoneId: milestoneId || null,
      },
    })

    res.status(201).json({ payment })
  } catch (err) {
    res.status(500).json({ error: '创建支付单失败' })
  }
}

// GET /api/payments
export async function getPayments(req: AuthRequest, res: Response) {
  try {
    const { page = '1', pageSize = '20', status, orderId } = req.query
    const skip = (parseInt(page as string) - 1) * parseInt(pageSize as string)
    const take = parseInt(pageSize as string)

    const where: any = {}
    if (status) where.status = status
    if (orderId) where.orderId = orderId

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          order: { select: { orderNo: true, title: true } },
          milestone: { select: { title: true } },
        },
      }),
      prisma.payment.count({ where }),
    ])

    res.json({ payments, total, page: parseInt(page as string), pageSize: take })
  } catch (err) {
    res.status(500).json({ error: '获取支付记录失败' })
  }
}

// POST /api/payments/:id/complete (admin marks as paid)
export async function completePayment(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    const payment = await prisma.payment.update({
      where: { id },
      data: { status: 'completed', paidAt: new Date() },
    })

    // Update order paidAmount
    const orderPayments = await prisma.payment.aggregate({
      _sum: { amount: true },
      where: { orderId: payment.orderId, status: 'completed' },
    })

    await prisma.order.update({
      where: { id: payment.orderId },
      data: { paidAmount: orderPayments._sum.amount || 0 },
    })

    res.json({ payment })
  } catch (err) {
    res.status(500).json({ error: '更新支付状态失败' })
  }
}
