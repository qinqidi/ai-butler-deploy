import nodemailer from 'nodemailer'
import { Resend } from 'resend'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.qq.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

const MAIL_PROVIDER = process.env.MAIL_PROVIDER || 'resend'

function buildVerificationHtml(code: string): string {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #2563EB, #3B82F6); padding: 24px; border-radius: 8px; margin-bottom: 20px;">
        <h1 style="color: #FFFFFF; font-size: 20px; margin: 0;">AI技术管家</h1>
      </div>
      <div style="background: #FFFFFF; border-radius: 8px; padding: 24px; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
        <h2 style="color: #1E293B; font-size: 18px; margin: 0 0 16px;">验证码</h2>
        <div style="margin-bottom: 16px;">
          <p style="color: #64748B; margin: 8px 0;">您的验证码是：</p>
          <div style="background: #F8FAFC; padding: 20px; border-radius: 8px; text-align: center; margin-top: 12px;">
            <span style="font-size: 36px; font-weight: 700; color: #2563EB; letter-spacing: 8px;">${code}</span>
          </div>
          <p style="color: #94A3B8; font-size: 14px; margin: 12px 0;">此验证码 5 分钟内有效，请尽快使用。</p>
          <p style="color: #94A3B8; font-size: 14px; margin: 0;">如果不是您本人操作，请忽略此邮件。</p>
        </div>
      </div>
      <p style="text-align: center; color: #94A3B8; font-size: 12px; margin-top: 20px;">此邮件由系统自动发送，请勿回复</p>
    </div>
  `
}

export async function sendVerificationCode(to: string, code: string): Promise<void> {
  const subject = `【AI技术管家】验证码`
  const html = buildVerificationHtml(code)

  if (MAIL_PROVIDER === 'resend') {
    if (!resend) {
      console.log('[EMAIL] Skipping email (RESEND_API_KEY not configured)')
      return
    }

    try {
      await resend.emails.send({
        from: 'AI技术管家 <noreply@resend.dev>',
        to,
        subject,
        html,
      })
      console.log(`[EMAIL] Sent verification code via Resend to ${to}`)
    } catch (err) {
      console.error('[EMAIL] Failed to send verification code via Resend:', err)
    }
  } else {
    if (!process.env.SMTP_USER) {
      console.log('[EMAIL] Skipping email (SMTP not configured)')
      return
    }

    try {
      await transporter.sendMail({
        from: `"AI技术管家" <${process.env.SMTP_USER}>`,
        to,
        subject,
        html,
      })
      console.log(`[EMAIL] Sent verification code via SMTP to ${to}`)
    } catch (err) {
      console.error('[EMAIL] Failed to send verification code via SMTP:', err)
    }
  }
}

export async function sendOrderNotification(to: string, orderNo: string, status: string, title: string) {
  const statusLabels: Record<string, string> = {
    pending: '待处理',
    quoted: '已报价',
    confirmed: '已确认',
    in_progress: '进行中',
    review: '待验收',
    delivered: '已完成',
    closed: '已关闭',
    cancelled: '已取消',
  }

  const subject = `【AI技术管家】您的订单 ${orderNo} 状态更新`
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #2563EB, #3B82F6); padding: 24px; border-radius: 8px; margin-bottom: 20px;">
        <h1 style="color: #FFFFFF; font-size: 20px; margin: 0;">AI技术管家</h1>
      </div>
      <div style="background: #FFFFFF; border-radius: 8px; padding: 24px; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
        <h2 style="color: #1E293B; font-size: 18px; margin: 0 0 16px;">订单状态更新通知</h2>
        <div style="margin-bottom: 16px;">
          <p style="color: #64748B; margin: 8px 0;">订单号：<strong style="color: #2563EB;">${orderNo}</strong></p>
          <p style="color: #64748B; margin: 8px 0;">订单标题：${title}</p>
          <p style="color: #64748B; margin: 8px 0;">当前状态：<strong style="color: #059669;">${statusLabels[status] || status}</strong></p>
        </div>
        <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/order/track/${orderNo}" style="display: inline-block; background: #2563EB; color: #FFFFFF; padding: 10px 24px; border-radius: 6px; text-decoration: none; font-weight: 500;">查看订单详情</a>
      </div>
      <p style="text-align: center; color: #94A3B8; font-size: 12px; margin-top: 20px;">此邮件由系统自动发送，请勿回复</p>
    </div>
  `

  if (!process.env.SMTP_USER) {
    console.log(`[EMAIL] Skipping email (SMTP not configured): ${subject} to ${to}`)
    return
  }

  try {
    await transporter.sendMail({
      from: `"AI技术管家" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    })
    console.log(`[EMAIL] Sent order notification to ${to}`)
  } catch (err) {
    console.error('[EMAIL] Failed to send order notification:', err)
  }
}

export async function sendMessageNotification(to: string, orderNo: string, senderName: string, content: string) {
  const subject = `【AI技术管家】订单 ${orderNo} 有新消息`
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #2563EB, #3B82F6); padding: 24px; border-radius: 8px; margin-bottom: 20px;">
        <h1 style="color: #FFFFFF; font-size: 20px; margin: 0;">AI技术管家</h1>
      </div>
      <div style="background: #FFFFFF; border-radius: 8px; padding: 24px; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
        <h2 style="color: #1E293B; font-size: 18px; margin: 0 0 16px;">新消息通知</h2>
        <div style="margin-bottom: 16px;">
          <p style="color: #64748B; margin: 8px 0;">订单号：<strong style="color: #2563EB;">${orderNo}</strong></p>
          <p style="color: #64748B; margin: 8px 0;">发件人：${senderName}</p>
          <div style="background: #F8FAFC; padding: 12px; border-radius: 6px; margin-top: 12px;">
            <p style="color: #334155; margin: 0;">${content}</p>
          </div>
        </div>
        <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/order/track/${orderNo}" style="display: inline-block; background: #2563EB; color: #FFFFFF; padding: 10px 24px; border-radius: 6px; text-decoration: none; font-weight: 500;">查看消息详情</a>
      </div>
      <p style="text-align: center; color: #94A3B8; font-size: 12px; margin-top: 20px;">此邮件由系统自动发送，请勿回复</p>
    </div>
  `

  if (!process.env.SMTP_USER) {
    console.log(`[EMAIL] Skipping email (SMTP not configured): ${subject} to ${to}`)
    return
  }

  try {
    await transporter.sendMail({
      from: `"AI技术管家" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    })
    console.log(`[EMAIL] Sent message notification to ${to}`)
  } catch (err) {
    console.error('[EMAIL] Failed to send message notification:', err)
  }
}
