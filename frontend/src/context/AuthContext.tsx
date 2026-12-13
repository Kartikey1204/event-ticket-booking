import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { api } from '../api'
import type { User } from '../types'

type AuthResponse = { token: string; user: User }

type AuthContextValue = {
  user: User | null
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function loadSavedUser(): User | null {
  const saved = localStorage.getItem('user')
  return saved ? JSON.parse(saved) : null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(loadSavedUser)

  function saveSession({ token, user }: AuthResponse) {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    setUser(user)
  }

  async function login(email: string, password: string) {
    saveSession(await api<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } }))
  }

  async function register(name: string, email: string, password: string) {
    saveSession(await api<AuthResponse>('/auth/register', { method: 'POST', body: { name, email, password } }))
  }

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}