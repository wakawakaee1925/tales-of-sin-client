import { useState } from 'react'
import { Controller, useFieldArray } from 'react-hook-form'
import type { Control, UseFormWatch } from 'react-hook-form'
import { Plus, Trash2, Globe, Lock } from 'lucide-react'
import type { Scenario } from '../../../types/scenario'
import { createEmptyEvidence } from '../../../types/scenario'

interface Props {
  control: Control<Scenario>
  watch: UseFormWatch<Scenario>
}

const inputCls =
  'w-full bg-[#0f0f0f] border border-neutral-700 rounded-md px-3 py-2 text-neutral-100 text-sm ' +
  'placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors'
const labelCls = 'block text-xs font-medium text-neutral-400 mb-1.5'

// ── EvidenceEditPanel ─────────────────────────────────────────

interface PanelProps {
  control: Control<Scenario>
  watch: UseFormWatch<Scenario>
  index: number
  onDelete: () => void
}

function EvidenceEditPanel({ control, watch, index, onDelete }: PanelProps) {
  const locations   = watch('locations')  ?? []
  const description = (watch(`evidences.${index}.description` as any) ?? '') as string
  const hint        = (watch(`evidences.${index}.hint`        as any) ?? '') as string
  const isCritical  = (watch(`evidences.${index}.isCritical`  as any) ?? false) as boolean

  return (
    <div className="p-6 space-y-6 max-w-2xl">

      {/* name */}
      <div>
        <label className={labelCls}>증거 이름 *</label>
        <Controller
          control={control}
          name={`evidences.${index}.name` as any}
          render={({ field }) => (
            <input {...field} className={inputCls} placeholder="증거 이름" maxLength={60} />
          )}
        />
      </div>

      {/* locationId */}
      <div>
        <label className={labelCls}>발견 장소 *</label>
        <Controller
          control={control}
          name={`evidences.${index}.locationId` as any}
          render={({ field }) => (
            <select {...field} value={field.value ?? ''} className={inputCls}>
              <option value="">장소 선택</option>
              {locations.length === 0 ? (
                <option disabled>장소를 먼저 추가하세요</option>
              ) : (
                locations.map(loc => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name || `장소 ${loc.id}`}
                  </option>
                ))
              )}
            </select>
          )}
        />
      </div>

      {/* description */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-neutral-400">설명 *</label>
          <span className="text-xs text-neutral-600">{description.length}/400</span>
        </div>
        <Controller
          control={control}
          name={`evidences.${index}.description` as any}
          render={({ field }) => (
            <textarea
              {...field}
              className={`${inputCls} resize-none h-24`}
              maxLength={400}
              placeholder="플레이어에게 표시되는 증거 설명"
            />
          )}
        />
      </div>

      {/* hint */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-neutral-600">
            제작자 메모 <span className="text-neutral-700">(플레이어에게 미표시)</span>
          </label>
          <span className="text-xs text-neutral-700">{hint.length}/200</span>
        </div>
        <Controller
          control={control}
          name={`evidences.${index}.hint` as any}
          render={({ field }) => (
            <textarea
              {...field}
              value={field.value ?? ''}
              className={`${inputCls} resize-none h-16 border-dashed border-neutral-800 text-neutral-500 placeholder:text-neutral-700`}
              maxLength={200}
              placeholder="시나리오 제작 메모, 플레이어에게는 보이지 않음"
            />
          )}
        />
      </div>

      {/* phase */}
      <div>
        <label className={labelCls}>조사 단계 *</label>
        <Controller
          control={control}
          name={`evidences.${index}.phase` as any}
          render={({ field }) => (
            <div className="flex gap-3">
              {([1, 2] as const).map(p => {
                const selected = field.value === p
                const colors = p === 1
                  ? { border: 'border-blue-500',   text: 'text-blue-400',   badge: 'bg-blue-950/40 text-blue-400'   }
                  : { border: 'border-purple-500',  text: 'text-purple-400', badge: 'bg-purple-950/40 text-purple-400' }
                return (
                  <label
                    key={p}
                    className={[
                      'flex-1 flex flex-col gap-1 p-3 rounded-lg border cursor-pointer transition-all hover:border-neutral-500',
                      selected ? colors.border : 'border-neutral-700',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      value={p}
                      checked={selected}
                      onChange={() => field.onChange(p)}
                    />
                    <span className={`text-sm font-medium ${selected ? colors.text : 'text-neutral-300'}`}>
                      {p}차 조사
                    </span>
                    <span className="text-xs text-neutral-600">
                      {p === 1 ? '기본 조사 단계' : '심화 조사 단계'}
                    </span>
                  </label>
                )
              })}
            </div>
          )}
        />
      </div>

      {/* visibilityRule */}
      <div>
        <label className={labelCls}>공개 방식 *</label>
        <Controller
          control={control}
          name={`evidences.${index}.visibilityRule` as any}
          render={({ field }) => (
            <div className="flex gap-3">
              {([
                { value: 'finder_only', icon: <Lock  size={14} />, label: '조사한 사람만 보유', color: 'border-yellow-600 text-yellow-400' },
                { value: 'auto_public', icon: <Globe size={14} />, label: '발견 즉시 전체 공개', color: 'border-green-600 text-green-400'  },
              ] as const).map(opt => {
                const selected = field.value === opt.value
                return (
                  <label
                    key={opt.value}
                    className={[
                      'flex-1 flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-all hover:border-neutral-500',
                      selected ? opt.color : 'border-neutral-700',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      value={opt.value}
                      checked={selected}
                      onChange={() => field.onChange(opt.value)}
                    />
                    <span className={selected ? opt.color.split(' ')[1] : 'text-neutral-500'}>
                      {opt.icon}
                    </span>
                    <span className={`text-sm ${selected ? opt.color.split(' ')[1] : 'text-neutral-400'}`}>
                      {opt.label}
                    </span>
                  </label>
                )
              })}
            </div>
          )}
        />
      </div>

      {/* isCritical */}
      <Controller
        control={control}
        name={`evidences.${index}.isCritical` as any}
        render={({ field }) => (
          <label
            className={[
              'flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors',
              isCritical
                ? 'border-red-800 bg-red-950/20'
                : 'border-neutral-800 hover:border-neutral-600',
            ].join(' ')}
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={!!field.value}
              onChange={e => field.onChange(e.target.checked)}
            />
            <div
              className={[
                'w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 transition-colors',
                isCritical ? 'bg-red-600 border-red-600' : 'border-neutral-600 bg-transparent',
              ].join(' ')}
            >
              {isCritical && (
                <svg viewBox="0 0 10 8" className="w-2.5 h-2 fill-white">
                  <path d="M1 4l2.5 2.5L9 1" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
            <div>
              <p className={`text-sm font-medium ${isCritical ? 'text-red-400' : 'text-neutral-300'}`}>
                ★ 핵심 증거
              </p>
              <p className="text-xs text-neutral-600 mt-0.5">이것 없이 범인 특정 불가</p>
            </div>
          </label>
        )}
      />

      {/* image */}
      <div>
        <label className={labelCls}>이미지 URL <span className="text-neutral-600">(선택)</span></label>
        <Controller
          control={control}
          name={`evidences.${index}.image` as any}
          render={({ field }) => (
            <input
              {...field}
              value={field.value ?? ''}
              className={inputCls}
              placeholder="https://..."
            />
          )}
        />
      </div>

      {/* Delete */}
      <div className="flex justify-end pt-4 border-t border-neutral-800">
        <button
          type="button"
          onClick={onDelete}
          className="flex items-center gap-1.5 text-sm text-red-700 hover:text-red-500 transition-colors"
        >
          <Trash2 size={14} /> 이 증거 삭제
        </button>
      </div>
    </div>
  )
}

// ── EvidenceSection ───────────────────────────────────────────

export default function EvidenceSection({ control, watch }: Props) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  const { fields, append, remove } = useFieldArray({ control, name: 'evidences' })
  const evidences  = watch('evidences')  ?? []
  const locations  = watch('locations')  ?? []

  function addEvidence() {
    const newIndex = fields.length
    append(createEmptyEvidence() as any)
    setSelectedIndex(newIndex)
  }

  function removeEvidence(index: number) {
    remove(index)
    setSelectedIndex(prev => {
      if (prev === null || prev < index) return prev
      if (prev === index) return null
      return prev - 1
    })
  }

  // Build grouped list: by location order, then 미분류
  const locationIds = new Set(locations.map(l => l.id))

  type Group = { id: string | null; name: string; indices: number[] }
  const groups: Group[] = []

  for (const loc of locations) {
    const indices = evidences.reduce<number[]>((acc, ev, i) => {
      if (ev.locationId === loc.id) acc.push(i)
      return acc
    }, [])
    if (indices.length > 0) {
      groups.push({ id: loc.id, name: loc.name || '이름 없음', indices })
    }
  }

  const unclassified = evidences.reduce<number[]>((acc, ev, i) => {
    if (!ev.locationId || !locationIds.has(ev.locationId)) acc.push(i)
    return acc
  }, [])
  if (unclassified.length > 0) {
    groups.push({ id: null, name: '미분류', indices: unclassified })
  }

  const phaseBadge = (phase: number | undefined) => {
    if (phase === 2) return <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-950/50 text-purple-400 border border-purple-800">2차</span>
    return <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-950/50 text-blue-400 border border-blue-800">1차</span>
  }

  return (
    <div className="flex h-full overflow-hidden">

      {/* ── Left panel ── */}
      <div className="w-72 shrink-0 bg-[#1a1a1a] border-r border-neutral-800 flex flex-col">
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {groups.map(group => (
            <div key={group.id ?? '__unclassified'}>
              {/* Location header */}
              <p className="text-[10px] font-semibold text-neutral-600 uppercase tracking-wider px-1 mb-1.5">
                {group.name}
              </p>
              <div className="space-y-1.5">
                {group.indices.map(i => {
                  const ev = evidences[i]
                  if (!ev) return null
                  return (
                    <button
                      key={fields[i]?.id ?? i}
                      type="button"
                      onClick={() => setSelectedIndex(i)}
                      className={[
                        'w-full flex items-center gap-2 p-2.5 rounded-lg border text-left transition-all',
                        selectedIndex === i
                          ? 'border-red-600 bg-red-950/10'
                          : 'border-neutral-800 hover:border-neutral-600 bg-[#0f0f0f]',
                      ].join(' ')}
                    >
                      {/* Name */}
                      <span className={`flex-1 text-xs truncate ${ev.name ? 'text-neutral-200' : 'text-neutral-600'}`}>
                        {ev.name || '이름 없음'}
                      </span>

                      {/* Badges */}
                      <div className="flex items-center gap-1 shrink-0">
                        {phaseBadge(ev.phase)}
                        {ev.visibilityRule === 'finder_only'
                          ? <Lock  size={10} className="text-yellow-500" />
                          : <Globe size={10} className="text-green-500" />
                        }
                        {ev.isCritical && (
                          <span className="text-red-500 text-xs leading-none">★</span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}

          {fields.length === 0 && (
            <p className="text-xs text-neutral-600 text-center py-6">증거가 없습니다</p>
          )}
        </div>

        {/* Add button */}
        <div className="p-3 border-t border-neutral-800">
          <button
            type="button"
            onClick={addEvidence}
            className="w-full flex items-center justify-center gap-2 py-2 text-sm border border-dashed border-neutral-700 text-neutral-400 hover:border-red-600 hover:text-red-400 rounded-lg transition-colors"
          >
            <Plus size={14} /> 증거 추가
          </button>
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 overflow-y-auto">
        {selectedIndex === null || selectedIndex >= evidences.length ? (
          <div className="flex items-center justify-center h-full text-neutral-600 text-sm">
            증거를 선택하거나 추가하세요
          </div>
        ) : (
          <EvidenceEditPanel
            control={control}
            watch={watch}
            index={selectedIndex}
            onDelete={() => removeEvidence(selectedIndex)}
          />
        )}
      </div>
    </div>
  )
}
