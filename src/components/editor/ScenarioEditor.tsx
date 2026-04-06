import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { Upload, CheckCircle, AlertTriangle, XCircle, FileText, Users, MapPin, Search, Zap, Eye } from 'lucide-react'
import type { Scenario } from '../../types/scenario'
import { validateScenario, exportToJson, downloadJson } from '../../utils/exportScenario'
import { scenarios } from '../../lib/api'
import MetaForm         from './sections/MetaForm'
import CharacterSection from './sections/CharacterSection'
import LocationSection  from './sections/LocationSection'
import EvidenceSection  from './sections/EvidenceSection'
import TrapSection      from './sections/TrapSection'
import TruthSection     from './sections/TruthSection'

const DRAFT_KEY = 'crime-scene-editor-draft'

const DEFAULT_SCENARIO: Scenario = {
  meta: {
    id: '',
    version: '1.0.0',
    title: '',
    genre: 'mystery',
    playerCount: { min: 4, max: 6 },
    estimatedMinutes: 90,
    language: 'ko',
    createdAt: '',
  },
  characters: [],
  locations: [],
  evidences: [],
  traps: [],
  phases: {},
  truth: {
    culpritId: '',
    motive: '',
    method: '',
    ending: '',
  },
}

type SectionId = 'meta' | 'characters' | 'locations' | 'evidences' | 'traps' | 'truth'

// ── PublishModal ──────────────────────────────────────────────

interface PublishModalProps {
  onClose: () => void
  onPublish: (price: number, thumbnail: string, description: string) => Promise<void>
}

function PublishModal({ onClose, onPublish }: PublishModalProps) {
  const [thumbnail,   setThumbnail]   = useState('')
  const [description, setDescription] = useState('')
  const [price,       setPrice]       = useState(0)
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState('')

  async function handleSubmit() {
    setError('')
    setLoading(true)
    try {
      await onPublish(price, thumbnail, description)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-[#1a1a1a] border border-neutral-700 rounded-xl p-6 w-full max-w-md shadow-2xl">
        <h3 className="text-base font-semibold text-neutral-100 mb-5">시나리오 게시</h3>

        {/* Error */}
        {error && (
          <p className="mb-4 text-xs text-red-400 bg-red-950/30 border border-red-900 rounded px-3 py-2">
            {error}
          </p>
        )}

        {/* Thumbnail */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">썸네일 URL</label>
          <input
            type="text"
            value={thumbnail}
            onChange={e => setThumbnail(e.target.value)}
            placeholder="https://..."
            className="w-full bg-[#0f0f0f] border border-neutral-700 rounded-md px-3 py-2 text-neutral-100 text-sm placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors"
          />
          {thumbnail && (
            <img
              src={thumbnail}
              alt="썸네일 미리보기"
              className="mt-2 w-full h-32 object-cover rounded-lg border border-neutral-800"
              onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
          )}
        </div>

        {/* Description */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-neutral-400">판매 설명</label>
            <span className="text-xs text-neutral-600">{description.length}/200</span>
          </div>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            maxLength={200}
            placeholder="플레이어들에게 이 시나리오를 소개해주세요"
            className="w-full bg-[#0f0f0f] border border-neutral-700 rounded-md px-3 py-2 text-neutral-100 text-sm placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors resize-none h-20"
          />
        </div>

        {/* Price */}
        <div className="mb-6">
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">가격 (원)</label>
          <input
            type="number"
            min={0}
            value={price}
            onChange={e => setPrice(Math.max(0, Number(e.target.value)))}
            className="w-full bg-[#0f0f0f] border border-neutral-700 rounded-md px-3 py-2 text-neutral-100 text-sm placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors"
          />
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 py-2 text-sm bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 text-neutral-300 rounded-md transition-colors"
          >
            취소
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 py-2 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-md transition-colors"
          >
            {loading ? '게시 중...' : '게시하기'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── ScenarioEditor ────────────────────────────────────────────

export default function ScenarioEditor() {
  const [activeSection,     setActiveSection]     = useState<SectionId>('meta')
  const [showRestoreModal,  setShowRestoreModal]   = useState(false)
  const [pendingDraft,      setPendingDraft]       = useState<Scenario | null>(null)
  const [showPublishModal,  setShowPublishModal]   = useState(false)
  const [toast,             setToast]             = useState('')
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const navigate = useNavigate()

  const { control, watch, reset, setValue } = useForm<Scenario>({
    defaultValues: DEFAULT_SCENARIO,
  })

  // Draft restore on mount
  useEffect(() => {
    const saved = localStorage.getItem(DRAFT_KEY)
    if (!saved) return
    try {
      const draft = JSON.parse(saved) as Scenario
      setPendingDraft(draft)
      setShowRestoreModal(true)
    } catch {
      localStorage.removeItem(DRAFT_KEY)
    }
  }, [])

  // Auto-save with 1s debounce
  useEffect(() => {
    const subscription = watch((values) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(values))
      }, 1000)
    })
    return () => {
      subscription.unsubscribe()
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [watch])

  const formValues = watch()
  const validation = validateScenario(formValues as Scenario)

  const navItems: { id: SectionId; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'meta',       label: '기본 정보', icon: <FileText size={15} /> },
    { id: 'characters', label: '캐릭터',    icon: <Users    size={15} />, count: formValues.characters?.length  ?? 0 },
    { id: 'locations',  label: '장소',      icon: <MapPin   size={15} />, count: formValues.locations?.length   ?? 0 },
    { id: 'evidences',  label: '증거',      icon: <Search   size={15} />, count: formValues.evidences?.length   ?? 0 },
    { id: 'traps',      label: '트랩',      icon: <Zap      size={15} />, count: formValues.traps?.length       ?? 0 },
    { id: 'truth',      label: '진실',      icon: <Eye      size={15} /> },
  ]

  function handleExport() {
    const json  = exportToJson(formValues as Scenario)
    const title = (formValues.meta?.title || 'scenario').replace(/\s+/g, '_')
    downloadJson(`${title}.json`, json)
  }

  function renderSection() {
    const props = { control, watch }
    switch (activeSection) {
      case 'meta':       return <MetaForm         {...props} />
      case 'characters': return <CharacterSection {...props} />
      case 'locations':  return <LocationSection  {...props} />
      case 'evidences':  return <EvidenceSection  {...props} />
      case 'traps':      return <TrapSection      {...props} setValue={setValue} />
      case 'truth':      return <TruthSection     {...props} />
    }
  }

  const title = formValues.meta?.title || '제목 없음'

  return (
    <div className="flex flex-col h-screen bg-[#0f0f0f] text-neutral-100">

      {/* ── Header ── */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-neutral-800 bg-[#1a1a1a] shrink-0">
        <h1 className="text-sm font-semibold text-neutral-100 truncate max-w-xs">{title}</h1>

        <div className="flex items-center gap-3">
          {/* Validation badge */}
          {validation.errors.length > 0 ? (
            <div className="relative group">
              <span className="flex items-center gap-1.5 text-xs text-red-400 bg-red-950/40 border border-red-800 rounded-full px-2.5 py-1 cursor-default">
                <XCircle size={12} />
                오류 {validation.errors.length}개
              </span>
              <div className="absolute right-0 top-full mt-1.5 hidden group-hover:block z-50 w-72 bg-[#1a1a1a] border border-red-900 rounded-lg p-3 shadow-xl">
                <p className="text-xs font-semibold text-red-400 mb-2">해결해야 할 오류</p>
                <ul className="space-y-1.5">
                  {validation.errors.map((err, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-neutral-300">
                      <span className="text-red-500 mt-0.5 shrink-0">•</span>
                      {err}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : validation.warnings.length > 0 ? (
            <div className="relative group">
              <span className="flex items-center gap-1.5 text-xs text-yellow-400 bg-yellow-950/40 border border-yellow-800 rounded-full px-2.5 py-1 cursor-default">
                <AlertTriangle size={12} />
                경고 {validation.warnings.length}개
              </span>
              <div className="absolute right-0 top-full mt-1.5 hidden group-hover:block z-50 w-72 bg-[#1a1a1a] border border-yellow-900 rounded-lg p-3 shadow-xl">
                <p className="text-xs font-semibold text-yellow-400 mb-2">권장 사항</p>
                <ul className="space-y-1.5">
                  {validation.warnings.map((w, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-neutral-300">
                      <span className="text-yellow-500 mt-0.5 shrink-0">•</span>
                      {w}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <span className="flex items-center gap-1.5 text-xs text-green-400 bg-green-950/40 border border-green-800 rounded-full px-2.5 py-1">
              <CheckCircle size={12} />
              유효
            </span>
          )}

          <button
            onClick={() => setShowPublishModal(true)}
            disabled={validation.errors.length > 0}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-md transition-colors"
          >
            <Upload size={14} />
            저장 및 판매
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">

        {/* ── Sidebar ── */}
        <aside className="w-56 shrink-0 bg-[#1a1a1a] border-r border-neutral-800 flex flex-col py-3">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`
                flex items-center justify-between px-4 py-2.5 text-sm transition-colors
                ${activeSection === item.id
                  ? 'bg-red-600/10 text-red-400 border-r-2 border-red-600'
                  : 'text-neutral-400 hover:text-neutral-100 hover:bg-white/5'}
              `}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                {item.label}
              </span>
              {item.count !== undefined && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                  activeSection === item.id
                    ? 'bg-red-600/20 text-red-400'
                    : 'bg-neutral-800 text-neutral-500'
                }`}>
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </aside>

        {/* ── Main ── */}
        <main className="flex-1 overflow-y-auto">
          {renderSection()}
        </main>
      </div>

      {/* ── Draft Restore Modal ── */}
      {showRestoreModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-[#1a1a1a] border border-neutral-700 rounded-xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-base font-semibold text-neutral-100 mb-2">저장된 초안 발견</h3>
            <p className="text-sm text-neutral-400 mb-5">
              이전에 작업하던 시나리오가 있습니다. 불러오시겠습니까?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  if (pendingDraft) reset(pendingDraft)
                  setShowRestoreModal(false)
                }}
                className="flex-1 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
              >
                불러오기
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem(DRAFT_KEY)
                  setShowRestoreModal(false)
                }}
                className="flex-1 py-2 text-sm bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-md transition-colors"
              >
                새로 시작
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Publish Modal ── */}
      {showPublishModal && (
        <PublishModal
          onClose={() => setShowPublishModal(false)}
          onPublish={async (price, thumbnail, description) => {
            const scenario = formValues as Scenario
            const v = validateScenario(scenario)
            if (v.errors.length > 0) throw new Error(v.errors[0])
            await scenarios.publish(scenario, price, thumbnail, description)
            setShowPublishModal(false)
            handleExport()
            setToast('게시 완료!')
            setTimeout(() => navigate('/lobby'), 1500)
          }}
        />
      )}

      {/* ── Toast ── */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-green-900 border border-green-700 text-green-300 text-sm shadow-xl">
          {toast}
        </div>
      )}
    </div>
  )
}
