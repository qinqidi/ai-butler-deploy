import { Router } from 'express'
import { authMiddleware, adminOnly } from '../../middleware/auth'
import {
  uploadQrCode,
  getPaymentConfig,
  updatePaymentConfig,
  createPayment,
  getPayments,
  getOrderPayments,
  uploadPaymentProof,
  completePayment,
  qrUpload,
  proofUpload,
} from './payments.controller'

const router = Router()

// 收款码配置 — 使用内存存储避免 Vercel 磁盘限制
router.post('/upload-qr', authMiddleware, adminOnly, qrUpload.single('file'), uploadQrCode)
router.get('/config', authMiddleware, getPaymentConfig)
router.put('/config', authMiddleware, adminOnly, updatePaymentConfig)

// 支付单管理
router.post('/create', authMiddleware, adminOnly, createPayment)
router.get('/', authMiddleware, adminOnly, getPayments)
router.get('/order/:orderId', authMiddleware, getOrderPayments)
// 付款凭证也使用内存存储（图片）
router.post('/:id/upload-proof', authMiddleware, proofUpload.single('file'), uploadPaymentProof)
router.post('/:id/complete', authMiddleware, adminOnly, completePayment)

export default router
