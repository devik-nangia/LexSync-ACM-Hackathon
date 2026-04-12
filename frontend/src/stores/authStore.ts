import { create } from 'zustand'

interface User {
  id: string
  email: string
  full_name: string
  role: string
  avatar_url?: string
}

interface AuthState {
  user: User | null
  accessToken: string | null
  isAuthenticated: boolean
  isInitializing: boolean
  setUser: (user: User) => void
  setAccessToken: (token: string) => void
  login: (user: User, token: string) => void
  logout: () => void
  setInitializing: (val: boolean) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isInitializing: true,
  setUser: (user) => set({ user }),
  setAccessToken: (token) => set({ accessToken: token }),
  login: (user, token) => set({ user, accessToken: token, isAuthenticated: true }),
  logout: () => set({ user: null, accessToken: null, isAuthenticated: false }),
  setInitializing: (val) => set({ isInitializing: val }),
}))
