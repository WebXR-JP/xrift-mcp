import type { Avatar, CalendarEvent, Instance, Item, OnlineFriend, PopularWorld, User, UserRef, World } from './types.js'
import { eventUrl, instanceUrl, itemUrl, userUrl, worldUrl } from './urls.js'

/** 一覧で返す説明文の長さ。長い説明が並ぶと AI の文脈を食いつぶすため */
const SUMMARY_DESCRIPTION_LENGTH = 200

function shorten(text: string | null): string | null {
  if (!text) return null
  const characters = [...text]
  if (characters.length <= SUMMARY_DESCRIPTION_LENGTH) return text
  return `${characters.slice(0, SUMMARY_DESCRIPTION_LENGTH).join('')}…`
}

const toUserRef = (user: UserRef) => ({ id: user.id, displayName: user.displayName })

export function formatPopularWorld(world: PopularWorld) {
  return {
    id: world.id,
    name: world.name,
    description: shorten(world.description),
    url: worldUrl(world.id),
  }
}

export function formatWorldSummary(world: World) {
  return {
    id: world.id,
    name: world.name,
    description: shorten(world.description),
    author: world.owner ? toUserRef(world.owner) : null,
    publicInstances: world.instanceCount,
    totalVisits: world.totalVisitCount,
    favorites: world.favoriteCount,
    url: worldUrl(world.id),
  }
}

export function formatWorldDetail(world: World) {
  return {
    ...formatWorldSummary(world),
    description: world.description,
    uniqueVisitors: world.uniqueVisitorCount,
    isPublic: world.isPublic,
    thumbnailUrl: world.thumbnailUrl,
    githubUrl: world.githubUrl,
    publishedAt: world.publishedAt,
    updatedAt: world.updatedAt,
  }
}

export function formatInstance(instance: Instance) {
  return {
    id: instance.id,
    name: instance.name,
    world: { id: instance.worldId, name: instance.world?.name ?? null },
    currentUsers: instance.currentUsers,
    maxCapacity: instance.maxCapacity,
    isPublic: instance.isPublic,
    allowGuests: instance.allowGuests,
    joinPolicy: instance.joinPolicy,
    owner: instance.owner ? toUserRef(instance.owner) : null,
    // 登録ユーザーの先頭 5 人までしか入らない。人数は currentUsers を使う
    someParticipants: instance.participants.map((user) => user.displayName),
    createdAt: instance.createdAt,
    url: instanceUrl(instance.id),
  }
}

export function formatEventDetail(event: CalendarEvent) {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    kind: event.kind,
    status: event.status,
    startAt: event.startAt,
    endAt: event.endAt,
    repeat: event.repeatFrequency,
    organizer: toUserRef(event.owner),
    world: { id: event.worldId, name: event.world?.name ?? null },
    currentUsers: event.currentUsers,
    instanceUrl: event.instanceId ? instanceUrl(event.instanceId) : null,
    url: eventUrl(event.id),
  }
}

export function formatEventSummary(event: CalendarEvent) {
  return { ...formatEventDetail(event), description: shorten(event.description) }
}

export function formatOnlineFriend(friend: OnlineFriend) {
  return {
    user: toUserRef(friend.user),
    // 所在を見せない設定・どこにも入っていないときは null
    location: friend.instanceId
      ? {
          instanceId: friend.instanceId,
          instanceName: friend.instanceName,
          worldId: friend.worldId,
          worldName: friend.worldName,
          url: instanceUrl(friend.instanceId),
        }
      : null,
    connectedAt: friend.connectedAt,
  }
}

export function formatUser(user: User) {
  return { ...toUserRef(user), createdAt: user.createdAt, url: userUrl(user.id) }
}

export function formatItem(item: Item) {
  return {
    id: item.id,
    name: item.name,
    description: shorten(item.description),
    author: toUserRef(item.owner),
    acquireCount: item.acquireCount,
    thumbnailUrl: item.thumbnailUrl,
    githubUrl: item.githubUrl,
    publishedAt: item.publishedAt,
    url: itemUrl(item.id),
  }
}

export function formatAvatar(avatar: Avatar) {
  return {
    id: avatar.id,
    name: avatar.name,
    isActive: avatar.isActive,
    // unsupported のアバターには切り替えられない
    versionStatus: avatar.versionStatus,
    createdAt: avatar.createdAt,
  }
}
