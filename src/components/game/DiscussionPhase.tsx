import { useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import type { RoomInfo, GameEvidence } from '../../lib/api'
import type { ChatMessage } from '../../pages/GamePage'
import { connectSocket } from '../../lib/socket'

interface Props {
  room: RoomInfo
  roomId: string
  userId: string
  nickname: string
  token: string
  phase: 'discussion1' | 'discussion2'
  chatMessages: ChatMessage[]
  myEvidences: GameEvidence[]
  phaseVoteCount: number
  phaseVoteTotal: number
  phaseVoteRequired: number
  phaseCountdownEndsAt: number | null
}

export default function DiscussionPhase({
  room, roomId, userId, nickname, token, phase, chatMessages, myEvidences,
  phaseVoteCount, phaseVoteTotal, phaseVoteRequired, phaseCountdownEndsAt,
}: Props) {
  const [input,         setInput]         = useState('')
  const [sharedByMe,    setSharedByMe]    = useState<Set<string>>(new Set())
  const [countdownSecs, setCountdownSecs] = useState<number | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!phaseCountdownEndsAt) { setCountdownSecs(null); return }
    const tick = () => setCountdownSecs(Math.max(0, Math.floor((phaseCountdownEndsAt - Date.now()) / 1000)))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [phaseCountdownEndsAt])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  function handleSend() {
    const msg = input.trim()
    if (!msg) return
    connectSocket(token).emit('chat:message', { roomId, userId, nickname, message: msg })
    setInput('')
  }

  function handleShare(ev: GameEvidence) {
    if (sharedByMe.has(ev.id)) return
    connectSocket(token).emit('chat:message', {
      roomId,
      userId,
      nickname,
      message: `[증거 공유] ${ev.name}`,
      shareCardId: ev.id,
      sharedEvidence: {
        id: ev.id,
        name: ev.name,
        description: ev.description,
        isDummy: ev.isDummy,
      },
    })
    setSharedByMe(prev => new Set([...prev, ev.id]))
  }

  // Group shared evidence cards by evidence id, count unique sharers
  const shareGroups: Record<string, { name: string; sharers: { userId: string; nickname: string }[] }> = {}
  for (const m of chatMessages) {
    if (!m.shareCardId || !m.sharedEvidence) continue
    const key = m.sharedEvidence.id
    if (!shareGroups[key]) shareGroups[key] = { name: m.sharedEvidence.name, sharers: [] }
    if (!shareGroups[key].sharers.find(s => s.userId === m.userId)) {
      shareGroups[key].sharers.push({ userId: m.userId, nickname: m.nickname })
    }
  }

  const phaseTitle = phase === 'discussion1'
    ? '1차 토론 — 수집한 증거를 공유하고 용의자를 추리하세요'
    : '최종 토론 — 범인을 결정하세요. 투표가 곧 시작됩니다'

  return (
    <div className="flex h-full overflow-hidden">

      {/* ── Left: chat ── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        <div className={[
          'shrink-0 px-5 py-2.5 border-b border-neutral-800 text-xs font-medium',
          phase === 'discussion2'
            ? 'text-red-400 bg-red-950/10'
            : 'text-green-400 bg-green-950/10',
        ].join(' ')}>
          {phaseTitle}
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
          {chatMessages.map(m => (
            <div key={m.id}>
              {m.isSystem ? (
                <p className="text-[11px] text-neutral-500 text-center italic py-0.5">{m.message}</p>
              ) : m.shareCardId && m.sharedEvidence ? (
                <div className={m.userId === userId ? 'flex flex-col items-end' : ''}>
                  {m.userId !== userId && (
                    <p className="text-[10px] text-neutral-500 mb-1 ml-1">{m.nickname}</p>
                  )}
                  <div className="inline-block max-w-[260px] rounded-xl border border-yellow-700/60 bg-yellow-950/20 px-3 py-2 text-left">
                    <p className="text-[10px] text-yellow-500 font-semibold uppercase tracking-wider mb-1">증거 공유</p>
                    {m.sharedEvidence.isDummy ? (
                      <p className="text-xs text-neutral-500 italic">? 불명확한 단서</p>
                    ) : (
                      <>
                        <p className="text-xs font-medium text-neutral-100">{m.sharedEvidence.name}</p>
                        {m.sharedEvidence.description && (
                          <p className="text-[11px] text-neutral-400 mt-0.5 line-clamp-2 leading-relaxed">
                            {m.sharedEvidence.description}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className={m.userId === userId ? 'text-right' : ''}>
                  {m.userId !== userId && (
                    <p className="text-[10px] text-neutral-500 mb-0.5 ml-1">{m.nickname}</p>
                  )}
                  <span className={[
                    'inline-block px-3 py-1.5 rounded-xl text-xs max-w-[280px] text-left leading-relaxed break-words',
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

        {/* Phase vote bar */}
        <div className="shrink-0 px-4 py-2 border-t border-neutral-800">
          {countdownSecs !== null ? (
            <p className="text-[11px] text-green-400 text-center">
              과반수 동의! {countdownSecs}초 후 다음 단계로 이동합니다
            </p>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] text-neutral-500">
                {phaseVoteCount}/{phaseVoteTotal || room.players.length}명 동의
                {` · ${phaseVoteRequired || Math.ceil(room.players.length / 2)}명 이상이면 60초 후 이동`}
              </p>
              <button
                onClick={() => connectSocket(token).emit('game:phase_vote', { roomId, userId })}
                className="shrink-0 px-3 py-1 text-[11px] text-neutral-300 bg-neutral-700 hover:bg-neutral-600 border border-neutral-600 rounded transition-colors"
              >
                다음 단계로 →
              </button>
            </div>
          )}
        </div>

        <div className="shrink-0 px-4 py-3 border-t border-neutral-800 flex gap-2">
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

      {/* ── Right: evidence panel ── */}
      <div className="w-72 shrink-0 flex flex-col border-l border-neutral-800 bg-[#0f0f0f] overflow-hidden">

        {/* My evidences */}
        <div className="shrink-0 px-4 py-2.5 border-b border-neutral-800">
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">내 증거함</p>
        </div>
        <div className="overflow-y-auto px-3 py-3 space-y-2 border-b border-neutral-800" style={{ maxHeight: '50%' }}>
          {myEvidences.length === 0 ? (
            <p className="text-xs text-neutral-600 text-center mt-4">수집한 증거 없음</p>
          ) : myEvidences.map(ev => (
            <div key={ev.id} className="bg-[#1a1a1a] border border-neutral-800 rounded-lg p-3">
              <p className="text-xs font-medium text-neutral-100 mb-1">
                {ev.name}
              </p>
              {ev.description && (
                <p className="text-[11px] text-neutral-500 leading-relaxed line-clamp-2 mb-2">
                  {ev.description}
                </p>
              )}
              {sharedByMe.has(ev.id) ? (
                <span className="text-[10px] text-green-500">공유됨</span>
              ) : (
                <button
                  onClick={() => handleShare(ev)}
                  className="text-[10px] px-2 py-0.5 bg-yellow-700/30 hover:bg-yellow-700/50 text-yellow-400 border border-yellow-700/50 rounded transition-colors"
                >
                  공유
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Shared evidences */}
        <div className="shrink-0 px-4 py-2.5 border-b border-neutral-800">
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">공유된 증거</p>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
          {Object.keys(shareGroups).length === 0 ? (
            <p className="text-xs text-neutral-600 text-center mt-4">아직 공유된 증거 없음</p>
          ) : Object.entries(shareGroups).map(([key, info]) => {
            const count = info.sharers.length
            return (
              <div key={key} className="bg-[#1a1a1a] border border-neutral-800 rounded-lg p-3">
                <p className="text-xs font-medium text-neutral-100 mb-1">{info.name}</p>
                <p className="text-[10px] text-neutral-500 mb-1.5">
                  {info.sharers.map(s => s.nickname).join(', ')}
                </p>
                {count >= 3 ? (
                  <span className="text-[10px] text-green-400">{count}명이 같은 증거 보유 → 신뢰도 높음</span>
                ) : count === 1 ? (
                  <span className="text-[10px] text-yellow-400">단독 보유 → 더미 가능성</span>
                ) : (
                  <span className="text-[10px] text-neutral-500">{count}명 보유</span>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
