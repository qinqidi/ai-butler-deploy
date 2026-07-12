import { z } from 'zod'
import { AppError } from '../middleware/errorHandler'

/* ========== 认证相关 Schema ========== */

export const registerSchema = z.object({
  username: z.string().min(3, '用户名至少3个字符').max(30, '用户名最多30个字符'),
  password: z.string().min(6, '密码至少6个字符').max(100, '密码最多100个字符'),
  realName: z.string().min(1, '真实姓名为必填项').max(50),
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确').optional().or(z.literal('')),
  email: z.string().email('邮箱格式不正确').optional().or(z.literal('')),
  wechatId: z.string().max(50).optional(),
  company: z.string().max(100).optional(),
})

export const loginSchema = z.object({
  username: z.string().min(1, '用户名为必填项'),
  password: z.string().min(1, '密码为必填项'),
})

export const sendCodeSchema = z.object({
  target: z.string().min(1, '请提供目标手机号或邮箱'),
  type: z.enum(['phone', 'email'], { errorMap: () => ({ message: '类型只能是 phone 或 email' }) }),
})

export const verifyCodeSchema = z.object({
  target: z.string().min(1, '请提供目标'),
  type: z.enum(['phone', 'email'], { errorMap: () => ({ message: '类型只能是 phone 或 email' }) }),
  code: z.string().length(6, '验证码为6位数字'),
})

export const updateProfileSchema = z.object({
  realName: z.string().min(1).max(50).optional(),
  phone: z.string().regex(/^1[3-9]\d{9}$/).optional().or(z.literal('')),
  email: z.string().email().optional().or(z.literal('')),
  wechatId: z.string().max(50).optional(),
  company: z.string().max(100).optional(),
})

/* ========== 订单相关 Schema ========== */

export const createOrderSchema = z.object({
  title: z.string().min(1, '订单标题为必填项').max(200, '标题最多200个字符'),
  description: z.string().max(5000, '描述最多5000个字符').optional(),
  serviceId: z.string().optional(),
  requirements: z.any().optional(),
  deadline: z.string().optional(),
  budgetRange: z.string().max(100).optional(),
  deadlineOption: z.enum(['today', 'tomorrow', '3days', '1week']).optional(),
})

/* ========== 用户管理相关 Schema ========== */

export const updateUserRoleSchema = z.object({
  role: z.enum(['client', 'admin', 'super_admin'], {
    errorMap: () => ({ message: '角色参数无效，仅支持 client / admin / super_admin' }),
  }),
})

/* ========== 验证辅助函数 ========== */

/**
 * 验证请求 body，失败时抛出 AppError(400)
 * 返回经过验证和转换的数据
 */
export function validateBody<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    const firstError = result.error.errors[0]
    throw new AppError(firstError?.message || '输入参数无效', 400)
  }
  return result.data
}
