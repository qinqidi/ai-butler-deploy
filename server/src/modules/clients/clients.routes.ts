import { Router } from 'express'
import { authMiddleware, adminOnly } from '../../middleware/auth'
import { getClients, getClientById, updateClient } from './clients.controller'

const router = Router()

router.get('/', authMiddleware, adminOnly, getClients)
router.get('/:id', authMiddleware, adminOnly, getClientById)
router.put('/:id', authMiddleware, adminOnly, updateClient)

export default router
