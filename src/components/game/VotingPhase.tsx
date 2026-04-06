import { useState } from 'react'
import type { RoomInfo, PlayerInfo } from '../../lib/api'
import { connectSocket } from '../../lib/socket'

interface Props {
  room: RoomInfo
  userId: string
  token: string
  roomId: string
}

export default function VotingPhase({ room, userId, token, roomId }: Props) {
  const [selected,   setSelected]   = useState<string | null>(null)
  const [submitted,  setSubmitted]  = useState(false)
  const [voteCount,  setVoteCount]  = useState(0)

  const characters  = room.scenario?.characters ?? []
  const assignments = room.characterAssignments  // userId → characterId
  const myCharId    = assignments[userId]

  // Build map: characterId → player nickname
  const charToPlayer: Record<string, string> = {}
  for (const [uid, cid] of Object.entries(assignments)) {
    const player = room.players.find((p: PlayerInfo) => p.userId === uid)
    if (player) charToPlayer[cid] = player.nickname
  }

  // Exclude own character (if assignment is known)
  const votableChars = myCharId
    ? characters.filter(c => c.id !== myCharId)
    : characters

  function handleSubmit() {
    if (!selected) return
    const socket = connectSocket(token)
    socket.emit('game:submit_vote', { roomId, userId, targetCharacterId: selected })
    setSubmitted(true)
    setVoteCount(1) // optimistic; real count comes via socket
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto p-6 max-w-2xl mx-auto w-full">
      <h2 className="text-lg font-bold text-neutral-100 mb-1">투표</h2>
      <p className="text-sm text-neutral-500 mb-6">범인이라고 생각하는 사람을 지목하세요.</p>

      {submitted ? (
        <div className="flex flex-col items-center justify-center flex-1 gap-4">
          <div className="text-4xl">🗳️</div>
          <p className="text-base font-semibold text-green-400">투표 완료</p>
          <p className="text-sm text-neutral-500">
            {voteCount}명 / {room.players.length}명 투표 완료
          </p>
          <p className="text-xs text-neutral-600">다른 플레이어의 투표를 기다리는 중...</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 mb-6">
            {votableChars.map(c => (
              <button
                key={c.id}
                onClick={() => setSelected(c.id)}
                className={[
                  'p-4 rounded-xl border text-left transition-colors',
                  selected === c.id
                    ? 'border-red-600 bg-red-950/20'
                    : 'border-neutral-800 bg-[#1a1a1a] hover:border-neutral-600',
                ].join(' ')}
              >
                <p className="text-sm font-semibold text-neutral-100 mb-1">{c.name}</p>
                {charToPlayer[c.id] && (
                  <p className="text-xs text-neutral-500 truncate">
                    {charToPlayer[c.id]}
                  </p>
                )}
              </button>
            ))}
          </div>

          <button
            onClick={handleSubmit}
            disabled={!selected}
            className="px-6 py-2.5 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-md transition-colors font-medium self-start"
          >
            투표 제출
          </button>
        </>
      )}
    </div>
  )
}
