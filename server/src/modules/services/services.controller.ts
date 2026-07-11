import { Request, Response } from 'express'
import prisma from '../../utils/prisma'
import { AuthRequest } from '../../middleware/auth'
import { AppError } from '../../middleware/errorHandler'

// GET /api/services
export async function getServices(req: Request, res: Response) {
  try {
    const { category, tier, isActive } = req.query

    const where: any = {}
    if (category) where.category = category
    if (tier) where.tier = tier
    where.isActive = isActive === 'false' ? false : true

    const services = await prisma.service.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
    })

    res.json({ services })
  } catch (err) {
    res.status(500).json({ error: '获取服务列表失败' })
  }
}

// GET /api/services/:slug
export async function getServiceBySlug(req: Request, res: Response) {
  try {
    const slug = req.params.slug as string

    const service = await prisma.service.findUnique({
      where: { slug },
    })

    if (!service) {
      throw new AppError('服务不存在', 404)
    }

    res.json({ service })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '获取服务详情失败' })
    }
  }
}

// POST /api/services
export async function createService(req: AuthRequest, res: Response) {
  try {
    const { title, slug, category, tier, description, summary, icon, coverImage, priceMin, priceMax, priceUnit, deliveryMin, deliveryMax, features, faq, sortOrder } = req.body

    const service = await prisma.service.create({
      data: {
        title, slug, category, tier, description, summary, icon, coverImage,
        priceMin, priceMax, priceUnit: priceUnit || '元', deliveryMin, deliveryMax,
        features: features ? JSON.stringify(features) : null,
        faq: faq ? JSON.stringify(faq) : null,
        sortOrder: sortOrder || 0,
      },
    })

    res.status(201).json({ service })
  } catch (err) {
    console.error('Create service error:', err)
    res.status(500).json({ error: '创建服务失败' })
  }
}

// PUT /api/services/:id
export async function updateService(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string
    const { title, slug, category, tier, description, summary, icon, coverImage, priceMin, priceMax, priceUnit, deliveryMin, deliveryMax, features, faq, sortOrder, isActive } = req.body

    const service = await prisma.service.update({
      where: { id },
      data: {
        title,
        slug,
        category,
        tier,
        description,
        summary,
        icon,
        coverImage,
        priceMin,
        priceMax,
        priceUnit: priceUnit || '元',
        deliveryMin,
        deliveryMax,
        features: features ? (typeof features === 'string' ? features : JSON.stringify(features)) : undefined,
        faq: faq ? (typeof faq === 'string' ? faq : JSON.stringify(faq)) : undefined,
        sortOrder: sortOrder || 0,
        isActive,
      },
    })

    res.json({ service })
  } catch (err) {
    res.status(500).json({ error: '更新服务失败' })
  }
}

// DELETE /api/services/:id
export async function deleteService(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    // Soft delete - set isActive to false
    await prisma.service.update({
      where: { id },
      data: { isActive: false },
    })

    res.json({ message: '服务已删除' })
  } catch (err) {
    res.status(500).json({ error: '删除服务失败' })
  }
}
