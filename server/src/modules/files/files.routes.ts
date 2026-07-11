import { Router } from 'express'
import { authMiddleware } from '../../middleware/auth'
import { uploadFile, downloadFile, getOrderFiles, deleteFile, upload } from './files.controller'

const router = Router()

router.post('/upload', authMiddleware, upload.single('file'), uploadFile)
router.get('/orders/:id/files', authMiddleware, getOrderFiles)
router.get('/:id', authMiddleware, downloadFile)
router.delete('/:id', authMiddleware, deleteFile)

export default router
