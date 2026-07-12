import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import ClientLayout from './layouts/ClientLayout'
import AdminLayout from './layouts/AdminLayout'
import ErrorBoundary from './components/ErrorBoundary'
import PageLoading from './components/PageLoading'
import RequireRole from './components/RequireRole'

// Client pages - lazy loaded
const Home = lazy(() => import('./pages/home'))
const Login = lazy(() => import('./pages/auth/Login'))
const Register = lazy(() => import('./pages/auth/Register'))
const Profile = lazy(() => import('./pages/auth/Profile'))
const Services = lazy(() => import('./pages/services'))
const ServiceDetail = lazy(() => import('./pages/services/Detail'))
const NewOrder = lazy(() => import('./pages/order/New'))
const TrackOrder = lazy(() => import('./pages/order/Track'))
const MyOrders = lazy(() => import('./pages/order/MyOrders'))
const Portfolio = lazy(() => import('./pages/portfolio'))
const PortfolioDetail = lazy(() => import('./pages/portfolio/Detail'))
const NotFound = lazy(() => import('./pages/NotFound'))

// Admin pages - lazy loaded
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const AdminOrders = lazy(() => import('./pages/admin/Orders'))
const AdminOrderDetail = lazy(() => import('./pages/admin/OrderDetail'))
const AdminClients = lazy(() => import('./pages/admin/Clients'))
const AdminServices = lazy(() => import('./pages/admin/Services'))
const AdminFinance = lazy(() => import('./pages/admin/Finance'))
const AdminPortfolio = lazy(() => import('./pages/admin/Portfolio'))
const AdminUsers = lazy(() => import('./pages/admin/Users'))

function LazyLoad({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageLoading />}>
      {children}
    </Suspense>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <Routes>
        {/* Client routes */}
        <Route element={<ClientLayout />}>
          <Route path="/" element={<LazyLoad><Home /></LazyLoad>} />
          <Route path="/services" element={<LazyLoad><Services /></LazyLoad>} />
          <Route path="/services/:slug" element={<LazyLoad><ServiceDetail /></LazyLoad>} />
          <Route path="/order/new/:serviceId" element={<LazyLoad><NewOrder /></LazyLoad>} />
          <Route path="/order/track/:orderNo" element={<LazyLoad><TrackOrder /></LazyLoad>} />
          <Route path="/my/orders" element={<LazyLoad><MyOrders /></LazyLoad>} />
          <Route path="/portfolio" element={<LazyLoad><Portfolio /></LazyLoad>} />
          <Route path="/portfolio/:id" element={<LazyLoad><PortfolioDetail /></LazyLoad>} />
          <Route path="/login" element={<LazyLoad><Login /></LazyLoad>} />
          <Route path="/register" element={<LazyLoad><Register /></LazyLoad>} />
          <Route path="/profile" element={<LazyLoad><Profile /></LazyLoad>} />
          <Route path="*" element={<LazyLoad><NotFound /></LazyLoad>} />
        </Route>

        {/* Admin routes - 受 RequireRole 守卫保护 */}
        <Route path="/admin" element={<RequireRole role="admin"><LazyLoad><AdminLayout /></LazyLoad></RequireRole>}>
          <Route index element={<LazyLoad><Dashboard /></LazyLoad>} />
          <Route path="orders" element={<LazyLoad><AdminOrders /></LazyLoad>} />
          <Route path="orders/:id" element={<LazyLoad><AdminOrderDetail /></LazyLoad>} />
          <Route path="clients" element={<LazyLoad><AdminClients /></LazyLoad>} />
          <Route path="services" element={<LazyLoad><AdminServices /></LazyLoad>} />
          <Route path="finance" element={<LazyLoad><AdminFinance /></LazyLoad>} />
          <Route path="portfolio" element={<LazyLoad><AdminPortfolio /></LazyLoad>} />
          <Route path="users" element={<RequireRole role="super_admin"><LazyLoad><AdminUsers /></LazyLoad></RequireRole>} />
        </Route>
      </Routes>
    </ErrorBoundary>
  )
}

