import { useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import type { RoomInfo, PlayerInfo } from '../../lib/api'
import type { ChatMessage } from '../../pages/GamePage'
import { connectSocket } from '../../lib/socket'

interface Props {
  room: RoomInfo
  roomId: string
  isHost: boolean
  userId: string
  nickname: string
  token: string
  chatMessages: ChatMessage[]
}

export default function BriefingPhase({
  room, roomId, userId, nickname, token, chatMessages,
}: Props) {
  const [input,            setInput]            = useState('')
  const [voted,            setVoted]            = useState(false)
  const [voteCount,        setVoteCount]        = useState(0)
  const [totalCount,       setTotalCount]       = useState(room.players.length)
  const [required,         setRequired]         = useState(Math.ceil(room.players.length / 2))
  const [countdownEndsAt,  setCountdownEndsAt]  = useState<number | null>(null)
  const [countdown,        setCountdown]        = useState<number | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  // Auto-scroll chat
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  // Socket listeners for vote state
  useEffect(() => {
    const socket = connectSocket(token)

    socket.on('game:ready_votes', ({ count, total, required: req }: { count: number; total: number; required: number }) => {
      setVoteCount(count)
      setTotalCount(total)
      setRequired(req)
    })

    socket.on('game:briefing_countdown', ({ endsAt }: { endsAt: number }) => {
      setCountdownEndsAt(endsAt)
    })

    return () => {
      socket.off('game:ready_votes')
      socket.off('game:briefing_countdown')
    }
  }, [token])

  // Countdown timer
  useEffect(() => {
    if (!countdownEndsAt) return
    const tick = () => setCountdown(Math.max(0, Math.floor((countdownEndsAt - Date.now()) / 1000)))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [countdownEndsAt])

  function handleVote() {
    if (voted) return
    connectSocket(token).emit('game:ready_vote', { roomId, userId })
    setVoted(true)
  }

  function handleSend() {
    const msg = input.trim()
    if (!msg) return
    connectSocket(token).emit('chat:message', { roomId, userId, nickname, message: msg })
    setInput('')
  }

  const characters = room.scenario?.characters ?? []

  return (
    <div className="flex h-full overflow-hidden">

      {/* ── Left: scenario info ── */}
      <div className="flex-1 overflow-y-auto p-6 border-r border-neutral-800">

        <h2 className="text-2xl font-bold text-neutral-100 mb-3">
          {room.scenario?.meta.title || '제목 없음'}
        </h2>

        {room.scenario?.meta.synopsis && (
          <div className="mb-6 p-4 bg-[#1a1a1a] border border-neutral-800 rounded-xl">
            <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">사건 개요</h3>
            <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-wrap">
              {room.scenario.meta.synopsis}
            </p>
          </div>
        )}

        {characters.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-neutral-400 mb-3">등장 인물</h3>
            <div className="grid grid-cols-2 gap-3">
              {characters.map(c => (
                <div key={c.id} className="bg-[#1a1a1a] border border-neutral-800 rounded-lg p-3">
                  <p className="text-sm font-medium text-neutral-100 mb-1">{c.name}</p>
                  {c.publicInfo ? (
                    <p className="text-xs text-neutral-500 leading-relaxed line-clamp-3">{c.publicInfo}</p>
                  ) : (
                    <p className="text-xs text-neutral-600 italic">공개 정보 없음</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mb-8">
          <h3 className="text-sm font-semibold text-neutral-400 mb-3">참가자</h3>
          <div className="flex flex-wrap gap-2">
            {room.players.map((p: PlayerInfo) => (
              <div key={p.userId} className="flex items-center gap-2 px-3 py-1.5 bg-[#1a1a1a] border border-neutral-800 rounded-lg">
                <div className="w-6 h-6 rounded-full bg-neutral-700 flex items-center justify-center text-[10px] font-bold">
                  {p.nickname.slice(0, 2).toUpperCase()}
                </div>
                <span className="text-xs text-neutral-300">{p.nickname}</span>
                {p.userId === userId && <span className="text-[10px] text-neutral-600">나</span>}
              </div>
            ))}
          </div>
        </div>

        {/* ── Ready vote / countdown ── */}
        {countdownEndsAt ? (
          <div className="p-4 bg-green-950/20 border border-green-800 rounded-xl">
            <p className="text-sm text-green-400 font-semibold">
              과반수 준비 완료! {countdown}초 후 조사가 시작됩니다.
            </p>
            <p className="text-xs text-neutral-500 mt-1">
              남은 플레이어도 준비 버튼을 눌러주세요
            </p>
          </div>
        ) : (
          <div>
            <button
              onClick={handleVote}
              disabled={voted}
              className={[
                'px-6 py-2.5 text-sm rounded-md transition-colors font-medium',
                voted
                  ? 'bg-green-800/40 text-green-400 border border-green-700 cursor-default'
                  : 'bg-red-600 hover:bg-red-700 text-white',
              ].join(' ')}
            >
              {voted ? '✓ 조사 준비 완료' : '조사 준비 완료'}
            </button>
            <p className="text-xs text-neutral-500 mt-2">
              {voteCount}/{totalCount}명 준비 ({required}명 이상이면 1분 후 시작)
            </p>
          </div>
        )}
      </div>

      {/* ── Right: chat ── */}
      <div className="w-80 shrink-0 flex flex-col bg-[#0f0f0f]">

        <div className="px-4 py-3 border-b border-neutral-800 shrink-0">
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">채팅</p>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
          {chatMessages.map(m => (
            <div key={m.id}>
              {m.isSystem ? (
                <p className="text-[11px] text-neutral-500 text-center italic py-0.5">{m.message}</p>
              ) : (
                <div className={m.userId === userId ? 'text-right' : ''}>
                  {m.userId !== userId && (
                    <p className="text-[10px] text-neutral-500 mb-0.5 ml-1">{m.nickname}</p>
                  )}
                  <span className={[
                    'inline-block px-3 py-1.5 rounded-xl text-xs max-w-[220px] text-left leading-relaxed break-words',
                    m.userId === userId
                      ? 'bg-red-600/20 text-neutral-200 border border-red-800/50'
                      : 'bg-neutral-800 text-neutral-300',
                  ].join(' ')}>
                    {m.message}
                  </span>
                </div>
              )}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="px-3 py-3 border-t border-neutral-800 shrink-0 flex gap-2">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            placeholder="메시지 입력..."
            maxLength={300}
            className="flex-1 bg-[#1a1a1a] border border-neutral-700 rounded-md px-3 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            className="px-2.5 py-1.5 bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-md transition-colors shrink-0"
          >
            <Send size={13} />
          </button>
        </div>
      </div>
    </div>
  )
}
