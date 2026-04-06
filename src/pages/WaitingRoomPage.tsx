import { useEffect, useState } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { Copy, Crown, AlertTriangle, Users, ArrowLeft } from 'lucide-react'
import { connectSocket } from '../lib/socket'
import { useAuthStore } from '../store/authStore'
import type { RoomInfo, PlayerInfo, CharacterPublic } from '../lib/api'


export default function WaitingRoomPage() {
  const { roomId }                = useParams<{ roomId: string }>()
  const location                  = useLocation()
  const navigate                  = useNavigate()
  const userId   = useAuthStore(s => s.userId)
  const nickname = useAuthStore(s => s.nickname)
  const token    = useAuthStore(s => s.token)

  const initialCode = (location.state as { code?: string } | null)?.code ?? ''
  const [room,        setRoom]        = useState<RoomInfo | null>(null)
  const [code,        setCode]        = useState(initialCode)
  const [copied,      setCopied]      = useState(false)
  const [showLeave,   setShowLeave]   = useState(false)

  useEffect(() => {
    if (!token || !userId || !roomId) return

    const socket = connectSocket(token)

    socket.emit('room:join', { roomCode: code || roomId, userId, nickname })

    socket.on('room:joined', ({ room: r }: { roomId: string; room: RoomInfo }) => {
      setRoom(r)
      setCode(r.code)
    })

    socket.on('room:updated', ({ room: r }: { room: RoomInfo }) => {
      setRoom(r)
    })

    socket.on('game:phase_changed', ({ status }: { status: string }) => {
      if (status !== 'waiting') navigate(`/game/${roomId}`, { replace: true })
    })

    return () => {
      socket.off('room:joined')
      socket.off('room:updated')
      socket.off('game:phase_changed')
    }
  }, [token, userId, roomId])   // eslint-disable-line react-hooks/exhaustive-deps

  function handleLeave() {
    const socket = connectSocket(token!)
    socket.emit('room:leave', { roomId, userId })
    navigate('/lobby', { replace: true })
  }

  function handleCopy() {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  function handleStart() {
    if (!roomId || !userId) return
    const socket = connectSocket(token!)
    socket.emit('game:start', { roomId, userId })
  }

  const isHost       = room?.hostId === userId
  const playerCount  = room?.players.length ?? 0
  const maxPlayers   = room?.scenario?.meta.playerCount.max ?? 6
  const needsMore    = false // 테스트용: 1명도 시작 가능

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-neutral-100 flex flex-col">

      {/* ── Header ── */}
      <header className="border-b border-neutral-800 bg-[#1a1a1a] px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowLeave(true)}
              className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-200 transition-colors"
            >
              <ArrowLeft size={14} /> 나가기
            </button>
            <h1 className="text-base font-bold text-red-500">Tales of Sin</h1>
          </div>
          {/* Room code */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-neutral-500">초대 코드</span>
            <span className="font-mono text-xl font-bold tracking-widest text-neutral-100">
              {code || '------'}
            </span>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-neutral-100 border border-neutral-700 hover:border-neutral-500 px-2.5 py-1 rounded-md transition-colors"
            >
              <Copy size={12} />
              {copied ? '복사됨!' : '복사'}
            </button>
          </div>
        </div>
        <p className="text-xs text-neutral-600 text-right mt-1">
          친구에게 이 코드를 알려주세요
        </p>
      </header>

      <div className="flex flex-1 overflow-hidden">

        {/* ── Left: Players ── */}
        <aside className="w-80 shrink-0 bg-[#1a1a1a] border-r border-neutral-800 flex flex-col">
          <div className="px-4 pt-4 pb-3 border-b border-neutral-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                플레이어
              </span>
              <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                <Users size={12} />
                {playerCount}/{maxPlayers}
              </div>
            </div>
            {needsMore && (
              <div className="flex items-center gap-1.5 mt-2 text-xs text-yellow-400">
                <AlertTriangle size={12} />
                최소 4명이 필요합니다
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {(room?.players ?? []).map((p: PlayerInfo) => {
              const isMe = p.userId === userId
              const initials = p.nickname.slice(0, 2).toUpperCase()
              return (
                <div
                  key={p.userId}
                  className={[
                    'flex items-center gap-3 p-3 rounded-lg border',
                    isMe ? 'border-red-600 bg-red-950/10' : 'border-neutral-800 bg-[#0f0f0f]',
                  ].join(' ')}
                >
                  <div className="w-8 h-8 rounded-full bg-neutral-700 flex items-center justify-center text-xs font-bold shrink-0">
                    {initials}
                  </div>
                  <span className="flex-1 text-sm text-neutral-200 truncate">{p.nickname}</span>
                  {p.isHost && <Crown size={14} className="text-yellow-400 shrink-0" />}
                  {isMe && <span className="text-[10px] text-neutral-600">나</span>}
                </div>
              )
            })}
            {playerCount === 0 && (
              <p className="text-xs text-neutral-600 text-center py-6">플레이어 대기 중...</p>
            )}
          </div>

          {/* Bottom: start / waiting */}
          <div className="p-4 border-t border-neutral-800">
            {isHost ? (
              <button
                onClick={handleStart}
                disabled={needsMore}
                className="w-full py-2.5 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-md transition-colors font-medium"
              >
                게임 시작
              </button>
            ) : (
              <div className="flex items-center justify-center gap-2 py-2.5 text-sm text-neutral-500">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-neutral-600 animate-pulse" />
                호스트가 게임을 시작하길 기다리는 중...
              </div>
            )}
          </div>
        </aside>

        {/* ── Right: Characters ── */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-neutral-300">등장 캐릭터</h2>
          </div>

          {/* Synopsis */}
          {room?.scenario?.meta.synopsis && (
            <div className="mb-6 p-4 bg-[#1a1a1a] border border-neutral-800 rounded-xl">
              <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">
                사건 개요
              </h3>
              <p className="text-sm text-neutral-300 leading-relaxed">
                {room.scenario.meta.synopsis}
              </p>
            </div>
          )}

          {/* Info banner */}
          <div className="mb-5 flex items-start gap-2 p-3 rounded-lg border border-neutral-800 bg-[#1a1a1a]">
            <span className="text-neutral-500 text-xs leading-relaxed">
              🎲 역할은 게임 시작 시 랜덤으로 배정됩니다. 공개 정보만 미리 확인할 수 있습니다.
            </span>
          </div>

          {room?.scenario?.characters && room.scenario.characters.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {room.scenario.characters.map((c: CharacterPublic) => (
                <div
                  key={c.id}
                  className="bg-[#1a1a1a] border border-neutral-800 rounded-lg p-4 h-40 flex flex-col overflow-hidden"
                >
                  <div className="mb-2 shrink-0">
                    <span className="text-sm font-semibold text-neutral-100 truncate">{c.name}</span>
                  </div>
                  <div className="flex-1 overflow-hidden">
                    {c.publicInfo ? (
                      <p className="text-xs text-neutral-400 leading-relaxed line-clamp-4">{c.publicInfo}</p>
                    ) : (
                      <p className="text-xs text-neutral-600 italic">공개 정보 없음</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-neutral-600">시나리오 정보를 불러오는 중...</p>
          )}
        </main>
      </div>

      {/* ── Leave Confirm Modal ── */}
      {showLeave && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-[#1a1a1a] border border-neutral-700 rounded-xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-base font-semibold text-neutral-100 mb-2">방 나가기</h3>
            <p className="text-sm text-neutral-400 mb-5">방을 나가시겠습니까?</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowLeave(false)}
                className="flex-1 py-2 text-sm bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-md transition-colors"
              >
                취소
              </button>
              <button
                onClick={handleLeave}
                className="flex-1 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
              >
                나가기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
