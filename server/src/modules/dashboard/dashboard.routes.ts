import { Router } from 'express'
import { authMiddleware, adminOnly } from '../../middleware/auth'
import { getStats, getOrdersByStatus, getTopServices, getRevenue } from './dashboard.controller'

const router = Router()

router.get('/stats', authMiddleware, adminOnly, getStats)
router.get('/orders-by-status', authMiddleware, adminOnly, getOrdersByStatus)
router.get('/top-services', authMiddleware, adminOnly, getTopServices)
router.get('/revenue', authMiddleware, adminOnly, getRevenue)

export default router
