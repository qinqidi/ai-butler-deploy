import express from 'express'
import cors from 'cors'
import path from 'path'
import { logger } from './middleware/logging'
import { errorHandler } from './middleware/errorHandler'

// Route imports
import authRoutes from './modules/auth/auth.routes'
import servicesRoutes from './modules/services/services.routes'
import ordersRoutes from './modules/orders/orders.routes'
import clientsRoutes from './modules/clients/clients.routes'
import filesRoutes from './modules/files/files.routes'
import messagesRoutes from './modules/messages/messages.routes'
import paymentsRoutes from './modules/payments/payments.routes'
import portfoliosRoutes from './modules/portfolios/portfolios.routes'
import dashboardRoutes from './modules/dashboard/dashboard.routes'
import usersRoutes from './modules/users/users.routes'

const app = express()

// Middleware
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:3001').split(',').map(o => o.trim())
const isPrivateNetworkOrigin = (origin: string): boolean => {
  return /^https?:\/\/192\.168\.\d+\.\d+(:\d+)?$/.test(origin) ||
         /^https?:\/\/10\.\d+\.\d+\.\d+(:\d+)?$/.test(origin) ||
         /^https?:\/\/172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+(:\d+)?$/.test(origin) ||
         /^https?:\/\/localhost(:\d+)?$/.test(origin)
}
const isAllowedSubdomain = (origin: string): boolean => {
  return /^https?:\/\/([a-zA-Z0-9-]+\.)?fenskysky\.me(:\d+)?$/.test(origin) ||
         /^https?:\/\/([a-zA-Z0-9-]+\.)?onrender\.com(:\d+)?$/.test(origin) ||
         /^https?:\/\/([a-zA-Z0-9-]+\.)?fly\.dev(:\d+)?$/.test(origin)
}
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || (origin && (isPrivateNetworkOrigin(origin) || isAllowedSubdomain(origin)))) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  credentials: true,
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(logger)

// Static files for uploads
app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || './uploads')))

// API Routes
const apiPrefix = process.env.API_PREFIX || '/api/v1'

app.use(`${apiPrefix}/auth`, authRoutes)
app.use(`${apiPrefix}/services`, servicesRoutes)
app.use(`${apiPrefix}/orders`, ordersRoutes)
app.use(`${apiPrefix}/clients`, clientsRoutes)
app.use(`${apiPrefix}/files`, filesRoutes)
app.use(`${apiPrefix}/messages`, messagesRoutes)
app.use(`${apiPrefix}/payments`, paymentsRoutes)
app.use(`${apiPrefix}/portfolios`, portfoliosRoutes)
app.use(`${apiPrefix}/dashboard`, dashboardRoutes)
app.use(`${apiPrefix}/users`, usersRoutes)

// Health check
app.get(`${apiPrefix}/health`, (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Error handler (must be last)
app.use(errorHandler)

export default app
