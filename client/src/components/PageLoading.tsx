import { Spin } from 'antd'

export default function PageLoading() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Spin size="large" description="加载中..." />
    </div>
  )
}
