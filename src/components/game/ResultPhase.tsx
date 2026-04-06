import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { GameResult, RoomInfo, PlayerInfo } from '../../lib/api'

interface Props {
  result: GameResult
  room: RoomInfo
}

interface TruthCard {
  icon: string
  title: string
  content: string
}

const OUTCOME_DISPLAY = {
  players_win:  { emoji: '🎉', text: '범인을 잡았습니다!',  cls: 'text-green-400' },
  culprit_wins: { emoji: '😈', text: '범인이 도망쳤습니다!', cls: 'text-red-400'   },
  draw:         { emoji: '🤝', text: '무승부',              cls: 'text-yellow-400' },
}

function FlipCard({ icon, title, content, flipped, locked, onFlip }: {
  icon: string
  title: string
  content: string
  flipped: boolean
  locked: boolean
  onFlip: () => void
}) {
  return (
    <div
      style={{ perspective: '1000px' }}
      className={locked && !flipped ? 'opacity-40' : ''}
    >
      <div
        onClick={locked ? undefined : onFlip}
        style={{
          transition: 'transform 0.6s ease',
          transformStyle: 'preserve-3d',
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          position: 'relative',
          minHeight: '8rem',
        }}
        className={!flipped && !locked ? 'cursor-pointer' : locked ? 'cursor-not-allowed' : ''}
      >
        {/* Front */}
        <div
          style={{ backfaceVisibility: 'hidden' }}
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-neutral-800 border border-neutral-700 rounded-xl p-4"
        >
          <span className="text-2xl">{icon}</span>
          <p className="text-sm font-semibold text-neutral-200">{title}</p>
          {!locked && (
            <p className="text-[10px] text-neutral-600">클릭하여 공개</p>
          )}
        </div>

        {/* Back */}
        <div
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          className="absolute inset-0 flex flex-col justify-center bg-[#1a1a1a] border border-neutral-600 rounded-xl p-4"
        >
          <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-2">{title}</p>
          <p className="text-sm text-neutral-200 leading-relaxed">{content}</p>
        </div>
      </div>
    </div>
  )
}

export default function ResultPhase({ result, room }: Props) {
  const navigate = useNavigate()
  const [flippedCount, setFlippedCount] = useState(0)

  const display       = OUTCOME_DISPLAY[result.outcome]
  const characters    = room.scenario?.characters ?? []
  const culpritChar   = characters.find(c =>
    c.id === result.culpritCharacterId || c.id === result.truth?.culpritId,
  )
  const culpritPlayer = room.players.find((p: PlayerInfo) => p.userId === result.culpritUserId)
  const keyEvidences  = result.truth.keyEvidenceIds ?? []

  const keyEvidenceNames = keyEvidences.map(eid => {
    const ev = room.scenario?.evidences?.find(e => e.id === eid)
    return ev ? ev.name : eid
  })

  const cards: TruthCard[] = [
    {
      icon: '🎭',
      title: '범인',
      content: `${culpritChar?.name ?? '알 수 없음'} (${culpritPlayer?.nickname ?? '알 수 없음'})`,
    },
    { icon: '🔍', title: '동기',    content: result.truth.motive },
    { icon: '🗡️', title: '수법',    content: result.truth.method },
    ...(result.truth.timeline
      ? [{ icon: '⏰', title: '타임라인', content: result.truth.timeline }]
      : []),
    { icon: '📖', title: '결말',    content: result.truth.ending },
    ...(keyEvidenceNames.length > 0
      ? [{ icon: '🔑', title: '핵심 증거', content: keyEvidenceNames.join(' · ') }]
      : []),
  ]

  const allFlipped = flippedCount >= cards.length

  return (
    <div className="flex flex-col h-full overflow-y-auto p-6 max-w-2xl mx-auto w-full">

      {/* Outcome */}
      <div className="text-center mb-8 py-6">
        <div className="text-5xl mb-3">{display.emoji}</div>
        <h2 className={`text-2xl font-bold ${display.cls}`}>{display.text}</h2>
      </div>

      {/* Truth cards */}
      <p className="text-xs text-neutral-500 mb-4 text-center">카드를 순서대로 클릭해 진실을 공개하세요</p>
      <div className="grid grid-cols-2 gap-4 mb-8">
        {cards.map((card, i) => {
          const flipped = i < flippedCount
          const locked  = i > flippedCount
          return (
            <FlipCard
              key={i}
              icon={card.icon}
              title={card.title}
              content={card.content}
              flipped={flipped}
              locked={locked}
              onFlip={() => !flipped && !locked && setFlippedCount(i + 1)}
            />
          )
        })}
      </div>

      {/* Back to lobby — shown only after all cards revealed */}
      {allFlipped && (
        <button
          onClick={() => navigate('/lobby', { replace: true })}
          className="px-6 py-2.5 text-sm bg-neutral-700 hover:bg-neutral-600 text-neutral-200 rounded-md transition-colors self-center"
        >
          로비로 돌아가기
        </button>
      )}
    </div>
  )
}
