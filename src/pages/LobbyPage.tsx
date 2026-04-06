import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, Plus, DoorOpen, RefreshCw, Users, X, Clock, BookOpen, PenSquare } from 'lucide-react'
import { rooms, scenarios } from '../lib/api'
import type { RoomInfo, ScenarioSummary } from '../lib/api'
import { useAuthStore } from '../store/authStore'
import { disconnectSocket } from '../lib/socket'

const inputCls =
  'w-full bg-[#0f0f0f] border border-neutral-700 rounded-md px-3 py-2 text-neutral-100 text-sm ' +
  'placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors'

const GENRE_LABEL: Record<string, string> = {
  mystery:   '미스터리',
  thriller:  '스릴러',
  horror:    '공포',
  comedy:    '코미디',
  historical:'역사',
}

// ── ScenarioSelectModal ───────────────────────────────────────

interface ScenarioSelectModalProps {
  onClose: () => void
  onSelect: (scenarioId: string) => void
  creating: boolean
}

function ScenarioSelectModal({ onClose, onSelect, creating }: ScenarioSelectModalProps) {
  const navigate = useNavigate()
  const [list,      setList]      = useState<ScenarioSummary[]>([])
  const [loading,   setLoading]   = useState(true)
  const [selected,  setSelected]  = useState<string | null>(null)

  useEffect(() => {
    scenarios.myList()
      .then(setList)
      .catch(() => setList([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-[#1a1a1a] border border-neutral-700 rounded-xl w-full max-w-lg shadow-2xl flex flex-col max-h-[80vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 shrink-0">
          <h3 className="text-base font-semibold text-neutral-100">시나리오 선택</h3>
          <button
            onClick={onClose}
            className="text-neutral-500 hover:text-neutral-200 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-sm text-neutral-500">
              불러오는 중...
            </div>
          ) : list.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
              <BookOpen size={32} className="text-neutral-600" />
              <div>
                <p className="text-sm text-neutral-400 mb-1">제작한 시나리오가 없습니다.</p>
                <p className="text-xs text-neutral-600">
                  시나리오 에디터에서 먼저 시나리오를 만들어주세요.
                </p>
              </div>
              <button
                onClick={() => navigate('/editor')}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
              >
                <PenSquare size={14} />
                에디터로 이동
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {list.map(s => (
                <button
                  key={s.id}
                  onClick={() => setSelected(s.id)}
                  className={[
                    'w-full text-left p-4 rounded-lg border transition-colors',
                    selected === s.id
                      ? 'border-red-600 bg-red-950/20'
                      : 'border-neutral-800 bg-[#0f0f0f] hover:border-neutral-600',
                  ].join(' ')}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-neutral-100 truncate">{s.title || '제목 없음'}</p>
                      {s.description && (
                        <p className="text-xs text-neutral-500 mt-0.5 line-clamp-2">{s.description}</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neutral-800 text-neutral-400 border border-neutral-700">
                        {GENRE_LABEL[s.genre] ?? s.genre}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-neutral-600">
                    <span className="flex items-center gap-1">
                      <Clock size={10} />
                      {new Date(s.created_at).toLocaleDateString('ko-KR')}
                    </span>
                    {s.price > 0 && <span>{s.price.toLocaleString()}원</span>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-neutral-800 shrink-0">
          <button
            onClick={onClose}
            className="flex-1 py-2 text-sm bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-md transition-colors"
          >
            취소
          </button>
          <button
            onClick={() => selected && onSelect(selected)}
            disabled={!selected || creating}
            className="flex-1 py-2 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-md transition-colors"
          >
            {creating ? '생성 중...' : '방 생성'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── LobbyPage ─────────────────────────────────────────────────

export default function LobbyPage() {
  const navigate  = useNavigate()
  const nickname  = useAuthStore(s => s.nickname)
  const logout    = useAuthStore(s => s.logout)

  const [joinCode,      setJoinCode]      = useState('')
  const [createLoading, setCreateLoading] = useState(false)
  const [joinLoading,   setJoinLoading]   = useState(false)
  const [createError,   setCreateError]   = useState('')
  const [joinError,     setJoinError]     = useState('')

  const [showScenarioModal, setShowScenarioModal] = useState(false)

  const [roomList,    setRoomList]    = useState<RoomInfo[]>([])
  const [listLoading, setListLoading] = useState(false)

  const fetchList = useCallback(async () => {
    setListLoading(true)
    try {
      const list = await rooms.list()
      setRoomList(list)
    } catch {
      // 목록 갱신 실패는 조용히 무시
    } finally {
      setListLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchList()
    const timer = setInterval(fetchList, 30_000)
    return () => clearInterval(timer)
  }, [fetchList])

  async function handleCreate(scenarioId: string) {
    setCreateError('')
    setCreateLoading(true)
    try {
      const res = await rooms.create(scenarioId)
      setShowScenarioModal(false)
      navigate(`/room/${res.roomId}`, { state: { code: res.code } })
    } catch (e) {
      setCreateError((e as Error).message)
    } finally {
      setCreateLoading(false)
    }
  }

  async function handleJoin() {
    const code = joinCode.trim().toUpperCase()
    if (code.length !== 6) { setJoinError('6자리 코드를 입력하세요'); return }
    setJoinError(''); setJoinLoading(true)
    try {
      const room = await rooms.getByCode(code)
      navigate(`/room/${room.id}`, { state: { code } })
    } catch (e) {
      setJoinError((e as Error).message)
    } finally {
      setJoinLoading(false)
    }
  }

  function handleLogout() {
    disconnectSocket()
    logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-neutral-100">

      {/* Header */}
      <header className="border-b border-neutral-800 bg-[#1a1a1a] px-6 py-4 flex items-center justify-between">
        <h1 className="text-lg font-bold tracking-tight text-red-500">Tales of Sin</h1>
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/profile')}
            className="text-sm text-neutral-400 hover:text-neutral-100 transition-colors"
          >
            {nickname}
          </button>
          <button
            onClick={() => navigate('/market')}
            className="flex items-center gap-1.5 text-sm text-neutral-400 hover:text-neutral-100 border border-neutral-700 hover:border-neutral-500 px-3 py-1.5 rounded-md transition-colors"
          >
            마켓플레이스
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

      <main className="max-w-5xl mx-auto px-6 py-10 space-y-8">

        {/* Create + Join row */}
        <div className="grid grid-cols-2 gap-6">

          {/* Create */}
          <div className="bg-[#1a1a1a] border border-neutral-800 rounded-xl p-6">
            <h2 className="text-base font-semibold text-neutral-100 mb-1">새 방 만들기</h2>
            <p className="text-xs text-neutral-500 mb-4">시나리오를 선택하고 게임 방을 생성합니다.</p>
            {createError && (
              <p className="mb-3 text-xs text-red-400 bg-red-950/30 border border-red-900 rounded px-3 py-2">
                {createError}
              </p>
            )}
            <button
              onClick={() => { setCreateError(''); setShowScenarioModal(true) }}
              disabled={createLoading}
              className="flex items-center gap-2 px-4 py-2.5 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-md transition-colors"
            >
              <Plus size={14} />
              새 방 만들기
            </button>
          </div>

          {/* Join by code */}
          <div className="bg-[#1a1a1a] border border-neutral-800 rounded-xl p-6">
            <h2 className="text-base font-semibold text-neutral-100 mb-1">방 참가</h2>
            <p className="text-xs text-neutral-500 mb-4">6자리 초대 코드로 방에 입장합니다.</p>
            {joinError && (
              <p className="mb-3 text-xs text-red-400 bg-red-950/30 border border-red-900 rounded px-3 py-2">
                {joinError}
              </p>
            )}
            <div className="flex gap-3">
              <input
                value={joinCode}
                onChange={e => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
                onKeyDown={e => e.key === 'Enter' && handleJoin()}
                placeholder="ABC123"
                className={`${inputCls} font-mono tracking-widest text-center uppercase`}
                maxLength={6}
              />
              <button
                onClick={handleJoin}
                disabled={joinLoading}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-neutral-700 hover:bg-neutral-600 disabled:opacity-50 text-white rounded-md transition-colors shrink-0"
              >
                <DoorOpen size={14} />
                {joinLoading ? '확인 중...' : '입장'}
              </button>
            </div>
          </div>
        </div>

        {/* Room list */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-neutral-100">공개 방 목록</h2>
            <button
              onClick={fetchList}
              disabled={listLoading}
              className="flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-200 transition-colors disabled:opacity-40"
            >
              <RefreshCw size={12} className={listLoading ? 'animate-spin' : ''} />
              새로고침
            </button>
          </div>

          {roomList.length === 0 ? (
            <div className="flex items-center justify-center py-14 border border-dashed border-neutral-800 rounded-xl text-sm text-neutral-600">
              현재 열린 방이 없습니다
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-4">
              {roomList.map(room => {
                const playerCount = room.players.length
                const maxPlayers  = room.scenario?.meta.playerCount.max ?? 6
                const isFull      = playerCount >= maxPlayers
                const hostPlayer  = room.players.find(p => p.isHost)
                const title       = room.scenario?.meta.title || '시나리오 미선택'

                return (
                  <div
                    key={room.id}
                    className="bg-[#1a1a1a] border border-neutral-800 rounded-xl p-4 flex flex-col gap-3 hover:border-neutral-600 transition-colors"
                  >
                    {/* Title + status badge */}
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-neutral-100 leading-snug line-clamp-2">
                        {title}
                      </p>
                      <span className={[
                        'text-[10px] px-1.5 py-0.5 rounded-full border shrink-0',
                        room.status === 'waiting'
                          ? 'bg-green-950/40 text-green-400 border-green-800'
                          : 'bg-neutral-800 text-neutral-500 border-neutral-700',
                      ].join(' ')}>
                        {room.status === 'waiting' ? '대기중' : '진행중'}
                      </span>
                    </div>

                    {/* Room code */}
                    <p className="font-mono text-xs text-neutral-600 tracking-widest">{room.code}</p>

                    {/* Player count + host */}
                    <div className="flex items-center justify-between text-xs">
                      <span className={`flex items-center gap-1 ${isFull ? 'text-green-400' : 'text-yellow-400'}`}>
                        <Users size={11} />
                        {playerCount} / {maxPlayers}명
                      </span>
                      <span className="text-neutral-600 truncate max-w-[80px]">
                        {hostPlayer?.nickname ?? '—'}
                      </span>
                    </div>

                    {/* Enter button */}
                    <button
                      onClick={() => navigate(`/room/${room.id}`, { state: { code: room.code } })}
                      className="w-full mt-auto py-1.5 text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-md transition-colors"
                    >
                      입장
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

      </main>

      {/* Scenario Select Modal */}
      {showScenarioModal && (
        <ScenarioSelectModal
          onClose={() => setShowScenarioModal(false)}
          onSelect={handleCreate}
          creating={createLoading}
        />
      )}
    </div>
  )
}
