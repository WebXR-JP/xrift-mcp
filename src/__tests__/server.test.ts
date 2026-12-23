import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { describe, expect, it } from 'vitest'
import { createApiClient } from '../apiClient.js'
import { createServer } from '../server.js'
import { resolveEventRange } from '../tools/events.js'

const WORLD = {
  id: 'w1',
  name: 'ロビー',
  description: 'あ'.repeat(300),
  sceneUrl: 'https://assets.example.test/remoteEntry.js',
  thumbnailUrl: null,
  githubUrl: null,
  instanceCount: 2,
  totalVisitCount: 30,
  uniqueVisitorCount: 12,
  favoriteCount: 4,
  isPublic: true,
  owner: { id: 'u1', displayName: 'Alice', userIconUrl: null },
  publishedAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
}

/** パスごとの応答を決めて、本物の MCP クライアントからつなぐ */
async function connect(routes: Record<string, unknown>) {
  const requests: string[] = []
  const bodies: unknown[] = []
  const api = createApiClient(
    { apiKey: 'xrift_sk_abc', apiUrl: 'https://api.example.test' },
    async (input, init) => {
      const url = new URL(String(input))
      const path = url.pathname.replace('/api/public/v1', '')
      requests.push(`${init?.method} ${path}${url.search}`)
      if (init?.body) bodies.push(JSON.parse(String(init.body)))
      const body = routes[path]
      return body ? Response.json(body) : Response.json({ error: 'Not found' }, { status: 404 })
    },
  )
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
  const client = new Client({ name: 'test', version: '0.0.0' })
  await createServer(api, '0.0.0').connect(serverTransport)
  await client.connect(clientTransport)

  async function call(name: string, args: Record<string, unknown> = {}) {
    const result = await client.callTool({ name, arguments: args })
    const [content] = result.content as { type: string; text: string }[]
    return { isError: result.isError === true, text: content!.text }
  }
  return { client, call, requests, bodies }
}

describe('XRift の MCP サーバー', () => {
  it('書き込みのツールは部屋の作成とアバターの切り替えだけ', async () => {
    const { client } = await connect({})
    const { tools } = await client.listTools()
    expect(tools).toHaveLength(13)
    expect(tools.filter((t) => !t.annotations?.readOnlyHint).map((t) => t.name)).toEqual([
      'create_instance',
      'switch_avatar',
    ])
  })

  it('search_worlds は要る項目だけに絞り、長い説明を縮めて URL を付ける', async () => {
    const { call, requests } = await connect({
      '/worlds/search': { data: [WORLD], pagination: { total: 21, limit: 10, offset: 0 } },
    })
    const body = JSON.parse((await call('search_worlds', { query: 'ロビー' })).text)

    expect(requests).toEqual([`GET /worlds/search?q=${encodeURIComponent('ロビー')}&limit=10&offset=0`])
    expect(body.total).toBe(21)
    expect(body.results[0]).toEqual({
      id: 'w1',
      name: 'ロビー',
      description: `${'あ'.repeat(200)}…`,
      author: { id: 'u1', displayName: 'Alice' },
      publicInstances: 2,
      totalVisits: 30,
      favorites: 4,
      url: 'https://app.xrift.net/world/w1',
    })
  })

  it('list_popular_worlds は、指定が無ければ直近 7 日で並べる', async () => {
    const { call, requests } = await connect({
      '/worlds/popular': { data: [WORLD], pagination: { total: 1, limit: 10, offset: 0 } },
    })
    await call('list_popular_worlds')
    await call('list_popular_worlds', { period: 'all', limit: 50 })
    expect(requests).toEqual([
      'GET /worlds/popular?period=week&limit=10&offset=0',
      'GET /worlds/popular?period=all&limit=50&offset=0',
    ])
  })

  it('get_world は説明の全文と最近の訪問数をまとめて返す', async () => {
    const { call } = await connect({
      '/worlds/w1': { data: WORLD },
      '/worlds/w1/stats': { data: { visitsLast7Days: 5, visitsLast30Days: 9 } },
    })
    const body = JSON.parse((await call('get_world', { worldId: 'w1' })).text)
    expect(body).toMatchObject({ description: WORLD.description, visitsLast7Days: 5, visitsLast30Days: 9 })
    expect(body).not.toHaveProperty('sceneUrl')
  })

  it('get_event は繰り返しの回の id をエンコードして渡す', async () => {
    const { call, requests } = await connect({})
    const result = await call('get_event', { eventId: 'ev1::2026-12-17T21:15:00.000Z' })
    expect(requests).toEqual(['GET /events/ev1%3A%3A2026-12-17T21%3A15%3A00.000Z'])
    expect(result).toEqual({ isError: true, text: 'XRift API のエラー（404）: Not found' })
  })

  it('list_online_friends は居場所を見せない人の location を null にする', async () => {
    const hidden = { instanceId: null, instanceName: null, worldId: null, worldName: null, connectedAt: null }
    const { call } = await connect({
      '/friends/online': { data: [{ user: { id: 'u2', displayName: 'Bob' }, ...hidden }] },
    })
    const body = JSON.parse((await call('list_online_friends')).text)
    expect(body).toEqual({
      total: 1,
      offset: 0,
      results: [{ user: { id: 'u2', displayName: 'Bob' }, location: null, connectedAt: null }],
    })
  })

  it('search_items は query の有無で一覧と検索を使い分ける', async () => {
    const empty = { data: [], pagination: { total: 0, limit: 10, offset: 0 } }
    const { call, requests } = await connect({
      '/marketplace/items': empty,
      '/marketplace/items/search': empty,
    })
    await call('search_items')
    await call('search_items', { query: 'frame', sort: 'newest' })
    expect(requests).toEqual([
      'GET /marketplace/items?sort=popular&limit=10&offset=0',
      'GET /marketplace/items/search?q=frame&sort=newest&limit=10&offset=0',
    ])
  })

  it('switch_avatar は標準のアバターにも戻せる', async () => {
    const avatar = { id: 'a1', name: 'ウォル', isActive: true, versionStatus: 'supported', createdAt: 'x' }
    const { call, requests } = await connect({
      '/avatars/a1/activate': { data: avatar },
      '/avatars/activate-default': { data: null },
    })
    expect((await call('switch_avatar', { avatarId: 'a1' })).text).toContain('ウォル')
    expect((await call('switch_avatar', { avatarId: 'default' })).isError).toBe(false)
    expect(requests).toEqual(['PATCH /avatars/a1/activate', 'PATCH /avatars/activate-default'])
  })

  it('create_instance は公開範囲を API の項目に直し、部屋の URL を返す', async () => {
    const instance = { id: 'i1', worldId: 'w1', name: '#46923', participants: [] }
    const { call, requests, bodies } = await connect({ '/instances': { data: instance } })

    const created = await call('create_instance', { worldId: 'w1', visibility: 'private', maxCapacity: 5 })
    await call('create_instance', { worldId: 'w1', visibility: 'friends', name: '集まり' })
    await call('create_instance', { worldId: 'w1', visibility: 'public', allowGuests: false })

    expect(JSON.parse(created.text).url).toBe('https://app.xrift.net/instance/i1')
    expect(requests).toEqual(Array(3).fill('POST /instances'))
    expect(bodies).toEqual([
      { worldId: 'w1', isPublic: false, joinPolicy: 'anyone', maxCapacity: 5 },
      { worldId: 'w1', isPublic: false, joinPolicy: 'friends', name: '集まり' },
      { worldId: 'w1', isPublic: true, joinPolicy: 'anyone', allowGuests: false },
    ])
  })

  it('create_instance は公開範囲が無ければ作らない', async () => {
    const { call, requests } = await connect({})
    expect((await call('create_instance', { worldId: 'w1' })).isError).toBe(true)
    expect(requests).toEqual([])
  })

  it('範囲外の値は API を呼ばずに断る', async () => {
    const { call, requests } = await connect({})
    expect((await call('list_instances', { limit: 51 })).isError).toBe(true)
    expect((await call('get_world', { worldId: ' ' })).isError).toBe(true)
    expect((await call('list_events', { from: '明日' })).isError).toBe(true)
    expect(requests).toEqual([])
  })
})

describe('resolveEventRange', () => {
  const now = new Date('2026-12-23T00:00:00Z')

  it('省略すると今から 14 日間', () => {
    expect(resolveEventRange(undefined, undefined, now)).toEqual({
      from: '2026-12-23T00:00:00.000Z',
      to: '2027-01-06T00:00:00.000Z',
    })
  })

  it('時差つきの日時を UTC にし、to は from から数える', () => {
    expect(resolveEventRange('2026-12-31T09:00:00+09:00', undefined, now)).toEqual({
      from: '2026-12-31T00:00:00.000Z',
      to: '2027-01-14T00:00:00.000Z',
    })
  })
})
