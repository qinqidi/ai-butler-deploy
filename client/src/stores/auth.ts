import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface User {
  id: string
  username: string
  realName: string
  role: string
  phone?: string
  email?: string
  emailVerified?: boolean
  avatar?: string
  wechatId?: string
  company?: string
}

interface AuthState {
  token: string | null
  user: User | null
  setAuth: (token: string, user: User) => void
  updateUser: (user: Partial<User>) => void
  logout: () => void
  isAdmin: () => boolean
  isSuperAdmin: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      updateUser: (user) => set((state) => ({ user: state.user ? { ...state.user, ...user } : null })),
      logout: () => set({ token: null, user: null }),
      isAdmin: () => get().user?.role === 'admin' || get().user?.role === 'super_admin',
      isSuperAdmin: () => get().user?.role === 'super_admin',
    }),
    { name: 'auth-storage' }
  )
)
