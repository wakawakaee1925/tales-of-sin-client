import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, PenSquare, BookOpen, Trash2 } from 'lucide-react'
import { scenarios } from '../lib/api'
import type { ScenarioSummary } from '../lib/api'
import { useAuthStore } from '../store/authStore'
import { disconnectSocket } from '../lib/socket'

const GENRE_LABEL: Record<string, string> = {
  mystery:   '미스터리',
  thriller:  '스릴러',
  horror:    '공포',
  comedy:    '코미디',
  historical:'역사',
}

export default function ProfilePage() {
  const navigate  = useNavigate()
  const nickname  = useAuthStore(s => s.nickname)
  const logout    = useAuthStore(s => s.logout)

  const [scenarioList,      setScenarioList]      = useState<ScenarioSummary[]>([])
  const [listLoading,       setListLoading]       = useState(true)
  const [showDeleteModal,   setShowDeleteModal]   = useState(false)
  const [deletingId,        setDeletingId]        = useState<string | null>(null)
  const [deleteConfirmId,   setDeleteConfirmId]   = useState<string | null>(null)

  const initials = (nickname ?? '?').slice(0, 2).toUpperCase()

  useEffect(() => {
    scenarios.myList()
      .then(setScenarioList)
      .catch(() => setScenarioList([]))
      .finally(() => setListLoading(false))
  }, [])

  async function handleDeleteScenario(id: string) {
    setDeletingId(id)
    try {
      await scenarios.delete(id)
      setScenarioList(prev => prev.filter(s => s.id !== id))
    } finally {
      setDeletingId(null)
      setDeleteConfirmId(null)
    }
  }

  function handleWithdraw() {
    disconnectSocket()
    logout()
    navigate('/', { replace: true })
    // TODO: 실제 회원 탈퇴 API 연결
  }

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-neutral-100">

      {/* Header */}
      <header className="border-b border-neutral-800 bg-[#1a1a1a] px-6 py-4 flex items-center gap-4">
        <button
          onClick={() => navigate('/lobby')}
          className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-200 transition-colors"
        >
          <ArrowLeft size={14} />
          뒤로
        </button>
        <h1 className="text-base font-semibold text-neutral-100">프로필</h1>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-10 space-y-10">

        {/* Section 1 — 내 정보 */}
        <section className="bg-[#1a1a1a] border border-neutral-800 rounded-xl p-6 flex items-center gap-5">
          <div className="w-16 h-16 rounded-full bg-red-600 flex items-center justify-center text-xl font-bold text-white shrink-0">
            {initials}
          </div>
          <div>
            <p className="text-lg font-semibold text-neutral-100">{nickname}</p>
          </div>
        </section>

        {/* Section 2 — 내 시나리오 라이브러리 */}
        <section>
          <h2 className="text-sm font-semibold text-neutral-300 mb-4">내 시나리오 라이브러리</h2>

          {listLoading ? (
            <div className="flex items-center justify-center py-10 text-sm text-neutral-500">
              불러오는 중...
            </div>
          ) : scenarioList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-4 border border-dashed border-neutral-800 rounded-xl text-center">
              <BookOpen size={28} className="text-neutral-600" />
              <p className="text-sm text-neutral-500">제작한 시나리오가 없습니다.</p>
              <button
                onClick={() => navigate('/editor')}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
              >
                <PenSquare size={14} />
                에디터로 이동
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {scenarioList.map(s => (
                <div
                  key={s.id}
                  className="bg-[#1a1a1a] border border-neutral-800 rounded-xl p-4 flex items-center justify-between gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-100 truncate">{s.title || '제목 없음'}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neutral-800 text-neutral-400 border border-neutral-700">
                        {GENRE_LABEL[s.genre] ?? s.genre}
                      </span>
                      <span className="text-xs text-neutral-600">
                        {new Date(s.created_at).toLocaleDateString('ko-KR')}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => navigate('/editor')}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-neutral-300 bg-neutral-800 hover:bg-neutral-700 rounded-md transition-colors"
                    >
                      <PenSquare size={12} />
                      에디터에서 편집
                    </button>
                    <button
                      onClick={() => setDeleteConfirmId(s.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-500 hover:text-red-400 border border-neutral-800 hover:border-red-900 rounded-md transition-colors"
                    >
                      <Trash2 size={12} />
                      삭제
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 3 — 계정 관리 */}
        <section>
          <h2 className="text-sm font-semibold text-neutral-300 mb-4">계정 관리</h2>
          <div className="bg-[#1a1a1a] border border-neutral-800 rounded-xl p-4">
            <button
              onClick={() => setShowDeleteModal(true)}
              className="flex items-center gap-2 text-sm text-red-500 hover:text-red-400 transition-colors"
            >
              <Trash2 size={14} />
              회원 탈퇴
            </button>
          </div>
        </section>

      </main>

      {/* Scenario Delete Confirm Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-[#1a1a1a] border border-neutral-700 rounded-xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-base font-semibold text-neutral-100 mb-2">시나리오 삭제</h3>
            <p className="text-sm text-neutral-400 mb-5">
              정말 삭제하시겠습니까?<br />
              마켓플레이스에서도 제거되며 복구할 수 없습니다.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-2 text-sm bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-md transition-colors"
              >
                취소
              </button>
              <button
                onClick={() => handleDeleteScenario(deleteConfirmId)}
                disabled={deletingId === deleteConfirmId}
                className="flex-1 py-2 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-md transition-colors"
              >
                {deletingId === deleteConfirmId ? '삭제 중...' : '삭제'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Withdraw Confirm Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-[#1a1a1a] border border-neutral-700 rounded-xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-base font-semibold text-neutral-100 mb-2">회원 탈퇴</h3>
            <p className="text-sm text-neutral-400 mb-5">
              정말 탈퇴하시겠습니까? 모든 데이터가 삭제됩니다.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2 text-sm bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-md transition-colors"
              >
                취소
              </button>
              <button
                onClick={handleWithdraw}
                className="flex-1 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
              >
                탈퇴
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
