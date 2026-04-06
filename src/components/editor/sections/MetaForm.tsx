import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Controller, useController } from 'react-hook-form'
import type { Control, UseFormWatch } from 'react-hook-form'
import { X } from 'lucide-react'
import type { Scenario } from '../../../types/scenario'

interface Props {
  control: Control<Scenario>
  watch: UseFormWatch<Scenario>
}

const GENRES = ['thriller','mystery','horror','comedy','romance','sci-fi','historical','fantasy'] as const
const LANGUAGES = [
  { value: 'ko', label: '한국어' },
  { value: 'en', label: 'English' },
  { value: 'ja', label: '日本語' },
] as const

const inputClass = 'w-full bg-[#0f0f0f] border border-neutral-700 rounded-md px-3 py-2 text-neutral-100 text-sm placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors'
const labelClass = 'block text-xs font-medium text-neutral-400 mb-1.5'

export default function MetaForm({ control, watch }: Props) {
  const [tagInput, setTagInput] = useState('')

  const title    = watch('meta.title')    ?? ''
  const synopsis = watch('meta.synopsis') ?? ''
  const tags     = watch('meta.tags')     ?? []

  const { field: tagsField } = useController({ control, name: 'meta.tags' })

  function addTag() {
    const trimmed = tagInput.trim()
    if (!trimmed || tags.length >= 10 || tags.includes(trimmed)) return
    tagsField.onChange([...tags, trimmed])
    setTagInput('')
  }

  function removeTag(tag: string) {
    tagsField.onChange(tags.filter(t => t !== tag))
  }

  function onTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') { e.preventDefault(); addTag() }
  }

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      <h2 className="text-lg font-semibold text-neutral-100">기본 정보</h2>

      {/* Title */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className={labelClass.replace('mb-1.5','')}>시나리오 제목 *</label>
          <span className="text-xs text-neutral-600">{title.length}/60</span>
        </div>
        <Controller
          control={control}
          name="meta.title"
          rules={{ required: true, maxLength: 60 }}
          render={({ field }) => (
            <input
              {...field}
              className={inputClass}
              placeholder="시나리오 제목을 입력하세요"
              maxLength={60}
            />
          )}
        />
      </div>

      {/* Genre */}
      <div>
        <label className={labelClass}>장르 *</label>
        <Controller
          control={control}
          name="meta.genre"
          render={({ field }) => (
            <select {...field} className={inputClass}>
              {GENRES.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          )}
        />
      </div>

      {/* Synopsis */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className={labelClass.replace('mb-1.5','')}>시놉시스</label>
          <span className="text-xs text-neutral-600">{synopsis.length}/300</span>
        </div>
        <Controller
          control={control}
          name="meta.synopsis"
          render={({ field }) => (
            <textarea
              {...field}
              className={`${inputClass} resize-none h-24`}
              placeholder="시나리오 배경을 간략하게 설명하세요"
              maxLength={300}
            />
          )}
        />
      </div>

      {/* Player count + Estimated minutes */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className={labelClass}>최소 인원 *</label>
          <Controller
            control={control}
            name="meta.playerCount.min"
            render={({ field }) => (
              <input
                {...field}
                type="number"
                min={1}
                className={inputClass}
                onChange={e => field.onChange(Number(e.target.value))}
              />
            )}
          />
        </div>
        <div>
          <label className={labelClass}>최대 인원 *</label>
          <Controller
            control={control}
            name="meta.playerCount.max"
            render={({ field }) => (
              <input
                {...field}
                type="number"
                min={1}
                className={inputClass}
                onChange={e => field.onChange(Number(e.target.value))}
              />
            )}
          />
        </div>
        <div>
          <label className={labelClass}>예상 시간 (분) *</label>
          <Controller
            control={control}
            name="meta.estimatedMinutes"
            render={({ field }) => (
              <input
                {...field}
                type="number"
                min={1}
                className={inputClass}
                onChange={e => field.onChange(Number(e.target.value))}
              />
            )}
          />
        </div>
      </div>

      {/* Language */}
      <div>
        <label className={labelClass}>언어 *</label>
        <Controller
          control={control}
          name="meta.language"
          render={({ field }) => (
            <select {...field} className={inputClass}>
              {LANGUAGES.map(l => (
                <option key={l.value} value={l.value}>{l.label}</option>
              ))}
            </select>
          )}
        />
      </div>

      {/* Tags */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className={labelClass.replace('mb-1.5','')}>태그</label>
          <span className="text-xs text-neutral-600">{tags.length}/10</span>
        </div>
        <div className="flex gap-2 mb-2">
          <input
            value={tagInput}
            onChange={e => setTagInput(e.target.value)}
            onKeyDown={onTagKeyDown}
            className={`${inputClass} flex-1`}
            placeholder="태그 입력 후 Enter"
            disabled={tags.length >= 10}
          />
          <button
            type="button"
            onClick={addTag}
            disabled={tags.length >= 10}
            className="px-3 py-2 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white rounded-md transition-colors"
          >
            추가
          </button>
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {tags.map(tag => (
              <span
                key={tag}
                className="flex items-center gap-1 px-2.5 py-1 bg-[#0f0f0f] border border-neutral-700 rounded-full text-xs text-neutral-300"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  className="text-neutral-500 hover:text-red-400 transition-colors"
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
