import { Router } from 'express'
import { register, login, getMe, updateProfile, sendCode, resendCode, verifyCodeEndpoint } from './auth.controller'
import { authMiddleware } from '../../middleware/auth'

const router = Router()

router.post('/register', register)
router.post('/login', login)
router.get('/me', authMiddleware, getMe)
router.put('/profile', authMiddleware, updateProfile)
router.post('/send-code', sendCode)
router.post('/resend-code', resendCode)
router.post('/verify-code', verifyCodeEndpoint)

export default router
