import { PrismaClient } from '@prisma/client'

// 为 globalThis 添加类型声明，避免使用 any
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined
}

// 开发环境复用全局实例，避免热重载时创建多个连接
const prisma = globalThis.__prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prisma = prisma
}

export default prisma
