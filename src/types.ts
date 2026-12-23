/** Public API v1 の返り値のうち、このサーバーが読む項目だけ */

export interface UserRef {
  id: string
  displayName: string
}

export interface World {
  id: string
  name: string
  description: string | null
  thumbnailUrl: string | null
  githubUrl: string | null
  instanceCount: number
  totalVisitCount: number
  uniqueVisitorCount: number
  favoriteCount: number
  isPublic: boolean
  owner: UserRef | null
  publishedAt: string | null
  updatedAt: string
}

export type PopularWorld = Pick<World, 'id' | 'name' | 'description' | 'thumbnailUrl'>

export interface WorldStats {
  visitsLast7Days: number
  visitsLast30Days: number
}

export interface Instance {
  id: string
  worldId: string
  name: string
  currentUsers: number
  maxCapacity: number
  isPublic: boolean
  allowGuests: boolean
  joinPolicy: string
  owner?: UserRef
  participants: UserRef[]
  world?: World
  createdAt: string
}

export interface CalendarEvent {
  id: string
  kind: string
  status: string
  title: string
  description: string | null
  worldId: string
  world?: World
  instanceId: string | null
  currentUsers: number
  startAt: string
  endAt: string | null
  repeatFrequency: string
  owner: UserRef
}

export interface OnlineFriend {
  user: UserRef
  instanceId: string | null
  instanceName: string | null
  worldId: string | null
  worldName: string | null
  connectedAt: string | null
}

export interface User extends UserRef {
  createdAt: string
}

export interface Item {
  id: string
  name: string
  description: string | null
  thumbnailUrl: string | null
  githubUrl: string | null
  acquireCount: number
  owner: UserRef
  publishedAt: string | null
}

export interface Avatar {
  id: string
  name: string
  isActive: boolean
  versionStatus: string
  createdAt: string
}
