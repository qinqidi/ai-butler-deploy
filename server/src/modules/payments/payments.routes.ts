import { Router } from 'express'
import { authMiddleware, adminOnly } from '../../middleware/auth'
import { createPayment, getPayments, completePayment } from './payments.controller'

const router = Router()

router.post('/create', authMiddleware, adminOnly, createPayment)
router.get('/', authMiddleware, adminOnly, getPayments)
router.post('/:id/complete', authMiddleware, adminOnly, completePayment)

export default router
