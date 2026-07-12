import dotenv from 'dotenv'
dotenv.config()

import app from './app'
import os from 'os'

const PORT = parseInt(process.env.PORT || '3001', 10)

app.listen(PORT, '0.0.0.0', () => {
  const interfaces = os.networkInterfaces()
  let ipAddress = '127.0.0.1'
  for (const name of Object.keys(interfaces)) {
    const ifaces = interfaces[name]
    if (!ifaces) continue
    for (const iface of ifaces) {
      if (iface.family === 'IPv4' && !iface.internal) {
        ipAddress = iface.address
        break
      }
    }
  }
  console.log(`🚀 AI技术管家服务器已启动: http://localhost:${PORT}`)
  console.log(`🌐 局域网访问: http://${ipAddress}:${PORT}`)
  console.log(`📋 API前缀: ${process.env.API_PREFIX || '/api/v1'}`)
  console.log(`📂 环境: ${process.env.NODE_ENV || 'development'}`)
})
