import { Response } from 'express'
import path from 'path'
import fs from 'fs'
import prisma from '../../utils/prisma'
import { AuthRequest, isAdminRole } from '../../middleware/auth'
import { AppError } from '../../middleware/errorHandler'
import multer from 'multer'

const uploadDir = process.env.UPLOAD_DIR || './uploads'
const isVercel = !!process.env.VERCEL

// Ensure upload directory exists (only in non-Vercel environments)
if (!isVercel) {
  try {
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true })
    }
  } catch (e) {
    console.warn('[files] Could not create upload directory:', e)
  }
}

const allowedMimeTypes = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
  'application/pdf',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain', 'text/markdown',
]

// Use memory storage on Vercel (no persistent disk), disk storage otherwise
const storage = isVercel
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadDir),
      filename: (_req, file, cb) => {
        // multer 默认以 Latin-1 解码 originalname，需转换为 UTF-8 以正确处理中文
        const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8')
        const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2)}${path.extname(originalName)}`
        cb(null, uniqueName)
      },
    })

export const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE || '52428800') },
  fileFilter: (_req, file, cb) => {
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('文件类型不允许'))
    }
  },
})

// Helper to get file URL from multer file object
function getFileUrl(file: Express.Multer.File): string {
  if (isVercel) {
    // On Vercel, store as base64 data URL
    const base64 = file.buffer.toString('base64')
    return `data:${file.mimetype};base64,${base64}`
  }
  // On traditional hosting, store file path
  return `/uploads/${file.filename}`
}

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

    // 权限校验：非管理员只能向自己的订单上传文件
    const order = await prisma.order.findUnique({ where: { id: orderId }, select: { clientId: true } })
    if (!order) {
      throw new AppError('订单不存在', 404)
    }
    if (!isAdminRole(req.userRole) && order.clientId !== req.userId) {
      throw new AppError('无权限向此订单上传文件', 403)
    }

    // 转换文件名为 UTF-8，解决中文乱码
    const fileName = Buffer.from(file.originalname, 'latin1').toString('utf8')

    const fileUrl = getFileUrl(file)

    const fileRecord = await prisma.file.create({
      data: {
        fileName,
        fileUrl,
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
      console.error('[uploadFile]', err?.message || err)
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
    if (!isAdminRole(req.userRole) && fileRecord.order.clientId !== req.userId) {
      throw new AppError('无权限访问', 403)
    }

    // On Vercel, files are stored as base64 data URLs
    if (isVercel || fileRecord.fileUrl.startsWith('data:')) {
      // Extract mime type and base64 data
      const match = fileRecord.fileUrl.match(/^data:([^;]+);base64,(.+)$/)
      if (match) {
        const mimeType = match[1]
        const base64Data = match[2]
        const buffer = Buffer.from(base64Data, 'base64')
        res.setHeader('Content-Type', mimeType)
        res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(fileRecord.fileName)}`)
        return res.send(buffer)
      }
    }

    // Traditional file system download
    const filePath = path.resolve(uploadDir, path.basename(fileRecord.fileUrl))
    if (!fs.existsSync(filePath)) {
      throw new AppError('文件不存在', 404)
    }

    res.download(filePath, fileRecord.fileName)
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      console.error('[downloadFile]', err?.message || err)
      res.status(500).json({ error: '下载文件失败' })
    }
  }
}

// GET /api/orders/:id/files
export async function getOrderFiles(req: AuthRequest, res: Response) {
  try {
    const orderId = req.params.id as string

    // 权限校验：非管理员只能查看自己订单的文件
    const order = await prisma.order.findUnique({ where: { id: orderId }, select: { clientId: true } })
    if (!order) {
      throw new AppError('订单不存在', 404)
    }
    if (!isAdminRole(req.userRole) && order.clientId !== req.userId) {
      throw new AppError('无权限访问', 403)
    }

    const files = await prisma.file.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    })

    res.json({ files })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      res.status(500).json({ error: '获取文件列表失败' })
    }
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

    if (!isAdminRole(req.userRole) && fileRecord.order.clientId !== req.userId) {
      throw new AppError('无权限访问', 403)
    }

    // Delete physical file only in non-Vercel environments
    if (!isVercel && !fileRecord.fileUrl.startsWith('data:')) {
      const filePath = path.resolve(uploadDir, path.basename(fileRecord.fileUrl))
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
      }
    }

    await prisma.file.delete({ where: { id } })

    res.json({ message: '文件已删除' })
  } catch (err: any) {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message })
    } else {
      console.error('[deleteFile]', err?.message || err)
      res.status(500).json({ error: '删除文件失败' })
    }
  }
}
