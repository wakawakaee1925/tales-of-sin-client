import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { MarketScenario } from '../lib/api'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'

const GENRE_LABEL: Record<string, string> = {
  mystery:   '미스터리',
  thriller:  '스릴러',
  horror:    '공포',
  comedy:    '코미디',
  historical:'역사',
}

export default function HomePage() {
  const navigate = useNavigate()
  const [scenarios, setScenarios] = useState<MarketScenario[]>([])

  useEffect(() => {
    fetch(`${BASE_URL}/api/market?page=1`)
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json?.data?.scenarios) setScenarios(json.data.scenarios.slice(0, 4))
      })
      .catch(() => {})
  }, [])

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-neutral-100 flex flex-col">

      {/* Header */}
      <header className="border-b border-neutral-800 bg-[#1a1a1a] px-6 py-4 flex items-center justify-between">
        <h1 className="text-base font-bold text-red-500">Tales of Sin</h1>
        <button
          onClick={() => navigate('/auth')}
          className="px-4 py-1.5 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
        >
          로그인
        </button>
      </header>

      {/* Hero */}
      <section className="flex flex-col items-center justify-center text-center px-6 py-24 bg-gradient-to-b from-[#1a0a0a] to-[#0f0f0f]">
        <h2 className="text-4xl font-bold text-neutral-100 mb-4 leading-tight">
          당신이 범인을 찾아라
        </h2>
        <p className="text-base text-neutral-400 mb-10">
          친구들과 함께하는 온라인 추리 게임
        </p>
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/auth')}
            className="px-6 py-3 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white rounded-xl transition-colors shadow-lg"
          >
            지금 시작하기
          </button>
          <button
            onClick={() => navigate('/auth')}
            className="px-6 py-3 text-sm font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-xl transition-colors border border-neutral-700"
          >
            시나리오 둘러보기
          </button>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-4xl mx-auto w-full px-6 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            { icon: '🎭', title: '다양한 시나리오', desc: '유저가 직접 만든 추리 시나리오' },
            { icon: '🔍', title: '실시간 추리',     desc: '친구들과 함께 증거 수집과 토론' },
            { icon: '🏆', title: '범인을 잡아라',   desc: '투표로 범인을 지목하고 승패 결정' },
          ].map(f => (
            <div key={f.title} className="bg-[#1a1a1a] border border-neutral-800 rounded-xl p-6 text-center">
              <div className="text-3xl mb-3">{f.icon}</div>
              <h3 className="text-sm font-semibold text-neutral-100 mb-2">{f.title}</h3>
              <p className="text-xs text-neutral-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Latest scenarios */}
      <section className="max-w-4xl mx-auto w-full px-6 pb-16">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-semibold text-neutral-300">최신 시나리오</h2>
          <button
            onClick={() => navigate('/auth')}
            className="text-xs text-red-400 hover:text-red-300 transition-colors"
          >
            더 보기 →
          </button>
        </div>

        {scenarios.length === 0 ? (
          <div className="text-center py-10 text-sm text-neutral-600">
            시나리오를 불러오는 중...
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {scenarios.map(s => (
              <div
                key={s.id}
                onClick={() => navigate('/auth')}
                className="bg-[#1a1a1a] border border-neutral-800 rounded-xl p-4 cursor-pointer hover:border-neutral-600 transition-colors"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <p className="text-sm font-medium text-neutral-100 truncate">{s.title || '제목 없음'}</p>
                  <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-neutral-800 text-neutral-400 border border-neutral-700">
                    {GENRE_LABEL[s.genre] ?? s.genre}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-neutral-500">{s.author_nickname}</span>
                  {s.avg_rating !== null && (
                    <span className="text-xs text-yellow-400">★ {s.avg_rating.toFixed(1)}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-neutral-800 py-6 text-center text-xs text-neutral-600">
        Tales of Sin © 2025
      </footer>
    </div>
  )
}
