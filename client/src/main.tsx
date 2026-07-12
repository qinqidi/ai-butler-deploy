import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { HelmetProvider } from 'react-helmet-async'
import App from './App'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
})

const antdTheme = {
  token: {
    colorPrimary: '#2563EB',
    colorSuccess: '#059669',
    colorWarning: '#D97706',
    colorError: '#DC2626',
    colorInfo: '#2563EB',
    borderRadius: 6,
    borderRadiusLG: 8,
    borderRadiusSM: 4,
    colorBgContainer: '#FFFFFF',
    colorBgLayout: '#F8FAFC',
    colorBgElevated: '#FFFFFF',
    colorBorder: '#E2E8F0',
    colorBorderSecondary: '#F1F5F9',
    colorText: '#334155',
    colorTextHeading: '#1E293B',
    colorTextSecondary: '#64748B',
    colorTextTertiary: '#94A3B8',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
    fontSize: 14,
    lineHeight: 1.6,
    boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.03)',
    boxShadowSecondary: '0 4px 12px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.04)',
  },
  components: {
    Button: {
      borderRadius: 6,
      controlHeight: 36,
      controlHeightLG: 44,
    },
    Card: {
      borderRadiusLG: 8,
      paddingLG: 24,
    },
    Table: {
      borderRadius: 8,
      headerBg: '#F8FAFC',
      headerColor: '#1E293B',
      rowHoverBg: '#F1F5F9',
    },
    Menu: {
      itemBorderRadius: 6,
      itemMarginInline: 8,
      itemPaddingInline: 16,
    },
    Tabs: {
      itemColor: '#64748B',
      itemSelectedColor: '#2563EB',
      inkBarColor: '#2563EB',
    },
    Tag: {
      borderRadiusSM: 9999,
    },
    Input: {
      controlHeight: 36,
    },
    Select: {
      controlHeight: 36,
    },
  },
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <HelmetProvider>
    <ConfigProvider locale={zhCN} theme={antdTheme}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter basename="/AI_guanjia">
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </ConfigProvider>
  </HelmetProvider>,
)

