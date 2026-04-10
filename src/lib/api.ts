const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('auth_token')
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`)
  }
  const json = await res.json() as { success: boolean; data: T }
  return json.data
}

// ── Auth ──────────────────────────────────────────────────────

export interface AuthResult {
  token: string
  userId: string
  nickname: string
}

export const auth = {
  register: (nickname: string, email: string, password: string) =>
    apiFetch<AuthResult>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ nickname, email, password }),
    }),

  login: (email: string, password: string) =>
    apiFetch<AuthResult>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
}

// ── Rooms ─────────────────────────────────────────────────────

export interface PlayerInfo {
  userId: string
  nickname: string
  socketId: string
  characterId: string | null
  isHost: boolean
  isReady: boolean
  connectedAt: number
}

export interface CharacterPublic {
  id: string
  name: string
  role: 'detective' | 'culprit' | 'suspect'
  publicInfo: string
}

export interface RoomInfo {
  id: string
  code: string
  hostId: string
  scenarioId: string
  scenario: {
    meta: { title: string; playerCount: { min: number; max: number }; synopsis?: string }
    characters: CharacterPublic[]
    locations?: { id: string; name: string; description: string; searchable: boolean; unlockedBy?: string }[]
    evidences?: { id: string; name: string; locationId: string; description: string; phase?: number; isCritical?: boolean }[]
  } | null
  status: string
  players: PlayerInfo[]
  characterAssignments: Record<string, string>
  createdAt: number
}

export interface CreateRoomResult {
  roomId: string
  code: string
}

export const rooms = {
  create: (scenarioId: string) =>
    apiFetch<CreateRoomResult>('/api/rooms', { method: 'POST', body: JSON.stringify({ scenarioId }) }),

  getByCode: (code: string) =>
    apiFetch<RoomInfo>(`/api/rooms/${code}`),

  getById: (roomId: string) =>
    apiFetch<RoomInfo>(`/api/rooms/by-id/${roomId}`),

  list: () =>
    apiFetch<RoomInfo[]>('/api/rooms/list'),
}

// ── Scenarios ─────────────────────────────────────────────────

export interface ScenarioSummary {
  id: string
  title: string
  genre: string
  thumbnail: string | null
  description: string | null
  price: number
  created_at: string
}

export interface PublishResult {
  id: string
}

export const scenarios = {
  myList: () =>
    apiFetch<ScenarioSummary[]>('/api/scenarios/mine'),

  publish: (scenario: unknown, price: number, thumbnail: string, description: string) =>
    apiFetch<PublishResult>('/api/scenarios', {
      method: 'POST',
      body: JSON.stringify({ scenario, price, thumbnail, description }),
    }),

  delete: (id: string) =>
    apiFetch<Record<string, never>>(`/api/scenarios/${id}`, { method: 'DELETE' }),
}

// ── Game types ────────────────────────────────────────────────

export type RoomStatus =
  | 'waiting' | 'briefing'
  | 'investigation1' | 'discussion1'
  | 'investigation2' | 'discussion2'
  | 'voting' | 'result'

export interface GameCharacter {
  id: string
  name: string
  role: 'detective' | 'culprit' | 'suspect'
  publicInfo: string
  secretInfo: string
  alibi: string
  goal?: string
  trapIds?: string[]
}

export interface GameEvidence {
  id: string
  name: string
  locationId: string
  description: string
  phase?: 1 | 2
  isCritical?: boolean
  isDummy?: boolean
}

export interface GameTruth {
  culpritId: string
  motive: string
  method: string
  timeline?: string
  ending: string
  keyEvidenceIds?: string[]
}

export interface GameResult {
  outcome: 'players_win' | 'culprit_wins' | 'draw'
  culpritCharacterId: string
  culpritUserId: string
  truth: GameTruth
  voteSummary: Record<string, number>
}

// ── Market ────────────────────────────────────────────────────

export interface MarketScenario {
  id: string
  title: string
  genre: string
  thumbnail: string | null
  description: string | null
  price: number
  author_nickname: string
  avg_rating: number | null
  review_count: number
  play_count: number
  created_at: string
}

export interface Review {
  id: string
  user_id: string
  nickname: string
  rating: number
  content: string
  created_at: string
}

export interface MarketDetail extends MarketScenario {
  characters: { id: string; name: string; publicInfo: string }[]
  reviews: Review[]
  isPurchased?: boolean
}

export interface ReviewsResult {
  reviews: Review[]
  totalCount: number
  avgRating: number
  distribution: Record<string, number>
}

export const market = {
  list: (params?: { genre?: string; sort?: string; page?: number }) => {
    const sp = new URLSearchParams()
    if (params?.genre) sp.set('genre', params.genre)
    if (params?.sort)  sp.set('sort',  params.sort)
    if (params?.page)  sp.set('page',  String(params.page))
    return apiFetch<{ scenarios: MarketScenario[]; totalCount: number }>(`/api/market?${sp}`)
  },

  detail: (id: string) =>
    apiFetch<MarketDetail>(`/api/market/${id}`),

  acquire: (id: string) =>
    apiFetch<{ success: boolean }>(`/api/market/${id}/acquire`, { method: 'POST' }),

  addReview: (id: string, rating: number, content: string) =>
    apiFetch<Record<string, never>>(`/api/market/${id}/reviews`, {
      method: 'POST',
      body: JSON.stringify({ rating, content }),
    }),

  getReviews: (id: string, page?: number) =>
    apiFetch<ReviewsResult>(`/api/market/${id}/reviews?page=${page ?? 1}`),
}
