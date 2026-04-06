import { useState } from 'react'
import { Eye, EyeOff, Share2 } from 'lucide-react'
import type { GameCharacter, GameEvidence, PlayerInfo, RoomStatus } from '../../lib/api'
import { connectSocket } from '../../lib/socket'

const ROLE_LABEL: Record<GameCharacter['role'], string> = {
  detective: '탐정', culprit: '범인', suspect: '용의자',
}
const ROLE_CLS: Record<GameCharacter['role'], string> = {
  detective: 'bg-blue-950/40 text-blue-400 border border-blue-800',
  culprit:   'bg-red-950/40 text-red-400 border border-red-800',
  suspect:   'bg-neutral-800 text-neutral-400 border border-neutral-700',
}

interface Props {
  myCharacter: GameCharacter | null
  myEvidences: GameEvidence[]
  players: PlayerInfo[]
  userId: string
  roomId: string
  token: string
  phase: RoomStatus
}

export default function LeftPanel({
  myCharacter, myEvidences, players, userId, roomId, token, phase,
}: Props) {
  const [showSecret, setShowSecret] = useState(false)

  const isDiscussion = phase === 'discussion1' || phase === 'discussion2'

  function handleShare(evidenceId: string, evidenceName: string) {
    const socket = connectSocket(token)
    socket.emit('chat:message', {
      roomId,
      userId,
      nickname: players.find(p => p.userId === userId)?.nickname ?? '',
      message: `[증거 공유] ${evidenceName}`,
      shareCardId: evidenceId,
    })
  }

  return (
    <aside className="w-64 shrink-0 bg-[#1a1a1a] border-r border-neutral-800 flex flex-col overflow-y-auto">

      {/* Section 1 — 내 캐릭터 */}
      <div className="p-4 border-b border-neutral-800">
        <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-3">내 캐릭터</p>
        {myCharacter ? (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-neutral-100">{myCharacter.name}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${ROLE_CLS[myCharacter.role]}`}>
                {ROLE_LABEL[myCharacter.role]}
              </span>
            </div>
            <button
              onClick={() => setShowSecret(s => !s)}
              className="flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-200 transition-colors mb-2"
            >
              {showSecret ? <EyeOff size={12} /> : <Eye size={12} />}
              {showSecret ? '비밀 정보 숨기기' : '비밀 정보 보기'}
            </button>
            {showSecret && (
              <div className="p-2.5 bg-red-950/20 border border-red-900 rounded-lg text-xs text-neutral-300 leading-relaxed">
                {myCharacter.secretInfo || '비밀 정보 없음'}
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-neutral-600">역할 배정 중...</p>
        )}
      </div>

      {/* Section 2 — 내 증거함 */}
      <div className="p-4 border-b border-neutral-800 flex-1">
        <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-3">
          내 증거함 ({myEvidences.length})
        </p>
        {myEvidences.length === 0 ? (
          <p className="text-xs text-neutral-600">아직 증거가 없습니다</p>
        ) : (
          <div className="space-y-2">
            {myEvidences.map(e => (
              <div
                key={e.id}
                className="bg-[#0f0f0f] border border-neutral-800 rounded-lg p-2.5"
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-xs font-medium text-neutral-200 truncate">
                    {e.name}
                  </span>
                  {e.isCritical && (
                    <span className="text-[10px] text-red-400 shrink-0">★</span>
                  )}
                </div>
                <p className="text-[10px] text-neutral-600 leading-relaxed line-clamp-2">
                  {e.description}
                </p>
                {isDiscussion && (
                  <button
                    onClick={() => handleShare(e.id, e.name)}
                    className="mt-1.5 flex items-center gap-1 text-[10px] text-neutral-500 hover:text-neutral-200 transition-colors"
                  >
                    <Share2 size={10} /> 공유
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 3 — 플레이어 목록 */}
      <div className="p-4">
        <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-3">
          플레이어 ({players.length})
        </p>
        <div className="space-y-2">
          {players.map(p => {
            const isMe     = p.userId === userId
            const isOnline = p.socketId !== ''
            return (
              <div key={p.userId} className="flex items-center gap-2">
                <div className="relative">
                  <div className="w-7 h-7 rounded-full bg-neutral-700 flex items-center justify-center text-[10px] font-bold shrink-0">
                    {p.nickname.slice(0, 2).toUpperCase()}
                  </div>
                  <span className={[
                    'absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-[#1a1a1a]',
                    isOnline ? 'bg-green-500' : 'bg-neutral-600',
                  ].join(' ')} />
                </div>
                <span className={`text-xs truncate ${isMe ? 'text-neutral-200' : 'text-neutral-400'}`}>
                  {p.nickname}
                </span>
                {isMe && <span className="text-[10px] text-neutral-600 shrink-0">나</span>}
              </div>
            )
          })}
        </div>
      </div>
    </aside>
  )
}
