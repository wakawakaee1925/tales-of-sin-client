import { useState } from 'react'
import { Controller, useFieldArray } from 'react-hook-form'
import type { Control, UseFormWatch, UseFormSetValue } from 'react-hook-form'
import { Plus, Trash2 } from 'lucide-react'
import type { Scenario, Trap } from '../../../types/scenario'
import { createEmptyTrap } from '../../../types/scenario'

interface Props {
  control: Control<Scenario>
  watch: UseFormWatch<Scenario>
  setValue: UseFormSetValue<Scenario>
}

const inputCls =
  'w-full bg-[#0f0f0f] border border-neutral-700 rounded-md px-3 py-2 text-neutral-100 text-sm ' +
  'placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors'
const labelCls = 'block text-xs font-medium text-neutral-400 mb-1.5'

const TYPE_CONFIG = {
  hide_evidence:  { label: '증거 인멸', badge: 'bg-red-950/40 text-red-400 border border-red-800' },
  fake_evidence:  { label: '위조 증거', badge: 'bg-purple-950/40 text-purple-400 border border-purple-800' },
  block_location: { label: '장소 차단', badge: 'bg-orange-950/40 text-orange-400 border border-orange-800' },
} as const

type TrapType = keyof typeof TYPE_CONFIG

function phaseLabel(phases: (1 | 2)[] | undefined) {
  if (!phases || phases.length === 0) return ''
  if (phases.includes(1) && phases.includes(2)) return '1·2차'
  if (phases.includes(2)) return '2차'
  return '1차'
}

// ── TrapEditPanel ─────────────────────────────────────────────

interface PanelProps {
  control: Control<Scenario>
  watch: UseFormWatch<Scenario>
  setValue: UseFormSetValue<Scenario>
  index: number
  onDelete: () => void
}

function TrapEditPanel({ control, watch, setValue, index, onDelete }: PanelProps) {
  const locations  = watch('locations')  ?? []
  const evidences  = watch('evidences')  ?? []

  const trapType        = (watch(`traps.${index}.type`        as any) ?? 'hide_evidence') as TrapType
  const usablePhase     = (watch(`traps.${index}.usablePhase` as any) ?? [1])             as (1 | 2)[]
  const description     = (watch(`traps.${index}.description` as any) ?? '')              as string
  const fakeContent     = (watch(`traps.${index}.effect.fakeEvidenceContent` as any) ?? '') as string

  function togglePhase(phase: 1 | 2, onChange: (v: (1 | 2)[]) => void) {
    if (usablePhase.includes(phase)) {
      if (usablePhase.length > 1) onChange(usablePhase.filter(p => p !== phase))
    } else {
      onChange([...usablePhase, phase].sort() as (1 | 2)[])
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-2xl">

      {/* name */}
      <div>
        <label className={labelCls}>트랩 이름 *</label>
        <Controller
          control={control}
          name={`traps.${index}.name` as any}
          render={({ field }) => (
            <input {...field} className={inputCls} placeholder="트랩 이름" maxLength={40} />
          )}
        />
      </div>

      {/* type */}
      <div>
        <label className={labelCls}>트랩 종류 *</label>
        <Controller
          control={control}
          name={`traps.${index}.type` as any}
          render={({ field }) => (
            <select
              {...field}
              className={inputCls}
              onChange={e => {
                field.onChange(e.target.value)
                setValue(`traps.${index}.effect` as any, {})
              }}
            >
              <option value="hide_evidence">증거 인멸</option>
              <option value="fake_evidence">위조 증거</option>
              <option value="block_location">장소 차단</option>
            </select>
          )}
        />
      </div>

      {/* ── Conditional effect fields ── */}
      <div className="p-4 bg-[#0f0f0f] rounded-lg border border-neutral-800 space-y-4">
        <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">효과 설정</p>

        {trapType === 'hide_evidence' && (
          <>
            <div>
              <label className={labelCls}>대상 증거</label>
              <Controller
                control={control}
                name={`traps.${index}.effect.targetEvidenceId` as any}
                render={({ field }) => (
                  <select {...field} value={field.value ?? ''} className={inputCls}>
                    <option value="">증거 선택</option>
                    {evidences.length === 0
                      ? <option disabled>증거를 먼저 추가하세요</option>
                      : evidences.map(ev => (
                          <option key={ev.id} value={ev.id}>{ev.name || ev.id}</option>
                        ))
                    }
                  </select>
                )}
              />
            </div>
            <div>
              <label className={labelCls}>인멸 지속 시간</label>
              <Controller
                control={control}
                name={`traps.${index}.effect.hideDurationPhases` as any}
                render={({ field }) => (
                  <div className="flex gap-3">
                    {([
                      { value: 1, label: '이번 페이즈만' },
                      { value: 2, label: '남은 조사 전부' },
                    ] as const).map(opt => {
                      const selected = field.value === opt.value
                      return (
                        <label key={opt.value} className={[
                          'flex-1 flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors hover:border-neutral-500',
                          selected ? 'border-red-600 text-red-400' : 'border-neutral-700',
                        ].join(' ')}>
                          <input type="radio" className="sr-only" value={opt.value} checked={selected}
                            onChange={() => field.onChange(opt.value)} />
                          <span className={`text-sm ${selected ? 'text-red-400' : 'text-neutral-400'}`}>{opt.label}</span>
                        </label>
                      )
                    })}
                  </div>
                )}
              />
            </div>
          </>
        )}

        {trapType === 'fake_evidence' && (
          <>
            <div>
              <label className={labelCls}>대상 장소</label>
              <Controller
                control={control}
                name={`traps.${index}.effect.targetLocationId` as any}
                render={({ field }) => (
                  <select {...field} value={field.value ?? ''} className={inputCls}>
                    <option value="">장소 선택</option>
                    {locations.length === 0
                      ? <option disabled>장소를 먼저 추가하세요</option>
                      : locations.map(loc => (
                          <option key={loc.id} value={loc.id}>{loc.name || loc.id}</option>
                        ))
                    }
                  </select>
                )}
              />
            </div>
            <div>
              <label className={labelCls}>위조 증거 이름</label>
              <Controller
                control={control}
                name={`traps.${index}.effect.fakeEvidenceName` as any}
                render={({ field }) => (
                  <input {...field} value={field.value ?? ''} className={inputCls}
                    placeholder="위조된 증거 이름" maxLength={60} />
                )}
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-neutral-400">위조 증거 내용</label>
                <span className="text-xs text-neutral-600">{fakeContent.length}/300</span>
              </div>
              <Controller
                control={control}
                name={`traps.${index}.effect.fakeEvidenceContent` as any}
                render={({ field }) => (
                  <textarea {...field} value={field.value ?? ''} className={`${inputCls} resize-none h-20`}
                    maxLength={300} placeholder="플레이어에게 보여질 위조 증거 내용" />
                )}
              />
            </div>
          </>
        )}

        {trapType === 'block_location' && (
          <>
            <div>
              <label className={labelCls}>차단할 장소</label>
              <Controller
                control={control}
                name={`traps.${index}.effect.targetLocationId` as any}
                render={({ field }) => (
                  <select {...field} value={field.value ?? ''} className={inputCls}>
                    <option value="">장소 선택</option>
                    {locations.length === 0
                      ? <option disabled>장소를 먼저 추가하세요</option>
                      : locations.map(loc => (
                          <option key={loc.id} value={loc.id}>{loc.name || loc.id}</option>
                        ))
                    }
                  </select>
                )}
              />
            </div>
            <div>
              <Controller
                control={control}
                name={`traps.${index}.effect.blockDurationSeconds` as any}
                render={({ field }) => {
                  const val = (field.value as number | undefined) ?? 60
                  return (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-medium text-neutral-400">차단 시간</label>
                        <span className="text-xs text-neutral-300 font-mono">{val}초</span>
                      </div>
                      <input
                        type="range" min={30} max={120} step={5}
                        value={val}
                        onChange={e => field.onChange(Number(e.target.value))}
                        className="w-full accent-red-600 mb-2"
                      />
                      <input
                        type="number" min={30} max={120}
                        value={val}
                        onChange={e => field.onChange(Math.min(120, Math.max(30, Number(e.target.value))))}
                        className={inputCls}
                      />
                    </div>
                  )
                }}
              />
            </div>
            <div>
              <label className={labelCls}>차단 메시지</label>
              <Controller
                control={control}
                name={`traps.${index}.effect.blockMessage` as any}
                render={({ field }) => (
                  <input {...field} value={field.value ?? ''} className={inputCls}
                    placeholder="이 장소는 현재 접근이 불가합니다." maxLength={80} />
                )}
              />
            </div>
          </>
        )}
      </div>

      {/* description */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-neutral-400">
            범인 화면에 표시되는 설명
          </label>
          <span className="text-xs text-neutral-600">{description.length}/200</span>
        </div>
        <Controller
          control={control}
          name={`traps.${index}.description` as any}
          render={({ field }) => (
            <textarea {...field} className={`${inputCls} resize-none h-20`}
              maxLength={200} placeholder="범인만 볼 수 있는 트랩 설명" />
          )}
        />
      </div>

      {/* notification.publicMessage */}
      <div>
        <label className={labelCls}>전체 공개 알림 메시지</label>
        <Controller
          control={control}
          name={`traps.${index}.notification.publicMessage` as any}
          render={({ field }) => (
            <input {...field} value={field.value ?? ''} className={inputCls}
              placeholder="누군가 현장을 조작했습니다." maxLength={100} />
          )}
        />
      </div>

      {/* usablePhase */}
      <div>
        <label className={labelCls}>사용 가능 단계 * (최소 1개)</label>
        <Controller
          control={control}
          name={`traps.${index}.usablePhase` as any}
          render={({ field }) => (
            <div className="flex gap-3">
              {([
                { phase: 1 as const, label: '1차 조사' },
                { phase: 2 as const, label: '2차 조사' },
              ]).map(({ phase, label }) => {
                const checked = usablePhase.includes(phase)
                const isLast  = usablePhase.length === 1 && checked
                return (
                  <label key={phase} className={[
                    'flex-1 flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors',
                    isLast ? 'cursor-not-allowed opacity-60' : 'hover:border-neutral-500',
                    checked ? 'border-red-600 bg-red-950/10' : 'border-neutral-700',
                  ].join(' ')}>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={checked}
                      disabled={isLast}
                      onChange={() => !isLast && togglePhase(phase, field.onChange)}
                    />
                    <div className={[
                      'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors',
                      checked ? 'bg-red-600 border-red-600' : 'border-neutral-600',
                    ].join(' ')}>
                      {checked && (
                        <svg viewBox="0 0 10 8" className="w-2.5 h-2 fill-none stroke-white" strokeWidth="1.5"
                          strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 4l2.5 2.5L9 1" />
                        </svg>
                      )}
                    </div>
                    <span className={`text-sm ${checked ? 'text-red-400' : 'text-neutral-400'}`}>{label}</span>
                  </label>
                )
              })}
            </div>
          )}
        />
      </div>

      {/* maxUses */}
      <div>
        <label className={labelCls}>최대 사용 횟수</label>
        <Controller
          control={control}
          name={`traps.${index}.maxUses` as any}
          render={({ field }) => (
            <input
              type="number" min={1} max={3}
              value={field.value ?? 1}
              onChange={e => field.onChange(Math.min(3, Math.max(1, Number(e.target.value))))}
              className={`${inputCls} w-24`}
            />
          )}
        />
      </div>

      {/* Delete */}
      <div className="flex justify-end pt-4 border-t border-neutral-800">
        <button type="button" onClick={onDelete}
          className="flex items-center gap-1.5 text-sm text-red-700 hover:text-red-500 transition-colors">
          <Trash2 size={14} /> 이 트랩 삭제
        </button>
      </div>
    </div>
  )
}

// ── TrapSection ───────────────────────────────────────────────

export default function TrapSection({ control, watch, setValue }: Props) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  const { fields, append, remove } = useFieldArray({ control, name: 'traps' })
  const traps = (watch('traps') ?? []) as Trap[]

  function addTrap() {
    const newIndex = fields.length
    append(createEmptyTrap() as any)
    setSelectedIndex(newIndex)
  }

  function removeTrap(index: number) {
    remove(index)
    setSelectedIndex(prev => {
      if (prev === null || prev < index) return prev
      if (prev === index) return null
      return prev - 1
    })
  }

  return (
    <div className="flex h-full overflow-hidden">

      {/* ── Left panel ── */}
      <div className="w-72 shrink-0 bg-[#1a1a1a] border-r border-neutral-800 flex flex-col">

        {/* Warning banner */}
        <div className="mx-3 mt-3 p-2.5 rounded-lg border border-yellow-800 bg-amber-950/20">
          <p className="text-[11px] text-yellow-600 leading-relaxed">
            ⚠️ 원작 크라임씬에 없는 오리지널 기믹.<br />
            범인만 사용 가능. 사용 시 익명 알림이 전체 공개됩니다.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {fields.map((field, i) => {
            const trap = traps[i]
            if (!trap) return null
            const type = (trap.type ?? 'hide_evidence') as TrapType
            const cfg  = TYPE_CONFIG[type]
            return (
              <button
                key={field.id}
                type="button"
                onClick={() => setSelectedIndex(i)}
                className={[
                  'w-full flex flex-col gap-1.5 p-3 rounded-lg border text-left transition-all',
                  selectedIndex === i
                    ? 'border-red-600 bg-red-950/10'
                    : 'border-neutral-800 hover:border-neutral-600 bg-[#0f0f0f]',
                ].join(' ')}
              >
                <span className={`text-sm ${trap.name ? 'text-neutral-100' : 'text-neutral-600'}`}>
                  {trap.name || '이름 없음'}
                </span>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${cfg.badge}`}>
                    {cfg.label}
                  </span>
                  <span className="text-[10px] text-neutral-600">
                    {phaseLabel(trap.usablePhase)}
                  </span>
                </div>
              </button>
            )
          })}

          {fields.length === 0 && (
            <p className="text-xs text-neutral-600 text-center py-6">트랩이 없습니다</p>
          )}
        </div>

        {/* Add button */}
        <div className="p-3 border-t border-neutral-800">
          <button
            type="button"
            onClick={addTrap}
            className="w-full flex items-center justify-center gap-2 py-2 text-sm border border-dashed border-neutral-700 text-neutral-400 hover:border-red-600 hover:text-red-400 rounded-lg transition-colors"
          >
            <Plus size={14} /> 트랩 추가
          </button>
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 overflow-y-auto">
        {selectedIndex === null || selectedIndex >= traps.length ? (
          <div className="flex items-center justify-center h-full text-neutral-600 text-sm">
            트랩을 선택하거나 추가하세요
          </div>
        ) : (
          <TrapEditPanel
            control={control}
            watch={watch}
            setValue={setValue}
            index={selectedIndex}
            onDelete={() => removeTrap(selectedIndex)}
          />
        )}
      </div>
    </div>
  )
}
