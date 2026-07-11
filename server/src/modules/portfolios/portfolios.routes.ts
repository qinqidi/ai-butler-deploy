import { Router } from 'express'
import { authMiddleware, adminOnly } from '../../middleware/auth'
import { getPortfolios, getPortfolioById, createPortfolio, updatePortfolio, deletePortfolio } from './portfolios.controller'

const router = Router()

router.get('/', getPortfolios)
router.get('/:id', getPortfolioById)
router.post('/', authMiddleware, adminOnly, createPortfolio)
router.put('/:id', authMiddleware, adminOnly, updatePortfolio)
router.delete('/:id', authMiddleware, adminOnly, deletePortfolio)

export default router
