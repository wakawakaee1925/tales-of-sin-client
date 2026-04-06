import { useState } from 'react'
import { Controller, useFieldArray } from 'react-hook-form'
import type { Control, UseFormWatch } from 'react-hook-form'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Plus, GripVertical, Search, EyeOff, Lock, Trash2 } from 'lucide-react'
import type { Scenario, Location } from '../../../types/scenario'
import { createEmptyLocation } from '../../../types/scenario'

interface Props {
  control: Control<Scenario>
  watch: UseFormWatch<Scenario>
}

const inputCls =
  'w-full bg-[#0f0f0f] border border-neutral-700 rounded-md px-3 py-2 text-neutral-100 text-sm ' +
  'placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors'
const labelCls = 'block text-xs font-medium text-neutral-400 mb-1.5'

// ── SortableLocationItem ──────────────────────────────────────

interface SortableItemProps {
  id: string
  location: Location
  isSelected: boolean
  onClick: () => void
}

function SortableLocationItem({ id, location, isSelected, onClick }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 10 : undefined,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onClick}
      className={[
        'flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors',
        isSelected
          ? 'border-red-600 bg-red-950/10'
          : 'border-neutral-800 hover:border-neutral-600 bg-[#0f0f0f]',
      ].join(' ')}
    >
      {/* Drag handle */}
      <button
        ref={setActivatorNodeRef}
        {...listeners}
        {...attributes}
        type="button"
        onClick={e => e.stopPropagation()}
        className="text-neutral-600 hover:text-neutral-400 cursor-grab active:cursor-grabbing shrink-0 touch-none"
      >
        <GripVertical size={14} />
      </button>

      {/* Name */}
      <span className={`flex-1 text-sm truncate ${location.name ? 'text-neutral-100' : 'text-neutral-600'}`}>
        {location.name || '이름 없음'}
      </span>

      {/* Status icons */}
      <div className="flex items-center gap-1.5 shrink-0">
        {location.unlockedBy && (
          <Lock size={12} className="text-yellow-500" />
        )}
        {location.searchable ? (
          <Search size={12} className="text-green-500" />
        ) : (
          <EyeOff size={12} className="text-neutral-600" />
        )}
      </div>
    </div>
  )
}

// ── LocationEditPanel ─────────────────────────────────────────

interface PanelProps {
  control: Control<Scenario>
  watch: UseFormWatch<Scenario>
  index: number
  onDelete: () => void
}

function LocationEditPanel({ control, watch, index, onDelete }: PanelProps) {
  const evidences   = watch('evidences') ?? []
  const description = (watch(`locations.${index}.description` as any) ?? '') as string

  return (
    <div className="p-6 space-y-6 max-w-2xl">

      {/* name */}
      <div>
        <label className={labelCls}>장소 이름 *</label>
        <Controller
          control={control}
          name={`locations.${index}.name` as any}
          render={({ field }) => (
            <input {...field} className={inputCls} placeholder="장소 이름" maxLength={40} />
          )}
        />
      </div>

      {/* description */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-neutral-400">설명</label>
          <span className="text-xs text-neutral-600">{description.length}/200</span>
        </div>
        <Controller
          control={control}
          name={`locations.${index}.description` as any}
          render={({ field }) => (
            <textarea
              {...field}
              className={`${inputCls} resize-none h-24`}
              maxLength={200}
              placeholder="장소에 대한 설명"
            />
          )}
        />
      </div>

      {/* image URL */}
      <div>
        <label className={labelCls}>이미지 URL</label>
        <Controller
          control={control}
          name={`locations.${index}.image` as any}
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

      {/* searchable toggle */}
      <div className="flex items-center justify-between p-3 bg-[#0f0f0f] rounded-lg border border-neutral-800">
        <div>
          <p className="text-sm text-neutral-200">조사 가능 여부</p>
          <Controller
            control={control}
            name={`locations.${index}.searchable` as any}
            render={({ field }) => (
              <p className={`text-xs mt-0.5 ${field.value ? 'text-green-400' : 'text-neutral-500'}`}>
                {field.value ? '조사 가능' : '배경 장소만'}
              </p>
            )}
          />
        </div>
        <Controller
          control={control}
          name={`locations.${index}.searchable` as any}
          render={({ field }) => (
            <button
              type="button"
              onClick={() => field.onChange(!field.value)}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                field.value ? 'bg-green-600' : 'bg-neutral-600'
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

      {/* unlockedBy */}
      <div>
        <label className={labelCls}>
          <Lock size={11} className="inline mr-1 text-yellow-500" />
          잠금 해제 조건
        </label>
        <Controller
          control={control}
          name={`locations.${index}.unlockedBy` as any}
          render={({ field }) => (
            <select
              {...field}
              value={field.value ?? ''}
              className={inputCls}
            >
              <option value="">처음부터 공개</option>
              {evidences.length === 0 ? (
                <option disabled>증거를 먼저 추가하세요</option>
              ) : (
                evidences.map(ev => (
                  <option key={ev.id} value={ev.id}>
                    {ev.name || `증거 ${ev.id}`}
                  </option>
                ))
              )}
            </select>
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
          <Trash2 size={14} /> 이 장소 삭제
        </button>
      </div>
    </div>
  )
}

// ── LocationSection ───────────────────────────────────────────

export default function LocationSection({ control, watch }: Props) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  const { fields, append, remove, move } = useFieldArray({ control, name: 'locations' })
  const locations = watch('locations') ?? []

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const fromIndex = fields.findIndex(f => f.id === active.id)
    const toIndex   = fields.findIndex(f => f.id === over.id)
    if (fromIndex === -1 || toIndex === -1) return

    move(fromIndex, toIndex)

    setSelectedIndex(prev => {
      if (prev === null) return null
      if (prev === fromIndex) return toIndex
      if (fromIndex < toIndex) {
        if (prev > fromIndex && prev <= toIndex) return prev - 1
      } else {
        if (prev >= toIndex && prev < fromIndex) return prev + 1
      }
      return prev
    })
  }

  function addLocation() {
    const newIndex = fields.length
    append(createEmptyLocation() as any)
    setSelectedIndex(newIndex)
  }

  function removeLocation(index: number) {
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
        <div className="flex-1 overflow-y-auto p-3">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={fields.map(f => f.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2">
                {fields.map((field, i) => {
                  const loc = locations[i]
                  if (!loc) return null
                  return (
                    <SortableLocationItem
                      key={field.id}
                      id={field.id}
                      location={loc}
                      isSelected={selectedIndex === i}
                      onClick={() => setSelectedIndex(i)}
                    />
                  )
                })}
              </div>
            </SortableContext>
          </DndContext>

          {fields.length === 0 && (
            <p className="text-xs text-neutral-600 text-center py-6">장소가 없습니다</p>
          )}
        </div>

        {/* Add button */}
        <div className="p-3 border-t border-neutral-800">
          <button
            type="button"
            onClick={addLocation}
            className="w-full flex items-center justify-center gap-2 py-2 text-sm border border-dashed border-neutral-700 text-neutral-400 hover:border-red-600 hover:text-red-400 rounded-lg transition-colors"
          >
            <Plus size={14} /> 장소 추가
          </button>
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 overflow-y-auto">
        {selectedIndex === null || selectedIndex >= locations.length ? (
          <div className="flex items-center justify-center h-full text-neutral-600 text-sm">
            장소를 선택하거나 추가하세요
          </div>
        ) : (
          <LocationEditPanel
            control={control}
            watch={watch}
            index={selectedIndex}
            onDelete={() => removeLocation(selectedIndex)}
          />
        )}
      </div>
    </div>
  )
}
