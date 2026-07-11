import { Request, Response } from 'express'
import prisma from '../../utils/prisma'
import { AuthRequest } from '../../middleware/auth'
import { AppError } from '../../middleware/errorHandler'

// GET /api/portfolios
export async function getPortfolios(req: Request, res: Response) {
  try {
    const { category } = req.query

    const where: any = { isPublic: true }
    if (category) where.category = category

    const portfolios = await prisma.portfolio.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
    })

    res.json({ portfolios })
  } catch (err) {
    res.status(500).json({ error: '获取案例列表失败' })
  }
}

// GET /api/portfolios/:id
export async function getPortfolioById(req: Request, res: Response) {
  try {
    const id = req.params.id as string

    const portfolio = await prisma.portfolio.findUnique({ where: { id } })
    if (!portfolio) {
      throw new AppError('案例不存在', 404)
    }

    res.json({ portfolio })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '获取案例详情失败' })
    }
  }
}

// POST /api/portfolios
export async function createPortfolio(req: AuthRequest, res: Response) {
  try {
    const { title, description, category, coverImage, images, tags, clientName, sortOrder } = req.body

    const portfolio = await prisma.portfolio.create({
      data: {
        title,
        description,
        category,
        coverImage,
        images: images ? JSON.stringify(images) : null,
        tags: tags ? JSON.stringify(tags) : null,
        clientName,
        sortOrder: sortOrder || 0,
      },
    })

    res.status(201).json({ portfolio })
  } catch (err) {
    res.status(500).json({ error: '创建案例失败' })
  }
}

// PUT /api/portfolios/:id
export async function updatePortfolio(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string
    const { title, description, category, coverImage, images, tags, clientName, isPublic, sortOrder } = req.body

    const portfolio = await prisma.portfolio.update({
      where: { id },
      data: {
        title,
        description,
        category,
        coverImage,
        images: images ? (typeof images === 'string' ? images : JSON.stringify(images)) : undefined,
        tags: tags ? (typeof tags === 'string' ? tags : JSON.stringify(tags)) : undefined,
        clientName,
        isPublic,
        sortOrder: sortOrder || 0,
      },
    })

    res.json({ portfolio })
  } catch (err) {
    res.status(500).json({ error: '更新案例失败' })
  }
}

// DELETE /api/portfolios/:id
export async function deletePortfolio(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string
    await prisma.portfolio.delete({ where: { id } })
    res.json({ message: '案例已删除' })
  } catch (err) {
    res.status(500).json({ error: '删除案例失败' })
  }
}
