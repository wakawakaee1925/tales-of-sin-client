import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Star, Users, Clock, Play } from 'lucide-react'
import { market } from '../lib/api'
import type { MarketDetail, Review, ReviewsResult } from '../lib/api'
import { useAuthStore } from '../store/authStore'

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


function StarRow({ rating, interactive, onSelect }: {
  rating: number
  interactive?: boolean
  onSelect?: (r: number) => void
}) {
  const [hover, setHover] = useState(0)
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          disabled={!interactive}
          onClick={() => onSelect?.(n)}
          onMouseEnter={() => interactive && setHover(n)}
          onMouseLeave={() => interactive && setHover(0)}
          className={interactive ? 'cursor-pointer' : 'cursor-default'}
        >
          <Star
            size={16}
            className={
              n <= (hover || rating)
                ? 'text-yellow-400 fill-yellow-400'
                : 'text-neutral-600'
            }
          />
        </button>
      ))}
    </div>
  )
}

export default function MarketDetailPage() {
  const { id }   = useParams<{ id: string }>()
  const navigate = useNavigate()
  const userId   = useAuthStore(s => s.userId)

  const [detail,       setDetail]       = useState<MarketDetail | null>(null)
  const [detailLoading,setDetailLoading]= useState(true)
  const [detailError,  setDetailError]  = useState('')

  const [reviewsData,  setReviewsData]  = useState<ReviewsResult | null>(null)
  const [reviewPage,   setReviewPage]   = useState(1)

  const [acquiring,    setAcquiring]    = useState(false)
  const [acquireError, setAcquireError] = useState('')
  const [isPurchased,  setIsPurchased]  = useState(false)

  const [myRating,     setMyRating]     = useState(0)
  const [myContent,    setMyContent]    = useState('')
  const [submitting,   setSubmitting]   = useState(false)
  const [reviewError,  setReviewError]  = useState('')
  const [reviewDone,   setReviewDone]   = useState(false)

  useEffect(() => {
    if (!id) return
    setDetailLoading(true)
    market.detail(id)
      .then(d => { setDetail(d); setIsPurchased(d.isPurchased ?? false) })
      .catch(e => setDetailError((e as Error).message))
      .finally(() => setDetailLoading(false))
  }, [id])

  useEffect(() => {
    if (!id) return
    market.getReviews(id, reviewPage)
      .then(setReviewsData)
      .catch(() => {})
  }, [id, reviewPage])

  async function handleAcquire() {
    if (!id) return
    setAcquireError('')
    setAcquiring(true)
    try {
      await market.acquire(id)
      setIsPurchased(true)
    } catch (e) {
      setAcquireError((e as Error).message)
    } finally {
      setAcquiring(false)
    }
  }

  async function handleReviewSubmit() {
    if (!id || myRating === 0) return
    setReviewError('')
    setSubmitting(true)
    try {
      await market.addReview(id, myRating, myContent)
      setReviewDone(true)
      const updated = await market.getReviews(id, 1)
      setReviewsData(updated)
      setReviewPage(1)
    } catch (e) {
      setReviewError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (detailLoading) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center text-sm text-neutral-500">
        불러오는 중...
      </div>
    )
  }

  if (detailError || !detail) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex flex-col items-center justify-center gap-4">
        <p className="text-sm text-red-400">{detailError || '시나리오를 찾을 수 없습니다.'}</p>
        <button
          onClick={() => navigate('/market')}
          className="text-sm text-neutral-400 hover:text-neutral-100 transition-colors"
        >
          마켓으로 돌아가기
        </button>
      </div>
    )
  }

  const totalReviewPages = reviewsData ? Math.ceil(reviewsData.totalCount / 10) : 1
  const dist = reviewsData?.distribution ?? {}

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-neutral-100">

      {/* Header */}
      <header className="border-b border-neutral-800 bg-[#1a1a1a] px-6 py-4 flex items-center gap-3">
        <button
          onClick={() => navigate('/market')}
          className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-200 transition-colors"
        >
          <ArrowLeft size={14} /> 마켓으로
        </button>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex gap-8">

          {/* ── Left ── */}
          <div className="flex-1 min-w-0">

            {/* Thumbnail */}
            {detail.thumbnail ? (
              <img
                src={detail.thumbnail}
                alt={detail.title}
                className="w-full h-56 object-cover rounded-xl mb-6 border border-neutral-800"
                onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
              />
            ) : (
              <div className={`w-full h-56 rounded-xl mb-6 flex items-center justify-center border border-neutral-800 ${GENRE_BG[detail.genre] ?? 'bg-neutral-800'}`}>
                <span className="text-neutral-400">{GENRE_LABEL[detail.genre] ?? detail.genre}</span>
              </div>
            )}

            {/* Title */}
            <h1 className="text-2xl font-bold text-neutral-100 mb-3">{detail.title || '제목 없음'}</h1>

            {/* Meta */}
            <div className="flex items-center gap-4 text-xs text-neutral-500 mb-6">
              <span>{detail.author_nickname}</span>
              <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400">
                {GENRE_LABEL[detail.genre] ?? detail.genre}
              </span>
              <span className="flex items-center gap-1"><Play size={11} /> {detail.play_count}회 플레이</span>
              {detail.avg_rating !== null && (
                <span className="flex items-center gap-1 text-yellow-400">
                  <Star size={11} className="fill-yellow-400" />
                  {detail.avg_rating.toFixed(1)} ({detail.review_count})
                </span>
              )}
            </div>

            {/* Synopsis */}
            {(detail.description) && (
              <div className="mb-6 p-4 bg-[#1a1a1a] border border-neutral-800 rounded-xl">
                <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">소개</h3>
                <p className="text-sm text-neutral-300 leading-relaxed">{detail.description}</p>
              </div>
            )}

            {/* Characters */}
            {detail.characters.length > 0 && (
              <div className="mb-8">
                <h3 className="text-sm font-semibold text-neutral-300 mb-3 flex items-center gap-2">
                  <Users size={14} /> 등장 캐릭터
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {detail.characters.map(c => (
                    <div key={c.id} className="bg-[#1a1a1a] border border-neutral-800 rounded-lg p-3">
                      <div className="mb-1.5">
                        <span className="text-sm font-medium text-neutral-100">{c.name}</span>
                      </div>
                      {c.publicInfo ? (
                        <p className="text-xs text-neutral-500 line-clamp-2 leading-relaxed">{c.publicInfo}</p>
                      ) : (
                        <p className="text-xs text-neutral-600 italic">공개 정보 없음</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Reviews ── */}
            <div>
              <h3 className="text-sm font-semibold text-neutral-300 mb-4">리뷰</h3>

              {/* Stats */}
              {reviewsData && reviewsData.totalCount > 0 && (
                <div className="bg-[#1a1a1a] border border-neutral-800 rounded-xl p-5 mb-5 flex gap-8">
                  {/* Avg */}
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-4xl font-bold text-neutral-100">{reviewsData.avgRating.toFixed(1)}</span>
                    <StarRow rating={Math.round(reviewsData.avgRating)} />
                    <span className="text-xs text-neutral-500 mt-1">{reviewsData.totalCount}개 리뷰</span>
                  </div>
                  {/* Distribution */}
                  <div className="flex-1 flex flex-col gap-1.5 justify-center">
                    {[5, 4, 3, 2, 1].map(n => {
                      const cnt   = dist[String(n)] ?? 0
                      const total = reviewsData.totalCount
                      const pct   = total > 0 ? Math.round((cnt / total) * 100) : 0
                      return (
                        <div key={n} className="flex items-center gap-2 text-xs">
                          <span className="text-neutral-500 w-3">{n}</span>
                          <Star size={10} className="text-yellow-400 fill-yellow-400 shrink-0" />
                          <div className="flex-1 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-yellow-400 rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-neutral-600 w-6 text-right">{cnt}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Review list */}
              {reviewsData && reviewsData.reviews.length > 0 ? (
                <div className="space-y-3 mb-4">
                  {reviewsData.reviews.map((r: Review) => (
                    <div key={r.id} className="bg-[#1a1a1a] border border-neutral-800 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-neutral-200">{r.nickname}</span>
                          <span className={r.user_id === userId ? 'text-[10px] text-neutral-600' : 'hidden'}>나</span>
                        </div>
                        <span className="text-xs text-neutral-600">
                          {new Date(r.created_at).toLocaleDateString('ko-KR')}
                        </span>
                      </div>
                      <StarRow rating={r.rating} />
                      {r.content && <p className="text-xs text-neutral-400 mt-2 leading-relaxed">{r.content}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-neutral-600 mb-4">아직 리뷰가 없습니다.</p>
              )}

              {/* Review pagination */}
              {totalReviewPages > 1 && (
                <div className="flex items-center gap-3 mb-6">
                  <button
                    onClick={() => setReviewPage(p => Math.max(1, p - 1))}
                    disabled={reviewPage === 1}
                    className="px-3 py-1 text-xs border border-neutral-700 rounded text-neutral-400 hover:border-neutral-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    이전
                  </button>
                  <span className="text-xs text-neutral-500">{reviewPage} / {totalReviewPages}</span>
                  <button
                    onClick={() => setReviewPage(p => Math.min(totalReviewPages, p + 1))}
                    disabled={reviewPage === totalReviewPages}
                    className="px-3 py-1 text-xs border border-neutral-700 rounded text-neutral-400 hover:border-neutral-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    다음
                  </button>
                </div>
              )}

              {/* Review form */}
              {isPurchased && (
                <div className="bg-[#1a1a1a] border border-neutral-800 rounded-xl p-5">
                  <h4 className="text-sm font-semibold text-neutral-300 mb-4">리뷰 작성</h4>
                  {reviewDone ? (
                    <p className="text-sm text-green-400">리뷰가 등록되었습니다.</p>
                  ) : (
                    <>
                      {reviewError && (
                        <p className="mb-3 text-xs text-red-400 bg-red-950/30 border border-red-900 rounded px-3 py-2">
                          {reviewError}
                        </p>
                      )}
                      <div className="mb-3">
                        <label className="block text-xs text-neutral-500 mb-1.5">별점</label>
                        <StarRow rating={myRating} interactive onSelect={setMyRating} />
                      </div>
                      <div className="mb-4">
                        <label className="block text-xs text-neutral-500 mb-1.5">내용</label>
                        <textarea
                          value={myContent}
                          onChange={e => setMyContent(e.target.value)}
                          maxLength={500}
                          placeholder="이 시나리오에 대한 리뷰를 작성해주세요"
                          className="w-full bg-[#0f0f0f] border border-neutral-700 rounded-md px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors resize-none h-20"
                        />
                      </div>
                      <button
                        onClick={handleReviewSubmit}
                        disabled={submitting || myRating === 0}
                        className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-md transition-colors"
                      >
                        {submitting ? '등록 중...' : '리뷰 등록'}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ── Right panel ── */}
          <div className="w-72 shrink-0">
            <div className="sticky top-6 bg-[#1a1a1a] border border-neutral-800 rounded-xl p-5">

              {/* Price */}
              <div className="mb-5">
                {detail.price === 0 ? (
                  <span className="text-2xl font-bold text-green-400">무료</span>
                ) : (
                  <span className="text-2xl font-bold text-neutral-100">
                    {detail.price.toLocaleString()}원
                  </span>
                )}
              </div>

              {/* Action */}
              {acquireError && (
                <p className="mb-3 text-xs text-red-400 bg-red-950/30 border border-red-900 rounded px-3 py-2">
                  {acquireError}
                </p>
              )}

              {detail.price === 0 ? (
                isPurchased ? (
                  <div className="space-y-2">
                    <div className="w-full py-2.5 text-sm text-center text-green-400 bg-green-950/20 border border-green-800 rounded-md">
                      이미 보유중
                    </div>
                    <button
                      onClick={() => navigate('/lobby')}
                      className="w-full py-2.5 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
                    >
                      방 만들기
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleAcquire}
                    disabled={acquiring}
                    className="w-full py-2.5 text-sm bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-md transition-colors"
                  >
                    {acquiring ? '처리 중...' : '무료로 받기'}
                  </button>
                )
              ) : (
                <button
                  disabled
                  className="w-full py-2.5 text-sm bg-neutral-700 opacity-50 cursor-not-allowed text-white rounded-md"
                >
                  결제하기 (준비 중)
                </button>
              )}

              {/* Extra info */}
              <div className="mt-5 space-y-2 text-xs text-neutral-500 border-t border-neutral-800 pt-4">
                <div className="flex items-center gap-2">
                  <Clock size={12} />
                  {new Date(detail.created_at).toLocaleDateString('ko-KR')} 등록
                </div>
                <div className="flex items-center gap-2">
                  <Play size={12} />
                  {detail.play_count}회 플레이됨
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
