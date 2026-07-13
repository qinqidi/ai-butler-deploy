import { Response } from 'express'
import prisma from '../../utils/prisma'
import { AuthRequest, adminOnly, isAdminRole } from '../../middleware/auth'
import { AppError } from '../../middleware/errorHandler'
import multer from 'multer'

// ============ 图片上传统一用内存存储（Vercel 无持久化磁盘） ============

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('仅支持 JPG/PNG/GIF/WebP 图片'))
    }
  },
})

// 收款码上传（兼容旧变量名）
export const qrUpload = imageUpload
// 付款凭证上传
export const proofUpload = imageUpload

// POST /api/payments/upload-qr — 上传收款码（管理员）
export async function uploadQrCode(req: AuthRequest, res: Response) {
  try {
    const file = (req as any).file
    if (!file) {
      throw new AppError('请选择收款码图片')
    }
    const qrType = req.body.qrType || 'wechat'
    if (!['wechat', 'alipay'].includes(qrType)) {
      throw new AppError('收款码类型无效')
    }

    // 使用 base64 data URL 存储（Vercel 无持久化磁盘，不可存路径）
    const base64 = file.buffer.toString('base64')
    const dataUrl = `data:${file.mimetype};base64,${base64}`

    const configKey = qrType === 'wechat' ? 'payment_wechat_qr' : 'payment_alipay_qr'
    await prisma.setting.upsert({
      where: { key: configKey },
      update: { value: dataUrl },
      create: { key: configKey, value: dataUrl },
    })

    res.status(201).json({ qrUrl: dataUrl, qrType })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      console.error('[uploadQrCode]', err?.message || err)
      res.status(500).json({ error: '上传收款码失败' })
    }
  }
}

// GET /api/payments/config — 获取收款码配置（登录用户均可查看）
export async function getPaymentConfig(req: AuthRequest, res: Response) {
  try {
    const settings = await prisma.setting.findMany({
      where: { key: { startsWith: 'payment_' } },
    })
    const config: Record<string, string> = {}
    settings.forEach(s => { config[s.key] = s.value })
    res.json({ config })
  } catch (err) {
    res.status(500).json({ error: '获取收款配置失败' })
  }
}

// PUT /api/payments/config — 更新收款码配置（仅管理员）
export async function updatePaymentConfig(req: AuthRequest, res: Response) {
  try {
    const { wechatQrUrl, wechatName, alipayQrUrl, alipayName } = req.body
    const updates: Record<string, string> = {}
    if (wechatQrUrl !== undefined) { updates.payment_wechat_qr = wechatQrUrl }
    if (wechatName !== undefined) { updates.payment_wechat_name = wechatName }
    if (alipayQrUrl !== undefined) { updates.payment_alipay_qr = alipayQrUrl }
    if (alipayName !== undefined) { updates.payment_alipay_name = alipayName }

    for (const [key, value] of Object.entries(updates)) {
      await prisma.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      })
    }

    res.json({ message: '收款配置已更新' })
  } catch (err) {
    res.status(500).json({ error: '更新收款配置失败' })
  }
}

// ============ 支付单管理 ============

// POST /api/payments/create — 管理员创建支付单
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

// GET /api/payments — 管理员查看所有支付记录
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

// GET /api/payments/order/:orderId — 客户查看自己订单的支付记录
export async function getOrderPayments(req: AuthRequest, res: Response) {
  try {
    const orderId = req.params.orderId as string

    // 权限校验：非管理员只能查看自己订单的支付记录
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { clientId: true },
    })
    if (!order) {
      throw new AppError('订单不存在', 404)
    }
    if (!isAdminRole(req.userRole) && order.clientId !== req.userId) {
      throw new AppError('无权限查看', 403)
    }

    const payments = await prisma.payment.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
      include: {
        milestone: { select: { title: true } },
      },
    })

    res.json({ payments })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '获取支付记录失败' })
    }
  }
}

// POST /api/payments/:id/upload-proof — 客户上传付款截图凭证
export async function uploadPaymentProof(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string
    const file = (req as any).file

    if (!file) {
      throw new AppError('请选择付款截图')
    }

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: { order: { select: { clientId: true } } },
    })

    if (!payment) {
      throw new AppError('支付记录不存在', 404)
    }

    // 权限校验：非管理员只能为自己的订单上传凭证
    if (!isAdminRole(req.userRole) && payment.order.clientId !== req.userId) {
      throw new AppError('无权限操作', 403)
    }

    if (payment.status === 'completed') {
      throw new AppError('该支付单已完成，无需上传凭证')
    }

    // 使用 base64 data URL 存储（Vercel 无持久化磁盘）
    const base64 = file.buffer.toString('base64')
    const dataUrl = `data:${file.mimetype};base64,${base64}`

    const updated = await prisma.payment.update({
      where: { id },
      data: { paymentProof: dataUrl },
    })

    res.json({ payment: updated })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      console.error('[uploadPaymentProof]', err?.message || err)
      res.status(500).json({ error: '上传凭证失败' })
    }
  }
}

// POST /api/payments/:id/complete — 管理员确认收款
export async function completePayment(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    const payment = await prisma.payment.update({
      where: { id },
      data: { status: 'completed', paidAt: new Date() },
    })

    // 汇总订单已付金额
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
