import { create } from 'zustand'

interface AuthState {
  userId: string | null
  nickname: string | null
  token: string | null
  isLoggedIn: boolean
  login: (token: string, userId: string, nickname: string) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>(() => ({
  userId:    localStorage.getItem('auth_userId'),
  nickname:  localStorage.getItem('auth_nickname'),
  token:     localStorage.getItem('auth_token'),
  isLoggedIn: !!localStorage.getItem('auth_token'),

  login: (token, userId, nickname) => {
    localStorage.setItem('auth_token',    token)
    localStorage.setItem('auth_userId',   userId)
    localStorage.setItem('auth_nickname', nickname)
    useAuthStore.setState({ token, userId, nickname, isLoggedIn: true })
  },

  logout: () => {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_userId')
    localStorage.removeItem('auth_nickname')
    useAuthStore.setState({ token: null, userId: null, nickname: null, isLoggedIn: false })
  },
}))
