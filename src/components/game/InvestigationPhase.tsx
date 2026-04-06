import { useState, useEffect, useRef } from 'react'
import { ArrowLeft, Lock, CheckCircle } from 'lucide-react'
import type { RoomInfo, GameEvidence } from '../../lib/api'
import { connectSocket } from '../../lib/socket'

// ── Types ─────────────────────────────────────────────────────

interface Props {
  room: RoomInfo
  roomId: string
  userId: string
  token: string
  phase: 'investigation1' | 'investigation2'
  myEvidences: GameEvidence[]
  phaseVoteCount: number
  phaseVoteTotal: number
  phaseVoteRequired: number
  phaseCountdownEndsAt: number | null
}

type Stage = 'select' | 'puzzle' | 'result'
type PuzzleType = 'sliding' | 'code' | 'connection' | 'memory'

// ── Sliding Puzzle helpers ────────────────────────────────────

const SOLVED_STATE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0]
const GRID_SIZE = 4

function getNeighbors(idx: number): number[] {
  const row = Math.floor(idx / GRID_SIZE), col = idx % GRID_SIZE
  const n: number[] = []
  if (row > 0)              n.push(idx - GRID_SIZE)
  if (row < GRID_SIZE - 1)  n.push(idx + GRID_SIZE)
  if (col > 0)              n.push(idx - 1)
  if (col < GRID_SIZE - 1)  n.push(idx + 1)
  return n
}

function createSlidingPuzzle(steps: number): number[] {
  const tiles = [...SOLVED_STATE]
  let empty = SOLVED_STATE.length - 1
  for (let i = 0; i < steps; i++) {
    const nbrs = getNeighbors(empty)
    const next = nbrs[Math.floor(Math.random() * nbrs.length)]
    ;[tiles[empty], tiles[next]] = [tiles[next], tiles[empty]]
    empty = next
  }
  return tiles
}

// ── Connection Puzzle helpers ─────────────────────────────────

const CONNECTION_POOL: [string, string][] = [
  ['피해자', '거실'], ['흉기', '부엌'], ['발자국', '복도'],
  ['혈흔', '침실'], ['메모', '서재'], ['유리', '창문'],
  ['열쇠', '금고'], ['독약', '와인잔'], ['목격자', '정원'],
  ['통화기록', '전화기'], ['지문', '책상'], ['담배꽁초', '테라스'],
]

function shuffled<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function createConnectionPuzzle() {
  const pool  = shuffled(CONNECTION_POOL).slice(0, 4)
  const left  = pool.map(p => p[0])
  const right = shuffled(pool.map(p => p[1]))
  const answer: Record<string, string> = {}
  pool.forEach(([l, r]) => { answer[l] = r })
  return { left, right, answer }
}

// ── SlidingPuzzle ─────────────────────────────────────────────

function SlidingPuzzle({ onClear }: { onClear: () => void }) {
  const [tiles,  setTiles]  = useState(() => createSlidingPuzzle(20 + Math.floor(Math.random() * 16)))
  const [moves,  setMoves]  = useState(0)
  const [solved, setSolved] = useState(false)

  function handleClick(idx: number) {
    if (solved) return
    const emptyIdx = tiles.indexOf(0)
    if (!getNeighbors(emptyIdx).includes(idx)) return
    const next = [...tiles]
    ;[next[emptyIdx], next[idx]] = [next[idx], next[emptyIdx]]
    setTiles(next)
    setMoves(m => m + 1)
    if (next.every((v, i) => v === SOLVED_STATE[i])) {
      setSolved(true)
      setTimeout(onClear, 600)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-xs text-neutral-500">타일을 빈 칸으로 밀어 1–15 순서대로 맞추세요</p>
      <div className="grid grid-cols-4 gap-1.5">
        {tiles.map((tile, idx) => (
          <button
            key={idx}
            onClick={() => handleClick(idx)}
            className={[
              'w-14 h-14 rounded-lg text-lg font-bold transition-all duration-100',
              tile === 0
                ? 'invisible'
                : solved
                  ? 'bg-green-700 text-white'
                  : 'bg-neutral-700 hover:bg-neutral-600 active:scale-95 text-neutral-100',
            ].join(' ')}
          >
            {tile !== 0 && tile}
          </button>
        ))}
      </div>
      <p className="text-xs text-neutral-600">{moves}번 이동</p>
      {solved && <p className="text-sm text-green-400 font-semibold animate-pulse">✓ 클리어!</p>}
    </div>
  )
}

// ── CodePuzzle ────────────────────────────────────────────────

function CodePuzzle({ onClear }: { onClear: () => void }) {
  const [answer] = useState<number[]>(() =>
    Array.from({ length: 3 }, () => Math.floor(Math.random() * 10)),
  )
  const [digits, setDigits] = useState([0, 0, 0])
  const [hint,   setHint]   = useState('')
  const [flash,  setFlash]  = useState<'none' | 'ok' | 'fail'>('none')

  function adjust(pos: number, delta: number) {
    setDigits(prev => {
      const next = [...prev]
      next[pos] = (next[pos] + delta + 10) % 10
      return next
    })
  }

  function handleSubmit() {
    const strikes = digits.filter((d, i) => d === answer[i]).length
    if (strikes === 3) {
      setFlash('ok')
      setTimeout(onClear, 600)
      return
    }
    const remainingAnswer = answer.filter((_, i) => digits[i] !== answer[i])
    const remainingInput  = digits.filter((d, i) => d !== answer[i])
    const balls = remainingInput.reduce<{ count: number; pool: number[] }>(
      (acc, d) => {
        const idx = acc.pool.indexOf(d)
        if (idx !== -1) {
          acc.pool.splice(idx, 1)
          acc.count++
        }
        return acc
      },
      { count: 0, pool: [...remainingAnswer] },
    ).count
    setHint(`${strikes} 스트라이크, ${balls} 볼`)
    setFlash('fail')
    setTimeout(() => setFlash('none'), 600)
  }

  return (
    <div className="flex flex-col items-center gap-5">
      <p className="text-xs text-neutral-500">3자리 코드를 맞추세요</p>

      <div className={['flex gap-3 transition-all', flash === 'fail' ? 'opacity-50' : ''].join(' ')}>
        {digits.map((d, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <button onClick={() => adjust(i, 1)}
              className="w-10 h-8 bg-neutral-700 hover:bg-neutral-600 rounded text-xs text-neutral-300 transition-colors">
              ▲
            </button>
            <div className={[
              'w-10 h-12 rounded-lg flex items-center justify-center text-xl font-bold transition-colors',
              flash === 'ok' ? 'bg-green-700 text-white' : 'bg-neutral-800 text-neutral-100',
            ].join(' ')}>
              {d}
            </div>
            <button onClick={() => adjust(i, -1)}
              className="w-10 h-8 bg-neutral-700 hover:bg-neutral-600 rounded text-xs text-neutral-300 transition-colors">
              ▼
            </button>
          </div>
        ))}
      </div>

      {hint && <p className="text-xs text-yellow-400">{hint}</p>}

      <button
        onClick={handleSubmit}
        className="px-6 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
      >
        확인
      </button>
    </div>
  )
}

// ── ConnectionPuzzle ──────────────────────────────────────────

function ConnectionPuzzle({ onClear }: { onClear: () => void }) {
  const [puzzle]      = useState(() => createConnectionPuzzle())
  const [selLeft,     setSelLeft]     = useState<number | null>(null)
  const [connections, setConnections] = useState<Record<number, number>>({})
  const [wrongPair,   setWrongPair]   = useState<[number, number] | null>(null)
  const [cleared,     setCleared]     = useState(false)

  function handleLeft(idx: number) {
    if (connections[idx] !== undefined) return
    setSelLeft(idx === selLeft ? null : idx)
  }

  function handleRight(idx: number) {
    if (selLeft === null) return
    const leftWord  = puzzle.left[selLeft]
    const rightWord = puzzle.right[idx]
    if (puzzle.answer[leftWord] === rightWord) {
      const next = { ...connections, [selLeft]: idx }
      setConnections(next)
      setSelLeft(null)
      if (Object.keys(next).length === 4) {
        setCleared(true)
        setTimeout(onClear, 600)
      }
    } else {
      setWrongPair([selLeft, idx])
      setTimeout(() => { setWrongPair(null); setSelLeft(null) }, 800)
    }
  }

  const rightConnected = new Set(Object.values(connections))

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-xs text-neutral-500">관련 있는 단어를 연결하세요</p>
      <div className="flex gap-10">
        {/* Left */}
        <div className="flex flex-col gap-2">
          {puzzle.left.map((word, i) => {
            const isDone  = connections[i] !== undefined
            const isSel   = selLeft === i
            const isWrong = wrongPair?.[0] === i
            return (
              <button key={i} onClick={() => handleLeft(i)}
                className={[
                  'px-4 py-2 rounded-lg text-sm border transition-all w-28 text-center',
                  isDone  ? 'bg-green-900/40 border-green-700 text-green-300 cursor-default' :
                  isWrong ? 'bg-red-900/40 border-red-700 text-red-300' :
                  isSel   ? 'bg-red-600/20 border-red-600 text-red-300' :
                            'bg-neutral-800 border-neutral-700 text-neutral-300 hover:border-neutral-500',
                ].join(' ')}>
                {word}
              </button>
            )
          })}
        </div>

        {/* Right */}
        <div className="flex flex-col gap-2">
          {puzzle.right.map((word, i) => {
            const isDone  = rightConnected.has(i)
            const isWrong = wrongPair?.[1] === i
            return (
              <button key={i} onClick={() => handleRight(i)}
                className={[
                  'px-4 py-2 rounded-lg text-sm border transition-all w-28 text-center',
                  isDone  ? 'bg-green-900/40 border-green-700 text-green-300 cursor-default' :
                  isWrong ? 'bg-red-900/40 border-red-700 text-red-300' :
                  selLeft !== null ? 'bg-neutral-800 border-neutral-600 text-neutral-200 hover:border-red-600' :
                                    'bg-neutral-800 border-neutral-700 text-neutral-400',
                ].join(' ')}>
                {word}
              </button>
            )
          })}
        </div>
      </div>
      {cleared && <p className="text-sm text-green-400 font-semibold animate-pulse">✓ 클리어!</p>}
    </div>
  )
}

// ── MemoryPuzzle ──────────────────────────────────────────────

const MEMORY_EMOJIS = ['🔪', '💊', '🩸', '🗡️', '🔍', '📜', '🕯️', '🗝️']

function MemoryPuzzle({ onClear }: { onClear: () => void }) {
  const [cards] = useState<string[]>(() =>
    shuffled([...MEMORY_EMOJIS, ...MEMORY_EMOJIS]),
  )
  const [flipped,  setFlipped]  = useState<Set<number>>(new Set())
  const [matched,  setMatched]  = useState<Set<number>>(new Set())
  const [selected, setSelected] = useState<number[]>([])
  const [locked,   setLocked]   = useState(false)

  function handleClick(idx: number) {
    if (locked) return
    if (flipped.has(idx) || matched.has(idx)) return
    if (selected.length === 1 && selected[0] === idx) return

    const next = [...selected, idx]
    setFlipped(prev => new Set([...prev, idx]))
    setSelected(next)

    if (next.length === 2) {
      setLocked(true)
      const [a, b] = next
      if (cards[a] === cards[b]) {
        const newMatched = new Set([...matched, a, b])
        setMatched(newMatched)
        setSelected([])
        setLocked(false)
        if (newMatched.size === cards.length) setTimeout(onClear, 500)
      } else {
        setTimeout(() => {
          setFlipped(prev => {
            const s = new Set(prev)
            s.delete(a); s.delete(b)
            return s
          })
          setSelected([])
          setLocked(false)
        }, 800)
      }
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-xs text-neutral-500">같은 카드 쌍을 모두 맞추세요 ({matched.size / 2} / {MEMORY_EMOJIS.length}쌍)</p>
      <div className="grid grid-cols-4 gap-2">
        {cards.map((emoji, idx) => {
          const isFlipped  = flipped.has(idx)
          const isMatched  = matched.has(idx)
          return (
            <button
              key={idx}
              onClick={() => handleClick(idx)}
              className={[
                'w-14 h-14 rounded-lg text-2xl flex items-center justify-center transition-all duration-150 border',
                isMatched
                  ? 'bg-green-900/40 border-green-700 cursor-default'
                  : isFlipped
                    ? 'bg-neutral-700 border-neutral-500'
                    : 'bg-neutral-800 border-neutral-700 hover:border-neutral-500 hover:bg-neutral-750',
              ].join(' ')}
            >
              {isFlipped || isMatched ? emoji : <span className="text-neutral-600 font-bold text-lg">?</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── PuzzleGame ────────────────────────────────────────────────

interface PuzzleGameProps {
  locationName: string
  evidenceCount: number
  onComplete: (stagesCleared: number) => void
  onExit: () => void
}

function PuzzleGame({ locationName, evidenceCount, onComplete, onExit }: PuzzleGameProps) {
  const PUZZLE_TYPES: PuzzleType[] = ['sliding', 'code', 'connection', 'memory']

  const [timeLeft,      setTimeLeft]      = useState(60)
  const [stagesCleared, setStagesCleared] = useState(0)
  const [puzzleType,    setPuzzleType]    = useState<PuzzleType>(
    () => PUZZLE_TYPES[Math.floor(Math.random() * 4)],
  )
  const [puzzleKey, setPuzzleKey] = useState(0)
  const [done,      setDone]      = useState(false)

  // Use refs to avoid stale closures in the timer
  const stagesClearedRef = useRef(0)
  const onCompleteRef    = useRef(onComplete)
  useEffect(() => { onCompleteRef.current = onComplete }, [onComplete])

  useEffect(() => {
    if (done) return
    const id = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(id)
          setDone(true)
          onCompleteRef.current(stagesClearedRef.current)
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [done])

  function handlePuzzleClear() {
    stagesClearedRef.current += 1
    setStagesCleared(stagesClearedRef.current)

    if (stagesClearedRef.current >= 5) {
      setDone(true)
      onCompleteRef.current(stagesClearedRef.current)
      return
    }

    // Next random puzzle
    setPuzzleType(PUZZLE_TYPES[Math.floor(Math.random() * 4)])
    setPuzzleKey(k => k + 1)
  }

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const ss = String(timeLeft % 60).padStart(2, '0')
  const isWarning = timeLeft <= 30

  if (done) {
    return (
      <div className="flex items-center justify-center h-full text-sm text-neutral-400">
        결과 처리 중...
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto p-6">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-bold text-neutral-100">{locationName} 조사</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            퍼즐을 풀어 증거를 수집하세요 · 스테이지 {stagesCleared} / 5
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span className={[
            'font-mono text-2xl font-bold tabular-nums transition-colors',
            isWarning ? 'text-red-400 animate-pulse' : 'text-neutral-200',
          ].join(' ')}>
            {mm}:{ss}
          </span>
          <button onClick={onExit}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-neutral-500 border border-neutral-700 rounded-md hover:text-neutral-200 hover:border-neutral-500 transition-colors">
            <ArrowLeft size={12} /> 나가기
          </button>
        </div>
      </div>

      {/* Stage indicator */}
      <div className="flex items-center gap-2 mb-6">
        <span className="text-xs text-neutral-500">스테이지</span>
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className={[
            'w-2 h-2 rounded-full transition-colors',
            i < stagesCleared ? 'bg-green-500' : i === stagesCleared ? 'bg-red-500' : 'bg-neutral-700',
          ].join(' ')} />
        ))}
      </div>

      {/* Puzzle area */}
      <div className="flex-1 flex items-center justify-center bg-[#1a1a1a] border border-neutral-800 rounded-xl p-8">
        {puzzleType === 'sliding'    && <SlidingPuzzle    key={puzzleKey} onClear={handlePuzzleClear} />}
        {puzzleType === 'code'       && <CodePuzzle       key={puzzleKey} onClear={handlePuzzleClear} />}
        {puzzleType === 'connection' && <ConnectionPuzzle key={puzzleKey} onClear={handlePuzzleClear} />}
        {puzzleType === 'memory'     && <MemoryPuzzle     key={puzzleKey} onClear={handlePuzzleClear} />}
      </div>
    </div>
  )
}

// ── InvestigationPhase ────────────────────────────────────────

export default function InvestigationPhase({ room, roomId, userId, token, phase, myEvidences, phaseVoteCount, phaseVoteTotal, phaseVoteRequired, phaseCountdownEndsAt }: Props) {
  const [stage,            setStage]            = useState<Stage>('select')
  const [selectedLoc,      setSelectedLoc]      = useState<{ id: string; name: string; evidenceCount: number } | null>(null)
  const [visitedLocIds,    setVisitedLocIds]     = useState<Set<string>>(new Set())
  const [foundEvidences,   setFoundEvidences]    = useState<GameEvidence[]>([])
  const [searching,        setSearching]         = useState(false)
  const [countdownSecs,    setCountdownSecs]     = useState<number | null>(null)

  useEffect(() => {
    if (!phaseCountdownEndsAt) { setCountdownSecs(null); return }
    const tick = () => setCountdownSecs(Math.max(0, Math.floor((phaseCountdownEndsAt - Date.now()) / 1000)))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [phaseCountdownEndsAt])

  if (!room || !room.scenario) {
    return (
      <div className="flex items-center justify-center h-full text-sm text-neutral-500">
        시나리오 정보를 불러오는 중...
      </div>
    )
  }

  const currentPhaseNum = phase === 'investigation1' ? 1 : 2
  const locations = (room.scenario?.locations ?? []).filter(l => l.searchable)

  function isLocked(locId: string, unlockedBy?: string): boolean {
    if (!unlockedBy) return false
    return !myEvidences.some(e => e.id === unlockedBy)
  }

  function handleSelectLocation(loc: { id: string; name: string; unlockedBy?: string }) {
    if (isLocked(loc.id, loc.unlockedBy)) return
    const evidenceCount = (room.scenario?.evidences ?? []).filter(
      e => e.locationId === loc.id && (!e.phase || e.phase <= currentPhaseNum),
    ).length
    setSelectedLoc({ id: loc.id, name: loc.name, evidenceCount })
    setStage('puzzle')
  }

  function handlePuzzleComplete(stagesCleared: number) {
    if (!selectedLoc) return
    setSearching(true)
    setStage('result')

    const socket = connectSocket(token)
    const collected: GameEvidence[] = []

    const onFound  = (d: { evidence: GameEvidence }) => { collected.push(d.evidence) }
    const onPublic = (d: { evidence: GameEvidence }) => { collected.push(d.evidence) }
    const onResult = () => {
      socket.off('game:evidence_found',  onFound)
      socket.off('game:evidence_public', onPublic)
      socket.off('game:search_result',   onResult)
      setFoundEvidences([...collected])
      setVisitedLocIds(prev => new Set([...prev, selectedLoc!.id]))
      setSearching(false)
    }

    socket.on('game:evidence_found',  onFound)
    socket.on('game:evidence_public', onPublic)
    socket.on('game:search_result',   onResult)

    socket.emit('game:search_location', { roomId, userId, locationId: selectedLoc.id, stagesCleared })
  }

  function handleBackToSelect() {
    setFoundEvidences([])
    setSelectedLoc(null)
    setStage('select')
  }

  // ── Puzzle stage ──
  if (stage === 'puzzle' && selectedLoc) {
    return (
      <PuzzleGame
        locationName={selectedLoc.name}
        evidenceCount={selectedLoc.evidenceCount}
        onComplete={handlePuzzleComplete}
        onExit={handleBackToSelect}
      />
    )
  }

  // ── Result stage ──
  if (stage === 'result') {
    return (
      <div className="flex flex-col h-full overflow-y-auto p-6 max-w-2xl mx-auto w-full">
        <h2 className="text-lg font-bold text-neutral-100 mb-1">
          {selectedLoc?.name} 조사 완료!
        </h2>
        <p className="text-xs text-neutral-500 mb-6">
          {searching ? '증거를 분석하는 중...' : `${foundEvidences.length}개의 단서를 획득했습니다`}
        </p>

        {searching ? (
          <div className="flex items-center justify-center py-12 text-sm text-neutral-500">
            처리 중...
          </div>
        ) : (
          <>
            {foundEvidences.length === 0 ? (
              <div className="py-10 text-center text-sm text-neutral-600 border border-dashed border-neutral-800 rounded-xl">
                발견된 증거가 없습니다
              </div>
            ) : (
              <div className="space-y-2 mb-6">
                {foundEvidences.map(e => (
                  <div key={e.id} className="p-3 rounded-lg border border-neutral-700 bg-[#1a1a1a]">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-neutral-100">{e.name}</span>
                      {e.isCritical && (
                        <span className="text-[10px] text-red-400">★ 핵심</span>
                      )}
                    </div>
                    {e.description && (
                      <p className="text-xs text-neutral-500 mt-1 leading-relaxed">{e.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={handleBackToSelect}
              className="flex items-center gap-2 px-5 py-2.5 text-sm bg-neutral-700 hover:bg-neutral-600 text-neutral-200 rounded-md transition-colors self-start"
            >
              <ArrowLeft size={14} /> 다른 장소 조사하기
            </button>
          </>
        )}
      </div>
    )
  }

  // ── Select stage ──
  return (
    <div className="flex flex-col h-full overflow-y-auto p-6">
      <h2 className="text-lg font-bold text-neutral-100 mb-1">조사할 장소를 선택하세요</h2>
      <p className="text-xs text-neutral-500 mb-6">2분 동안 퍼즐을 풀어 증거를 수집합니다</p>

      {locations.length === 0 ? (
        <div className="flex items-center justify-center py-16 border border-dashed border-neutral-800 rounded-xl text-sm text-neutral-600">
          조사 가능한 장소가 없습니다
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {locations.map(loc => {
            const locked  = isLocked(loc.id, loc.unlockedBy)
            const visited = visitedLocIds.has(loc.id)
            const evCount = (room.scenario?.evidences ?? []).filter(
              e => e.locationId === loc.id && (!e.phase || e.phase <= currentPhaseNum),
            ).length

            return (
              <div
                key={loc.id}
                className={[
                  'bg-[#1a1a1a] border rounded-xl p-4 flex flex-col gap-3 transition-colors',
                  locked  ? 'border-neutral-800 opacity-50' :
                  visited ? 'border-green-800 bg-green-950/10' :
                            'border-neutral-800 hover:border-neutral-600 cursor-pointer',
                ].join(' ')}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-neutral-100">{loc.name}</p>
                  {locked  && <Lock size={14} className="text-neutral-600 shrink-0 mt-0.5" />}
                  {visited && <CheckCircle size={14} className="text-green-500 shrink-0 mt-0.5" />}
                </div>

                <p className="text-xs text-neutral-500 leading-relaxed line-clamp-2">{loc.description}</p>

                <div className="flex items-center justify-between mt-auto">
                  <span className="text-[10px] text-neutral-600">증거 최대 {evCount}개</span>
                  {visited ? (
                    <span className="text-[10px] text-green-500">완료</span>
                  ) : (
                    <button
                      onClick={() => handleSelectLocation(loc)}
                      disabled={locked}
                      className="px-3 py-1 text-xs bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-md transition-colors"
                    >
                      조사하기
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Phase vote */}
      <div className="mt-8 pt-6 border-t border-neutral-800">
        {countdownSecs !== null ? (
          <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-green-950/30 border border-green-800/50">
            <span className="text-xs text-green-400 font-medium">
              과반수 동의! {countdownSecs}초 후 다음 단계로 이동합니다
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-neutral-400 font-medium">다음 단계로 이동 투표</p>
              <p className="text-[11px] text-neutral-600 mt-0.5">
                {phaseVoteCount}/{phaseVoteTotal || room.players.length}명 동의
                {` (${phaseVoteRequired || Math.ceil(room.players.length / 2)}명 이상이면 60초 후 이동)`}
              </p>
            </div>
            <button
              onClick={() => connectSocket(token).emit('game:phase_vote', { roomId, userId })}
              className="px-4 py-2 text-xs text-neutral-200 bg-neutral-700 hover:bg-neutral-600 border border-neutral-600 rounded-md transition-colors shrink-0"
            >
              다음 단계로 →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
