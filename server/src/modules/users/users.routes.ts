import { Router } from 'express'
import { authMiddleware, superAdminOnly } from '../../middleware/auth'
import { getUsers, updateUserRole } from './users.controller'

const router = Router()

router.get('/', authMiddleware, superAdminOnly, getUsers)
router.put('/:id/role', authMiddleware, superAdminOnly, updateUserRole)

export default router
