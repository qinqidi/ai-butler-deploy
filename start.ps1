# AI技术管家 - 一键启动脚本
# 用法: 右键 -> 使用 PowerShell 运行, 或在终端执行 .\start.ps1

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ROOT

function Write-Step($msg) { Write-Host "`n[1] $msg" -ForegroundColor Cyan }
function Write-Ok($msg)   { Write-Host "    [OK] $msg" -ForegroundColor Green }
function Write-Warn($msg) { Write-Host "    [!]  $msg" -ForegroundColor Yellow }
function Write-Err($msg)  { Write-Host "    [X]  $msg" -ForegroundColor Red }

# ========== 1. 检查 Node.js ==========
Write-Step "检查 Node.js"
try {
    $nodeVer = node -v
    Write-Ok "Node.js $nodeVer"
} catch {
    Write-Err "未检测到 Node.js，请先安装 Node.js >= 20: https://nodejs.org/"
    exit 1
}

# ========== 2. 检查 PostgreSQL ==========
Write-Step "检查 PostgreSQL"
$pgRunning = netstat -ano | Select-String ":5432.*LISTENING"
if ($pgRunning) {
    Write-Ok "PostgreSQL 正在运行 (端口 5432)"
} else {
    Write-Warn "PostgreSQL 未在端口 5432 检测到，尝试启动服务..."
    try {
        net start postgresql-x64-16 2>$null
        Start-Sleep -Seconds 2
        $pgRunning = netstat -ano | Select-String ":5432.*LISTENING"
        if ($pgRunning) { Write-Ok "PostgreSQL 已启动" }
        else { Write-Err "无法启动 PostgreSQL，请手动启动后重试"; exit 1 }
    } catch {
        Write-Err "无法启动 PostgreSQL，请手动启动后重试"
        exit 1
    }
}

# ========== 3. 检查 .env 配置 ==========
Write-Step "检查环境配置"
$envFile = "$ROOT\server\.env"
if (-not (Test-Path $envFile)) {
    Write-Warn "server\.env 不存在，从 .env.example 复制..."
    Copy-Item "$ROOT\server\.env.example" $envFile
    Write-Ok "已创建 server\.env，请按需修改配置"
} else {
    Write-Ok "server\.env 已存在"
}

# 检查 JWT_SECRET 是否为默认值
$envContent = Get-Content $envFile -Raw
if ($envContent -match 'JWT_SECRET="your-secret-key-here') {
    # 生成随机密钥
    $randomSecret = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | ForEach-Object { [char]$_ })
    $envContent = $envContent -replace 'JWT_SECRET="your-secret-key-here-change-in-production"', "JWT_SECRET=`"$randomSecret`""
    Set-Content $envFile $envContent
    Write-Ok "已自动生成随机 JWT_SECRET"
} else {
    Write-Ok "JWT_SECRET 已配置"
}

# ========== 4. 安装依赖 ==========
Write-Step "检查依赖"
if (-not (Test-Path "$ROOT\node_modules\concurrently")) {
    Write-Warn "安装项目依赖（首次启动需要一点时间）..."
    npm install 2>&1 | Out-Null
    Write-Ok "依赖安装完成"
} else {
    Write-Ok "依赖已安装"
}

# ========== 5. 数据库迁移 ==========
Write-Step "数据库迁移"
Push-Location "$ROOT\server"
npx prisma migrate deploy 2>&1 | Out-Null
Write-Ok "数据库迁移完成"
Pop-Location

# ========== 6. 数据库种子（幂等，安全重复执行） ==========
Write-Step "初始化数据"
Push-Location "$ROOT\server"
npx tsx prisma/seed.ts 2>&1 | Out-Null
Write-Ok "数据初始化完成 (admin / admin123)"
Pop-Location

# ========== 7. 启动服务 ==========
Write-Step "启动前后端服务"
Write-Host ""
Write-Host "    前端地址: http://localhost:5173" -ForegroundColor White
Write-Host "    后端地址: http://localhost:3001" -ForegroundColor White
Write-Host "    管理员:   admin / admin123" -ForegroundColor White
Write-Host ""
Write-Host "    按 Ctrl+C 停止所有服务" -ForegroundColor DarkGray
Write-Host ""

npm run dev
