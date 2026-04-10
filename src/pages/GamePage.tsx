import { useEffect, useState, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { connectSocket } from '../lib/socket'
import { useAuthStore } from '../store/authStore'
import { rooms } from '../lib/api'
import type { RoomInfo, PlayerInfo, GameCharacter, GameEvidence, GameResult, RoomStatus } from '../lib/api'

export interface ChatMessage {
  id: string
  userId: string
  nickname: string
  message: string
  sentAt: number
  isSystem?: boolean
  shareCardId?: string
  sharedEvidence?: { id: string; name: string; description: string; isDummy?: boolean }
}

import LeftPanel         from '../components/game/LeftPanel'
import BriefingPhase     from '../components/game/BriefingPhase'
import InvestigationPhase from '../components/game/InvestigationPhase'
import DiscussionPhase   from '../components/game/DiscussionPhase'
import RoleRevealPhase  from '../components/game/RoleRevealPhase'
import VotingPhase       from '../components/game/VotingPhase'
import ResultPhase       from '../components/game/ResultPhase'
import NotebookModal     from '../components/game/NotebookModal'

// ── Phase meta ────────────────────────────────────────────────

const PHASE_META: Record<RoomStatus, { label: string; cls: string }> = {
  waiting:       { label: '대기중',    cls: 'bg-neutral-800 text-neutral-400 border-neutral-700' },
  briefing:      { label: '브리핑',    cls: 'bg-neutral-800 text-neutral-400 border-neutral-700' },
  investigation1:{ label: '1차 조사',  cls: 'bg-blue-950/40 text-blue-400 border-blue-800' },
  discussion1:   { label: '1차 토론',  cls: 'bg-green-950/40 text-green-400 border-green-800' },
  investigation2:{ label: '2차 조사',  cls: 'bg-blue-950/40 text-blue-400 border-blue-800' },
  discussion2:   { label: '최종 토론', cls: 'bg-green-950/40 text-green-400 border-green-800' },
  voting:        { label: '투표',      cls: 'bg-red-950/40 text-red-400 border-red-800' },
  result:        { label: '결과',      cls: 'bg-purple-950/40 text-purple-400 border-purple-800' },
}

// ── Timer ─────────────────────────────────────────────────────

function useTimer(phaseEndsAt: number | null) {
  const [remaining, setRemaining] = useState<number | null>(null)

  useEffect(() => {
    if (!phaseEndsAt) { setRemaining(null); return }
    const tick = () => setRemaining(Math.max(0, Math.floor((phaseEndsAt - Date.now()) / 1000)))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [phaseEndsAt])

  return remaining
}

function formatTime(secs: number): string {
  const m = Math.floor(secs / 60).toString().padStart(2, '0')
  const s = (secs % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

// ── GamePage ──────────────────────────────────────────────────

export default function GamePage() {
  const { roomId }  = useParams<{ roomId: string }>()
  const navigate    = useNavigate()
  const userId      = useAuthStore(s => s.userId)
  const nickname    = useAuthStore(s => s.nickname)
  const token       = useAuthStore(s => s.token)

  const [phase,        setPhase]        = useState<RoomStatus>('briefing')
  const [phaseEndsAt,  setPhaseEndsAt]  = useState<number | null>(null)
  const [room,         setRoom]         = useState<RoomInfo | null>(null)
  const [myCharacter,  setMyCharacter]  = useState<GameCharacter | null>(null)
  const [myEvidences,  setMyEvidences]  = useState<GameEvidence[]>([])
  const [result,        setResult]        = useState<GameResult | null>(null)
  const [chatMessages,  setChatMessages]  = useState<ChatMessage[]>([
    { id: 'sys-0', userId: '', nickname: '', message: '게임이 시작되었습니다. 서로 인사해보세요!', sentAt: Date.now(), isSystem: true },
  ])
  const [roleConfirmed,      setRoleConfirmed]      = useState(false)
  const [toast,              setToast]              = useState('')
  const [showNotebook,       setShowNotebook]       = useState(false)
  const [phaseVoteCount,     setPhaseVoteCount]     = useState(0)
  const [phaseVoteTotal,     setPhaseVoteTotal]     = useState(0)
  const [phaseVoteRequired,  setPhaseVoteRequired]  = useState(0)
  const [phaseCountdownEndsAt, setPhaseCountdownEndsAt] = useState<number | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const remaining = useTimer(phaseEndsAt)

  function showToast(msg: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    setToast(msg)
    toastTimer.current = setTimeout(() => setToast(''), 3000)
  }

  useEffect(() => {
    if (!token || !userId || !roomId) return

    const socket = connectSocket(token)

    // Fetch room info first to get the join code, then emit room:join
    rooms.getById(roomId).then(r => {
      setRoom(r)
      setPhase(r.status as RoomStatus)
      socket.emit('room:join', { roomCode: r.code, userId, nickname })
      socket.emit('user:register', { userId })
    }).catch(() => {
      navigate('/lobby', { replace: true })
    })

    socket.on('room:joined', ({ room: r, existingEvidences }: { roomId: string; room: RoomInfo; existingEvidences?: GameEvidence[] }) => {
      setRoom(r)
      setPhase(r.status as RoomStatus)
      if (existingEvidences && existingEvidences.length > 0) {
        setMyEvidences(existingEvidences)
      }
    })

    socket.on('room:updated', ({ room: r }: { room: RoomInfo }) => {
      setRoom(r)
    })

    socket.on('game:role_assigned', ({ character }: { characterId: string; character: GameCharacter }) => {
      setMyCharacter(character)
      setRoleConfirmed(false)
      const ROLE_KO: Record<string, string> = { detective: '탐정', culprit: '범인', suspect: '용의자' }
      setChatMessages(prev => [...prev, {
        id: `sys-role-${Date.now()}`,
        userId: '',
        nickname: '',
        message: `당신의 역할: ${character.name} (${ROLE_KO[character.role] ?? character.role})`,
        sentAt: Date.now(),
        isSystem: true,
      }])
    })

    socket.on('chat:message', (data: Omit<ChatMessage, 'id'>) => {
      setChatMessages(prev => [...prev, { id: `chat-${data.sentAt}-${data.userId}`, ...data }])
    })

    socket.on('game:phase_changed', ({ status, phaseEndsAt: endsAt }: { status: string; phaseEndsAt?: number }) => {
      setPhase(status as RoomStatus)
      setPhaseEndsAt(endsAt ?? null)
      setPhaseVoteCount(0)
      setPhaseVoteTotal(0)
      setPhaseVoteRequired(0)
      setPhaseCountdownEndsAt(null)
    })

    socket.on('game:phase_votes', ({ count, total, required }: { count: number; total: number; required: number }) => {
      setPhaseVoteCount(count)
      setPhaseVoteTotal(total)
      setPhaseVoteRequired(required)
    })

    socket.on('game:phase_countdown', ({ endsAt }: { endsAt: number }) => {
      setPhaseCountdownEndsAt(endsAt)
    })

    socket.on('game:evidence_found', ({ evidence }: { evidence: GameEvidence }) => {
      setMyEvidences(prev => prev.some(e => e.id === evidence.id) ? prev : [...prev, evidence])
    })

    socket.on('game:evidence_public', ({ evidence }: { evidence: GameEvidence }) => {
      setMyEvidences(prev => prev.some(e => e.id === evidence.id) ? prev : [...prev, evidence])
    })

    socket.on('game:trap_activated', () => {
      showToast('⚠️ 누군가 현장을 조작했습니다')
    })

    socket.on('game:vote_update', ({ submitted }: { submitted: number }) => {
      void submitted // handled inside VotingPhase via socket
    })

    socket.on('game:result', (data: GameResult) => {
      setResult(data)
      setPhase('result')
    })

    socket.on('game:existing_evidences', ({ evidences }: { evidences: GameEvidence[] }) => {
      setMyEvidences(evidences)
    })

    return () => {
      socket.off('room:joined')
      socket.off('room:updated')
      socket.off('game:role_assigned')
      socket.off('game:phase_changed')
      socket.off('game:evidence_found')
      socket.off('game:evidence_public')
      socket.off('game:trap_activated')
      socket.off('game:vote_update')
      socket.off('game:result')
      socket.off('game:existing_evidences')
      socket.off('chat:message')
      socket.off('game:phase_votes')
      socket.off('game:phase_countdown')
    }
  }, [token, userId, roomId, nickname]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
  }, [])

  if (!room || !room.scenario) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex flex-col items-center justify-center gap-4">
        <p className="text-sm text-neutral-400">게임 정보를 불러오는 중...</p>
        <p className="text-xs text-neutral-600">
          문제가 지속되면{' '}
          <button onClick={() => navigate('/lobby')} className="text-red-400 hover:underline">
            로비로 돌아가세요
          </button>
        </p>
      </div>
    )
  }

  const isHost   = room.hostId === userId!
  const phaseMeta = PHASE_META[phase] ?? PHASE_META.briefing
  const isWarning = remaining !== null && remaining <= 30

  function renderMain() {
    switch (phase) {
      case 'briefing':
        if (myCharacter && !roleConfirmed) {
          return (
            <RoleRevealPhase
              myCharacter={myCharacter}
              onConfirm={() => setRoleConfirmed(true)}
            />
          )
        }
        return (
          <BriefingPhase
            room={room!}
            roomId={roomId!}
            isHost={isHost}
            userId={userId!}
            token={token!}
            nickname={nickname!}
            chatMessages={chatMessages}
          />
        )
      case 'investigation1':
      case 'investigation2':
        if (!room || !room.scenario) return <div className="flex items-center justify-center h-full text-sm text-neutral-500">로딩 중...</div>
        return (
          <InvestigationPhase
            room={room}
            roomId={roomId!}
            userId={userId!}
            token={token!}
            phase={phase as 'investigation1' | 'investigation2'}
            myEvidences={myEvidences}
            phaseVoteCount={phaseVoteCount}
            phaseVoteTotal={phaseVoteTotal}
            phaseVoteRequired={phaseVoteRequired}
            phaseCountdownEndsAt={phaseCountdownEndsAt}
          />
        )
      case 'discussion1':
      case 'discussion2':
        return (
          <DiscussionPhase
            room={room!}
            roomId={roomId!}
            userId={userId!}
            nickname={nickname!}
            token={token!}
            phase={phase as 'discussion1' | 'discussion2'}
            chatMessages={chatMessages}
            myEvidences={myEvidences}
            phaseVoteCount={phaseVoteCount}
            phaseVoteTotal={phaseVoteTotal}
            phaseVoteRequired={phaseVoteRequired}
            phaseCountdownEndsAt={phaseCountdownEndsAt}
          />
        )
      case 'voting':
        return (
          <VotingPhase
            room={room!}
            userId={userId!}
            token={token!}
            roomId={roomId!}
          />
        )
      case 'result':
        if (result) return <ResultPhase result={result} room={room!} />
        return <div className="flex items-center justify-center h-full text-sm text-neutral-500">결과 집계 중...</div>
      default:
        navigate('/lobby', { replace: true })
        return null
    }
  }

  return (
    <div className="flex flex-col h-screen bg-[#0f0f0f] text-neutral-100">

      {/* ── Header ── */}
      <header className="h-14 shrink-0 bg-[#1a1a1a] border-b border-neutral-800 flex items-center justify-between px-5">

        {/* Left: logo */}
        <h1 className="text-sm font-bold text-red-500">Tales of Sin</h1>

        {/* Center: phase + timer */}
        <div className="flex items-center gap-3">
          <span className={`text-xs px-2.5 py-1 rounded-full border ${phaseMeta.cls}`}>
            {phaseMeta.label}
          </span>
          {remaining !== null && (
            <span className={[
              'font-mono text-sm font-semibold tabular-nums',
              isWarning ? 'text-red-400 animate-pulse' : 'text-neutral-300',
            ].join(' ')}>
              {formatTime(remaining)}
            </span>
          )}
        </div>

        {/* Right: notebook + role + host next-phase */}
        <div className="flex items-center gap-3">
          {myCharacter && (
            <span className="text-xs text-neutral-400 hidden sm:block">
              {myCharacter.name}
            </span>
          )}
          <button
            onClick={() => setShowNotebook(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-neutral-400 hover:text-neutral-100 border border-neutral-700 hover:border-neutral-500 rounded-md transition-colors"
          >
            <BookOpen size={13} /> 수첩
          </button>
        </div>
      </header>

      {/* ── Body ── */}
      <div className="flex flex-1 overflow-hidden">
        <LeftPanel
          myCharacter={myCharacter}
          myEvidences={myEvidences}
          players={room.players as PlayerInfo[]}
          userId={userId!}
          roomId={roomId!}
          token={token!}
          phase={phase}
        />
        <main className="flex-1 overflow-hidden">
          {renderMain()}
        </main>
      </div>

      {/* ── Toast ── */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-neutral-200 text-sm shadow-xl">
          {toast}
        </div>
      )}

      {/* ── Notebook Modal ── */}
      {showNotebook && (
        <NotebookModal room={room} onClose={() => setShowNotebook(false)} />
      )}

    </div>
  )
}
