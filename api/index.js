// Vercel serverless entry point
const dotenv = require('dotenv')
const path = require('path')
const fs = require('fs')
const express = require('express')

// Load environment variables
dotenv.config()

// Import compiled Express app (after build)
let app
try {
  app = require('../server/dist/app').default
} catch (e) {
  // Fallback for local dev or if dist not ready
  app = express()
  app.get('/api/health', (_req, res) => res.json({ status: 'fallback', error: String(e) }))
}

// In production (Vercel), serve static client files
const clientDist = path.resolve(__dirname, '..', 'client', 'dist')
if (fs.existsSync(clientDist)) {
  // Serve static assets
  app.use(express.static(clientDist))

  // SPA fallback - serve index.html for all non-API routes
  app.get(/^(?!\/api\/).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'))
  })
}

// Export the serverless handler
module.exports = app
