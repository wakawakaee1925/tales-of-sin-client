import { useState } from 'react'
import { Controller, useFieldArray } from 'react-hook-form'
import type { Control, UseFormWatch } from 'react-hook-form'
import { Plus, ChevronDown, ChevronRight, Trash2, CheckCircle, AlertTriangle, Lock } from 'lucide-react'
import type { Scenario } from '../../../types/scenario'
import { createEmptyCharacter } from '../../../types/scenario'

interface Props {
  control: Control<Scenario>
  watch: UseFormWatch<Scenario>
}

// ── Role config ───────────────────────────────────────────────

const ROLE = {
  detective: {
    label: '탐정',
    avatarBg: 'bg-blue-600',
    badge: 'bg-blue-950/40 text-blue-400 border border-blue-800',
    radioSelected: 'border-blue-500 text-blue-400',
    radioText: 'text-blue-400',
    desc: '투표권 2개 보유',
  },
  culprit: {
    label: '범인',
    avatarBg: 'bg-red-600',
    badge: 'bg-red-950/40 text-red-400 border border-red-800',
    radioSelected: 'border-red-500 text-red-400',
    radioText: 'text-red-400',
    desc: '트랩 카드 사용 가능',
  },
  suspect: {
    label: '용의자',
    avatarBg: 'bg-neutral-600',
    badge: 'bg-neutral-800 text-neutral-400 border border-neutral-700',
    radioSelected: 'border-neutral-400 text-neutral-300',
    radioText: 'text-neutral-300',
    desc: '기본 역할',
  },
} as const

type RoleKey = keyof typeof ROLE

const inputCls =
  'w-full bg-[#0f0f0f] border border-neutral-700 rounded-md px-3 py-2 text-neutral-100 text-sm ' +
  'placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors'
const labelCls = 'block text-xs font-medium text-neutral-400 mb-1.5'

// ── CharacterEditPanel ────────────────────────────────────────

interface PanelProps {
  control: Control<Scenario>
  watch: UseFormWatch<Scenario>
  index: number
  onDelete: () => void
}

function CharacterEditPanel({ control, watch, index, onDelete }: PanelProps) {
  const [imageOpen, setImageOpen] = useState(false)

  const characters = watch('characters') ?? []
  const currentRole = characters[index]?.role as RoleKey | undefined

  const hasDetective = characters.some((c, i) => c.role === 'detective' && i !== index)
  const hasCulprit   = characters.some((c, i) => c.role === 'culprit'   && i !== index)

  // watched counters (cast needed for dynamic paths)
  const publicInfo = (watch(`characters.${index}.publicInfo` as any) ?? '') as string
  const secretInfo = (watch(`characters.${index}.secretInfo` as any) ?? '') as string
  const alibi      = (watch(`characters.${index}.alibi`      as any) ?? '') as string
  const goal       = (watch(`characters.${index}.goal`       as any) ?? '') as string

  const { fields: relFields, append: appendRel, remove: removeRel } = useFieldArray({
    control: control as any,
    name: `characters.${index}.relationships` as any,
  })

  const roleOptions: { value: RoleKey; disabled: boolean }[] = [
    { value: 'detective', disabled: hasDetective && currentRole !== 'detective' },
    { value: 'culprit',   disabled: hasCulprit   && currentRole !== 'culprit'   },
    { value: 'suspect',   disabled: false },
  ]

  return (
    <div className="p-6 space-y-6 max-w-2xl">

      {/* Name */}
      <div>
        <label className={labelCls}>이름 *</label>
        <Controller
          control={control}
          name={`characters.${index}.name` as any}
          render={({ field }) => (
            <input {...field} className={inputCls} placeholder="캐릭터 이름" />
          )}
        />
      </div>

      {/* Role */}
      <div>
        <label className={labelCls}>역할 *</label>
        <Controller
          control={control}
          name={`characters.${index}.role` as any}
          render={({ field }) => (
            <div className="flex gap-3">
              {roleOptions.map(opt => {
                const cfg      = ROLE[opt.value]
                const selected = field.value === opt.value
                return (
                  <label
                    key={opt.value}
                    className={[
                      'flex-1 flex flex-col gap-1 p-3 rounded-lg border transition-all',
                      opt.disabled
                        ? 'opacity-40 cursor-not-allowed'
                        : 'cursor-pointer hover:border-neutral-500',
                      selected ? cfg.radioSelected : 'border-neutral-700',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      value={opt.value}
                      checked={selected}
                      disabled={opt.disabled}
                      onChange={() => !opt.disabled && field.onChange(opt.value)}
                    />
                    <span className={`text-sm font-medium ${selected ? cfg.radioText : 'text-neutral-300'}`}>
                      {cfg.label}
                    </span>
                    <span className="text-xs text-neutral-500">{cfg.desc}</span>
                    {opt.disabled && (
                      <span className="text-[10px] text-neutral-600">이미 지정됨</span>
                    )}
                  </label>
                )
              })}
            </div>
          )}
        />
      </div>

      {/* Image (accordion) */}
      <div className="border border-neutral-800 rounded-lg overflow-hidden">
        <button
          type="button"
          onClick={() => setImageOpen(o => !o)}
          className="w-full flex items-center justify-between px-4 py-3 text-sm text-neutral-300 hover:bg-white/5 transition-colors"
        >
          <span>이미지 설정</span>
          {imageOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>
        {imageOpen && (
          <div className="px-4 pb-4 pt-4 space-y-4 border-t border-neutral-800">
            <div>
              <label className={labelCls}>이미지 URL</label>
              <Controller
                control={control}
                name={`characters.${index}.image.scenarioUrl` as any}
                render={({ field }) => (
                  <input {...field} value={field.value ?? ''} className={inputCls} placeholder="https://..." />
                )}
              />
            </div>
            <div>
              <label className={labelCls}>AI 이미지 생성 프롬프트</label>
              <Controller
                control={control}
                name={`characters.${index}.image.aiPrompt` as any}
                render={({ field }) => (
                  <textarea
                    {...field}
                    value={field.value ?? ''}
                    className={`${inputCls} resize-none h-16`}
                    placeholder="a detective in a dark room, noir style..."
                  />
                )}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-neutral-400">플레이어 프로필 이미지 사용</span>
              <Controller
                control={control}
                name={`characters.${index}.image.usePlayerProfile` as any}
                render={({ field }) => (
                  <button
                    type="button"
                    onClick={() => field.onChange(!field.value)}
                    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                      field.value ? 'bg-red-600' : 'bg-neutral-600'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        field.value ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                )}
              />
            </div>
            <div>
              <label className={labelCls}>Fallback 이니셜 (최대 2자)</label>
              <Controller
                control={control}
                name={`characters.${index}.image.fallback` as any}
                render={({ field }) => (
                  <input {...field} value={field.value ?? ''} className={inputCls} maxLength={2} placeholder="홍" />
                )}
              />
            </div>
          </div>
        )}
      </div>

      {/* publicInfo */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-neutral-400">
            공개 정보 * <span className="text-neutral-600">— 모든 플레이어에게 공개</span>
          </label>
          <span className="text-xs text-neutral-600">{publicInfo.length}/500</span>
        </div>
        <Controller
          control={control}
          name={`characters.${index}.publicInfo` as any}
          render={({ field }) => (
            <textarea
              {...field}
              className={`${inputCls} resize-none h-24`}
              maxLength={500}
              placeholder="다른 플레이어들이 알 수 있는 공개 정보"
            />
          )}
        />
      </div>

      {/* secretInfo */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="flex items-center gap-1.5 text-xs font-medium text-red-400">
            <Lock size={11} />
            비밀 정보 * <span className="text-neutral-600 font-normal">— 본인에게만 공개</span>
          </label>
          <span className="text-xs text-neutral-600">{secretInfo.length}/500</span>
        </div>
        <Controller
          control={control}
          name={`characters.${index}.secretInfo` as any}
          render={({ field }) => (
            <textarea
              {...field}
              className={`${inputCls} resize-none h-24 border-red-800 bg-red-950/20 focus:border-red-600`}
              maxLength={500}
              placeholder="본인만 알고 있는 비밀 정보"
            />
          )}
        />
      </div>

      {/* alibi */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-neutral-400">알리바이 *</label>
          <span className="text-xs text-neutral-600">{alibi.length}/300</span>
        </div>
        <Controller
          control={control}
          name={`characters.${index}.alibi` as any}
          render={({ field }) => (
            <textarea
              {...field}
              className={`${inputCls} resize-none h-20`}
              maxLength={300}
              placeholder="사건 당시의 알리바이"
            />
          )}
        />
      </div>

      {/* goal */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-neutral-400">
            목표 <span className="text-neutral-600">(선택)</span>
          </label>
          <span className="text-xs text-neutral-600">{goal.length}/200</span>
        </div>
        <Controller
          control={control}
          name={`characters.${index}.goal` as any}
          render={({ field }) => (
            <textarea
              {...field}
              value={field.value ?? ''}
              className={`${inputCls} resize-none h-16`}
              maxLength={200}
              placeholder="이 캐릭터의 목표"
            />
          )}
        />
      </div>

      {/* Relationships */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs font-medium text-neutral-400">관계</label>
          <button
            type="button"
            onClick={() => appendRel({ targetId: '', description: '' })}
            className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300 transition-colors"
          >
            <Plus size={12} /> 관계 추가
          </button>
        </div>
        <div className="space-y-2">
          {relFields.map((rel, ri) => (
            <div key={rel.id} className="flex gap-2 items-center">
              <Controller
                control={control}
                name={`characters.${index}.relationships.${ri}.targetId` as any}
                render={({ field }) => (
                  <select {...field} className={`${inputCls} w-36 shrink-0`}>
                    <option value="">대상 선택</option>
                    {characters.map((c, ci) =>
                      ci !== index ? (
                        <option key={c.id} value={c.id}>
                          {c.name || `캐릭터 ${ci + 1}`}
                        </option>
                      ) : null
                    )}
                  </select>
                )}
              />
              <Controller
                control={control}
                name={`characters.${index}.relationships.${ri}.description` as any}
                render={({ field }) => (
                  <input
                    {...field}
                    className={`${inputCls} flex-1`}
                    placeholder="관계 설명 (예: 연인, 상사, 원수)"
                  />
                )}
              />
              <button
                type="button"
                onClick={() => removeRel(ri)}
                className="p-2 text-neutral-600 hover:text-red-400 transition-colors shrink-0"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          {relFields.length === 0 && (
            <p className="text-xs text-neutral-600 py-2">관계가 없습니다</p>
          )}
        </div>
      </div>

      {/* Delete */}
      <div className="flex justify-end pt-4 border-t border-neutral-800">
        <button
          type="button"
          onClick={onDelete}
          className="flex items-center gap-1.5 text-sm text-red-700 hover:text-red-500 transition-colors"
        >
          <Trash2 size={14} /> 이 캐릭터 삭제
        </button>
      </div>
    </div>
  )
}

// ── CharacterSection ──────────────────────────────────────────

export default function CharacterSection({ control, watch }: Props) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  const { fields, append, remove } = useFieldArray({ control, name: 'characters' })
  const characters = watch('characters') ?? []

  function addCharacter() {
    const newIndex = fields.length
    append(createEmptyCharacter() as any)
    setSelectedIndex(newIndex)
  }

  function removeCharacter(index: number) {
    remove(index)
    setSelectedIndex(prev => {
      if (prev === null || prev < index) return prev
      if (prev === index) return null
      return prev - 1
    })
  }

  const hasEnough = characters.length >= 4

  return (
    <div className="flex h-full overflow-hidden">

      {/* ── Left panel ── */}
      <div className="w-72 shrink-0 bg-[#1a1a1a] border-r border-neutral-800 flex flex-col">
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {fields.map((field, i) => {
            const char     = characters[i]
            if (!char) return null
            const role     = (char.role ?? 'suspect') as RoleKey
            const cfg      = ROLE[role]
            const initials = char.image?.fallback || char.name?.slice(0, 2) || '?'

            return (
              <button
                key={field.id}
                type="button"
                onClick={() => setSelectedIndex(i)}
                className={[
                  'w-full flex items-center gap-3 p-3 rounded-lg border text-left transition-all',
                  selectedIndex === i
                    ? 'border-red-600 bg-red-950/10'
                    : 'border-neutral-800 hover:border-neutral-600 bg-[#0f0f0f]',
                ].join(' ')}
              >
                <div
                  className={`w-9 h-9 rounded-full ${cfg.avatarBg} flex items-center justify-center text-xs font-bold text-white shrink-0`}
                >
                  {initials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm truncate ${char.name ? 'text-neutral-100' : 'text-neutral-600'}`}>
                    {char.name || '이름 없음'}
                  </p>
                  <span className={`inline-block mt-0.5 text-[10px] px-1.5 py-0.5 rounded-full ${cfg.badge}`}>
                    {cfg.label}
                  </span>
                </div>
              </button>
            )
          })}

          {fields.length === 0 && (
            <p className="text-xs text-neutral-600 text-center py-6">캐릭터가 없습니다</p>
          )}
        </div>

        {/* Add button + count status */}
        <div className="p-3 border-t border-neutral-800 space-y-2">
          {characters.length > 0 && (
            <div
              className={`flex items-center gap-1.5 text-xs ${
                hasEnough ? 'text-green-400' : 'text-yellow-400'
              }`}
            >
              {hasEnough ? (
                <><CheckCircle size={12} /> 캐릭터 {characters.length}명</>
              ) : (
                <><AlertTriangle size={12} /> {characters.length}명 (4명 이상 권장)</>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={addCharacter}
            className="w-full flex items-center justify-center gap-2 py-2 text-sm border border-dashed border-neutral-700 text-neutral-400 hover:border-red-600 hover:text-red-400 rounded-lg transition-colors"
          >
            <Plus size={14} /> 캐릭터 추가
          </button>
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 overflow-y-auto">
        {selectedIndex === null || selectedIndex >= characters.length ? (
          <div className="flex items-center justify-center h-full text-neutral-600 text-sm">
            캐릭터를 선택하거나 추가하세요
          </div>
        ) : (
          <CharacterEditPanel
            control={control}
            watch={watch}
            index={selectedIndex}
            onDelete={() => removeCharacter(selectedIndex)}
          />
        )}
      </div>
    </div>
  )
}
