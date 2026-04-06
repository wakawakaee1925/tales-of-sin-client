import type { GameCharacter } from '../../lib/api'

interface Props {
  myCharacter: GameCharacter
  onConfirm: () => void
}

const ROLE_META: Record<string, { label: string; cls: string }> = {
  detective: { label: '탐정', cls: 'bg-blue-900/40 text-blue-300 border-blue-700' },
  culprit:   { label: '범인', cls: 'bg-red-900/40 text-red-300 border-red-700'   },
  suspect:   { label: '용의자', cls: 'bg-yellow-900/40 text-yellow-300 border-yellow-700' },
}

export default function RoleRevealPhase({ myCharacter, onConfirm }: Props) {
  const role = ROLE_META[myCharacter.role] ?? { label: myCharacter.role, cls: 'bg-neutral-800 text-neutral-300 border-neutral-700' }

  return (
    <div className="flex flex-col items-center justify-center h-full px-4 py-8 bg-[#0f0f0f]"
      style={{ animation: 'fadeIn 0.4s ease' }}>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes badgeIn { from { opacity: 0; transform: scale(0.8); } to { opacity: 1; transform: scale(1); } }
        .role-card { animation: fadeIn 0.45s ease both; }
        .role-badge { animation: badgeIn 0.35s ease 0.35s both; }
      `}</style>

      <p className="text-xs text-neutral-600 mb-6 tracking-widest uppercase">역할이 공개되었습니다</p>

      <div className="role-card w-full max-w-md bg-[#1a1a1a] border border-neutral-700 rounded-2xl p-7 shadow-2xl">

        {/* Name + badge */}
        <div className="flex items-start justify-between gap-3 mb-5">
          <h2 className="text-2xl font-bold text-neutral-100">{myCharacter.name}</h2>
          <span className={`role-badge shrink-0 text-xs font-semibold px-3 py-1 rounded-full border ${role.cls}`}>
            {role.label}
          </span>
        </div>

        {/* Public info */}
        {myCharacter.publicInfo && (
          <div className="mb-5">
            <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-1.5">공개 정보</p>
            <p className="text-sm text-neutral-300 leading-relaxed">{myCharacter.publicInfo}</p>
          </div>
        )}

        <hr className="border-neutral-800 mb-5" />

        {/* Secret info */}
        {myCharacter.secretInfo && (
          <div className="mb-4 bg-red-950/20 border border-red-900/50 rounded-xl p-4">
            <p className="text-[10px] font-semibold text-red-500 uppercase tracking-wider mb-1.5">🔒 비밀 정보</p>
            <p className="text-sm text-red-200 leading-relaxed">{myCharacter.secretInfo}</p>
          </div>
        )}

        {/* Goal */}
        {myCharacter.goal && (
          <div className="mb-4">
            <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-1.5">목표</p>
            <p className="text-sm text-neutral-300 leading-relaxed">{myCharacter.goal}</p>
          </div>
        )}

        {/* Alibi */}
        {myCharacter.alibi && (
          <div>
            <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-1.5">알리바이</p>
            <p className="text-sm text-neutral-300 leading-relaxed">{myCharacter.alibi}</p>
          </div>
        )}
      </div>

      <button
        onClick={onConfirm}
        className="mt-8 px-8 py-3 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white rounded-xl transition-colors shadow-lg"
      >
        확인했습니다
      </button>
    </div>
  )
}
