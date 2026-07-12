import { randomInt } from 'crypto'
import { sendVerificationCode as sendEmailCode } from '../../utils/email'

interface VerificationCode {
  code: string
  expiresAt: number
  failureCount: number
  lastSentAt: number
}

const verificationCodes: Record<string, VerificationCode> = {}
const emailSendTimestamps = new Map<string, number>()
const ipSendRecords = new Map<string, { count: number; lastReset: number }>()

const CODE_EXPIRE_MS = 5 * 60 * 1000
const EMAIL_RATE_LIMIT_MS = 60 * 1000
const IP_RATE_LIMIT_MAX = 10
const IP_RATE_LIMIT_MS = 60 * 60 * 1000
const MAX_FAILURES = 5

function generateCode(): string {
  return randomInt(100000, 999999).toString()
}

export interface SendCodeResult {
  success: boolean
  message?: string
}

export async function sendVerificationCode(target: string, type: 'phone' | 'email', ip?: string): Promise<SendCodeResult> {
  const key = `${type}:${target}`

  const now = Date.now()

  if (type === 'email') {
    const lastSent = emailSendTimestamps.get(target)
    if (lastSent && now - lastSent < EMAIL_RATE_LIMIT_MS) {
      return { success: false, message: '验证码发送过于频繁，请稍后再试' }
    }
  }

  if (ip) {
    const ipRecord = ipSendRecords.get(ip)
    if (ipRecord) {
      if (now - ipRecord.lastReset > IP_RATE_LIMIT_MS) {
        ipRecord.count = 1
        ipRecord.lastReset = now
      } else {
        if (ipRecord.count >= IP_RATE_LIMIT_MAX) {
          return { success: false, message: '发送次数过多，请稍后再试' }
        }
        ipRecord.count++
      }
    } else {
      ipSendRecords.set(ip, { count: 1, lastReset: now })
    }
  }

  const code = generateCode()
  const expiresAt = now + CODE_EXPIRE_MS

  verificationCodes[key] = {
    code,
    expiresAt,
    failureCount: 0,
    lastSentAt: now,
  }

  if (type === 'email') {
    emailSendTimestamps.set(target, now)
    try {
      await sendEmailCode(target, code)
    } catch (err: any) {
      console.error('[VERIFICATION] Failed to send email:', err)
      return { success: false, message: `邮件发送失败: ${err.message || '请检查邮箱配置'}` }
    }
  }

  console.log(`[${type.toUpperCase()}] Verification code sent to ${target}`)

  return { success: true }
}

export function verifyCode(target: string, type: 'phone' | 'email', code: string): boolean {
  const key = `${type}:${target}`
  const stored = verificationCodes[key]

  if (!stored) {
    return false
  }

  if (Date.now() > stored.expiresAt) {
    delete verificationCodes[key]
    return false
  }

  if (stored.failureCount >= MAX_FAILURES) {
    delete verificationCodes[key]
    return false
  }

  if (stored.code !== code) {
    stored.failureCount++
    if (stored.failureCount >= MAX_FAILURES) {
      delete verificationCodes[key]
    }
    return false
  }

  delete verificationCodes[key]
  return true
}

export function cleanupExpiredCodes(): void {
  const now = Date.now()
  for (const key of Object.keys(verificationCodes)) {
    if (now > verificationCodes[key].expiresAt) {
      delete verificationCodes[key]
    }
  }

  ipSendRecords.forEach((record, ip) => {
    if (now - record.lastReset > IP_RATE_LIMIT_MS) {
      ipSendRecords.delete(ip)
    }
  })
}

setInterval(cleanupExpiredCodes, 60000)