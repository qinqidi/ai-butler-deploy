import { Router } from 'express'
import { authMiddleware, adminOnly } from '../../middleware/auth'
import {
  createOrder, getOrders, getOrderById, quoteOrder, confirmOrder,
  startOrder, deliverOrder, reviewOrder, closeOrder, cancelOrder, updateOrder,
  assignOrder,
} from './orders.controller'

const router = Router()

router.post('/', authMiddleware, createOrder)
router.get('/', authMiddleware, getOrders)
router.get('/:id', authMiddleware, getOrderById)
router.put('/:id', authMiddleware, adminOnly, updateOrder)
router.post('/:id/quote', authMiddleware, adminOnly, quoteOrder)
router.post('/:id/assign', authMiddleware, adminOnly, assignOrder)
router.post('/:id/confirm', authMiddleware, confirmOrder)
router.post('/:id/start', authMiddleware, adminOnly, startOrder)
router.post('/:id/deliver', authMiddleware, adminOnly, deliverOrder)
router.post('/:id/review', authMiddleware, reviewOrder)
router.post('/:id/close', authMiddleware, closeOrder)
router.post('/:id/cancel', authMiddleware, cancelOrder)

export default router
