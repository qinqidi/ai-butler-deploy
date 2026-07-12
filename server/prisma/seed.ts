import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123'

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: { role: 'super_admin' },
    create: {
      username: 'admin',
      passwordHash: await bcrypt.hash(adminPassword, 10),
      realName: '覃启迪',
      phone: '13800000000',
      role: 'super_admin',
    },
  })

  console.log('Admin created:', admin.username)

  // 创建示例服务
  const services = [
    {
      title: 'AI生成PPT/演示文稿',
      slug: 'ai-ppt',
      category: 'ai-task',
      tier: 'lead',
      description: '## 服务内容\n\n基于AI快速生成专业PPT，支持商务/科技/简约等多种风格。包含数据分析、图表制作、排版设计等全方位服务。\n\n## 服务流程\n\n1. 沟通需求，确认风格和页数\n2. AI生成初稿\n3. 人工精修调整\n4. 交付源文件',
      summary: '快速出稿，专业排版，支持商务/科技/简约等多种风格',
      icon: '📊',
      priceMin: 50,
      priceMax: 500,
      deliveryMin: 2,
      deliveryMax: 24,
      features: JSON.stringify(['AI智能排版', '多种模板风格', '含2次修改', '源文件交付']),
      sortOrder: 1,
    },
    {
      title: '标书/技术方案编写',
      slug: 'bid-document',
      category: 'ai-task',
      tier: 'lead',
      description: '## 服务内容\n\n政企项目标书、技术方案编写，熟悉政府采购规范，AI辅助+人工审核，确保格式合规、内容专业。\n\n## 服务优势\n\n- 熟悉各类投标规范\n- AI辅助提高编写效率\n- 多重审核确保质量',
      summary: '专业标书编写，熟悉政企采购规范，提高中标率',
      icon: '📝',
      priceMin: 500,
      priceMax: 5000,
      deliveryMin: 24,
      deliveryMax: 120,
      features: JSON.stringify(['熟悉投标规范', 'AI辅助+人工审核', '格式合规', '含排版打印']),
      sortOrder: 2,
    },
    {
      title: '3D可视化/数字孪生',
      slug: '3d-visualization',
      category: 'project',
      tier: 'profit',
      description: '## 服务内容\n\n3D场景建模、数据可视化大屏、数字孪生系统开发。已交付文昌基地、宜昌实训基地等标杆项目。\n\n## 技术栈\n\n- Three.js / Cesium\n- WebGL / WebGPU\n- 数据可视化引擎',
      summary: '5年+行业经验，已交付文昌基地、宜昌实训基地等标杆项目',
      icon: '🎨',
      priceMin: 50000,
      priceMax: 500000,
      deliveryMin: 336,
      deliveryMax: 1344,
      features: JSON.stringify(['5年行业经验', '全栈交付能力', '含运维培训', '标杆案例背书']),
      sortOrder: 3,
    },
    {
      title: 'Web/App系统开发',
      slug: 'web-development',
      category: 'project',
      tier: 'profit',
      description: '## 服务内容\n\n网站、管理后台、小程序等Web应用开发。AI赋能全栈开发，从需求到上线一站式交付。\n\n## 技术能力\n\n- React / Vue / Next.js\n- Node.js / Python / Go\n- PostgreSQL / MongoDB',
      summary: 'AI赋能全栈开发，从需求到上线一站式交付',
      icon: '💻',
      priceMin: 30000,
      priceMax: 300000,
      deliveryMin: 336,
      deliveryMax: 1344,
      features: JSON.stringify(['AI辅助开发', '前后端一体', '含部署上线', '3个月免费维护']),
      sortOrder: 4,
    },
    {
      title: '月度技术管家（基础版）',
      slug: 'tech-butler-basic',
      category: 'subscription',
      tier: 'retain',
      description: '## 服务内容\n\n每月8小时技术支持，适合有零星技术需求的个人或小微企业。随叫随到，省心省力。\n\n## 服务范围\n\n- 技术咨询与方案建议\n- 简单的文档/数据处理\n- 系统维护与故障排查',
      summary: '您的专属技术对接人，随叫随到，省心省力',
      icon: '🤝',
      priceMin: 3000,
      priceMax: 3000,
      priceUnit: '元/月',
      deliveryMin: 0,
      deliveryMax: 0,
      features: JSON.stringify(['每月8小时', '优先响应', '免费需求评估', '按月结算']),
      sortOrder: 5,
    },
    {
      title: '月度技术管家（标准版）',
      slug: 'tech-butler-standard',
      category: 'subscription',
      tier: 'retain',
      description: '## 服务内容\n\n每月20小时+专属对接人，适合有持续技术需求的中小企业。比雇全职IT省80%。\n\n## 服务范围\n\n- 包含基础版全部服务\n- 系统开发与维护\n- 定期系统巡检\n- 月度技术报告',
      summary: '适合有持续技术需求的中小企业，比雇全职IT省80%',
      icon: '⭐',
      priceMin: 6000,
      priceMax: 6000,
      priceUnit: '元/月',
      deliveryMin: 0,
      deliveryMax: 0,
      features: JSON.stringify(['每月20小时', '专属对接人', '月度技术报告', '系统巡检']),
      sortOrder: 6,
    },
  ]

  for (const service of services) {
    await prisma.service.upsert({
      where: { slug: service.slug },
      update: {},
      create: service,
    })
  }

  console.log('Seed data created successfully')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
