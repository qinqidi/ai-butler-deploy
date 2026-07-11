import { Router } from 'express'
import { authMiddleware } from '../../middleware/auth'
import { getMessages, sendMessage, markAsRead, getUnreadCount, getUnreadByOrder, markOrderMessagesAsRead } from './messages.controller'

const router = Router()

router.get('/unread-count', authMiddleware, getUnreadCount)
router.get('/unread-by-order', authMiddleware, getUnreadByOrder)
router.get('/orders/:id', authMiddleware, getMessages)
router.post('/orders/:id', authMiddleware, sendMessage)
router.put('/orders/:id/read-all', authMiddleware, markOrderMessagesAsRead)
router.put('/:id/read', authMiddleware, markAsRead)

export default router
