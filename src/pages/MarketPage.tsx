import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, PenSquare, Star, ChevronLeft, ChevronRight, Store } from 'lucide-react'
import { market } from '../lib/api'
import type { MarketScenario } from '../lib/api'
import { useAuthStore } from '../store/authStore'
import { disconnectSocket } from '../lib/socket'

const GENRE_OPTIONS = [
  { value: '',          label: '전체' },
  { value: 'mystery',   label: '미스터리' },
  { value: 'thriller',  label: '스릴러' },
  { value: 'horror',    label: '공포' },
  { value: 'comedy',    label: '코미디' },
  { value: 'historical',label: '역사' },
  { value: 'fantasy',   label: '판타지' },
]

const SORT_OPTIONS = [
  { value: 'latest',  label: '최신순' },
  { value: 'popular', label: '인기순' },
  { value: 'rating',  label: '평점순' },
]

const GENRE_BG: Record<string, string> = {
  mystery:    'bg-purple-900',
  thriller:   'bg-red-900',
  horror:     'bg-zinc-900',
  comedy:     'bg-yellow-900',
  historical: 'bg-amber-900',
  fantasy:    'bg-blue-900',
}

const GENRE_LABEL: Record<string, string> = {
  mystery:    '미스터리',
  thriller:   '스릴러',
  horror:     '공포',
  comedy:     '코미디',
  historical: '역사',
  fantasy:    '판타지',
}

export default function MarketPage() {
  const navigate = useNavigate()
  const nickname = useAuthStore(s => s.nickname)
  const logout   = useAuthStore(s => s.logout)

  const [genre,    setGenre]    = useState('')
  const [sort,     setSort]     = useState('latest')
  const [search,   setSearch]   = useState('')
  const [page,     setPage]     = useState(1)

  const [scenarios,   setScenarios]   = useState<MarketScenario[]>([])
  const [totalCount,  setTotalCount]  = useState(0)
  const [loading,     setLoading]     = useState(true)

  const PAGE_SIZE = 12
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  useEffect(() => {
    setLoading(true)
    market.list({ genre: genre || undefined, sort, page })
      .then(res => { setScenarios(res.scenarios); setTotalCount(res.totalCount) })
      .catch(() => { setScenarios([]); setTotalCount(0) })
      .finally(() => setLoading(false))
  }, [genre, sort, page])

  function handleLogout() {
    disconnectSocket()
    logout()
    navigate('/', { replace: true })
  }

  const filtered = search.trim()
    ? scenarios.filter(s => s.title.toLowerCase().includes(search.trim().toLowerCase()))
    : scenarios

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-neutral-100">

      {/* Header */}
      <header className="border-b border-neutral-800 bg-[#1a1a1a] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/lobby')}
            className="text-lg font-bold tracking-tight text-red-500 hover:text-red-400 transition-colors"
          >
            Tales of Sin
          </button>
          <span className="text-neutral-700">|</span>
          <span className="flex items-center gap-1.5 text-sm text-neutral-400">
            <Store size={14} />
            마켓플레이스
          </span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/profile')}
            className="text-sm text-neutral-400 hover:text-neutral-100 transition-colors"
          >
            {nickname}
          </button>
          <button
            onClick={() => navigate('/editor')}
            className="flex items-center gap-1.5 text-sm text-neutral-400 hover:text-neutral-100 border border-neutral-700 hover:border-neutral-500 px-3 py-1.5 rounded-md transition-colors"
          >
            <PenSquare size={14} />
            시나리오 제작
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-200 transition-colors"
          >
            <LogOut size={14} /> 로그아웃
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* Filter bar */}
        <div className="flex items-center gap-3 mb-6 flex-wrap">
          {/* Genre */}
          <div className="flex gap-1.5">
            {GENRE_OPTIONS.map(g => (
              <button
                key={g.value}
                onClick={() => { setGenre(g.value); setPage(1) }}
                className={[
                  'px-3 py-1.5 text-xs rounded-md border transition-colors',
                  genre === g.value
                    ? 'bg-red-600 border-red-600 text-white'
                    : 'border-neutral-700 text-neutral-400 hover:border-neutral-500 hover:text-neutral-200',
                ].join(' ')}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-neutral-700" />

          {/* Sort */}
          <select
            value={sort}
            onChange={e => { setSort(e.target.value); setPage(1) }}
            className="bg-[#1a1a1a] border border-neutral-700 rounded-md px-3 py-1.5 text-xs text-neutral-300 focus:outline-none focus:border-red-600 transition-colors"
          >
            {SORT_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          {/* Search */}
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="제목 검색..."
            className="ml-auto bg-[#1a1a1a] border border-neutral-700 rounded-md px-3 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors w-48"
          />
        </div>

        {/* Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-24 text-sm text-neutral-500">
            불러오는 중...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex items-center justify-center py-24 border border-dashed border-neutral-800 rounded-xl text-sm text-neutral-600">
            시나리오가 없습니다
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-4">
            {filtered.map(s => (
              <button
                key={s.id}
                onClick={() => navigate(`/market/${s.id}`)}
                className="bg-[#1a1a1a] border border-neutral-800 rounded-xl overflow-hidden hover:border-neutral-600 transition-colors text-left flex flex-col"
              >
                {/* Thumbnail */}
                {s.thumbnail ? (
                  <img
                    src={s.thumbnail}
                    alt={s.title}
                    className="w-full h-36 object-cover"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                  />
                ) : (
                  <div className={`w-full h-36 flex items-center justify-center ${GENRE_BG[s.genre] ?? 'bg-neutral-800'}`}>
                    <span className="text-xs text-neutral-400">{GENRE_LABEL[s.genre] ?? s.genre}</span>
                  </div>
                )}

                <div className="p-3 flex flex-col gap-1.5 flex-1">
                  <p className="text-sm font-medium text-neutral-100 line-clamp-2 leading-snug">
                    {s.title || '제목 없음'}
                  </p>
                  <p className="text-xs text-neutral-600">{s.author_nickname}</p>

                  <div className="flex items-center justify-between mt-auto pt-1.5">
                    {s.avg_rating !== null ? (
                      <span className="flex items-center gap-1 text-xs text-yellow-400">
                        <Star size={11} className="fill-yellow-400" />
                        {s.avg_rating.toFixed(1)}
                        <span className="text-neutral-600">({s.review_count})</span>
                      </span>
                    ) : (
                      <span className="text-xs text-neutral-600">리뷰 없음</span>
                    )}

                    {s.price === 0 ? (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-950/50 text-green-400 border border-green-800">
                        무료
                      </span>
                    ) : (
                      <span className="text-xs text-neutral-300">
                        {s.price.toLocaleString()}원
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-8">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="flex items-center gap-1 px-3 py-1.5 text-xs text-neutral-400 border border-neutral-700 rounded-md hover:border-neutral-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={14} /> 이전
            </button>
            <span className="text-xs text-neutral-500">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="flex items-center gap-1 px-3 py-1.5 text-xs text-neutral-400 border border-neutral-700 rounded-md hover:border-neutral-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              다음 <ChevronRight size={14} />
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
