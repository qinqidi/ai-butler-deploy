import express from 'express'
import cors from 'cors'
import path from 'path'
import fs from 'fs'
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

// Middleware - Allow all origins for public API
app.use(cors({
  origin: true,
  credentials: true,
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(logger)

// Static files for uploads (only in non-Vercel environments where disk is persistent)
if (!process.env.VERCEL) {
  const uploadDir = path.resolve(process.env.UPLOAD_DIR || './uploads')
  if (fs.existsSync(uploadDir)) {
    app.use('/uploads', express.static(uploadDir))
  }
} else {
  // On Vercel, images are stored as base64 in DB, no static uploads needed
  app.use('/uploads', express.static(path.resolve('./uploads')))
}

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
