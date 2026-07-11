import { Response } from 'express'
import path from 'path'
import fs from 'fs'
import prisma from '../../utils/prisma'
import { AuthRequest } from '../../middleware/auth'
import { AppError } from '../../middleware/errorHandler'
import multer from 'multer'

const uploadDir = process.env.UPLOAD_DIR || './uploads'

// Ensure upload directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

const allowedMimeTypes = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
  'application/pdf',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain', 'text/markdown',
]

export const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
      const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2)}${path.extname(file.originalname)}`
      cb(null, uniqueName)
    },
  }),
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE || '52428800') },
  fileFilter: (_req, file, cb) => {
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('文件类型不允许'))
    }
  },
})

// POST /api/files/upload
export async function uploadFile(req: AuthRequest, res: Response) {
  try {
    const { orderId, type } = req.body
    const file = (req as any).file

    if (!file) {
      throw new AppError('未选择文件')
    }

    if (!orderId) {
      throw new AppError('订单ID为必填项')
    }

    const fileRecord = await prisma.file.create({
      data: {
        fileName: file.originalname,
        fileUrl: `/uploads/${file.filename}`,
        fileSize: file.size,
        mimeType: file.mimetype,
        type: type || 'attachment',
        uploadedBy: req.userId!,
        orderId,
      },
    })

    res.status(201).json({ file: fileRecord })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '上传文件失败' })
    }
  }
}

// GET /api/files/:id
export async function downloadFile(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    const fileRecord = await prisma.file.findUnique({
      where: { id },
      include: { order: { select: { clientId: true } } },
    })

    if (!fileRecord) {
      throw new AppError('文件不存在', 404)
    }

    // Permission check
    if (req.userRole !== 'admin' && fileRecord.order.clientId !== req.userId) {
      throw new AppError('无权限访问', 403)
    }

    const filePath = path.resolve(uploadDir, path.basename(fileRecord.fileUrl))
    if (!fs.existsSync(filePath)) {
      throw new AppError('文件不存在', 404)
    }

    res.download(filePath, fileRecord.fileName)
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '下载文件失败' })
    }
  }
}

// GET /api/orders/:id/files
export async function getOrderFiles(req: AuthRequest, res: Response) {
  try {
    const orderId = req.params.id as string

    const files = await prisma.file.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    })

    res.json({ files })
  } catch (err) {
    res.status(500).json({ error: '获取文件列表失败' })
  }
}

// DELETE /api/files/:id
export async function deleteFile(req: AuthRequest, res: Response) {
  try {
    const id = req.params.id as string

    const fileRecord = await prisma.file.findUnique({
      where: { id },
      include: { order: { select: { clientId: true } } },
    })

    if (!fileRecord) {
      throw new AppError('文件不存在', 404)
    }

    if (req.userRole !== 'admin' && fileRecord.order.clientId !== req.userId) {
      throw new AppError('无权限访问', 403)
    }

    // Delete physical file
    const filePath = path.resolve(uploadDir, path.basename(fileRecord.fileUrl))
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }

    await prisma.file.delete({ where: { id } })

    res.json({ message: '文件已删除' })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '删除文件失败' })
    }
  }
}
