
export interface ImageSource {
  scenarioUrl?: string
  aiPrompt?: string
  aiGeneratedUrl?: string
  usePlayerProfile?: boolean
  fallback?: string
}

export interface ScenarioMeta {
  id: string
  version: string
  title: string
  genre: 'thriller'|'mystery'|'horror'|'comedy'|'romance'|'sci-fi'|'historical'|'fantasy'
  synopsis?: string
  playerCount: { min: number; max: number }
  estimatedMinutes: number
  language: string
  tags?: string[]
  thumbnail?: string
  createdAt: string
  authorId?: string
}

export interface Relationship {
  targetId: string
  description: string
}

export interface Character {
  id: string
  name: string
  role: 'detective' | 'culprit' | 'suspect'
  image?: ImageSource
  publicInfo: string
  secretInfo: string
  alibi: string
  goal?: string
  relationships?: Relationship[]
  trapIds?: string[]
}

export interface Location {
  id: string
  name: string
  description: string
  image?: string
  searchable: boolean
  unlockedBy?: string
}

export interface Evidence {
  id: string
  name: string
  locationId: string
  image?: string
  description: string
  hint?: string
  phase?: 1 | 2
  visibilityRule: 'finder_only' | 'auto_public'
  isCritical?: boolean
}

export interface TrapEffect {
  targetEvidenceId?: string
  hideDurationPhases?: 1 | 2
  targetLocationId?: string
  fakeEvidenceName?: string
  fakeEvidenceContent?: string
  blockDurationSeconds?: number
  blockMessage?: string
}

export interface Trap {
  id: string
  name: string
  type: 'hide_evidence' | 'fake_evidence' | 'block_location'
  effect: TrapEffect
  description: string
  notification: { publicMessage: string }
  usablePhase: (1 | 2)[]
  maxUses?: number
}

export interface Phases {
  briefing?: number
  investigation1?: number
  discussion1?: number
  investigation2?: number
  discussion2?: number
  voting?: number
}

export interface Truth {
  culpritId: string
  motive: string
  method: string
  timeline?: string
  ending: string
  keyEvidenceIds?: string[]
}

export interface Scenario {
  meta: ScenarioMeta
  characters: Character[]
  locations: Location[]
  evidences: Evidence[]
  traps?: Trap[]
  phases?: Phases
  truth: Truth
}

export function createEmptyCharacter(): Character {
  return {
    id: `char_${String(Date.now()).slice(-2)}`,
    name: '',
    role: 'suspect',
    publicInfo: '',
    secretInfo: '',
    alibi: '',
  }
}

export function createEmptyLocation(): Location {
  return {
    id: `loc_${String(Date.now()).slice(-2)}`,
    name: '',
    description: '',
    searchable: true,
  }
}

export function createEmptyEvidence(): Evidence {
  return {
    id: `evd_${String(Date.now()).slice(-2)}`,
    name: '',
    locationId: '',
    description: '',
    visibilityRule: 'finder_only',
    phase: 1,
  }
}

export function createEmptyTrap(): Trap {
  return {
    id: `trap_${String(Date.now()).slice(-2)}`,
    name: '',
    type: 'hide_evidence',
    effect: {},
    description: '',
    notification: { publicMessage: '' },
    usablePhase: [1],
    maxUses: 1,
  }
}
