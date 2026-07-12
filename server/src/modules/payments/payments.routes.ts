import { Router } from 'express'
import { authMiddleware, adminOnly } from '../../middleware/auth'
import { upload } from '../files/files.controller'
import {
  uploadQrCode,
  getPaymentConfig,
  updatePaymentConfig,
  createPayment,
  getPayments,
  getOrderPayments,
  uploadPaymentProof,
  completePayment,
} from './payments.controller'

const router = Router()

// 收款码配置
router.post('/upload-qr', authMiddleware, adminOnly, upload.single('file'), uploadQrCode)
router.get('/config', authMiddleware, getPaymentConfig)
router.put('/config', authMiddleware, adminOnly, updatePaymentConfig)

// 支付单管理
router.post('/create', authMiddleware, adminOnly, createPayment)
router.get('/', authMiddleware, adminOnly, getPayments)
router.get('/order/:orderId', authMiddleware, getOrderPayments)
router.post('/:id/upload-proof', authMiddleware, upload.single('file'), uploadPaymentProof)
router.post('/:id/complete', authMiddleware, adminOnly, completePayment)

export default router
