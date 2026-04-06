import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import type { SubmitHandler } from 'react-hook-form'
import { auth } from '../lib/api'
import { useAuthStore } from '../store/authStore'

type Tab = 'login' | 'register'

interface LoginFields   { email: string; password: string }
interface RegisterFields { nickname: string; email: string; password: string }

const inputCls =
  'w-full bg-[#0f0f0f] border border-neutral-700 rounded-md px-3 py-2 text-neutral-100 text-sm ' +
  'placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors'

export default function AuthPage() {
  const [tab,     setTab]     = useState<Tab>('login')
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const login    = useAuthStore(s => s.login)

  // ── Login form ──
  const loginForm = useForm<LoginFields>()
  const onLogin: SubmitHandler<LoginFields> = async ({ email, password }) => {
    setError(''); setLoading(true)
    try {
      const res = await auth.login(email, password)
      login(res.token, res.userId, res.nickname)
      navigate('/lobby', { replace: true })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  // ── Register form ──
  const regForm = useForm<RegisterFields>()
  const onRegister: SubmitHandler<RegisterFields> = async ({ nickname, email, password }) => {
    setError(''); setLoading(true)
    try {
      const res = await auth.register(nickname, email, password)
      login(res.token, res.userId, res.nickname)
      navigate('/lobby', { replace: true })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <h1 className="text-2xl font-bold text-neutral-100 text-center mb-8 tracking-tight">
          Tales of Sin
        </h1>

        {/* Card */}
        <div className="bg-[#1a1a1a] border border-neutral-800 rounded-xl overflow-hidden">

          {/* Tabs */}
          <div className="flex border-b border-neutral-800">
            {(['login', 'register'] as Tab[]).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => { setTab(t); setError('') }}
                className={[
                  'flex-1 py-3 text-sm transition-colors',
                  tab === t
                    ? 'text-red-400 border-b-2 border-red-600 bg-red-950/10'
                    : 'text-neutral-500 hover:text-neutral-300',
                ].join(' ')}
              >
                {t === 'login' ? '로그인' : '회원가입'}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* Error */}
            {error && (
              <p className="mb-4 text-xs text-red-400 bg-red-950/30 border border-red-900 rounded-md px-3 py-2">
                {error}
              </p>
            )}

            {/* Login */}
            {tab === 'login' && (
              <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1.5">이메일</label>
                  <input
                    type="email"
                    placeholder="email@example.com"
                    className={inputCls}
                    {...loginForm.register('email', { required: true })}
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1.5">비밀번호</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    className={inputCls}
                    {...loginForm.register('password', { required: true })}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-md transition-colors mt-2"
                >
                  {loading ? '로그인 중...' : '로그인'}
                </button>
              </form>
            )}

            {/* Register */}
            {tab === 'register' && (
              <form onSubmit={regForm.handleSubmit(onRegister)} className="space-y-4">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1.5">닉네임</label>
                  <input
                    placeholder="닉네임"
                    className={inputCls}
                    {...regForm.register('nickname', { required: true })}
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1.5">이메일</label>
                  <input
                    type="email"
                    placeholder="email@example.com"
                    className={inputCls}
                    {...regForm.register('email', { required: true })}
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1.5">비밀번호</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    className={inputCls}
                    {...regForm.register('password', { required: true, minLength: 6 })}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-md transition-colors mt-2"
                >
                  {loading ? '가입 중...' : '회원가입'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
