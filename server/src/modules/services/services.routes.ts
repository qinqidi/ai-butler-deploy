import { Router } from 'express'
import { getServices, getServiceBySlug, createService, updateService, deleteService } from './services.controller'
import { authMiddleware, adminOnly } from '../../middleware/auth'

const router = Router()

router.get('/', getServices)
router.get('/:slug', getServiceBySlug)
router.post('/', authMiddleware, adminOnly, createService)
router.put('/:id', authMiddleware, adminOnly, updateService)
router.delete('/:id', authMiddleware, adminOnly, deleteService)

export default router
