import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import type { RoomInfo } from '../../lib/api'

interface Props {
  room: RoomInfo
  onClose: () => void
}

type Tab = 'synopsis' | 'memo'

export default function NotebookModal({ room, onClose }: Props) {
  const [tab,  setTab]  = useState<Tab>('synopsis')
  const [memo, setMemo] = useState('')

  const memoKey = `memo_${room.id}`

  useEffect(() => {
    setMemo(localStorage.getItem(memoKey) ?? '')
  }, [memoKey])

  function handleMemoChange(val: string) {
    setMemo(val)
    localStorage.setItem(memoKey, val)
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-[#1a1a1a] border border-neutral-700 rounded-xl w-full max-w-lg h-[500px] flex flex-col shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-neutral-800 shrink-0">
          <div className="flex gap-1">
            {(['synopsis', 'memo'] as Tab[]).map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={[
                  'px-3 py-1.5 text-xs rounded-md transition-colors',
                  tab === t
                    ? 'bg-red-600/20 text-red-400'
                    : 'text-neutral-500 hover:text-neutral-200',
                ].join(' ')}
              >
                {t === 'synopsis' ? '사건 개요' : '메모'}
              </button>
            ))}
          </div>
          <button
            onClick={onClose}
            className="text-neutral-500 hover:text-neutral-200 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'synopsis' ? (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-neutral-100">
                {room.scenario?.meta.title || '제목 없음'}
              </h2>
              {room.scenario?.meta.synopsis ? (
                <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-wrap">
                  {room.scenario.meta.synopsis}
                </p>
              ) : (
                <p className="text-sm text-neutral-600 italic">시놉시스 없음</p>
              )}
            </div>
          ) : (
            <div className="flex flex-col h-full gap-2">
              <textarea
                value={memo}
                onChange={e => handleMemoChange(e.target.value)}
                placeholder="자유롭게 메모를 작성하세요..."
                className="flex-1 w-full bg-[#0f0f0f] border border-neutral-700 rounded-md px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-red-600 transition-colors resize-none"
                style={{ minHeight: '360px' }}
              />
              <p className="text-xs text-neutral-600 text-right shrink-0">{memo.length}자</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
