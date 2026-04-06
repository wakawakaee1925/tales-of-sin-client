import { Controller } from 'react-hook-form'
import type { Control, UseFormWatch } from 'react-hook-form'
import { ShieldAlert } from 'lucide-react'
import type { Scenario } from '../../../types/scenario'

interface Props {
  control: Control<Scenario>
  watch: UseFormWatch<Scenario>
}

const inputCls =
  'w-full bg-[#0f0f0f] border border-neutral-700 rounded-md px-3 py-2 text-neutral-100 text-sm ' +
  'placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors'
const labelCls = 'block text-xs font-medium text-neutral-400 mb-1.5'

export default function TruthSection({ control, watch }: Props) {
  const characters     = watch('characters')         ?? []
  const evidences      = watch('evidences')          ?? []
  const motive         = (watch('truth.motive')      ?? '') as string
  const method         = (watch('truth.method')      ?? '') as string
  const timeline       = (watch('truth.timeline')    ?? '') as string
  const ending         = (watch('truth.ending')      ?? '') as string
  const culprits = characters.filter(c => c.role === 'culprit')
  const hasCulprit = culprits.length > 0

  return (
    <div className="p-6 max-w-2xl space-y-6">

      {/* ── Security warning banner ── */}
      <div className="flex items-start gap-3 p-4 rounded-lg border border-red-900 bg-red-950/30">
        <ShieldAlert size={16} className="text-red-400 shrink-0 mt-0.5" />
        <p className="text-xs text-red-400 leading-relaxed">
          <span className="font-semibold">🔒 이 섹션은 게임 중 플레이어에게 절대 공개되지 않습니다.</span><br />
          게임 종료 후 결과 공개 시에만 표시됩니다.
        </p>
      </div>

      {/* ── Main card ── */}
      <div className="rounded-lg border border-red-900/50 overflow-hidden divide-y divide-neutral-800">

        {/* culpritId */}
        <div className="p-4 space-y-3">
          <label className={labelCls}>범인 *</label>

          {!hasCulprit && (
            <div className="flex items-start gap-2 p-3 rounded-lg border border-yellow-800 bg-yellow-950/20 mb-2">
              <p className="text-xs text-yellow-500">
                ⚠️ 범인 캐릭터가 없습니다. 캐릭터 섹션에서 역할을 '범인'으로 설정해주세요.
              </p>
            </div>
          )}

          <Controller
            control={control}
            name="truth.culpritId"
            render={({ field }) => (
              <select
                {...field}
                disabled={!hasCulprit}
                className={`${inputCls} disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                <option value="">범인 선택</option>
                {culprits.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name || `캐릭터 ${c.id}`}
                  </option>
                ))}
              </select>
            )}
          />
        </div>

        {/* motive */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-neutral-400">범행 동기 *</label>
            <span className="text-xs text-neutral-600">{motive.length}/500</span>
          </div>
          <Controller
            control={control}
            name="truth.motive"
            render={({ field }) => (
              <textarea
                {...field}
                className={`${inputCls} resize-none h-28`}
                maxLength={500}
                placeholder="범인이 범행을 저지른 동기"
              />
            )}
          />
        </div>

        {/* method */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-neutral-400">범행 수법 *</label>
            <span className="text-xs text-neutral-600">{method.length}/500</span>
          </div>
          <Controller
            control={control}
            name="truth.method"
            render={({ field }) => (
              <textarea
                {...field}
                className={`${inputCls} resize-none h-28`}
                maxLength={500}
                placeholder="어떤 방법으로 범행을 저질렀는가"
              />
            )}
          />
        </div>

        {/* timeline */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-neutral-400">
              사건 타임라인 <span className="text-neutral-600">(선택)</span>
            </label>
            <span className="text-xs text-neutral-600">{timeline.length}/1000</span>
          </div>
          <Controller
            control={control}
            name="truth.timeline"
            render={({ field }) => (
              <textarea
                {...field}
                value={field.value ?? ''}
                className={`${inputCls} resize-none h-32`}
                maxLength={1000}
                placeholder="사건 발생 전후의 시간순 기록"
              />
            )}
          />
        </div>

        {/* ending */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-neutral-400">결과 공개 해설 *</label>
            <span className="text-xs text-neutral-600">{ending.length}/1000</span>
          </div>
          <Controller
            control={control}
            name="truth.ending"
            render={({ field }) => (
              <textarea
                {...field}
                className={`${inputCls} resize-none h-36`}
                maxLength={1000}
                placeholder="게임 종료 후 모든 플레이어에게 공개되는 진실 해설..."
              />
            )}
          />
        </div>

        {/* keyEvidenceIds */}
        <div className="p-4">
          <label className={labelCls}>
            핵심 증거 <span className="text-neutral-600">(결과 화면 하이라이트)</span>
          </label>

          {evidences.length === 0 ? (
            <p className="text-xs text-neutral-600 py-2">증거를 먼저 추가하세요</p>
          ) : (
            <Controller
              control={control}
              name="truth.keyEvidenceIds"
              render={({ field }) => {
                const selected = (field.value ?? []) as string[]

                function toggle(id: string) {
                  if (selected.includes(id)) {
                    field.onChange(selected.filter(s => s !== id))
                  } else {
                    field.onChange([...selected, id])
                  }
                }

                return (
                  <div className="space-y-2">
                    {evidences.map(ev => {
                      const checked = selected.includes(ev.id)
                      return (
                        <label
                          key={ev.id}
                          className={[
                            'flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors',
                            checked
                              ? 'border-red-800 bg-red-950/20'
                              : 'border-neutral-800 hover:border-neutral-600',
                          ].join(' ')}
                        >
                          <div
                            className={[
                              'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors',
                              checked ? 'bg-red-600 border-red-600' : 'border-neutral-600',
                            ].join(' ')}
                            onClick={() => toggle(ev.id)}
                          >
                            {checked && (
                              <svg viewBox="0 0 10 8" className="w-2.5 h-2 fill-none stroke-white"
                                strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M1 4l2.5 2.5L9 1" />
                              </svg>
                            )}
                          </div>
                          <span
                            className={`flex-1 text-sm ${checked ? 'text-neutral-100' : 'text-neutral-400'}`}
                            onClick={() => toggle(ev.id)}
                          >
                            {ev.name || `증거 ${ev.id}`}
                          </span>
                          {ev.isCritical && (
                            <span className="text-red-500 text-xs shrink-0">★</span>
                          )}
                        </label>
                      )
                    })}
                  </div>
                )
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}
